# Phase 3: Ghost Edges and Split-Path Provocation - Research

**Researched:** 2026-03-14
**Domain:** React Flow custom edge types, context menus, AI canvas analysis, CSS animations
**Confidence:** HIGH

## Summary

Phase 3 adds two AI-driven canvas interactions: (1) a "Scan Graph" button that sends the full canvas to AI and renders 1-3 ghost edges as pulsating amber dashed lines between nodes that lack direct relationships, with accept/reject controls; and (2) a right-click "Provoke" context menu that generates a provocation question edge + empty answer node from any node.

The existing codebase provides strong foundations: `CustomEdge` already supports dual-theme rendering with bezier/step paths, `useAdvisorAI` establishes the skeleton-to-real content streaming pattern, `streamAsk` handles SSE with AbortController, and `prepareSubgraphForAPI`/`serializeGraphToString` handle graph-to-LLM serialization. The main new work is: a ghost edge type (or variant) in the edge system, a reusable context menu component, two new backend endpoints (`/ai/scan`, `/ai/provoke`), two new prompt builders, and the scan overlay + accept/reject UI.

**Primary recommendation:** Implement ghost edges as a separate edge type in `edgeTypes` (not a variant of CustomEdge) to keep complexity manageable, and build the context menu as a standalone reusable component positioned with `screenToFlowPosition`. Reuse the existing SSE streaming pattern from `useAdvisorAI` for both scan and provoke flows.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Re-scan behavior: clear only unresolved ghost edges -- accepted edges (now permanent) stay, pending ghost edges are replaced with new scan results
- Scan scope: full canvas sent to AI -- all nodes and edges for complete topology context; AI decides which unconnected pairs have missing relationships
- Loading state: full canvas overlay -- semi-transparent overlay with "Scanning for connections..." text, blocks interaction during scan
- Ghost edges are static -- no bending, no label dragging, no properties panel; they're suggestions, not real edges yet
- When accepted: converts to a normal CustomEdge with the AI-suggested label preserved (e.g., "[Contradicts?]") -- user can edit label afterward
- Accept/reject buttons: hover to reveal -- small checkmark/X buttons appear on hover, consistent with node delete button pattern
- Visual feedback: animated transition -- accept morphs ghost edge into solid edge (amber to normal color, dashed to solid, brief glow); reject fades out and disappears
- Future-proof generic context menu component -- build a reusable context menu, but Phase 3 only shows "Provoke -> [Current Persona]"
- Persona selection: uses currently active persona from toolbar dropdown -- no submenu picker
- Available on: all node types -- thought nodes, group nodes, advisor nodes, question nodes
- Position: at cursor -- appears at right-click position like native OS menus, dismisses on click-away or Esc
- Max 3 active provocations per node -- button disabled until user resolves some
- Empty answer node has distinct style -- glowing amber border matching ghost edge theme, with placeholder "Type your answer here..."; reverts to normal thought style once user types
- Question text lives in both edge label AND node placeholder -- question persists on edge even after user types their answer in the node
- Loading state: skeleton node + edge -- immediately create edge + empty node with shimmer skeleton (consistent with Phase 2 QuestionNode pattern), question text fills in when AI responds

