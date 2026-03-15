# Phase 5: Telemetry and Polish - Research

**Researched:** 2026-03-15
**Domain:** Event telemetry, Prisma schema design, TypeScript build verification, dead code cleanup
**Confidence:** HIGH

## Summary

Phase 5 is a straightforward instrumentation and cleanup phase. The telemetry system is a single Prisma model with a generic `POST /telemetry` endpoint, plus one server-side insertion in the `/scan` route. The architecture follows the existing patterns already established in the codebase: Express router files, `AuthRequest` middleware, fire-and-forget frontend calls matching the autosave pattern, and `prisma.create` for writes.

The graph distance computation for TEL-01 is the only novel algorithmic piece. It requires BFS shortest-path between two node IDs using the edge list already available server-side in the `/scan` route. The rest (TEL-02, TEL-03, TEL-04) are simple frontend event emissions via a shared `logTelemetryEvent()` utility.

The polish portion is mechanical: run `tsc --noEmit` on both frontend and server, fix errors, run `npm run lint`, fix warnings, delete listed legacy files, and produce a smoke test checklist.

**Primary recommendation:** Implement telemetry first (model, endpoint, all 4 collection points), then polish (type-check, lint, dead code, smoke test). Telemetry code must exist before the build verification pass catches it.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- New dedicated `TelemetryEvent` Prisma model in a single table for all event types
- Key fields as real columns: `eventType`, `personaUsed` (nullable), `sessionId` (FK), `userId` (FK)
- Remaining event-specific data in a JSON `metadata` column
- `sessionId` is a foreign key to Session
- No retention policy -- keep all events indefinitely
- TEL-01 logged server-side in `/scan` route after successful suggestion parse
- TEL-02, TEL-03, TEL-04 logged from frontend via generic `POST /telemetry` endpoint
- Frontend telemetry is fire-and-forget -- no await, no error handling, no retry
- Provocation timing: creation (`isLoading: false`) to first keystroke in that node
- Analytics via raw SQL only -- `server/telemetry-queries.sql` with example queries
- TypeScript strict check (`tsc --noEmit`) across frontend and backend
- Lint pass (`npm run lint`) -- fix all warnings and errors
- Manual smoke test checklist for key user flows
- Dead code cleanup: remove BrainDump, Distill, Reorganize, PhaseIndicator, ThoughtCard, useThoughts

### Claude's Discretion
- Exact TelemetryEvent column types and index strategy
- How to compute graph distance between nodes for TEL-01
- Smoke test checklist format and location
- Order of operations (telemetry first vs polish first)

### Deferred Ideas (OUT OF SCOPE)
None
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| TEL-01 | Log `ai_ghost_edge_generated` with persona_used and distance_between_nodes | Prisma model + server-side BFS distance computation in `/scan` route |
| TEL-02 | Log `ai_ghost_edge_resolved` with action_taken (accepted/rejected) | Frontend `logTelemetryEvent()` in `useGhostScan` handleAccept/handleReject |
| TEL-03 | Log `ai_advisor_node_dropped` with persona_used | Frontend `logTelemetryEvent()` when advisor is dragged onto canvas |
| TEL-04 | Log `ai_provocation_answered` with time_to_answer_seconds | Frontend timer in ThoughtNode: start on `isLoading: false`, stop on first keystroke |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Prisma | ^6.5.0 | ORM for TelemetryEvent model | Already in project, handles migrations and type generation |
| Express | ^4.21.0 | Telemetry API endpoint | Already in project, follows existing route patterns |
| TypeScript | ^5.5.4 | Type checking for polish pass | Already in project for both frontend and server |
| ESLint | ^8.50.0 | Lint pass for polish | Already configured in project |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Vitest | ^4.1.0 | Server tests (if Wave 0 gaps found) | Already configured in server |

### Alternatives Considered
None -- this phase uses only existing project dependencies. No new libraries needed.

## Architecture Patterns

### Recommended Project Structure
```
server/
├── prisma/
│   └── schema.prisma          # Add TelemetryEvent model
├── src/
│   ├── routes/
│   │   ├── ai.ts              # Add TEL-01 logging inline in /scan
│   │   └── telemetry.ts       # NEW: generic POST /telemetry endpoint
│   └── index.ts               # Mount telemetry routes
└── telemetry-queries.sql       # NEW: example analytics queries

src/
├── lib/
│   └── api.ts                 # Add logTelemetryEvent() function
├── hooks/
│   ├── useGhostScan.ts        # Add TEL-02 calls in handleAccept/handleReject
│   └── useProvocation.ts      # Wire TEL-04 timer start in onDone callback
└── components/
    └── board/
        └── ThoughtNode.tsx     # Add TEL-04 first-keystroke detection for provocation nodes
```

