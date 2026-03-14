# Phase 3: Ghost Edges and Split-Path Provocation - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Two AI canvas interactions completing the full Socratic AI suite: (1) "Scan Graph" triggers full-canvas AI analysis that suggests missing semantic connections as pulsating ghost edges with accept/reject actions, and (2) right-click "Provoke" on any node generates a contextual provocation question forcing deeper thinking. Ghost edge marketplace, batch operations, and auto-scanning are out of scope.

</domain>

<decisions>
## Implementation Decisions

### Ghost Edge Lifecycle
- Re-scan behavior: **clear only unresolved** ghost edges — accepted edges (now permanent) stay, pending ghost edges are replaced with new scan results
- Scan scope: **full canvas** sent to AI — all nodes and edges for complete topology context; AI decides which unconnected pairs have missing relationships
- Loading state: **full canvas overlay** — semi-transparent overlay with "Scanning for connections..." text, blocks interaction during scan
- Ghost edges are **static** — no bending, no label dragging, no properties panel; they're suggestions, not real edges yet

### Ghost Edge Accept/Reject
- When accepted: converts to a **normal CustomEdge with the AI-suggested label preserved** (e.g., "[Contradicts?]") — user can edit label afterward
- Accept/reject buttons: **hover to reveal** — small checkmark/X buttons appear on hover, consistent with node delete button pattern
- Tooltip trigger: **Claude's discretion** — whichever feels most natural alongside the hover-to-reveal buttons
- Visual feedback: **animated transition** — accept morphs ghost edge into solid edge (amber → normal color, dashed → solid, brief glow); reject fades out and disappears

### Context Menu
- **Future-proof generic component** — build a reusable context menu, but Phase 3 only shows "Provoke → [Current Persona]"
- Persona selection: **uses currently active persona** from toolbar dropdown — no submenu picker
- Available on: **all node types** — thought nodes, group nodes, advisor nodes, question nodes
- Position: **at cursor** — appears at right-click position like native OS menus, dismisses on click-away or Esc
- Max 3 active provocations per node — button disabled until user resolves some

### Provocation Node Style
- Empty answer node has **distinct style** — glowing amber border matching ghost edge theme, with placeholder "Type your answer here..."; reverts to normal thought style once user types
- Question text lives in **both edge label AND node placeholder** — question persists on edge even after user types their answer in the node
- Loading state: **skeleton node + edge** — immediately create edge + empty node with shimmer skeleton (consistent with Phase 2 QuestionNode pattern), question text fills in when AI responds

### Claude's Discretion
- Tooltip trigger mechanism for ghost edge rationale
- Ghost edge pulsating animation implementation details
- Exact amber color values for both neuron and clean themes
- Context menu component styling and animation
- Provocation node placement position relative to target node
- Edge styling for provocation edges (distinct from ghost edges and advisor edges)

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `CustomEdge` (src/components/board/CustomEdge.tsx): Full edge rendering with dual-theme support — extend with ghost edge variant using different stroke style (dashed, amber, pulsating)
- `useAdvisorAI` (src/hooks/useAdvisorAI.ts): AI trigger + SSE streaming + skeleton→real content pattern — reuse for both scan and provocation AI calls
- `streamAsk` (src/lib/api.ts): SSE client with AbortController — extend with `streamScan()` and `streamProvoke()` endpoints
- `extractSubgraph` / `prepareSubgraphForAPI` (src/lib/subgraph.ts): Subgraph extraction for provocation context (target node + ancestors)
- `Toast` + `useToast` (src/components/board/Toast.tsx): Error notifications — reuse for scan/provocation failures
- `EdgePanel` (src/components/board/EdgePanel.tsx): Properties panel pattern — reference for ghost edge interaction panel if needed

### Established Patterns
- Node types registered in `ThinkingBoard.tsx` `nodeTypes` object — no new node types needed (provocation nodes are thought nodes with distinct initial style)
- `onConnect` callback for edge creation triggers — reference for scan/provocation edge insertion
- Skeleton → real content with shimmer animation (Phase 2) — reuse for provocation loading
- `crypto.randomUUID()` for IDs, `screenToFlowPosition` for placement
- `setNodes` / `setEdges` functional updates for immutable state changes

### Integration Points
- New backend endpoints: `POST /ai/scan` (full canvas analysis) and `POST /ai/provoke` (single node provocation)
- New prompt builders in `server/src/lib/prompts.ts`: ghost edge detection prompt and provocation prompt (both wrapped by existing Socratic system prompt)
- `BoardToolbar` — add "Scan Graph" button (new icon, e.g., SparklesIcon or SearchIcon)
- `ThinkingBoard` — add `onContextMenu` handler for right-click menu, ghost edge state management
- `CustomEdge` — add ghost edge rendering variant (or new edge type `ghost` in `edgeTypes`)
- Canvas serializer may need to handle ghost edge persistence (or ghost edges are ephemeral/session-only)

</code_context>

<specifics>
## Specific Ideas

- Ghost edge accept animation should feel satisfying — the edge "solidifies" from amber to normal, like a suggestion becoming real
- Context menu should feel native and light — not a heavy modal, just a small floating menu at cursor
- Provocation flow mirrors Phase 2 advisor flow: action → skeleton → stream → reveal — consistent AI interaction UX across the app
- The "both edge + node" decision for provocation question text means the user always sees what they were asked, even after answering

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 03-ghost-edges-and-split-path-provocation*
*Context gathered: 2026-03-14*