### Claude's Discretion
- Tooltip trigger mechanism for ghost edge rationale
- Ghost edge pulsating animation implementation details
- Exact amber color values for both neuron and clean themes
- Context menu component styling and animation
- Provocation node placement position relative to target node
- Edge styling for provocation edges (distinct from ghost edges and advisor edges)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| GHOST-01 | User can click "Scan Graph" button in toolbar to trigger full-canvas AI analysis | BoardToolbar extension pattern established; new button with `ScanIcon` or `SparklesIcon` from lucide-react; full canvas serialized via existing `serializeGraphToString` |
| GHOST-02 | System generates 1-3 ghost edges connecting existing nodes that lack a direct relationship | New `/ai/scan` endpoint; new scan prompt builder; AI returns JSON array of `{source, target, label, rationale}` |
| GHOST-03 | Ghost edges render as pulsating, dashed, amber-colored lines distinct from regular edges | New `GhostEdge` edge type registered in `edgeTypes`; CSS `@keyframes` for pulsation; amber color CSS variables |
| GHOST-04 | Each ghost edge has a label indicating the suggested relationship | EdgeLabelRenderer with label positioned at edge midpoint; same pattern as CustomEdge label rendering |
| GHOST-05 | Hovering over ghost edge label shows tooltip with AI rationale | Title attribute or custom tooltip div on label hover; rationale stored in edge `data.rationale` |
| GHOST-06 | Ghost edge has accept/reject buttons -- accept converts to permanent edge, reject deletes it | Hover-to-reveal buttons on EdgeLabelRenderer; accept converts type from `ghost` to `custom` with label preserved; reject removes edge from state |
| SPLIT-01 | User can right-click a node and select "Provoke -> [Current Persona]" from context menu | New `ContextMenu` component; `onContextMenu` handler on ReactFlow; portal-rendered menu at cursor position |
| SPLIT-02 | System reads target node and its direct ancestors, generates a provocation question | Existing `extractSubgraph` extracts 1-hop neighbors; new `/ai/provoke` endpoint; new provocation prompt builder |
| SPLIT-03 | System creates a new edge with the question as label, pointing to a newly created empty node | Same skeleton-to-real pattern as `useAdvisorAI`; new edge + thought node created in `setNodes`/`setEdges` |
| SPLIT-04 | Empty node shows glowing placeholder text "Type your answer here..." forcing user to think and type | Provocation nodes are thought nodes with `data.isProvocation: true` and `data.placeholder`; glowing amber border via conditional CSS; reverts to normal on edit |
</phase_requirements>

## Standard Stack

### Core (already installed)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @xyflow/react | v12 | Canvas, edges, nodes, EdgeLabelRenderer | Already used; provides `edgeTypes`, `EdgeLabelRenderer`, `useReactFlow` |
| lucide-react | latest | Icons for toolbar button, context menu, accept/reject | Already used throughout UI |
| Tailwind CSS | v3 | Styling for ghost edges, context menu, overlays | Already used; CSS custom properties for theme |

### Supporting (already installed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| eventsource-parser | latest | SSE parsing on server | Already used in `ai.ts` route |
| prisma | latest | Database access for advisors | Already used for advisor lookup |

### No New Dependencies Needed
All Phase 3 features can be built with existing libraries. No new packages required.

## Architecture Patterns

### Recommended File Structure
```
src/
  components/board/
    GhostEdge.tsx          # New edge type for ghost edges
    ContextMenu.tsx         # New reusable context menu component
    ScanOverlay.tsx         # New full-canvas overlay during scan
    ThinkingBoard.tsx       # Extended with onContextMenu, scan state, ghost edge management
    BoardToolbar.tsx        # Extended with "Scan Graph" button
  hooks/
    useGhostScan.ts         # New hook for scan AI flow (parallel to useAdvisorAI)
    useProvocation.ts       # New hook for provocation AI flow
  lib/
    api.ts                  # Extended with streamScan() and streamProvoke()
    subgraph.ts             # May need extractAncestors() for provocation context
server/src/
  routes/ai.ts              # Extended with POST /scan and POST /provoke endpoints
  lib/prompts.ts            # Extended with buildScanPrompt() and buildProvocationPrompt()
```

### Pattern 1: Ghost Edge as Separate Edge Type
**What:** Register `ghost` as a new edge type in `edgeTypes` alongside `custom`, rather than adding ghost logic to `CustomEdge`.
**When to use:** Always for ghost edges.
**Why:** Ghost edges are fundamentally different -- they are static (no bending, no label dragging, no properties panel), have unique accept/reject UI, and have a completely different visual style. Mixing this into CustomEdge would create excessive conditional complexity.

```typescript
// In ThinkingBoard.tsx
const edgeTypes: EdgeTypes = {
  custom: CustomEdge,
  ghost: GhostEdge,  // NEW
};
```

### Pattern 2: Scan AI Hook (parallel to useAdvisorAI)
**What:** A `useGhostScan` hook that manages the scan lifecycle: trigger scan, show overlay, receive results, create ghost edges, hide overlay.
**When to use:** When "Scan Graph" is clicked.