### Pattern 1: Server-Side Telemetry (TEL-01)
**What:** Insert telemetry event inline in the `/scan` route after successful suggestion parse
**When to use:** When the backend already has all needed context (advisorId, graph topology)
**Example:**
```typescript
// In server/src/routes/ai.ts, after line 228 (successful parse + usage increment)
// Fire-and-forget: don't await, don't fail the response
for (const suggestion of suggestions) {
  const distance = computeGraphDistance(graph.nodes, graph.edges, suggestion.source, suggestion.target);
  prisma.telemetryEvent.create({
    data: {
      eventType: 'ghost_edge_generated',
      personaUsed: advisor.name,
      sessionId: req.body.sessionId,  // frontend must send sessionId
      userId: req.userId!,
      metadata: { distance_between_nodes: distance, label: suggestion.label },
    },
  }).catch(() => {}); // silent failure
}
```

### Pattern 2: Frontend Fire-and-Forget Telemetry (TEL-02, TEL-03, TEL-04)
**What:** Frontend calls `logTelemetryEvent()` which does a non-awaited POST
**When to use:** When the event originates from user interaction in the browser
**Example:**
```typescript
// In src/lib/api.ts
export function logTelemetryEvent(
  eventType: string,
  sessionId: string,
  metadata: Record<string, unknown> = {}
): void {
  const token = getToken();
  fetch(`${API_BASE}/telemetry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ eventType, sessionId, metadata }),
  }).catch(() => {}); // fire-and-forget, silent failure
}
```

### Pattern 3: Provocation Timing (TEL-04)
**What:** Measure time from provocation ready to first user keystroke
**When to use:** TEL-04 only -- tracking engagement time with provocations
**Example:**
```typescript
// In ThoughtNode.tsx -- detect first keystroke for provocation nodes
// Use a ref to track whether we've already logged
const provocationReadyTimeRef = useRef<number | null>(null);
const hasLoggedProvocationRef = useRef(false);

// When isLoading flips to false, record timestamp
useEffect(() => {
  if (nodeData.isProvocation && !nodeData.isLoading && provocationReadyTimeRef.current === null) {
    provocationReadyTimeRef.current = Date.now();
  }
}, [nodeData.isProvocation, nodeData.isLoading]);

