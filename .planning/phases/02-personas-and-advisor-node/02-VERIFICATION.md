---
phase: 02-personas-and-advisor-node
verified: 2026-03-15T00:00:00Z
status: human_needed
score: 7/7 must-haves verified
re_verification: false
human_verification:
  - test: "Select advisor persona, place AdvisorNode on canvas, draw edge to thought, observe QuestionNodes appear"
    expected: "Advisor dropdown shows 4 personas with emoji+name; clicking canvas places circular purple/indigo AdvisorNode; drawing edge from AdvisorNode to thought triggers SSE, pulsing animation plays, 1-3 skeleton QuestionNodes appear in fan layout, fill with question text on stream completion"
    why_human: "End-to-end SSE streaming from live backend with OpenRouter cannot be verified programmatically — requires real API key and live server"
  - test: "Toggle between neuron and clean themes with AdvisorNode and QuestionNode on canvas"
    expected: "AdvisorNode renders with glow in neuron theme, ring-2 in clean theme; QuestionNode uses rounded-2xl in neuron, rounded-xl in clean; both adapt to dark mode"
    why_human: "Visual rendering requires browser inspection"
  - test: "Press Escape after selecting advisor from dropdown"
    expected: "Placement mode cancels; button loses colored ring highlight; cursor reverts from crosshair"
    why_human: "UI state feedback requires browser interaction"
  - test: "Double-click canvas while placement mode is active"
    expected: "No thought node is created — double-click is suppressed during placement mode"
    why_human: "Interaction behavior requires live browser testing"
  - test: "Backend returns error; observe toast notification"
    expected: "Red toast appears at bottom-center reading 'AI unavailable, try again'; auto-dismisses after 4 seconds; skeleton QuestionNodes are removed"
    why_human: "Error path requires triggering a backend failure (stop server or revoke API key)"
---

# Phase 2: Personas and Advisor Node Verification Report

**Phase Goal:** Users can select an AI advisor persona, drag it onto the canvas, connect it to a thought, and receive probing question nodes — the first complete AI interaction loop visible on the canvas

**Verified:** 2026-03-15T00:00:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | AdvisorNode renders as circular avatar with emoji and name, themed for both neuron and clean | VERIFIED | `AdvisorNode.tsx` renders a 64x64 rounded-full div with `bg-purple-50 dark:bg-purple-950/40 shadow-[0_0_12px_rgba(139,92,246,0.5)]` (neuron) and `ring-2 ring-indigo-400` (clean), emoji at `text-2xl`, name at `text-[10px]` below |
| 2 | QuestionNode renders with dashed border and teal/cyan accent, read-only, themed for both neuron and clean | VERIFIED | `QuestionNode.tsx` renders with `border-dashed border-2 border-teal-400 dark:border-teal-500 bg-teal-50/50 dark:bg-teal-950/30`, `rounded-2xl` (neuron) / `rounded-xl` (clean), no contentEditable |
| 3 | AdvisorDropdown shows 4+ advisors with emoji and name, follows ToolButton styling | VERIFIED | `AdvisorDropdown.tsx` renders advisors from `advisors[]` prop with `getAdvisorEmoji(advisor.name)` + `advisor.name`; button uses ToolButton className pattern; 4 emojis in `advisorEmojis.ts` |
| 4 | User can select advisor from dropdown and click canvas to place AdvisorNode | VERIFIED | `ThinkingBoard.tsx` l.248-258: `handleAdvisorSelect` sets `placementMode` state; `handlePaneClick` l.289-312 creates advisor node at `screenToFlowPosition`; `cursor-crosshair` class applied during placement |
| 5 | Drawing an edge from AdvisorNode to a thought triggers AI call via SSE | VERIFIED | `onConnect` l.340-350: checks `sourceNode?.type === 'advisor'` + `targetNode.type === 'thought'\|'group'`, calls `triggerAdvisorAI`; `streamAsk` in `api.ts` l.139-205 posts to `/api/ai/ask` with JWT |
| 6 | Only the connected sub-graph (target + neighbors) is sent to the LLM, not the full canvas | VERIFIED | `extractSubgraph` in `subgraph.ts` l.7-32: filters to `targetNodeId` + 1-hop neighbors, excludes `advisor` and `question` node types; `prepareSubgraphForAPI` strips spatial data before send |
| 7 | After AI responds, 1-3 QuestionNodes appear in fan layout attached to AdvisorNode | VERIFIED | `useAdvisorAI.ts` l.104-134: creates 3 skeleton nodes at `-45/0/+45` degree fan positions with 250px radius; `onDone` l.150-198 fills skeleton nodes with parsed questions, removes unused skeletons |