```typescript
// useGhostScan pattern
function useGhostScan({ setEdges, getNodes, getEdges, showToast }) {
  const [isScanning, setIsScanning] = useState(false);

  const triggerScan = useCallback(() => {
    setIsScanning(true);
    // 1. Clear existing unresolved ghost edges
    setEdges(eds => eds.filter(e => e.type !== 'ghost'));
    // 2. Serialize full canvas
    const allNodes = getNodes();
    const allEdges = getEdges();
    const graph = prepareFullCanvasForAPI(allNodes, allEdges);
    // 3. Call /ai/scan endpoint
    // 4. Parse JSON response into ghost edge objects
    // 5. Add ghost edges to state
    // 6. setIsScanning(false)
  }, []);

  return { isScanning, triggerScan };
}
```

### Pattern 3: Context Menu as Portal
**What:** Render context menu as a positioned `div` outside the ReactFlow container, using `position: fixed` at cursor coordinates.
**When to use:** For right-click "Provoke" and future context menu items.

```typescript
// ContextMenu component
interface ContextMenuProps {
  x: number;
  y: number;
  items: { label: string; icon?: React.ElementType; onClick: () => void; disabled?: boolean }[];
  onClose: () => void;
}
```

The menu is triggered by `onContextMenu` on the ReactFlow node wrapper, or via `onNodeContextMenu` prop on ReactFlow (which provides node info directly).

**Critical:** ReactFlow v12 supports `onNodeContextMenu` callback which provides `(event, node)` -- use this rather than individual node-level handlers.

### Pattern 4: Provocation as Thought Node with Flags
**What:** Provocation answer nodes are regular thought nodes with extra `data` flags (`isProvocation`, `placeholder`, `provocationQuestion`), not a new node type.
**When to use:** For provocation answer nodes.
**Why:** Context decided "no new node types needed" -- provocation nodes are thought nodes with distinct initial styling that reverts to normal once the user types.

```typescript
// Provocation thought node data
{
  id: crypto.randomUUID(),
  type: 'thought',
  position: calculateProvocationPosition(targetNode),
  data: {
    label: '',  // Empty until user types
    isProvocation: true,  // Triggers glowing amber border
    placeholder: 'Type your answer here...',
    provocationQuestion: 'What if...?',  // For reference
  }
}
```

### Pattern 5: Non-streaming JSON Response for Scan
**What:** The scan endpoint should return a complete JSON response (not SSE streaming) since the output is structured data, not text to progressively display.
**When to use:** For `/ai/scan` endpoint.
**Why:** Ghost edges need source/target node IDs, labels, and rationales as structured data. Progressive streaming of partial JSON is fragile. The overlay blocks interaction anyway, so progressive display adds no UX value.

```typescript
// Backend /ai/scan response format
{
  suggestions: [
    { source: "node-id-1", target: "node-id-2", label: "[Contradicts?]", rationale: "These nodes express opposing views on..." },
    { source: "node-id-3", target: "node-id-4", label: "[Missing Dependency?]", rationale: "Node 3 assumes..." }
  ]
}
```

**Note:** The provocation endpoint (`/ai/provoke`) SHOULD use SSE streaming since it returns question text that fills into a skeleton node progressively (consistent with Phase 2 pattern).

### Anti-Patterns to Avoid
- **Adding ghost logic to CustomEdge:** Would bloat an already complex component with conditional branches for static behavior, accept/reject UI, and pulsating animation.
- **Creating a new node type for provocation answer:** Unnecessary complexity; a thought node with data flags achieves the same result with less code.
- **Streaming the scan response:** JSON parsing of partial streams is fragile; scan results are small structured data, not progressive text.
- **Persisting ghost edges to database:** Ghost edges are ephemeral session-only suggestions. They should NOT be included in autosave serialization.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Edge rendering path computation | Custom SVG path math for ghost edges | Reuse `buildBendableBezier` / `buildCustomStepPath` from CustomEdge (import shared functions) | Already handles both themes, handle positions, and path variants |
| Context menu positioning | Manual viewport/scroll offset calculations | `position: fixed` with `clientX`/`clientY` from the mouse event | Browser handles scroll/viewport offsets; `fixed` positioning is reliable |
| SSE streaming for provocation | New streaming infrastructure | Extend existing `streamAsk` pattern with `streamProvoke` function in `api.ts` | Established pattern with error handling, AbortController, auth headers |
| Graph serialization for scan | New serializer | Existing `serializeGraphToString` from `graphSerializer.ts` | Already strips spatial data and structures graph for LLM consumption |

