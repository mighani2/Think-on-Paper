# Phase 5: Telemetry and Polish - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Instrument all AI interactions with telemetry events (TEL-01 through TEL-04) enabling data-driven prompt tuning and quality feedback loops. Additionally, perform a build verification and cleanup pass across the entire codebase to ensure production readiness.

</domain>

<decisions>
## Implementation Decisions

### Storage & Schema
- New dedicated `TelemetryEvent` Prisma model in a single table for all event types
- Key fields as real columns for easy filtering: `eventType`, `personaUsed` (nullable), `sessionId` (FK to Session), `userId` (FK to User)
- Remaining event-specific data in a JSON `metadata` column (e.g., `distance_between_nodes`, `action_taken`, `time_to_answer_seconds`)
- `sessionId` is a foreign key to Session — enables per-session analytics
- No retention policy — keep all events indefinitely

### Collection Points
- **TEL-01 (ghost_edge_generated):** Logged server-side in the `/scan` route after successful suggestion parse. Backend already has advisorId and full graph to compute distance.
- **TEL-02 (ghost_edge_resolved):** Logged from frontend via a new generic `POST /telemetry` endpoint. Frontend fires on accept/reject in `useGhostScan`.
- **TEL-03 (advisor_node_dropped):** Logged from frontend via the same `POST /telemetry` endpoint when advisor is dragged onto canvas.
- **TEL-04 (provocation_answered):** Logged from frontend via `POST /telemetry`. Timer starts when provocation node finishes loading (`isLoading: false`), stops on first keystroke in the provocation node.
- The `POST /telemetry` endpoint is generic — accepts `{eventType, sessionId, metadata}` and is reusable for all frontend-originated events.

### Frontend Telemetry Behavior
- All frontend telemetry calls are fire-and-forget — no await, no error handling, no retry
- Telemetry must never interrupt the user's thinking flow or block UI interactions
- Failed telemetry events are silently lost

### Provocation Timing
- "Time to answer" measured from provocation node creation (when `isLoading` flips to `false`) to user's first keystroke in that node
- Tracked in `ThoughtNode` component for provocation-type nodes

### Analytics Access
- Raw SQL only — no admin UI or API endpoint
- Include a `server/telemetry-queries.sql` file with example queries: ghost edge acceptance rate, average provocation response time, events per persona, events per session

### Polish & Build Verification
- TypeScript strict check (`tsc --noEmit`) across frontend and backend — fix all type errors
- Lint pass (`npm run lint`) — fix all warnings and errors
- Generate a manual smoke test checklist covering key user flows (auth, canvas CRUD, AI advisor, ghost scan, provocation, billing)
- Dead code cleanup — remove legacy unused components (BrainDump, Distill, Reorganize, PhaseIndicator, ThoughtCard) and the unused `useThoughts` hook

### Claude's Discretion
- Exact TelemetryEvent column types and index strategy
- How to compute graph distance between nodes for TEL-01
- Smoke test checklist format and location
- Order of operations (telemetry first vs polish first)

</decisions>

<specifics>
## Specific Ideas

- The generic `POST /telemetry` endpoint pattern keeps instrumentation simple — one endpoint, one table, multiple event types
- Example queries file serves as living documentation for what analytics are possible

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `server/src/routes/ai.ts`: All 3 AI endpoints (`/ask`, `/scan`, `/provoke`) already have `advisorId` and user context — TEL-01 can be added inline in `/scan`
- `useGhostScan` hook: `handleAccept`/`handleReject` callbacks are the exact insertion points for TEL-02
- `useProvocation` hook: `onDone` callback marks when provocation is ready — timer start point for TEL-04
- `server/src/middleware/auth.ts`: Auth middleware provides `req.userId` — telemetry endpoint gets user identity for free
- Prisma schema already has User and Session models with proper relations

### Established Patterns
- Express router pattern in `server/src/routes/` — new telemetry route follows same structure
- `AuthRequest` type for authenticated endpoints
- Usage increment pattern (`prisma.user.update` with `{ increment: 1 }`) shows how to do post-success DB writes in AI routes
- Fire-and-forget frontend calls exist in autosave pattern (3s debounce, no error surfacing)

### Integration Points
- New `TelemetryEvent` model in `server/prisma/schema.prisma`
- New `server/src/routes/telemetry.ts` route file
- Mount telemetry routes in `server/src/index.ts`
- Frontend: `src/lib/api.ts` gets a new `logTelemetryEvent()` function
- Frontend hooks (`useGhostScan`, `useProvocation`) call `logTelemetryEvent()` at appropriate points
- `ThoughtNode` component needs keystroke detection for provocation nodes (TEL-04 timing)
- Legacy component files to remove: `src/components/BrainDump.tsx`, `src/components/Distill.tsx`, `src/components/Reorganize.tsx`, `src/components/PhaseIndicator.tsx`, `src/components/ThoughtCard.tsx`, `src/hooks/useThoughts.ts`

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-telemetry-and-polish*
*Context gathered: 2026-03-15*