// On first keystroke in editing mode, log the event
// (handleSave or onChange already exist -- add check there)
```

### Pattern 4: Graph Distance Computation (TEL-01 helper)
**What:** BFS shortest-path between two node IDs using the edge adjacency list
**When to use:** Server-side in `/scan` route to measure topological distance
**Example:**
```typescript
// In server/src/lib/graphDistance.ts
export function computeGraphDistance(
  nodes: { id: string }[],
  edges: { source: string; target: string }[],
  sourceId: string,
  targetId: string
): number {
  if (sourceId === targetId) return 0;

  // Build undirected adjacency list
  const adj = new Map<string, Set<string>>();
  for (const n of nodes) adj.set(n.id, new Set());
  for (const e of edges) {
    adj.get(e.source)?.add(e.target);
    adj.get(e.target)?.add(e.source);
  }

  // BFS
  const visited = new Set<string>([sourceId]);
  let frontier = [sourceId];
  let distance = 0;

  while (frontier.length > 0) {
    distance++;
    const next: string[] = [];
    for (const nodeId of frontier) {
      for (const neighbor of adj.get(nodeId) ?? []) {
        if (neighbor === targetId) return distance;
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          next.push(neighbor);
        }
      }
    }
    frontier = next;
  }

  return -1; // not connected
}
```

### Anti-Patterns to Avoid
- **Awaiting telemetry in hot paths:** Never `await` telemetry writes in the scan response or in UI event handlers. This blocks the user.
- **Error propagation from telemetry:** Never let a telemetry failure surface as a user-visible error or toast. Always `.catch(() => {})`.
- **Storing computed data that could change:** The `distance_between_nodes` is a snapshot at scan time. Do not try to keep it updated as the graph changes.
- **Using `req.body.sessionId` without validation:** The frontend must pass `sessionId` to the telemetry endpoint. Validate it exists and belongs to the user.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| JSON column in Postgres | Custom JSON serialization | Prisma `Json` type | Prisma handles serialization/deserialization natively |
| Graph shortest path | Complex graph library (e.g., graphlib) | Simple BFS function (30 lines) | Graph is small (<200 nodes typically), no need for a library |
| Analytics dashboard | Custom admin UI | Raw SQL queries in `.sql` file | User explicitly decided raw SQL only |

**Key insight:** This phase intentionally avoids over-engineering. A single table, a single endpoint, fire-and-forget calls. The sophistication comes later when analyzing the data, not in collecting it.

## Common Pitfalls

### Pitfall 1: sessionId Not Available in Frontend Telemetry Calls
**What goes wrong:** `logTelemetryEvent()` is called but `sessionId` is undefined because hooks don't have access to the current session ID
**Why it happens:** The session ID lives in `ThinkingBoard` state, not in the hooks directly
**How to avoid:** Pass `sessionId` as a parameter to hooks that need to fire telemetry, or thread it through the existing hook params
**Warning signs:** Telemetry events in DB with null `sessionId`

### Pitfall 2: Prisma Schema Push vs Migrate
**What goes wrong:** Using `prisma db push` in development works but doesn't create migration files
**Why it happens:** Previous phases used `db push` due to schema drift
**How to avoid:** For a new model addition, `prisma migrate dev` should work cleanly since no existing data conflicts. Use `migrate dev` to create a proper migration file.
**Warning signs:** Missing `migrations/` directory entries

### Pitfall 3: TypeScript Strict Mode Errors in Existing Code
**What goes wrong:** Running `tsc --noEmit` reveals errors that were previously hidden by Vite's less-strict transpilation
**Why it happens:** Vite uses esbuild for transpilation which skips type checking. The tsconfig has `"strict": true` but types were never fully enforced.
**How to avoid:** Run `tsc --noEmit` early, catalog all errors, fix systematically. Frontend tsconfig already has `"strict": true` and `"noUnusedLocals": true`.
**Warning signs:** Large number of errors on first run

### Pitfall 4: Provocation Timer Race Condition
**What goes wrong:** Multiple `useEffect` triggers cause the timer to reset or fire multiple times
**Why it happens:** React Strict Mode double-invokes effects in development, and `isLoading` state transitions can be re-rendered
**How to avoid:** Use refs (not state) for the timer start timestamp and the "has logged" flag. Refs survive re-renders without causing new effects.
**Warning signs:** Duplicate TEL-04 events or zero/negative time values

### Pitfall 5: Missing sessionId in /scan Request Body
**What goes wrong:** TEL-01 tries to read `req.body.sessionId` but the frontend `streamScan` call doesn't include it
**Why it happens:** The existing `streamScan` API only sends `{ graph, advisorId }` -- no sessionId
**How to avoid:** Add `sessionId` parameter to `streamScan` in `api.ts` and pass it from `useGhostScan`. The `useGhostScan` hook will need `sessionId` added to its params.
**Warning signs:** TEL-01 events with null sessionId

## Code Examples

### TelemetryEvent Prisma Model
```prisma
model TelemetryEvent {
  id         String   @id @default(cuid())
  eventType  String   @map("event_type")
  personaUsed String? @map("persona_used")
  sessionId  String   @map("session_id")
  userId     String   @map("user_id")
  metadata   Json     @default("{}")
  createdAt  DateTime @default(now()) @map("created_at")

  session    Session  @relation(fields: [sessionId], references: [id], onDelete: Cascade)
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([eventType])
  @@index([sessionId])
  @@index([userId])
  @@index([createdAt])
  @@map("telemetry_events")
}
```
Note: Session and User models need `telemetryEvents TelemetryEvent[]` relation field added.

### Telemetry Route
```typescript
// server/src/routes/telemetry.ts
import { Router, Response } from 'express';
import prisma from '../lib/prisma.js';
import { AuthRequest } from '../middleware/auth.js';

const router = Router();