## Common Pitfalls

### Pitfall 1: Ghost Edges Persisted to Database
**What goes wrong:** Ghost edges get serialized into session autosave, corrupting saved state with ephemeral suggestions.
**Why it happens:** `canvasSerializer.ts` serializes ALL edges without filtering by type.
**How to avoid:** Filter out `type: 'ghost'` edges in `serializeEdges` or in the `onCanvasChange` callback before autosave. The simplest approach: filter in `ThinkingBoard`'s `useEffect` that calls `onCanvasChange`.
**Warning signs:** Reloading a session shows ghost edges that should have been ephemeral.

### Pitfall 2: Accept Transition Race Condition
**What goes wrong:** User clicks accept, edge type changes from `ghost` to `custom`, but React re-renders kill the animation before it completes.
**Why it happens:** Changing edge type from `ghost` to `custom` unmounts `GhostEdge` and mounts `CustomEdge`, destroying any in-flight CSS transition.
**How to avoid:** Use a two-phase approach: (1) set `data.isAccepting = true` on the ghost edge to trigger the solidify animation, (2) after animation completes (~500ms `setTimeout`), swap the edge type to `custom`.
**Warning signs:** Accept click causes an abrupt visual jump instead of smooth transition.

### Pitfall 3: Context Menu Not Dismissing Properly
**What goes wrong:** Context menu stays open when user clicks elsewhere on canvas, or interferes with React Flow's panning/selection.
**Why it happens:** Missing click-away handler, or event propagation conflicts with React Flow.
**How to avoid:** Add both `mousedown` (global document listener) and `Escape` key listener to dismiss menu. Use `e.preventDefault()` on `contextmenu` event to prevent browser native menu. Add `onPaneClick` handler to dismiss.
**Warning signs:** Multiple context menus stack, or menu persists after clicking canvas.

### Pitfall 4: ThoughtNode Handle ID Mismatch for Ghost Edges
**What goes wrong:** Ghost edges fail to render because they reference handles with wrong IDs.
**Why it happens:** ThoughtNode uses handle IDs `top`, `right`, `bottom`, `left` (type=source only, no target handles). QuestionNode uses `s-top`, `t-top`, etc. Ghost edges connecting two thought nodes need to specify the correct handle IDs.
**How to avoid:** When creating ghost edges programmatically, don't specify `sourceHandle`/`targetHandle` -- let React Flow's `ConnectionMode.Loose` handle connection resolution automatically.
**Warning signs:** Ghost edges render but with incorrect handle attachment points.

### Pitfall 5: Full Canvas Serialization Includes Ghost/AI Nodes
**What goes wrong:** Scan sends ghost edges, advisor nodes, and question nodes to the AI, polluting the topology analysis.
**Why it happens:** Using `getNodes()`/`getEdges()` directly without filtering.
**How to avoid:** Filter out ghost edges, advisor nodes, and question nodes before serializing for the scan API. Only send user-created thought nodes, group nodes, and real edges.
**Warning signs:** AI suggests ghost edges to/from advisor or question nodes.

### Pitfall 6: Provocation Count Not Tracked
**What goes wrong:** User can trigger unlimited provocations per node, ignoring the max-3 limit.
**Why it happens:** No tracking of active provocations per source node.
**How to avoid:** Count edges of type/data pattern indicating provocation from a given source node. Store `data.isProvocationEdge: true` on provocation edges for easy filtering.
**Warning signs:** Nodes with 10+ provocation branches cluttering the canvas.

### Pitfall 7: Re-scan Deletes Accepted Edges
**What goes wrong:** User accepts a ghost edge (converting to permanent), then rescans, and the accepted edge disappears.
**Why it happens:** Re-scan code clears ALL ghost-related edges instead of only type `ghost`.
**How to avoid:** Re-scan should only filter edges where `type === 'ghost'`. Accepted edges have `type === 'custom'` so they survive. This is the correct behavior if the accept action properly changes the edge type.
**Warning signs:** Previously accepted connections vanish on rescan.

