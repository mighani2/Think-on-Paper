# Phase 2: Personas and Advisor Node - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can select an AI advisor persona, drag it onto the canvas, connect it to a thought, and receive probing question nodes — the first complete AI interaction loop visible on the canvas. Custom persona creation and community marketplace are out of scope (v2).

</domain>

<decisions>
## Implementation Decisions

### Persona Selector UX
- Toolbar dropdown button at the right end of the existing BoardToolbar
- Dropdown shows advisor name + emoji only (e.g., "🏗 Solution Architect") — no descriptions
- Click-to-select, then click-on-canvas to place — two-step placement flow
- After selection, toolbar button shows the selected advisor's emoji with a subtle colored highlight until placement or cancel (Esc / click elsewhere)
- Dropdown uses the existing ToolButton pattern and styling conventions from BoardToolbar

### Advisor Node Appearance
- Circular avatar shape — visually distinct from rectangular thought nodes and blob neuron nodes
- Emoji in center, persona name below the circle
- Purple/indigo accent color scheme: soft glow on neuron theme, border ring on clean theme
- Non-editable — no inline editing, no color picker, no notes panel
- Multiple AdvisorNodes of the same persona allowed (unlimited)
- Deletable same as thought nodes (hover delete button, Backspace/Delete key)
- When deleted, connected QuestionNodes stay on canvas as orphaned nodes

### Question Node Placement
- Fan layout radiating outward from the AdvisorNode: 1 question = right, 2-3 = spread at ~45° angles
- Connected to AdvisorNode via edges
- Dashed border + teal/cyan accent color to distinguish from user-created thoughts
- Appear with fade-in + slide animation, staggered (Q1 first, Q2 after 150ms, Q3 after 300ms)
- Read-only text, not editable or recolorable
- Deletable — user can remove unwanted questions
- User can draw edges FROM QuestionNodes to new thoughts (to "answer" the question)

### AI Trigger & Feedback
- Drawing an edge from AdvisorNode to a thought node automatically triggers the AI call (via onConnect detection)
- During streaming: AdvisorNode pulses/glows, skeleton QuestionNodes appear in final positions with shimmer animation
- On success: skeleton content replaced with real question text (fade-in + slide)
- On failure: toast notification ("AI unavailable, try again"), skeleton nodes removed, advisor→thought edge stays for retry
- Re-ask: a small refresh button appears on AdvisorNode when it has existing connections — clicking generates new questions alongside existing ones

### Claude's Discretion
- Exact purple/indigo hex values for both themes
- Skeleton shimmer animation implementation details
- Toast notification component choice (existing library or custom)
- Exact fan angle calculations and spacing for QuestionNode placement
- Edge styling between advisor and question nodes

</decisions>

<specifics>
## Specific Ideas

- Placement mode: cursor should visually change to indicate "click to place" after selecting from dropdown
- The two-step flow (select → place) mirrors familiar design tool patterns (Figma component insertion)
- QuestionNodes should feel like "prompts from the AI" — visually lighter/softer than user thoughts to reinforce that the AI asks, user answers

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `BoardToolbar` (src/components/board/BoardToolbar.tsx): ToolButton pattern, divider pattern — extend with dropdown button at right end
- `ThoughtNode` (src/components/board/ThoughtNode.tsx): Handle styles, theme-dependent rendering (neuron/clean), delete button pattern — template for AdvisorNode and QuestionNode
- `CustomEdge` (src/components/board/CustomEdge.tsx): Edge types with data properties, marker configuration — extend for advisor→thought and advisor→question edges
- `useBoardTheme` (src/hooks/useBoardTheme.ts): Theme context — AdvisorNode and QuestionNode must consume this for dual-theme rendering

### Established Patterns
- Node types registered in `ThinkingBoard.tsx` line 69-72 (`nodeTypes` object) — add `advisor` and `question` types here
- `onConnect` callback (line 187-208) fires on edge creation — intercept to detect advisor→thought connections and trigger AI call
- Node creation pattern: `crypto.randomUUID()` for IDs, `screenToFlowPosition` for placement coordinates
- `setNodes` functional updates used throughout for immutable state changes
- Groups prepended with `[newGroup, ...nds]` — advisor nodes can be appended normally

### Integration Points
- `GET /advisors` endpoint already returns public advisors (server/src/routes/ai.ts:13-23)
- `POST /ask` endpoint accepts `{ graph, advisorId, model }` and streams SSE (server/src/routes/ai.ts:27-129)
- `serializeNodes`/`serializeEdges` from `src/lib/canvasSerializer` — may need to handle new node types for persistence
- `useAutosave` hook — new AI nodes need to be included in autosave state
- `buildSocraticMessages` (server/src/lib/prompts.ts) — already wraps persona prompts with Socratic constraint

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-personas-and-advisor-node*
*Context gathered: 2026-03-14*
