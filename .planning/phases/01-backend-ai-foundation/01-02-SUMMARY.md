---
phase: 01-backend-ai-foundation
plan: 02
subsystem: ai
tags: [typescript, vitest, tdd, llm, prompt-engineering, graph-serialization, socratic]

# Dependency graph
requires:
  - phase: 01-backend-ai-foundation/01
    provides: Advisor model with systemPrompt, Vitest infrastructure
provides:
  - Graph serializer converting React Flow state to LLM-friendly JSON
  - Socratic prompt builder with immutable safety wrapper
  - ChatMessage type for LLM message arrays
affects: [01-backend-ai-foundation/03, 02-advisor-node-ui]

# Tech tracking
tech-stack:
  added: []
  patterns: [pure-function-module, tdd-red-green, immutable-safety-prefix]

key-files:
  created:
    - server/src/lib/graphSerializer.ts
    - server/src/lib/prompts.ts
    - server/tests/graphSerializer.test.ts
    - server/tests/prompts.test.ts
  modified: []

key-decisions:
  - "Graph serializer strips all spatial data (x/y/position) — LLM sees only topology and content"
  - "Socratic system prompt is immutable first message — persona prompts cannot override it"
  - "Edge thickness mapped to 'weight' in serialized output for semantic clarity"

patterns-established:
  - "Pure function modules: serializeGraph and buildSocraticMessages are stateless, testable pure functions"
  - "Immutable safety prefix: SOCRATIC_SYSTEM_PROMPT always first in message array, wraps any persona"
  - "TDD for core logic: RED (failing tests) -> GREEN (minimal impl) -> commit"

requirements-completed: [AI-02, AI-03, PERS-04]

# Metrics
duration: 2min
completed: 2026-03-14
---

# Phase 1 Plan 2: Graph Serializer + Socratic Prompt Builder Summary

**Graph topology serializer and immutable Socratic prompt wrapper — two pure-function modules with 15 TDD tests**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-14T19:22:12Z
- **Completed:** 2026-03-14T19:24:10Z
- **Tasks:** 2
- **Files modified:** 4

## Accomplishments
- Graph serializer converts React Flow nodes/edges to structured JSON without spatial data
- Socratic prompt builder enforces questions-only AI behavior via immutable system prompt prefix
- 15 tests covering empty graphs, grouped nodes, edge metadata, safety wrapping, and prompt injection resistance

## Task Commits

Each task was committed atomically:

1. **Task 1: Graph serializer** - `dcf2246` (feat)
2. **Task 2: Socratic prompt builder** - `26c75ff` (feat)

_Both tasks followed TDD: tests written first (RED), implementation second (GREEN)._

## Files Created/Modified
- `server/src/lib/graphSerializer.ts` - Converts React Flow nodes/edges to LLM-friendly JSON (no spatial data)
- `server/src/lib/prompts.ts` - Socratic system prompt constant + buildSocraticMessages function
- `server/tests/graphSerializer.test.ts` - 7 tests for graph serialization (empty, single, grouped, mixed, no-coordinates)
- `server/tests/prompts.test.ts` - 8 tests for prompt builder (message order, safety rules, injection resistance)

## Decisions Made
- Graph serializer strips all spatial data (x/y/position) — the LLM should reason about topology and content, not layout
- Socratic system prompt is always the first message, before any persona prompt — this makes it immutable to prompt injection
- Edge `thickness` is renamed to `weight` in serialized output for semantic clarity to the LLM
- `serializeGraphToString` convenience wrapper provided for direct string output

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Both modules export clean interfaces ready for Plan 03 (AI endpoint)
- `serializeGraph` provides the graph context string for `buildSocraticMessages`
- `buildSocraticMessages` returns the message array ready for OpenAI-compatible API calls
- No blockers for Plan 03

---
*Phase: 01-backend-ai-foundation*
*Completed: 2026-03-14*