## Code Examples

### Ghost Edge Component (GhostEdge.tsx)
```typescript
// New edge type -- simplified compared to CustomEdge (no bending, no label drag)
import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath } from '@xyflow/react';
import { Check, X } from 'lucide-react';

export interface GhostEdgeData {
  label: string;
  rationale: string;
  isAccepting?: boolean;
  isRejecting?: boolean;
}

const GHOST_AMBER = '#f59e0b'; // amber-500

export function GhostEdge({
  id, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition, data, style,
}: EdgeProps) {
  const edgeData = (data as GhostEdgeData) || {};
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  });

  return (
    <>
      <BaseEdge
        path={edgePath}
        style={{
          ...style,
          stroke: GHOST_AMBER,
          strokeWidth: 2,
          strokeDasharray: '8 4',
          strokeOpacity: 0.8,
          animation: 'ghost-pulse 2s ease-in-out infinite',
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan group"
        >
          <div className="flex items-center gap-1">
            <div
              className="bg-amber-50 border border-amber-300 px-2 py-1 rounded text-xs font-medium text-amber-800 shadow-sm"
              title={edgeData.rationale}
            >
              {edgeData.label}
            </div>
            {/* Accept/Reject buttons -- hover to reveal */}
            <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button className="w-5 h-5 bg-green-500 text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                <Check className="w-3 h-3" />
              </button>
              <button className="w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform">
                <X className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
```

### Ghost Pulse Animation CSS
```css
@keyframes ghost-pulse {
  0%, 100% { stroke-opacity: 0.4; }
  50% { stroke-opacity: 0.9; }
}
```

### Scan Endpoint Response Parsing Prompt
```typescript
// server/src/lib/prompts.ts -- buildScanMessages
export function buildScanMessages(graphContext: string): ChatMessage[] {
  return [
    { role: 'system', content: SOCRATIC_SYSTEM_PROMPT },
    {
      role: 'system',
      content: `You are analyzing a thinking canvas for MISSING connections between ideas.
Examine the graph topology and content. Identify 1-3 pairs of nodes that SHOULD be connected
but currently aren't. Focus on: contradictions, hidden dependencies, cause-effect relationships,
or complementary ideas that the user hasn't linked yet.

Respond with ONLY valid JSON (no markdown, no explanation):
[
  { "source": "<node-id>", "target": "<node-id>", "label": "[Relationship?]", "rationale": "Brief explanation why these should be connected" }
]

Use bracket notation in labels like [Contradicts?], [Depends on?], [Missing Link?], [Complements?].
Return an empty array [] if no meaningful missing connections exist.`
    },
    { role: 'user', content: graphContext },
  ];
}
```

### Context Menu Integration with ReactFlow
```typescript
// In ThinkingBoard.tsx
// ReactFlow v12 provides onNodeContextMenu
<ReactFlow
  onNodeContextMenu={(event, node) => {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
  }}
  onPaneClick={() => setContextMenu(null)}
/>
```