**Score:** 7/7 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|---------|---------|--------|---------|
| `src/types/advisor.ts` | `AdvisorNodeData`, `QuestionNodeData`, `Advisor` interfaces | VERIFIED | All 3 interfaces present with React Flow index signatures |
| `src/lib/advisorEmojis.ts` | Emoji mapping for 4 default advisors | VERIFIED | `ADVISOR_EMOJIS` covers all 4 personas; `getAdvisorEmoji` with robot fallback |
| `src/components/board/AdvisorNode.tsx` | Circular advisor avatar React Flow node | VERIFIED | 64px circle, 8 handles (s-/t- prefix), pulse animation, re-ask button, delete button |
| `src/components/board/QuestionNode.tsx` | Read-only question node with distinct styling | VERIFIED | Dashed teal border, shimmer skeleton with `shimmer-bg` class, `question-node-enter` fade-in, 8 handles |
| `src/components/board/AdvisorDropdown.tsx` | Toolbar dropdown for persona selection | VERIFIED | Esc/click-outside close, placement mode highlight (`ring-2 ring-indigo-400`), emoji rendering |
| `src/components/board/Toast.tsx` | Minimal toast notification hook | VERIFIED | `useToast()` hook returns `{ showToast, toastElement }`; fade-out 300ms before dismissal |
| `src/lib/subgraph.ts` | Sub-graph extraction for focused LLM context | VERIFIED | `extractSubgraph` + `prepareSubgraphForAPI` exported; also includes `extractAncestors` and `prepareFullCanvasForAPI` added in Phase 3 |
| `src/hooks/useAdvisorAI.ts` | SSE streaming hook with node insertion logic | VERIFIED | `triggerAdvisorAI` + `handleReask` exported; race guard via `loadingAdvisors` ref; skeleton-to-real transition |
| `src/lib/api.ts` | `fetchAdvisors` and `streamAsk` API functions | VERIFIED | Both functions exported; `streamAsk` uses raw fetch with JWT `Authorization` header; `AbortController` returned |
| `src/components/board/ThinkingBoard.tsx` | Placement mode, onConnect intercept, nodeTypes registration | VERIFIED | `advisor: AdvisorNode` + `question: QuestionNode` in module-level `nodeTypes`; `onPaneClick` for placement; `onConnect` AI trigger at l.340-350 |
| `src/components/board/BoardToolbar.tsx` | Advisor dropdown integrated into toolbar | VERIFIED | `AdvisorDropdown` rendered at line 117-123 with all required props |
| `src/index.css` | Advisor/question CSS custom properties and keyframes | VERIFIED | `--advisor-accent`, `--question-accent`, `@keyframes shimmer`, `@keyframes fadeSlideIn`, `@keyframes advisorPulse`, `.shimmer-bg`, `.question-node-enter` all present |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `AdvisorNode.tsx` | `src/types/advisor.ts` | `import AdvisorNodeData` | WIRED | Line 5: `import { AdvisorNodeData } from '../../types/advisor'` |
| `QuestionNode.tsx` | `src/types/advisor.ts` | `import QuestionNodeData` | WIRED | Line 5: `import { QuestionNodeData } from '../../types/advisor'` |
| `AdvisorDropdown.tsx` | `src/lib/advisorEmojis.ts` | `import getAdvisorEmoji` | WIRED | Line 4: `import { getAdvisorEmoji } from '../../lib/advisorEmojis'` |
| `ThinkingBoard.tsx` | `src/hooks/useAdvisorAI.ts` | `useAdvisorAI` hook call | WIRED | Lines 44 + 212: imported and called with all required params |
| `useAdvisorAI.ts` | `src/lib/api.ts` | `streamAsk` function call | WIRED | Lines 4 + 141: imported and called with `graph`, `advisorId`, callbacks |
| `useAdvisorAI.ts` | `src/lib/subgraph.ts` | `extractSubgraph` for focused context | WIRED | Lines 3 + 91: imported and called with `targetNode.id`, `getNodes()`, `getEdges()` |
| `ThinkingBoard.tsx` | `/api/ai/advisors` | `fetchAdvisors` on mount | WIRED | Lines 47 + 244: `useEffect` calls `fetchAdvisors().then(setAdvisors)` |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|------------|------------|-------------|--------|---------|
| PERS-01 | 02-01 | User can select advisor persona from toolbar dropdown | SATISFIED | `AdvisorDropdown` in toolbar; `handleAdvisorSelect` sets placement mode in ThinkingBoard |
| PERS-02 | 02-01 | System ships with 4+ default advisors | SATISFIED | `advisorEmojis.ts` maps 4 advisors; seeded in Phase 1 backend DB; fetched via `GET /api/ai/advisors` |
| ADV-01 | 02-02 | User can drag advisor avatar from toolbar onto canvas | SATISFIED | Placement mode → pane click creates `type: 'advisor'` node at click position |
| ADV-02 | 02-02 | User can draw edge from AdvisorNode to thought to trigger analysis | SATISFIED | `onConnect` intercept in ThinkingBoard checks `sourceNode.type === 'advisor'` and triggers AI |
| ADV-03 | 02-02 | Only connected sub-graph (target + neighbors) sent to LLM | SATISFIED | `extractSubgraph` extracts 1-hop neighbors excluding advisor/question types; `prepareSubgraphForAPI` strips spatial data |
| ADV-04 | 02-02 | 1-3 QuestionNodes auto-attach via edges to AdvisorNode | SATISFIED | `useAdvisorAI.triggerAdvisorAI` creates skeleton nodes in fan layout, fills on stream completion, removes unused skeletons |
| ADV-05 | 02-01 | QuestionNodes have distinct visual style | SATISFIED | `QuestionNode.tsx`: `border-dashed border-2 border-teal-400`, `bg-teal-50/50`, distinct from `ThoughtNode` (solid border, white background) |

