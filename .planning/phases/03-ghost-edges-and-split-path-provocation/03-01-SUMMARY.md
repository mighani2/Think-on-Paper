---
phase: 03-ghost-edges-and-split-path-provocation
plan: 01
subsystem: api
tags: [openrouter, sse, prompts, ghost-edges, provocation, subgraph]

# Dependency graph
requires:
  - phase: 01-backend-ai-foundation
    provides: "OpenRouter streaming, graph serializer, Socratic prompt builder, auth middleware"
provides:
  - "POST /ai/scan endpoint returning JSON ghost edge suggestions"
  - "POST /ai/provoke endpoint streaming SSE provocation questions"
  - "buildScanMessages and buildProvocationMessages prompt builders"
  - "extractAncestors and prepareFullCanvasForAPI subgraph helpers"
  - "streamScan and streamProvoke client API helpers with ScanSuggestion type"
affects: [03-02-ui-components, 03-03-wiring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Non-streaming JSON endpoint pattern (collect full SSE, parse, return JSON)"
    - "BFS ancestor traversal for node context extraction"
    - "Canvas content filtering (strip advisor/question/ghost before AI analysis)"

key-files:
  created: []
  modified:
    - server/src/lib/prompts.ts
    - server/src/routes/ai.ts
    - src/lib/api.ts
    - src/lib/subgraph.ts

key-decisions:
  - "Scan endpoint collects full streaming response then parses JSON, rather than using a non-streaming API call, for consistency with OpenRouter streaming-only interface"
  - "Scan response strips markdown code fences before JSON.parse to handle common LLM formatting"
  - "extractAncestors uses BFS with depth limit of 3 to bound context size"

patterns-established:
  - "Non-streaming collection pattern: use streaming API but collect full response server-side before returning JSON to client"
  - "Canvas filtering: always strip advisor/question nodes and ghost edges before sending to AI"

requirements-completed: [GHOST-01, GHOST-02, SPLIT-02]

# Metrics
duration: 2min
completed: 2026-03-14
---

# Phase 3 Plan 01: Backend AI Endpoints Summary

**Ghost edge scan and split-path provocation endpoints with prompt builders, ancestor traversal, and frontend API helpers**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-14T21:38:17Z
- **Completed:** 2026-03-14T21:40:32Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- Two new AI endpoints: `/ai/scan` (JSON) and `/ai/provoke` (SSE streaming)
- Prompt builders with Socratic safety wrapping for ghost edge discovery and provocation questions
- Ancestor traversal (BFS, 3 levels deep) and full-canvas content filtering utilities
- Typed frontend API helpers matching backend contracts with JWT auth

## Task Commits

Each task was committed atomically:

1. **Task 1: Add scan and provocation prompt builders** - `9b8f87e` (feat)
2. **Task 2: Add scan and provoke backend endpoints** - `2d1b447` (feat)
3. **Task 3: Add streamScan and streamProvoke API client helpers** - `6cff8e7` (feat)

## Files Created/Modified
- `server/src/lib/prompts.ts` - Added buildScanMessages and buildProvocationMessages prompt builders
- `server/src/routes/ai.ts` - Added POST /scan (JSON) and POST /provoke (SSE) endpoints
- `src/lib/subgraph.ts` - Added extractAncestors and prepareFullCanvasForAPI helpers
- `src/lib/api.ts` - Added streamScan, streamProvoke, and ScanSuggestion exports

## Decisions Made
- Scan endpoint collects full streaming response then parses JSON (OpenRouter is streaming-only)
- Added markdown code fence stripping before JSON.parse to handle common LLM formatting quirks
- extractAncestors uses BFS with max depth 3 to keep context bounded

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All backend endpoints and client helpers ready for Plan 02 (UI components)
- streamScan returns typed ScanSuggestion[] for ghost edge rendering
- streamProvoke follows identical pattern to streamAsk for consistent UI integration

## Self-Check: PASSED

All 4 modified files verified on disk. All 3 task commits verified in git history.

---
*Phase: 03-ghost-edges-and-split-path-provocation*
*Completed: 2026-03-14*
