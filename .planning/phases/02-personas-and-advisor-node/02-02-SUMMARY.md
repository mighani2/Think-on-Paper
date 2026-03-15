---
phase: 02-personas-and-advisor-node
plan: 02
subsystem: ui
tags: [react, xyflow, sse, streaming, hooks, subgraph, advisor-ai]

requires:
  - phase: 01-backend-ai-foundation
    provides: SSE streaming endpoint, advisor DB model, OpenRouter proxy
  - phase: 02-personas-and-advisor-node
    plan: 01
    provides: AdvisorNode, QuestionNode, AdvisorDropdown, Toast, advisor types
provides:
  - Sub-graph extraction for focused LLM context (extractSubgraph, prepareSubgraphForAPI)
  - SSE streaming API client (fetchAdvisors, streamAsk)
  - useAdvisorAI hook with skeleton nodes, fan layout, question parsing
  - Advisor placement mode with click-to-place and Esc cancel
  - onConnect AI trigger for advisor-to-thought edges
  - Re-ask event listener for generating additional questions
affects: [03-ghost-edges-and-split-path]

tech-stack:
  added: []
  patterns: [subgraph-extraction, sse-streaming-client, fan-layout-positioning, skeleton-to-real-node-transition, placement-mode-pattern]

key-files:
  created:
    - src/lib/subgraph.ts
    - src/hooks/useAdvisorAI.ts
  modified:
    - src/lib/api.ts
    - src/components/board/ThinkingBoard.tsx
    - src/components/board/BoardToolbar.tsx

key-decisions:
  - "Sub-graph extraction filters out advisor/question nodes before sending to LLM -- only user content goes to AI"
  - "streamAsk uses raw fetch (not request helper) for SSE streaming with AbortController support"
  - "Fan layout uses trigonometric positioning at -45/0/+45 degree angles with 250px radius"
  - "Question parsing supports numbered lists, bullet lists, and fallback to full text as single question"
  - "Placement mode prevents double-click thought creation (Pitfall 6) and supports Esc cancellation"

patterns-established:
  - "Subgraph extraction: 1-hop neighbor extraction with type filtering for focused LLM context"
  - "SSE client pattern: fetch + ReadableStream + line-by-line parsing with AbortController"
  - "Skeleton-to-real transition: create skeleton nodes first, fill with data on stream completion"
  - "Placement mode: state-driven cursor change + pane click handler + Esc cancel"
  - "onConnect AI trigger: check source node type in onConnect callback using getNodes() to avoid stale closure"

requirements-completed: [ADV-01, ADV-02, ADV-03, ADV-04]

duration: 3min
completed: 2026-03-14
---

# Phase 2 Plan 02: Advisor AI Wiring Summary

**SSE streaming advisor AI loop with sub-graph extraction, skeleton question nodes in fan layout, and placement mode integration into ThinkingBoard**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-14T21:42:00Z
- **Completed:** 2026-03-14T21:45:38Z
- **Tasks:** 3 (2 auto + 1 checkpoint)
- **Files modified:** 5

## Accomplishments
- Built sub-graph extraction that sends only target + 1-hop neighbors to LLM, excluding advisor/question nodes
- Created useAdvisorAI hook managing full AI lifecycle: loading guard, skeleton creation, SSE streaming, question parsing, error cleanup
- Wired placement mode, onConnect AI trigger, and re-ask event listener into ThinkingBoard
- Integrated AdvisorDropdown into BoardToolbar with proper divider placement

## Task Commits

Each task was committed atomically:

1. **Task 1: Create sub-graph extraction and SSE streaming API client** - `656cb5a` (feat)
2. **Task 2: Wire ThinkingBoard with placement mode, onConnect AI trigger, and question node insertion** - `6199895` (feat)
3. **Task 3: Verify complete advisor-to-question AI interaction loop** - `e10ea4b` (test - UAT verification)

## Files Created/Modified
- `src/lib/subgraph.ts` - extractSubgraph and prepareSubgraphForAPI for focused LLM context
- `src/hooks/useAdvisorAI.ts` - useAdvisorAI hook with triggerAdvisorAI and handleReask
- `src/lib/api.ts` - Added fetchAdvisors and streamAsk API functions with JWT auth
- `src/components/board/ThinkingBoard.tsx` - Registered advisor/question node types, placement mode, onConnect intercept, re-ask listener, toast rendering
- `src/components/board/BoardToolbar.tsx` - Added AdvisorDropdown with advisor props and divider

## Decisions Made
- Sub-graph extraction filters out advisor/question nodes to keep LLM context focused on user-created content only
- streamAsk uses raw fetch instead of the request helper to support SSE ReadableStream access
- Fan layout positions 3 question nodes at -45/0/+45 degree angles with 250px radius from advisor
- Question parsing handles numbered lists, bullet lists, and falls back to full text as single question
- Placement mode returns early from double-click handler to prevent accidental thought creation (Pitfall 6 from research)
- Uses getNodes() from useReactFlow in onConnect callback to avoid stale closure (Pitfall 3 from research)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Full advisor-to-question AI loop operational end-to-end
- Sub-graph extraction ready for reuse by Phase 3 (ghost edges, provocation)
- All Phase 2 requirements (PERS-01, PERS-02, ADV-01-05) testable
- UAT completed with 7/7 tests passed

## Self-Check: PASSED

All 5 files verified present. All 3 commit hashes verified in git log.

---
*Phase: 02-personas-and-advisor-node*
*Completed: 2026-03-14*
