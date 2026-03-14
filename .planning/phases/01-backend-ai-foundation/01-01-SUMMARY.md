---
phase: 01-backend-ai-foundation
plan: 01
subsystem: database, testing
tags: [prisma, vitest, advisor, seed, postgresql]

requires:
  - phase: none
    provides: first plan in project
provides:
  - Advisor Prisma model with 4 seeded default personas
  - Vitest test infrastructure for server-side tests
  - Seed script for idempotent advisor creation
affects: [01-02, 01-03, 02-advisor-node]

tech-stack:
  added: [vitest]
  patterns: [TDD with vitest, prisma seed with findFirst+create/update for nullable compound uniques]

key-files:
  created:
    - server/vitest.config.ts
    - server/prisma/seed.ts
    - server/tests/advisor-model.test.ts
  modified:
    - server/prisma/schema.prisma
    - server/package.json

key-decisions:
  - "Used prisma db push instead of migrate dev due to existing schema drift (no migrations directory)"
  - "Used findFirst+create/update pattern for seed instead of upsert, since compound unique with nullable creatorId has SQL NULL comparison issues"

patterns-established:
  - "Vitest config: globals true, node env, tests in server/tests/**/*.test.ts"
  - "Seed pattern: findFirst by name+null creatorId, then create or update"

requirements-completed: [PERS-03]

duration: 2min
completed: 2026-03-14
---

# Phase 1 Plan 1: Advisor Model & Test Infrastructure Summary

**Advisor Prisma model with 4 default personas (Solution Architect, Devil's Advocate, McKinsey Consultant, SaaS GTM Engineer) and Vitest test infrastructure**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-14T19:17:44Z
- **Completed:** 2026-03-14T19:20:03Z
- **Tasks:** 2
- **Files modified:** 5

## Accomplishments
- Vitest configured and running for server-side tests with globals enabled
- Advisor model added to Prisma schema with compound unique on [name, creatorId]
- 4 default advisors seeded with strongly distinct personality prompts
- All 4 advisor model tests passing

## Task Commits

Each task was committed atomically:

1. **Task 1: Install Vitest and configure server test infrastructure** - `080ea03` (chore)
2. **Task 2 RED: Failing advisor model tests** - `d8bd3dd` (test)
3. **Task 2 GREEN: Advisor model, migration, seed data** - `ecd70a2` (feat)

## Files Created/Modified
- `server/vitest.config.ts` - Vitest configuration with globals, node env, test include pattern
- `server/prisma/schema.prisma` - Added Advisor model with all required fields and User relation
- `server/prisma/seed.ts` - Idempotent seed script for 4 default advisor personas
- `server/tests/advisor-model.test.ts` - 4 tests covering count, names, public/creator, and systemPrompt
- `server/package.json` - Added test script and prisma seed config

## Decisions Made
- Used `prisma db push` instead of `prisma migrate dev` because the database had schema drift (no migrations directory existed, schema was previously applied with db push)
- Used `findFirst` + `create/update` pattern for seed script instead of `upsert` with compound unique, because Prisma upsert with nullable fields in compound unique keys has SQL NULL comparison issues (NULL != NULL in SQL)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Used db push instead of migrate dev**
- **Found during:** Task 2 (Prisma migration)
- **Issue:** `prisma migrate dev` failed with schema drift error -- no migrations directory existed, database was provisioned with `db push` previously
- **Fix:** Used `prisma db push` which handles schema sync without migration history
- **Files modified:** None (runtime operation only)
- **Verification:** Schema pushed successfully, Prisma client generated
- **Committed in:** ecd70a2 (part of Task 2 GREEN commit)

**2. [Rule 1 - Bug] Fixed seed upsert for nullable compound unique**
- **Found during:** Task 2 (Seed script creation)
- **Issue:** Prisma upsert with `@@unique([name, creatorId])` fails when creatorId is null because SQL NULL != NULL
- **Fix:** Replaced upsert with findFirst + create/update pattern
- **Files modified:** server/prisma/seed.ts
- **Verification:** Seed runs idempotently, re-running produces same 4 advisors
- **Committed in:** ecd70a2 (part of Task 2 GREEN commit)

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug)
**Impact on plan:** Both auto-fixes necessary for correctness. No scope creep.

## Issues Encountered
None beyond the auto-fixed deviations above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Advisor table exists and is queryable for plan 01-02 (API endpoints) and 01-03 (prompt architecture)
- Vitest is configured for all subsequent server-side test plans
- Seed script is idempotent and can be extended with additional advisors

---
*Phase: 01-backend-ai-foundation*
*Completed: 2026-03-14*
