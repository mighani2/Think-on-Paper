---
phase: 03-ghost-edges-and-split-path-provocation
verified: 2026-03-14T22:00:00Z
status: human_needed
score: 5/5 must-haves verified
human_verification:
  - test: "Scan Graph button triggers overlay and ghost edges appear"
    expected: "Clicking Scan Graph shows 'Scanning for connections...' overlay, then 1-3 amber pulsating dashed edges appear between unconnected nodes"
    why_human: "End-to-end AI call to OpenRouter cannot be verified statically — requires live backend, authenticated user, and real LLM response"
  - test: "Ghost edge tooltip shows AI rationale on hover"
    expected: "Hovering over the amber label pill on a ghost edge shows native browser tooltip with AI-generated rationale text"
    why_human: "Tooltip rendering (title attribute) and hover interaction require visual browser verification"
  - test: "Accept ghost edge — solidify animation and permanent conversion"
    expected: "Clicking the green checkmark triggers amber-to-solid color animation (500ms) then the edge becomes a permanent custom edge with label preserved"
    why_human: "CSS animation timing and visual transition cannot be verified statically"
  - test: "Reject ghost edge — fade-out animation and removal"
    expected: "Clicking the red X triggers fade-to-transparent animation (400ms) then the edge disappears entirely"
    why_human: "CSS animation and state removal require live canvas interaction"
  - test: "Right-click provocation flow — question fills in via SSE"
    expected: "Right-clicking a node shows 'Provoke -> [advisor name]' menu; clicking creates skeleton edge+node immediately; question text progressively fills edge label and node content via SSE streaming"
    why_human: "SSE streaming behavior and real-time text accumulation require live browser verification with running backend"
  - test: "Provocation node amber glow and placeholder disappear on user input"
    expected: "Empty provocation node shows amber border glow and 'Type your answer here...' placeholder; typing removes glow and reverts to normal thought node appearance"
    why_human: "Dynamic CSS class removal on user input requires interactive browser testing"
  - test: "Max 3 provocations per node enforcement"
    expected: "After 3 provocations from same node, 'Provoke' menu item is greyed out and disabled"
    why_human: "Provocation count state depends on runtime edge data accumulation"
  - test: "Ghost edges not persisted after page reload"
    expected: "Accepting an edge survives page reload; unresolved ghost edges do not appear after reload"
    why_human: "Persistence behavior requires reloading the page and checking autosave behavior in live session"
---

# Phase 3: Ghost Edges and Split-Path Provocation — Verification Report

**Phase Goal:** Users can scan the full canvas for missing semantic connections and right-click any stuck node for a provocative question — completing the full suite of Socratic AI interactions
**Verified:** 2026-03-14
**Status:** human_needed — all automated checks pass, 8 items need live browser verification
**Re-verification:** No — initial verification

---

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | User clicks "Scan Graph" in toolbar and 1-3 ghost edges appear as pulsating dashed amber lines | VERIFIED (automated) | `BoardToolbar.tsx` has Sparkles button wired to `onScan`; `useGhostScan.triggerScan` filters ghost type, calls `streamScan`, creates `type: 'ghost'` edges; `GhostEdge.tsx` renders amber pulsating dashed bezier |
| 2 | Each ghost edge displays a relationship label and hovering shows AI rationale tooltip | VERIFIED (automated) | `GhostEdge.tsx:95` renders label pill with `title={rationale}` for native tooltip; `EdgeLabelRenderer` positions label at bezier midpoint |
| 3 | User can accept (convert to permanent) or reject (delete) ghost edges via buttons | VERIFIED (automated) | `GhostEdge.tsx` renders accept/reject buttons with `opacity-0 group-hover:opacity-100`; `useGhostScan.handleAccept` does two-phase transition (500ms animation → type swap to `custom`); `handleReject` does 400ms fade then filters edge |
| 4 | User can right-click any node to get "Provoke" context menu and creates edge+node with question | VERIFIED (automated) | `ThinkingBoard.tsx:751` has `onNodeContextMenu` handler; `ContextMenu` renders with Zap icon item; `useProvocation.triggerProvoke` creates skeleton node (`type: 'thought', isProvocation: true`) and `custom` edge immediately, then streams via `streamProvoke` |
| 5 | Provocation reads target node and ancestors, producing contextually relevant question | VERIFIED (automated) | `useProvocation.ts:91-96` calls `extractAncestors(nodeId, getNodes(), getEdges())` then `prepareSubgraphForAPI` before calling `streamProvoke`; `buildProvocationMessages` in `prompts.ts:110-119` sends 4-message chain with persona + provocation instruction + node context |

