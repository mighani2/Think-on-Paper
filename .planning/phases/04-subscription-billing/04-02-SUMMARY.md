---
phase: 04-subscription-billing
plan: 02
subsystem: payments
tags: [stripe, billing, usage-metering, react, prisma]

# Dependency graph
requires:
  - phase: 04-subscription-billing plan 01
    provides: "Billing routes, usage middleware, Stripe webhook, Prisma schema fields"
provides:
  - "Usage increment after successful AI calls (server-side)"
  - "Frontend usage counter badge in toolbar with color thresholds"
  - "Upgrade modal with Stripe Checkout redirect"
  - "Post-checkout success toast and URL cleanup"
  - "Manage Subscription link opening Stripe Customer Portal"
  - "Billing API client functions (getUsage, createCheckoutSession, createPortalSession)"
affects: [04-subscription-billing]

# Tech tracking
tech-stack:
  added: []
  patterns: ["onAISuccess callback pattern for post-AI-action side effects", "showToastOrUpgrade interceptor for 429 error handling"]

key-files:
  created:
    - src/hooks/useUsage.ts
    - src/components/board/UsageCounter.tsx
    - src/components/board/UpgradeModal.tsx
  modified:
    - server/src/routes/ai.ts
    - src/lib/api.ts
    - src/components/board/BoardToolbar.tsx
    - src/components/board/ThinkingBoard.tsx
    - src/pages/SessionListPage.tsx
    - src/hooks/useAdvisorAI.ts
    - src/hooks/useGhostScan.ts
    - src/hooks/useProvocation.ts

key-decisions:
  - "Wrapped showToast with interceptor to catch 'Usage limit reached' errors and show upgrade modal instead"
  - "Added onAISuccess callback to all 3 AI hooks rather than polling for usage changes"
  - "Removed per-route authMiddleware from ai.ts since app-level middleware already applies"

patterns-established:
  - "onAISuccess callback: AI hooks accept optional callback fired after successful completion for side effects"
  - "Error interception: showToastOrUpgrade wraps showToast to conditionally route 429 errors to upgrade modal"

requirements-completed: [BILL-01, BILL-02, BILL-06]

# Metrics
duration: 5min
completed: 2026-03-15
---

# Phase 4 Plan 02: Billing UI Summary

**Usage metering in AI routes with frontend counter badge, upgrade modal via Stripe Checkout, and Manage Subscription portal link**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-15T14:09:03Z
- **Completed:** 2026-03-15T14:14:37Z
- **Tasks:** 3
- **Files modified:** 11

## Accomplishments
- All 3 AI endpoints (ask, scan, provoke) increment currentMonthUsage atomically after successful completion only
- Usage counter badge in toolbar shows X/Y format with amber (80%) and red (95%) color thresholds
- Upgrade modal appears when limit-hit user tries any AI action (429 intercepted, not shown as error toast)
- Post-Stripe-checkout success redirect shows "Welcome to Pro!" toast
- "Manage Subscription" link visible in SessionListPage header for Pro users, opens Stripe Customer Portal

## Task Commits

Each task was committed atomically:

1. **Task 1: Wire usage increment into AI routes** - `fb2646b` (feat)
2. **Task 2: Frontend billing API + useUsage hook + UsageCounter + UpgradeModal** - `d56d60b` (feat)
3. **Task 3: Integrate billing UI into BoardToolbar, ThinkingBoard, and SessionListPage** - `5ce0394` (feat)

## Files Created/Modified
- `server/src/routes/ai.ts` - Usage increment after successful AI completion; removed per-route authMiddleware
- `src/lib/api.ts` - Added getUsage, createCheckoutSession, createPortalSession functions
- `src/hooks/useUsage.ts` - Usage data fetching, caching, checkout success detection
- `src/components/board/UsageCounter.tsx` - Badge showing X/Y with amber/red thresholds and Upgrade link
- `src/components/board/UpgradeModal.tsx` - Centered modal with Stripe checkout redirect
- `src/components/board/BoardToolbar.tsx` - Integrated UsageCounter between scan and clear buttons
- `src/components/board/ThinkingBoard.tsx` - useUsage integration, UpgradeModal rendering, error interception, checkout success toast
- `src/pages/SessionListPage.tsx` - Manage Subscription link for Pro users with CreditCard icon
- `src/hooks/useAdvisorAI.ts` - Added onAISuccess callback for post-success usage refresh
- `src/hooks/useGhostScan.ts` - Added onAISuccess callback for post-success usage refresh
- `src/hooks/useProvocation.ts` - Added onAISuccess callback for post-success usage refresh

## Decisions Made
- Wrapped showToast with an interceptor (showToastOrUpgrade) to catch "Usage limit reached" errors and show the upgrade modal instead of an error toast -- simpler than modifying all 3 AI hooks' error handling
- Added an `onAISuccess` optional callback to all 3 AI hooks (useAdvisorAI, useGhostScan, useProvocation) to trigger usage refresh after each successful AI call
- Removed per-route authMiddleware from ai.ts since Plan 01 already applies authMiddleware + usageMiddleware at app level in index.ts (cleaned up the duplicate noted in STATE.md)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added onAISuccess callback to AI hooks**
- **Found during:** Task 3 (Integration)
- **Issue:** Plan specified "call refresh() after each successful AI action" but the hooks don't expose success callbacks -- no way to trigger side effects from ThinkingBoard
- **Fix:** Added optional `onAISuccess` callback parameter to useAdvisorAI, useGhostScan, and useProvocation interfaces
- **Files modified:** src/hooks/useAdvisorAI.ts, src/hooks/useGhostScan.ts, src/hooks/useProvocation.ts
- **Verification:** npm run build passes, callbacks wired in ThinkingBoard
- **Committed in:** 5ce0394 (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical functionality)
**Impact on plan:** Required for counter refresh after AI calls. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required (Stripe keys configured in Plan 01).

## Next Phase Readiness
- Complete end-to-end billing flow operational: metering, limits, checkout, portal
- Ready for Plan 03 (if exists) or Phase 5
- Stripe webhook and billing routes from Plan 01 fully connected to frontend

---
*Phase: 04-subscription-billing*
*Completed: 2026-03-15*

## Self-Check: PASSED

All 8 key files exist. All 3 task commits verified (fb2646b, d56d60b, 5ce0394).
