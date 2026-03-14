# Phase 2: Personas and Advisor Node - Research

**Researched:** 2026-03-14
**Domain:** React Flow custom nodes, SSE streaming client, canvas interaction patterns
**Confidence:** HIGH

## Summary

Phase 2 builds the first complete AI interaction loop on the canvas. The backend infrastructure (OpenRouter proxy, Socratic prompts, advisor DB, SSE streaming) is fully complete from Phase 1. This phase is purely frontend: a persona selector dropdown in the toolbar, two new custom React Flow node types (AdvisorNode, QuestionNode), an SSE client to consume the `/ask` endpoint, sub-graph extraction logic, and animated node placement.

The existing codebase provides strong patterns to follow. `ThoughtNode` serves as the template for custom node rendering with theme awareness. `BoardToolbar` has a clear `ToolButton` pattern to extend. The `onConnect` callback in `ThinkingBoard` is the natural intercept point for triggering AI calls. No new npm dependencies are required -- native `fetch` + `EventSource`/manual SSE parsing handles streaming, and all animations use CSS + Tailwind.

**Primary recommendation:** Build in three waves: (1) static components (AdvisorNode, QuestionNode, dropdown), (2) AI wiring (SSE client, sub-graph extraction, onConnect intercept), (3) animations and polish (skeleton shimmer, staggered fade-in, placement mode cursor).

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions
- Toolbar dropdown button at the right end of the existing BoardToolbar
- Dropdown shows advisor name + emoji only (e.g., "Solution Architect") -- no descriptions
- Click-to-select, then click-on-canvas to place -- two-step placement flow
- After selection, toolbar button shows the selected advisor's emoji with a subtle colored highlight until placement or cancel (Esc / click elsewhere)
- Dropdown uses the existing ToolButton pattern and styling conventions from BoardToolbar
- Circular avatar shape -- visually distinct from rectangular thought nodes and blob neuron nodes
- Emoji in center, persona name below the circle
- Purple/indigo accent color scheme: soft glow on neuron theme, border ring on clean theme
- Non-editable -- no inline editing, no color picker, no notes panel
- Multiple AdvisorNodes of the same persona allowed (unlimited)
- Deletable same as thought nodes (hover delete button, Backspace/Delete key)
- When deleted, connected QuestionNodes stay on canvas as orphaned nodes
- Fan layout radiating outward from the AdvisorNode: 1 question = right, 2-3 = spread at ~45 degree angles
- Connected to AdvisorNode via edges
- Dashed border + teal/cyan accent color to distinguish from user-created thoughts
- Appear with fade-in + slide animation, staggered (Q1 first, Q2 after 150ms, Q3 after 300ms)
- Read-only text, not editable or recolorable
- Deletable -- user can remove unwanted questions
- User can draw edges FROM QuestionNodes to new thoughts (to "answer" the question)
- Drawing an edge from AdvisorNode to a thought node automatically triggers the AI call (via onConnect detection)
- During streaming: AdvisorNode pulses/glows, skeleton QuestionNodes appear in final positions with shimmer animation
- On success: skeleton content replaced with real question text (fade-in + slide)
- On failure: toast notification ("AI unavailable, try again"), skeleton nodes removed, advisor-to-thought edge stays for retry
- Re-ask: a small refresh button appears on AdvisorNode when it has existing connections -- clicking generates new questions alongside existing ones

### Claude's Discretion
- Exact purple/indigo hex values for both themes
- Skeleton shimmer animation implementation details
- Toast notification component choice (existing library or custom)
- Exact fan angle calculations and spacing for QuestionNode placement
- Edge styling between advisor and question nodes

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope

</user_constraints>