router.post('/', async (req: AuthRequest, res: Response) => {
  const { eventType, sessionId, metadata } = req.body;

  if (!eventType || !sessionId) {
    res.status(400).json({ error: 'Missing eventType or sessionId' });
    return;
  }

  try {
    await prisma.telemetryEvent.create({
      data: {
        eventType,
        sessionId,
        userId: req.userId!,
        metadata: metadata || {},
      },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Telemetry write error:', err);
    // Still return 200 -- telemetry failures should not surface as errors
    res.json({ ok: true });
  }
});

export default router;
```

### Example Analytics Queries
```sql
-- Ghost edge acceptance rate
SELECT
  COUNT(*) FILTER (WHERE metadata->>'action_taken' = 'accepted') AS accepted,
  COUNT(*) FILTER (WHERE metadata->>'action_taken' = 'rejected') AS rejected,
  ROUND(
    COUNT(*) FILTER (WHERE metadata->>'action_taken' = 'accepted')::numeric /
    NULLIF(COUNT(*), 0) * 100, 1
  ) AS acceptance_rate_pct
FROM telemetry_events
WHERE event_type = 'ghost_edge_resolved';

-- Average provocation response time
SELECT
  AVG((metadata->>'time_to_answer_seconds')::numeric) AS avg_seconds,
  MIN((metadata->>'time_to_answer_seconds')::numeric) AS min_seconds,
  MAX((metadata->>'time_to_answer_seconds')::numeric) AS max_seconds
FROM telemetry_events
WHERE event_type = 'provocation_answered';
```

### Legacy Files to Delete (Polish)
```
src/components/BrainDump.tsx
src/components/Distill.tsx
src/components/Reorganize.tsx
src/components/PhaseIndicator.tsx
src/components/ThoughtCard.tsx
src/hooks/useThoughts.ts
```
Verify no imports reference these files before deleting (search for import paths).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Prisma `db push` | Prisma `migrate dev` | Phase 5 (now) | Proper migration tracking for production |
| No type checking | `tsc --noEmit` verification | Phase 5 (now) | Catches type errors that Vite skips |

**Deprecated/outdated:**
- Legacy phase-based components (BrainDump, Distill, Reorganize, PhaseIndicator, ThoughtCard): Never used by current board system, safe to remove
- `useThoughts` hook: Unused -- board manages React Flow state directly

## Open Questions

1. **sessionId threading to hooks**
   - What we know: `useGhostScan` and `useProvocation` don't currently receive `sessionId`
   - What's unclear: Where exactly is `sessionId` available in the component tree (likely `ThinkingBoard` or `WorkspacePage`)
   - Recommendation: Add `sessionId` to the hook params. It is available wherever the session is loaded.

2. **TEL-03 insertion point for advisor node drop**
   - What we know: Advisor drag-and-drop is handled in `ThinkingBoard`
   - What's unclear: Exact callback where advisor node is created on canvas
   - Recommendation: Find the onDrop/onNodeDragStop handler in ThinkingBoard that creates advisor nodes and add `logTelemetryEvent()` there

3. **Number of tsc errors in existing codebase**
   - What we know: Frontend tsconfig has strict mode enabled, server tsconfig also strict
   - What's unclear: How many latent type errors exist that Vite has been hiding
   - Recommendation: Run `tsc --noEmit` as first step in polish to assess scope. May require dedicated time.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest ^4.1.0 (server only) |
| Config file | server/vitest (inferred from `vitest run` script) |
| Quick run command | `cd server && npx vitest run` |
| Full suite command | `cd server && npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TEL-01 | Ghost edge generated event logged with persona and distance | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "ghost_edge_generated"` | No -- Wave 0 |
| TEL-02 | Ghost edge resolved event logged with action | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "ghost_edge_resolved"` | No -- Wave 0 |
| TEL-03 | Advisor node dropped event logged | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "advisor_node_dropped"` | No -- Wave 0 |
| TEL-04 | Provocation answered event logged with time | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "provocation_answered"` | No -- Wave 0 |

### Sampling Rate
- **Per task commit:** `cd server && npx vitest run`
- **Per wave merge:** `cd server && npx vitest run && cd .. && npx tsc --noEmit && npm run lint`
- **Phase gate:** Full suite green + `tsc --noEmit` clean + `npm run lint` clean

### Wave 0 Gaps
- [ ] `server/src/__tests__/telemetry.test.ts` -- covers TEL-01 through TEL-04 endpoint tests
- [ ] `server/src/lib/__tests__/graphDistance.test.ts` -- covers BFS distance computation

## Sources

### Primary (HIGH confidence)
- Project codebase: `server/prisma/schema.prisma`, `server/src/routes/ai.ts`, `src/lib/api.ts`, `src/hooks/useGhostScan.ts`, `src/hooks/useProvocation.ts`, `src/components/board/ThoughtNode.tsx`
- `05-CONTEXT.md`: All locked decisions and implementation specifics
- `CLAUDE.md`: Project architecture and patterns

### Secondary (MEDIUM confidence)
- Prisma JSON type documentation (well-established feature, stable across versions)
- BFS shortest-path algorithm (standard computer science, no library dependency)

### Tertiary (LOW confidence)
- None -- all findings are based on direct code inspection and locked decisions

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - using only existing project dependencies, no new libraries
- Architecture: HIGH - follows established project patterns (Express routes, Prisma models, fire-and-forget calls)
- Pitfalls: HIGH - identified from direct code inspection of existing hooks and components
- Graph distance: HIGH - standard BFS, graph sizes are small (~100 nodes max)

**Research date:** 2026-03-15
**Valid until:** 2026-04-15 (stable -- no external dependencies changing)