**Score:** 5/5 truths structurally verified (automated). End-to-end AI behavior needs live verification.

---

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `server/src/lib/prompts.ts` | `buildScanMessages` and `buildProvocationMessages` exports | VERIFIED | Both functions exported; `buildScanMessages` returns 3-message array; `buildProvocationMessages` returns 4-message array with persona wrapping |
| `server/src/routes/ai.ts` | `POST /scan` (JSON) and `POST /provoke` (SSE) endpoints | VERIFIED | Both routes present: `/scan` collects full streaming response, strips markdown fences, parses JSON, returns `{ suggestions }`; `/provoke` mirrors `/ask` SSE pattern exactly |
| `src/lib/api.ts` | `streamScan`, `streamProvoke`, `ScanSuggestion` exports | VERIFIED | All three exported; `streamScan` POSTs to `/api/ai/scan` with JWT auth, calls `onSuccess(data.suggestions)`; `streamProvoke` is identical SSE pattern to `streamAsk` |
| `src/lib/subgraph.ts` | `extractAncestors` and `prepareFullCanvasForAPI` exports | VERIFIED | `extractAncestors` uses BFS traversal inbound edges, max 3 depth, excludes advisor/question; `prepareFullCanvasForAPI` filters advisor/question nodes and ghost edges |
| `src/components/board/GhostEdge.tsx` | Ghost edge component with accept/reject UI | VERIFIED | 129 lines; exports `GhostEdge` and `GhostEdgeData`; uses `getBezierPath`, `BaseEdge`, `EdgeLabelRenderer`; amber styling via CSS vars; `opacity-0 group-hover:opacity-100` accept/reject buttons |
| `src/components/board/ContextMenu.tsx` | Reusable context menu with dismiss handling | VERIFIED | 74 lines; exports `ContextMenu` and `ContextMenuProps`; `mousedown` + `keydown` (Escape) dismiss; fixed positioning with CSS custom properties |
| `src/components/board/ScanOverlay.tsx` | Full canvas blocking overlay during scan | VERIFIED | 21 lines; exports `ScanOverlay`; `fixed inset-0 z-40` with `bg-black/30`; Sparkles icon with animated text |
| `src/index.css` | Ghost pulse keyframe, amber CSS vars, provocation glow | VERIFIED | `@keyframes ghost-pulse`, `ghost-accept`, `ghost-reject` present; `.ghost-accepting`, `.ghost-rejecting`, `.provocation-glow` classes defined; `--ghost-amber`, `--ghost-amber-light`, `--ghost-amber-border`, `--context-menu-bg` vars in both light and dark `:root` |
| `src/hooks/useGhostScan.ts` | Scan lifecycle hook | VERIFIED | 128 lines; exports `useGhostScan`; `triggerScan` clears ghost edges, calls `streamScan`, validates node IDs exist before creating ghost edges; `handleAccept` two-phase transition; `handleReject` fade-and-remove |
| `src/hooks/useProvocation.ts` | Provocation lifecycle hook | VERIFIED | 147 lines; exports `useProvocation`; `getProvocationCount` counts `isProvocationEdge` edges per source node; max-3 guard; skeleton creation → ancestor extraction → `streamProvoke` → edge label + node content update |
| `src/components/board/ThinkingBoard.tsx` | Integration: ghost edge type, context menu, scan button, autosave filter | VERIFIED | `edgeTypes` includes `ghost: GhostEdge`; `onNodeContextMenu` handler sets context menu state; `ScanOverlay` rendered; ghost edges filtered from autosave (`edges.filter(e => e.type !== 'ghost')`) |
| `src/components/board/BoardToolbar.tsx` | Scan Graph button | VERIFIED | `onScan` and `isScanning` props; Sparkles icon button, disabled during scan, pulses while scanning |
| `src/components/board/ThoughtNode.tsx` | Provocation node amber glow and placeholder | VERIFIED | `isProvocation` check on line 108; `provocation-glow` class applied when `isProvocation && !label`; `data.placeholder` used as input placeholder; `provocationQuestion` displayed when present |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `src/lib/api.ts` | `/api/ai/scan` | `fetch POST with JWT auth` | WIRED | `streamScan` fetches `${API_BASE}/ai/scan` with `Authorization: Bearer ${token}` header |
| `src/lib/api.ts` | `/api/ai/provoke` | `fetch POST with SSE streaming` | WIRED | `streamProvoke` fetches `${API_BASE}/ai/provoke` with identical SSE read loop to `streamAsk` |
| `server/src/routes/ai.ts` | `server/src/lib/prompts.ts` | `buildScanMessages` and `buildProvocationMessages` imports | WIRED | Line 7: `import { buildSocraticMessages, buildScanMessages, buildProvocationMessages } from '../lib/prompts.js'` |
| `src/hooks/useGhostScan.ts` | `src/lib/api.ts` | `streamScan` import | WIRED | Line 4: `import { streamScan, ScanSuggestion } from '../lib/api'` |
| `src/hooks/useProvocation.ts` | `src/lib/api.ts` | `streamProvoke` import | WIRED | Line 4: `import { streamProvoke } from '../lib/api'` |
| `src/components/board/ThinkingBoard.tsx` | `src/components/board/GhostEdge.tsx` | `edgeTypes` registration | WIRED | Line 32: `import { GhostEdge } from './GhostEdge'`; Line 90: `ghost: GhostEdge` in `edgeTypes` |
| `src/components/board/ThinkingBoard.tsx` | `src/components/board/ContextMenu.tsx` | `onNodeContextMenu` handler | WIRED | Lines 751-754: `onNodeContextMenu` sets context menu state; Lines 808-825: `ContextMenu` rendered conditionally |
| `src/components/board/ThinkingBoard.tsx` | autosave filter | ghost edge exclusion | WIRED | Line 685: `edges: serializeEdges(edges.filter((e) => e.type !== 'ghost'))` |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|---------|
| GHOST-01 | 03-01, 03-03 | Scan Graph button triggers full-canvas AI analysis | SATISFIED | `BoardToolbar` has Sparkles button wired to `triggerScan`; `useGhostScan` calls `prepareFullCanvasForAPI` then `streamScan` |
| GHOST-02 | 03-01, 03-03 | System generates 1-3 ghost edges | SATISFIED | `buildScanMessages` instructs AI to return 1-3 suggestions; `POST /scan` parses JSON and returns `{ suggestions }`; `useGhostScan` creates ghost edges for each valid suggestion |
| GHOST-03 | 03-02, 03-03 | Ghost edges render as pulsating dashed amber lines | SATISFIED | `GhostEdge.tsx` uses `strokeDasharray: '8 4'`, `animation: ghost-pulse 2s ease-in-out infinite'`, `stroke: 'var(--ghost-amber)'` |
| GHOST-04 | 03-02, 03-03 | Each ghost edge has relationship label | SATISFIED | `GhostEdge.tsx` renders label pill using `data.label` via `EdgeLabelRenderer`; scan prompt instructs AI to use bracket notation like `[Contradicts?]` |
| GHOST-05 | 03-02, 03-03 | Hover shows tooltip with AI rationale | SATISFIED | `GhostEdge.tsx:95`: label pill has `title={rationale}` for native browser tooltip |
| GHOST-06 | 03-02, 03-03 | Accept converts to permanent edge; reject deletes | SATISFIED | `handleAccept`: two-phase transition → `type: 'custom'` with label preserved, `direction: 'none'`; `handleReject`: fade animation → `filter(e => e.id !== edgeId)` |
| SPLIT-01 | 03-02, 03-03 | Right-click node shows "Provoke → [Persona]" context menu | SATISFIED | `ThinkingBoard.tsx:751` `onNodeContextMenu` handler; `ContextMenu` renders item with `label: \`Provoke → ${selectedAdvisor?.name}\`` and Zap icon |
| SPLIT-02 | 03-01, 03-03 | System reads target node and ancestors, generates question | SATISFIED | `useProvocation` calls `extractAncestors` (BFS 3-level inbound traversal); `buildProvocationMessages` sends node context to AI |
| SPLIT-03 | 03-03 | New edge with question as label points to empty node | SATISFIED | `useProvocation` creates edge immediately with `label: '...'`; `onChunk` updates edge label with accumulated SSE text; skeleton node created at `x+300, y+(80*count)` |
| SPLIT-04 | 03-02, 03-03 | Empty node shows glowing placeholder until user types | SATISFIED | `ThoughtNode.tsx:108`: `isProvocation && !label` applies `provocation-glow` CSS class; `data.placeholder` shown in textarea; glow removed when user types (label becomes non-empty) |