<phase_requirements>

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| PERS-01 | User can select an active advisor persona from a dropdown in the toolbar | Toolbar dropdown pattern, advisor API client, placement mode state management |
| PERS-02 | System ships with 4+ default advisors | Already seeded in DB (Solution Architect, Devil's Advocate, McKinsey Consultant, SaaS GTM Engineer) -- need emoji mapping on frontend |
| ADV-01 | User can drag an Advisor avatar from the toolbar onto the canvas, creating a non-editable AdvisorNode | Custom React Flow node type, two-step placement flow (select then click-to-place), nodeTypes registration |
| ADV-02 | User can draw a standard edge from the AdvisorNode to an existing thought/group node to trigger AI analysis | onConnect intercept in ThinkingBoard, connection handle on AdvisorNode, edge direction detection |
| ADV-03 | System passes only the connected sub-graph (target node + its neighbors) to the LLM, not the full canvas | Sub-graph extraction algorithm using React Flow getNode/getEdges, graph traversal from target node |
| ADV-04 | System generates 1-3 QuestionNodes that auto-attach via edges to the AdvisorNode | SSE streaming client, response parsing (split into questions), programmatic node/edge insertion, fan layout positioning |
| ADV-05 | QuestionNodes have a distinct visual style (border/color) distinguishing them from user-created thoughts | Custom QuestionNode component with dashed border, teal/cyan accent, read-only display |

</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@xyflow/react` | ^12.3.0 | Canvas, custom nodes, edges, handles | Already installed, all node types built on it |
| `react` | ^18.3.1 | Component framework | Already installed |
| `tailwindcss` | 3.4.17 | Styling, animations | Already installed, all theming uses it |
| `lucide-react` | 0.522.0 | Icons (RefreshCw for re-ask button, X for delete) | Already installed |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Native `fetch` | browser | SSE streaming client for `/api/ask` | AI call -- no library needed |
| CSS `@keyframes` | native | Shimmer, pulse, fade-in animations | All animation needs |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Native fetch SSE | `eventsource-parser` (npm) | Already used server-side; frontend needs manual parsing but it's ~30 lines of code, not worth adding a dependency |
| Custom toast | `react-hot-toast` or `sonner` | Simple toast for error case only -- a lightweight custom div with setTimeout is sufficient and avoids adding a dependency |

**Installation:**
```bash
# No new dependencies needed -- everything is already installed
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── components/board/
│   ├── AdvisorNode.tsx          # New: circular advisor avatar node
│   ├── QuestionNode.tsx         # New: read-only question node with dashed border
│   ├── AdvisorDropdown.tsx      # New: toolbar dropdown for persona selection
│   ├── Toast.tsx                # New: minimal toast notification component
│   ├── ThinkingBoard.tsx        # Modified: register new node types, onConnect intercept, placement mode
│   ├── BoardToolbar.tsx         # Modified: add advisor dropdown button at right end
│   └── ... (existing files unchanged)
├── hooks/
│   └── useAdvisorAI.ts          # New: SSE client hook, manages streaming state + node insertion
├── lib/
│   ├── api.ts                   # Modified: add fetchAdvisors() and streamAsk() functions
│   ├── subgraph.ts              # New: extract connected sub-graph from a target node
│   └── advisorEmojis.ts         # New: advisor name -> emoji mapping
└── types/
    └── advisor.ts               # New: Advisor, QuestionNodeData, AdvisorNodeData interfaces
```

### Pattern 1: Custom Node Type Registration
**What:** React Flow requires custom nodes to be registered in a static `nodeTypes` object outside render.
**When to use:** Every new node type (AdvisorNode, QuestionNode).
**Example:**
```typescript
// In ThinkingBoard.tsx -- extend existing nodeTypes
import { AdvisorNode } from './AdvisorNode';
import { QuestionNode } from './QuestionNode';

const nodeTypes: NodeTypes = {
  thought: ThoughtNode,
  group: GroupNode,
  advisor: AdvisorNode,   // NEW
  question: QuestionNode,  // NEW
};
```

### Pattern 2: Two-Step Placement Mode
**What:** User selects an advisor from dropdown, enters "placement mode", then clicks on canvas to place.
**When to use:** ADV-01 -- advisor node creation flow.
**Example:**
```typescript
// State in ThinkingBoard
const [placementMode, setPlacementMode] = useState<{
  type: 'advisor';
  advisorId: string;
  advisorName: string;
  emoji: string;
} | null>(null);

// Canvas click handler (modify existing onDoubleClick or add onClick)
const handlePaneClick = useCallback((event: React.MouseEvent) => {
  if (!placementMode) return;
  const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
  const newNode: Node = {
    id: crypto.randomUUID(),
    type: 'advisor',
    position,
    data: {
      advisorId: placementMode.advisorId,
      name: placementMode.advisorName,
      emoji: placementMode.emoji,
    },
  };
  setNodes((nds) => [...nds, newNode]);
  setPlacementMode(null); // Exit placement mode
}, [placementMode, screenToFlowPosition, setNodes]);
```

### Pattern 3: onConnect Intercept for AI Trigger
**What:** Detect when source is an advisor node and target is a thought/group, then trigger AI call.
**When to use:** ADV-02 -- automatic AI invocation on edge connection.
**Example:**
```typescript
const onConnect: OnConnect = useCallback((connection: Connection) => {
  // Always add the edge first
  setEdges((eds) => addEdge({ ...connection, type: 'custom', data: { ... } }, eds));

  // Check if this is an advisor -> thought connection
  const sourceNode = nodes.find(n => n.id === connection.source);
  if (sourceNode?.type === 'advisor') {
    const targetNode = nodes.find(n => n.id === connection.target);
    if (targetNode && (targetNode.type === 'thought' || targetNode.type === 'group')) {
      triggerAdvisorAI(sourceNode, targetNode);
    }
  }
}, [nodes, setEdges]);
```

### Pattern 4: Sub-Graph Extraction
**What:** Given a target node, extract it + its direct neighbors (1-hop) for LLM context.
**When to use:** ADV-03 -- sending focused context instead of full canvas.
**Example:**
```typescript
// src/lib/subgraph.ts
export function extractSubgraph(
  targetNodeId: string,
  allNodes: Node[],
  allEdges: Edge[]
): { nodes: Node[]; edges: Edge[] } {
  // Find all edges connected to target
  const connectedEdges = allEdges.filter(
    e => e.source === targetNodeId || e.target === targetNodeId
  );
  // Collect neighbor IDs
  const neighborIds = new Set<string>();
  neighborIds.add(targetNodeId);
  for (const edge of connectedEdges) {
    neighborIds.add(edge.source);
    neighborIds.add(edge.target);
  }
  // Filter nodes (exclude advisor/question nodes from context)
  const subNodes = allNodes.filter(
    n => neighborIds.has(n.id) && n.type !== 'advisor' && n.type !== 'question'
  );
  // Filter edges between sub-graph nodes only
  const subEdges = connectedEdges.filter(
    e => neighborIds.has(e.source) && neighborIds.has(e.target)
  );
  return { nodes: subNodes, edges: subEdges };
}
```

### Pattern 5: SSE Streaming Client
**What:** Frontend consumes the SSE stream from `POST /api/ask` to build question text incrementally.
**When to use:** ADV-04 -- receiving AI responses.
**Example:**
```typescript
// src/lib/api.ts -- add streaming function
export async function streamAsk(
  graph: { nodes: unknown[]; edges: unknown[] },
  advisorId: string,
  onChunk: (text: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
): Promise<AbortController> {
  const controller = new AbortController();
  const token = localStorage.getItem('token');

  const res = await fetch('/api/ask', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ graph, advisorId }),
    signal: controller.signal,
  });

  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // Parse SSE events from buffer
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      const data = line.slice(6);
      if (data === '[DONE]') { onDone(); return controller; }
      try {
        const parsed = JSON.parse(data);
        if (parsed.error) { onError(parsed.error.message); return controller; }
        const content = parsed.choices?.[0]?.delta?.content;
        if (content) onChunk(content);
      } catch { /* skip malformed */ }
    }
  }
  onDone();
  return controller;
}
```

### Pattern 6: Fan Layout for QuestionNodes
**What:** Position 1-3 question nodes radiating outward from the advisor node.
**When to use:** ADV-04 -- placing generated question nodes on canvas.
**Example:**
```typescript
function calculateQuestionPositions(
  advisorPos: { x: number; y: number },
  count: number,
): { x: number; y: number }[] {
  const RADIUS = 250; // distance from advisor center
  if (count === 1) {
    return [{ x: advisorPos.x + RADIUS, y: advisorPos.y }];
  }
  if (count === 2) {
    return [
      { x: advisorPos.x + RADIUS, y: advisorPos.y - 80 },
      { x: advisorPos.x + RADIUS, y: advisorPos.y + 80 },
    ];
  }
  // 3 questions: fan at -45, 0, +45 degrees
  const angles = [-Math.PI / 4, 0, Math.PI / 4];
  return angles.map(a => ({
    x: advisorPos.x + Math.cos(a) * RADIUS,
    y: advisorPos.y + Math.sin(a) * RADIUS,
  }));
}
```

### Anti-Patterns to Avoid
- **Do NOT create nodeTypes inside the render function:** React Flow will re-mount all nodes on every render, destroying internal state. The `nodeTypes` object must be a module-level constant.
- **Do NOT use `useEffect` to watch edges for AI triggers:** The `onConnect` callback is the correct place. Using `useEffect` on edges array causes double-triggers and race conditions.
- **Do NOT send the full canvas to the LLM:** The CONTEXT.md explicitly states sub-graph only. Full canvas wastes tokens and produces unfocused questions.
- **Do NOT make QuestionNodes editable:** They are read-only AI output. Making them editable breaks the Socratic principle (AI asks, user creates new thought nodes to "answer").
- **Do NOT block the UI during streaming:** Use React state updates to show skeleton nodes, then replace content incrementally. The AbortController pattern handles cancellation.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| SSE parsing | Custom event source parser from scratch | `fetch` + manual line parsing (30 lines) | The server uses OpenRouter's SSE format which is standard `data: {json}\n\n` -- trivial to parse |
| Node positioning collision detection | Full layout engine | Simple fan layout with fixed radius | Only 1-3 nodes, no need for force-directed or dagre layout |
| Toast notifications | Full toast system with queuing | Simple CSS div with `setTimeout` auto-dismiss | Only one toast use case (AI error), not worth a library |
| Dropdown component | Custom dropdown with portal, keyboard nav | Simple `div` with `onClick` toggle + `onBlur` dismiss | 4 items max, no search needed, follows existing toolbar styling |

**Key insight:** This phase has deceptively simple requirements. The temptation is to over-engineer (full layout engine, rich dropdown component, toast library). The 4-advisor dropdown and 1-3 question fan layout are simple enough for straightforward implementations.

## Common Pitfalls

### Pitfall 1: nodeTypes Reference Stability
**What goes wrong:** Defining `nodeTypes` inside the component causes React Flow to unmount and remount all nodes on every render.
**Why it happens:** React Flow uses referential equality to detect node type changes.
**How to avoid:** Keep `nodeTypes` as a module-level `const` (already the pattern in ThinkingBoard.tsx line 69-72).
**Warning signs:** Nodes flash/flicker on any state change.

### Pitfall 2: Race Condition on Rapid onConnect
**What goes wrong:** User quickly connects advisor to multiple thoughts -- concurrent AI calls overlap, question nodes pile up incorrectly.
**Why it happens:** No debounce or lock on AI calls per advisor node.
**How to avoid:** Track "is loading" state per advisor node ID. Ignore new connections while an existing call is in flight (or cancel the previous one).
**Warning signs:** Duplicate question nodes, mixed-up responses.

### Pitfall 3: Stale Node References in onConnect
**What goes wrong:** `onConnect` captures stale `nodes` array in its closure, so `nodes.find()` returns undefined for recently added nodes.
**Why it happens:** React closure captures state at render time.
**How to avoid:** Use `setNodes` functional form or `useStore` to get current nodes, or use `getNodes()` from `useReactFlow()`.
**Warning signs:** AI trigger fires but can't find the source/target node.

### Pitfall 4: Autosave Conflicts with AI Node Insertion
**What goes wrong:** Autosave triggers during AI streaming, saving partial state (skeleton nodes without content).
**Why it happens:** `useEffect` on nodes/edges changes fires on every state update including intermediate streaming updates.
**How to avoid:** Add a `isAIStreaming` flag that the autosave hook checks before saving, or debounce autosave with a longer delay during streaming.
**Warning signs:** Reloading a session shows skeleton/empty question nodes.

### Pitfall 5: Connection Handle Configuration
**What goes wrong:** Users can't draw edges from/to advisor or question nodes because handles are misconfigured.
**Why it happens:** React Flow needs explicit `Handle` components with correct `type` (source/target) and `position`.
**How to avoid:** AdvisorNode needs source handles (to connect TO thoughts). QuestionNode needs source handles (so users can draw edges FROM questions to new thoughts). Both need target handles too (for flexibility).
**Warning signs:** Connection attempts fail silently, no handles appear on hover.

### Pitfall 6: Placement Mode Conflicts with Double-Click
**What goes wrong:** In placement mode, double-clicking canvas creates both a thought node (from existing handler) and places the advisor.
**Why it happens:** Both `onDoubleClick` and the placement click handler fire.
**How to avoid:** Check `placementMode` in the double-click handler and return early if active. Use `onPaneClick` (single click) for placement instead of `onDoubleClick`.
**Warning signs:** Extra thought nodes appear alongside advisor placement.

## Code Examples

### AdvisorNode Component Structure
```typescript
// src/components/board/AdvisorNode.tsx
import { Handle, Position, NodeProps, useReactFlow } from '@xyflow/react';
import { XIcon, RefreshCwIcon } from 'lucide-react';
import { useBoardTheme } from '../../hooks/useBoardTheme';