**All 7 Phase 2 requirements (PERS-01, PERS-02, ADV-01, ADV-02, ADV-03, ADV-04, ADV-05) are SATISFIED.**

No orphaned requirements — REQUIREMENTS.md maps exactly PERS-01, PERS-02, ADV-01-05 to Phase 2.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|---------|--------|
| `src/lib/api.ts` | 171, 285 | `while (true)` triggers ESLint `no-constant-condition` error | Info | Build passes; this is the standard SSE streaming pattern. Same pattern exists in Phase 1 server code. ESLint rule conflicts with valid SSE idiom — not a functional defect |
| `src/components/board/Toast.tsx` | 9 | `react-refresh/only-export-components` warning | Info | Exports both `useToast` hook and `Toast` component from same file. Build passes, HMR may not work optimally in dev. No runtime impact |
| `src/components/board/ThinkingBoard.tsx` | 662 | `react-hooks/exhaustive-deps` warning on `onNodeDragStop` | Info | Pre-existing warning in ThinkingBoard, not introduced by Phase 2. No functional impact |

No blockers found. No TODO/FIXME/placeholder comments in Phase 02 files. No stub implementations (all functions have real logic).

### Human Verification Required

#### 1. Full Advisor-to-Question AI Interaction Loop

**Test:** Start both dev servers (`npm run dev` + `cd server && npm run dev` with `OPENROUTER_API_KEY` set). Open workspace, click advisor dropdown, select "Solution Architect", click empty canvas area.

**Expected:** Circular purple node with crane emoji and "Solution Architect" label appears. Create a thought node with text, draw edge from advisor to thought. AdvisorNode pulses, 1-3 teal dashed QuestionNodes appear with shimmer, fill in with question text.

**Why human:** SSE streaming requires live OpenRouter API key and running backend. Cannot be verified statically.

#### 2. Visual Theme Correctness

**Test:** Toggle between neuron and clean themes with both AdvisorNode and QuestionNode on canvas. Test in both light and dark modes.

**Expected:** Neuron theme: AdvisorNode has purple glow, QuestionNode has `rounded-2xl`. Clean theme: AdvisorNode has `ring-2 ring-indigo-400`, QuestionNode has `rounded-xl`. Dark mode: correct dark background variants for both.

**Why human:** CSS rendering in browser cannot be verified from file content alone.

#### 3. Placement Mode UX

**Test:** Select advisor from dropdown, verify button shows advisor emoji with indigo ring. Press Escape before clicking canvas.

**Expected:** Button reverts to SparklesIcon without ring; cursor reverts from crosshair; no node is placed.

**Why human:** Visual state transitions require live browser interaction.

#### 4. Double-Click Suppression During Placement

**Test:** Enter placement mode, then double-click on canvas.

**Expected:** No thought node is created. The placement node is still pending (Pitfall 6 guard).

**Why human:** Interaction ordering requires live browser testing.

#### 5. Error Toast on AI Failure

**Test:** Stop the backend server, then connect an AdvisorNode to a thought.

**Expected:** Toast appears at bottom-center reading "AI unavailable, try again"; skeleton QuestionNodes are removed; AdvisorNode stops pulsing; advisor-to-thought edge persists for retry.

**Why human:** Requires deliberately inducing a network failure.

---

## Build Verification

```
npm run build: PASSED
✓ 1833 modules transformed
✓ Built in 1.12s — zero type errors, zero compilation errors
```

## Git Commits (Phase 02)

All 6 expected commits present in git log:
- `53f6a76` feat(02-01): add advisor type definitions and emoji mapping
- `c76a8a3` feat(02-01): add AdvisorNode and QuestionNode components with CSS animations
- `fbdcb6c` feat(02-01): add AdvisorDropdown and Toast components
- `656cb5a` feat(02-02): add sub-graph extraction and SSE streaming API client
- `6199895` feat(02-02): wire advisor AI loop into ThinkingBoard

---

_Verified: 2026-03-15_
_Verifier: Claude (gsd-verifier)_