No orphaned requirements found. All 10 Phase 3 requirements claimed across plans and all 10 marked satisfied in `REQUIREMENTS.md`.

---

### Anti-Patterns Found

No anti-patterns detected across all Phase 3 implementation files.

Scan performed on: `useGhostScan.ts`, `useProvocation.ts`, `GhostEdge.tsx`, `ContextMenu.tsx`, `ScanOverlay.tsx`, `prompts.ts`, `ai.ts` (routes), `api.ts`, `subgraph.ts`, `ThinkingBoard.tsx` (relevant sections), `BoardToolbar.tsx`, `ThoughtNode.tsx` (relevant sections), `index.css`.

No TODO/FIXME/PLACEHOLDER comments, empty implementations, or stub handlers found.

---

### Human Verification Required

#### 1. Scan Graph — End-to-End AI Flow

**Test:** Open the app, create 4-5 thought nodes with related content, connect some but leave others unconnected, select an advisor from the toolbar, click the Sparkles (Scan Graph) button.
**Expected:** Overlay with "Scanning for connections..." appears, then 1-3 amber pulsating dashed edges appear between previously unconnected nodes.
**Why human:** Requires live backend + OpenRouter API key + authenticated session.

#### 2. Ghost Edge Tooltip

**Test:** Hover the cursor directly over the amber label pill on a ghost edge.
**Expected:** Browser native tooltip appears showing the AI's rationale text (why this connection was suggested).
**Why human:** HTML `title` attribute tooltip rendering requires browser interaction.