export interface AdvisorNodeData {
  advisorId: string;
  name: string;
  emoji: string;
  isLoading?: boolean;  // true during AI streaming
  hasConnections?: boolean; // true when re-ask button should show
}

export function AdvisorNode({ id, data, selected }: NodeProps) {
  const { theme } = useBoardTheme();
  const isNeuron = theme === 'neuron';
  const nodeData = data as AdvisorNodeData;
  const { deleteElements } = useReactFlow();

  // Circular shape: ~64x64px with emoji + name
  // Purple/indigo accent: neuron = soft glow, clean = border ring
  // Handles: 4 source handles (top/right/bottom/left)
  // No editing, no color picker, no notes
  // ...
}
```

### QuestionNode Component Structure
```typescript
// src/components/board/QuestionNode.tsx
export interface QuestionNodeData {
  text: string;
  isSkeleton?: boolean;  // true during loading shimmer
  advisorNodeId: string;  // which advisor generated this
}

export function QuestionNode({ id, data, selected }: NodeProps) {
  const { theme } = useBoardTheme();
  const nodeData = data as QuestionNodeData;

  // Dashed border, teal/cyan accent
  // Read-only text display
  // Source handles so user can draw edges to new thoughts
  // Skeleton shimmer when isSkeleton is true
  // ...
}
```

### Advisor Emoji Mapping
```typescript
// src/lib/advisorEmojis.ts
// Since the Advisor DB model doesn't store emojis, map by name on frontend
export const ADVISOR_EMOJIS: Record<string, string> = {
  'Solution Architect': '🏗',
  "Devil's Advocate": '😈',
  'McKinsey Consultant': '📊',
  'SaaS GTM Engineer': '🚀',
};