### Provocation Node Placement
```typescript
// Place provocation node to the right and slightly below the target node
function calculateProvocationPosition(
  targetNode: Node,
  existingProvocations: number
): { x: number; y: number } {
  const OFFSET_X = 300;
  const OFFSET_Y = 80 * existingProvocations; // Stack vertically for multiple
  return {
    x: targetNode.position.x + OFFSET_X,
    y: targetNode.position.y + OFFSET_Y,
  };
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single edge type with conditionals | Multiple edge types in `edgeTypes` | @xyflow/react v12 | Cleaner separation of edge behavior |
| Custom context menu libraries | Native React + position:fixed | Current best practice | No extra dependency, lighter bundle |
| Streaming JSON responses | Non-streaming for structured data, streaming for text | Common pattern | Reliability for structured responses |

**Key considerations:**
- React Flow v12 `onNodeContextMenu` provides `(event, node)` directly -- no need to find the node from event target
- `getBezierPath` from @xyflow/react can be used for ghost edges (simpler than CustomEdge's custom bezier) since ghost edges don't need bending
- `EdgeLabelRenderer` is the standard React Flow pattern for interactive edge overlays

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | None configured (per CLAUDE.md) |
| Config file | none -- see Wave 0 |
| Quick run command | `npm run build` (type check + compile) |
| Full suite command | `npm run build && npm run lint` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| GHOST-01 | Scan Graph button triggers AI scan | manual-only | Manual: click "Scan Graph" in toolbar | N/A |
| GHOST-02 | 1-3 ghost edges generated from AI response | manual-only | Manual: verify ghost edges appear after scan | N/A |
| GHOST-03 | Ghost edges render as pulsating amber dashed lines | manual-only | Manual: visual inspection of edge style | N/A |
| GHOST-04 | Ghost edge has relationship label | manual-only | Manual: verify label text on ghost edge | N/A |
| GHOST-05 | Hover shows tooltip with AI rationale | manual-only | Manual: hover over ghost edge label | N/A |
| GHOST-06 | Accept converts to permanent, reject deletes | manual-only | Manual: click accept/reject buttons | N/A |
| SPLIT-01 | Right-click shows "Provoke" context menu | manual-only | Manual: right-click node, verify menu | N/A |
| SPLIT-02 | Provocation reads target + ancestors | manual-only | Manual: verify provocation is contextual | N/A |
| SPLIT-03 | New edge + empty node created with question label | manual-only | Manual: verify edge and node creation | N/A |
| SPLIT-04 | Empty node has glowing placeholder | manual-only | Manual: verify amber glow and placeholder text | N/A |

### Sampling Rate
- **Per task commit:** `npm run build` (type-check verifies no compilation errors)
- **Per wave merge:** `npm run build && npm run lint`
- **Phase gate:** Full build green + manual verification of all 10 requirements

### Wave 0 Gaps
None -- no test framework configured per CLAUDE.md. All validation is via `npm run build` (TypeScript compilation) and manual testing. This is consistent with Phases 1 and 2.

## Open Questions

1. **Scan endpoint: streaming vs non-streaming**
   - What we know: Scan returns structured JSON (source/target IDs, labels, rationales). The overlay blocks interaction during scan.
   - Recommendation: Use non-streaming POST that returns complete JSON. Simpler parsing, no partial JSON issues. The overlay provides loading feedback. If scan takes >5s, show a spinner in the overlay.

2. **Ghost edge persistence across re-renders**
   - What we know: Ghost edges are ephemeral and should not be saved. But React Flow state updates (adding/removing nodes) will trigger `onCanvasChange` which autosaves.
   - Recommendation: Filter ghost edges out in the autosave pipeline. Either in `serializeEdges` or in the `useEffect` that triggers `onCanvasChange`.

3. **Provocation edge vs ghost edge visual distinction**
   - What we know: Both involve amber coloring. Ghost edges are pulsating dashed. Provocation edges connect to answer nodes.
   - Recommendation: Provocation edges should be regular `custom` type edges with a distinctive data flag (e.g., `data.isProvocation: true`) and amber-tinted label styling. They are NOT ghost edges -- they are permanent edges from the moment they're created.

## Sources

### Primary (HIGH confidence)
- Codebase analysis: `CustomEdge.tsx`, `ThinkingBoard.tsx`, `useAdvisorAI.ts`, `api.ts`, `subgraph.ts`, `prompts.ts`, `ai.ts` -- direct code reading
- @xyflow/react v12 API: `EdgeTypes`, `EdgeLabelRenderer`, `onNodeContextMenu`, `getBezierPath` -- from installed package

### Secondary (MEDIUM confidence)
- React Flow documentation for `onNodeContextMenu` callback signature -- verified in v12 types

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all existing libraries, no new dependencies
- Architecture: HIGH - patterns directly mirror established Phase 2 patterns (useAdvisorAI, streaming, skeleton nodes)
- Pitfalls: HIGH - identified from direct codebase analysis (handle IDs, serialization, race conditions)

**Research date:** 2026-03-14
**Valid until:** 2026-04-14 (stable stack, no fast-moving dependencies)