#### 3. Accept Ghost Edge — Visual Transition

**Test:** Hover a ghost edge, click the green checkmark button.
**Expected:** Edge briefly transitions from amber/dashed to the normal edge color/solid (500ms animation), then remains as a permanent edge. Edge label is preserved. Accepted edge survives a page reload.
**Why human:** CSS animation visual and persistence behavior require live testing.

#### 4. Reject Ghost Edge — Fade-Out

**Test:** Hover a ghost edge, click the red X button.
**Expected:** Edge fades to transparent over ~400ms then disappears entirely.
**Why human:** CSS animation timing and DOM removal require live testing.

#### 5. Provocation Flow — SSE Streaming

**Test:** Right-click any thought node with content; click "Provoke → [Advisor Name]"; observe.
**Expected:** Skeleton edge + empty node appear immediately to the right of the clicked node. Question text progressively fills the edge label and node content character-by-character via streaming. Edge label grows from "..." to a complete question.
**Why human:** SSE streaming behavior and real-time state accumulation require live backend.

#### 6. Provocation Node Amber Glow

**Test:** After provocation, observe the newly created empty node. Then type text into it.
**Expected:** Empty node has amber glowing border and "Type your answer here..." placeholder text. Once user starts typing, amber glow disappears and node reverts to normal ThoughtNode appearance.
**Why human:** Dynamic CSS class behavior on user input requires interactive browser testing.

#### 7. Max 3 Provocations Enforcement

**Test:** Right-click the same node and trigger provocation 3 times. Then right-click it again.
**Expected:** On the 4th right-click, the "Provoke" menu item appears greyed out and clicking it does nothing.
**Why human:** Provocation count state accumulates across interactions and requires live session state.

#### 8. Ghost Edge Persistence Exclusion

**Test:** Trigger a scan and get ghost edges. Without accepting them, reload the page.
**Expected:** Ghost edges are gone after reload. Previously accepted edges survive.
**Why human:** Autosave and session restore behavior requires reload to verify the filter works end-to-end.

---

### Build Verification

- Frontend build (`npm run build`): PASS — 1833 modules, 0 TypeScript errors
- Server build (`npm run build` in `server/`): PASS — clean `tsc` compilation
- All 8 commits from summaries verified present in git history

---

### Gaps Summary

No gaps found. All 5 observable truths are structurally verified:

- Backend endpoints exist, are substantive (not stubs), and are properly wired to prompt builders and auth middleware
- Frontend API client helpers match backend contracts with JWT auth
- Ghost edge component is fully implemented with accept/reject UX
- Context menu, scan overlay components are complete with proper dismiss handling
- Hooks implement full lifecycles: scan (trigger → ghost edges → accept/reject animations), provocation (skeleton → ancestors → SSE stream → max-3 guard)
- ThinkingBoard registers `ghost` edge type, wires context menu, scan button, autosave filter, and provocation node styling
- All 10 requirements (GHOST-01 through GHOST-06, SPLIT-01 through SPLIT-04) are satisfied per code evidence
- CSS animations and custom properties fully defined for both light and dark themes

The 8 human verification items cover the AI call quality, visual animations, and runtime persistence behavior that cannot be verified statically.

---

_Verified: 2026-03-14_
_Verifier: Claude (gsd-verifier)_