export function getAdvisorEmoji(name: string): string {
  return ADVISOR_EMOJIS[name] || '🤖';
}
```

### Graph Serialization for Sub-Graph
```typescript
// Reuse server-side pattern but on the frontend
// The backend's graphSerializer expects { nodes, edges } with node.data.label, node.data.notes, etc.
// Frontend sub-graph extraction produces React Flow nodes which already have this shape
// Just strip spatial data before sending:
function prepareSubgraphForAPI(nodes: Node[], edges: Edge[]) {
  return {
    nodes: nodes.map(n => ({
      id: n.id,
      type: n.type,
      data: n.data,
      parentId: n.parentId,
    })),
    edges: edges.map(e => ({
      source: e.source,
      target: e.target,
      data: e.data,
    })),
  };
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `react-flow-renderer` | `@xyflow/react` v12 | 2024 | New package name, new API. Project already uses v12 |
| EventSource API | `fetch` + ReadableStream | Current best practice | `EventSource` only supports GET. POST SSE requires manual fetch streaming |
| Library-based toasts | CSS-only micro-toast | Trend in minimal apps | For single use case, no library overhead |

**Deprecated/outdated:**
- `reactflow` npm package: Renamed to `@xyflow/react`. Project already uses the correct package.
- `EventSource` constructor: Cannot send POST requests with body. Must use `fetch()` with streaming body reader instead.

## Open Questions

1. **Response Format: How does the AI separate multiple questions?**
   - What we know: The backend streams raw LLM text. The LLM is prompted to be Socratic and ask questions.
   - What's unclear: The response is freeform text -- we need to parse it into 1-3 distinct questions.
   - Recommendation: Wait for the full streamed response, then split by newline/numbered list patterns (e.g., `\n1.`, `\n2.`, `\n-`). If parsing fails, treat the entire response as a single question. Consider adding a "respond as a numbered list" instruction to the Socratic prompt (server-side tweak).

2. **Advisor DB: Should the emoji be stored in the database?**
   - What we know: Current Advisor model has `name` and `systemPrompt` but no emoji field.
   - What's unclear: Hardcoding emoji mapping on frontend works for 4 default advisors but won't scale to custom personas (v2).
   - Recommendation: For Phase 2, use a frontend mapping constant (ADVISOR_EMOJIS). When v2 custom personas arrive, add an `emoji` column to the Advisor model. This avoids a DB migration now.

3. **Canvas serializer: How to handle new node types in autosave?**
   - What we know: `serializeNodes` and `deserializeNodes` in `canvasSerializer.ts` handle `thought` and `group` types. The Session model stores nodes/edges as JSON.
   - What's unclear: Whether advisor/question nodes need special serialization handling.
   - Recommendation: They should work as-is since `serializeNodes` just strips runtime fields (`measured`, `selected`, etc.) without filtering by type. Verify during implementation.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None configured (per CLAUDE.md) |
| Config file | none -- see Wave 0 |
| Quick run command | `npm run build` (type-check + bundle) |
| Full suite command | `npm run build && npm run lint` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PERS-01 | Advisor dropdown shows in toolbar, selection works | manual | Visual inspection in browser | N/A |
| PERS-02 | 4 default advisors appear in dropdown | manual | `curl -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/advisors` | N/A |
| ADV-01 | Click-to-place creates AdvisorNode on canvas | manual | Visual inspection in browser | N/A |
| ADV-02 | Edge from advisor to thought triggers AI call | smoke | `server/tests/smoke-ai.sh` (existing) verifies backend; frontend trigger is manual | Partial |
| ADV-03 | Sub-graph extraction sends only neighbors | unit-candidate | Could unit test `extractSubgraph()` function | Wave 0 |
| ADV-04 | QuestionNodes appear after AI response | manual / e2e | Full flow requires running backend + frontend | N/A |
| ADV-05 | QuestionNodes have distinct visual style | manual | Visual inspection in browser | N/A |

### Sampling Rate
- **Per task commit:** `npm run build` (catches type errors)
- **Per wave merge:** `npm run build && npm run lint`
- **Phase gate:** Full build + lint green, manual walkthrough of success criteria 1-5

### Wave 0 Gaps
- No test framework configured -- unit testing `extractSubgraph()` would require adding vitest or jest (deferred per project convention)
- Existing `server/tests/smoke-ai.sh` covers backend API but not frontend integration
- Manual testing is the primary validation method for this phase due to heavy UI/interaction nature

## Sources

### Primary (HIGH confidence)
- **Codebase inspection** -- All existing patterns verified by reading source files directly:
  - `src/components/board/ThinkingBoard.tsx` -- nodeTypes, onConnect, node creation patterns
  - `src/components/board/BoardToolbar.tsx` -- ToolButton pattern, toolbar layout
  - `src/components/board/ThoughtNode.tsx` -- theme-aware node rendering, handle configuration
  - `src/components/board/CustomEdge.tsx` -- edge data patterns, theme-dependent styling
  - `server/src/routes/ai.ts` -- SSE streaming endpoint, advisor lookup
  - `server/src/lib/graphSerializer.ts` -- graph serialization format for LLM
  - `server/src/lib/prompts.ts` -- Socratic prompt wrapping
  - `server/prisma/seed.ts` -- 4 default advisors with names and prompts
  - `src/lib/api.ts` -- existing API client pattern with JWT auth
  - `src/lib/canvasSerializer.ts` -- node/edge serialization for persistence

### Secondary (MEDIUM confidence)
- **@xyflow/react v12 API** -- `onPaneClick`, `getNodes()`, custom node types, Handle component behavior based on existing usage patterns in codebase

### Tertiary (LOW confidence)
- **Response parsing strategy** -- Splitting LLM freeform text into discrete questions is heuristic; may need iteration during implementation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- No new dependencies, all patterns exist in codebase
- Architecture: HIGH -- Direct extension of existing ThinkingBoard patterns
- Pitfalls: HIGH -- Identified from code analysis of actual closure/state patterns in ThinkingBoard
- Sub-graph extraction: MEDIUM -- Algorithm is straightforward but untested edge cases with groups
- Response parsing: LOW -- Heuristic approach to splitting LLM text into questions needs validation

**Research date:** 2026-03-14
**Valid until:** 2026-04-14 (stable -- no external dependency changes expected)
