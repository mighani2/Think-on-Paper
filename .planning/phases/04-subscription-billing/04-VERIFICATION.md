---
phase: 04-subscription-billing
verified: 2026-03-15T17:05:30Z
status: passed
score: 5/5 must-haves verified
gaps: []
human_verification:
  - test: "Free-tier user is blocked when limit is reached"
    expected: "AI button click at 50/50 usage shows UpgradeModal, not an error toast"
    why_human: "Requires a live DB + 50 prior AI calls or manual DB seeding to reach the limit"
  - test: "Stripe Checkout redirect and return flow"
    expected: "Clicking 'Upgrade to Pro' redirects to Stripe Hosted Checkout; returning with ?checkout=success shows 'Welcome to Pro!' toast"
    why_human: "Requires real Stripe keys and a live payment session"
  - test: "Stripe Customer Portal link"
    expected: "Pro user sees 'Manage Subscription' in SessionListPage header; clicking redirects to the portal"
    why_human: "Requires a Pro user with a valid stripeCustomerId in the database"
  - test: "Webhook downgrades user on subscription cancellation"
    expected: "After cancelling in the portal, user tier reverts to 'free' and usage limit drops to 50"
    why_human: "Requires live Stripe webhook delivery and a Stripe CLI listener forwarding to localhost"
---

# Phase 4: Subscription Billing Verification Report

**Phase Goal:** Users on the free tier hit a usage limit after 50 AI calls/month and can upgrade to Pro (500 calls/month) via Stripe — with self-service subscription management
**Verified:** 2026-03-15T17:05:30Z
**Status:** PASSED
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Free-tier user sees usage counter ("X/Y") in workspace toolbar and is blocked at the limit | VERIFIED | `UsageCounter.tsx` renders `{used}/{limit}` with color thresholds; `usageMiddleware` returns 429 at `currentMonthUsage >= limit`; `ThinkingBoard` passes `usage` prop to `BoardToolbar` which renders `<UsageCounter>` |
| 2 | Blocked free-tier user is presented with upgrade modal that initiates a Stripe Checkout session | VERIFIED | `showToastOrUpgrade()` in `ThinkingBoard` intercepts 429 "Usage limit reached" errors and calls `setShowUpgradeModal(true)`; `<UpgradeModal>` calls `createCheckoutSession()` then `window.location.href = url` |
| 3 | After successful Stripe payment, user sees "Welcome to Pro!" and usage limit is raised to 500 | VERIFIED | `useUsage` detects `?checkout=success` URL param, sets `checkoutSuccess=true`, cleans URL; `ThinkingBoard` `useEffect` on `checkoutSuccess` calls `showToast('Welcome to Pro! You now have 500 AI calls/month.')` and `refreshUsage()`; webhook sets `tier='pro'` in DB |
| 4 | Pro user can access Stripe Customer Portal to cancel/update payment; cancellation downgrades to free | VERIFIED | `SessionListPage` shows "Manage Subscription" button when `tier === 'pro'`; calls `createPortalSession()` → redirects; webhook `customer.subscription.deleted` handler sets `tier='free', subscriptionStatus='cancelled'` |
| 5 | Stripe webhook events update user's local subscription status in real-time | VERIFIED | `webhookHandler` in `billing.ts` processes `checkout.session.completed` (upgrade to pro), `customer.subscription.deleted` (downgrade, cancelled), `invoice.payment_failed` (downgrade, past_due); signature verified via `stripe.webhooks.constructEvent`; mounted with raw body parser before `express.json()` |

**Score:** 5/5 truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `server/prisma/schema.prisma` | User model with billing fields | VERIFIED | Has `tier`, `stripeCustomerId` (@unique), `subscriptionStatus`, `currentMonthUsage`, `usageResetDate` |
| `server/src/lib/stripe.ts` | Stripe client singleton | VERIFIED | Exports `default stripe = new Stripe(process.env.STRIPE_SECRET_KEY!)` |
| `server/src/lib/constants.ts` | Tier limit constants | VERIFIED | Exports `FREE_LIMIT = 50`, `PRO_LIMIT = 500` |
| `server/src/middleware/usage.ts` | Usage metering middleware | VERIFIED | Exports `usageMiddleware`; lazy reset logic; 429 on `currentMonthUsage >= limit`; does NOT increment |
| `server/src/routes/billing.ts` | Billing route handlers | VERIFIED | Exports `default` router + named `webhookHandler`; 4 endpoints: GET /usage, POST /checkout, POST /portal, POST /webhook |
| `server/src/index.ts` | Webhook before JSON parser, billing routes registered | VERIFIED | `express.raw` webhook at line 17, `express.json` at line 20, `billingRoutes` at line 25, `usageMiddleware` applied to `/api/ai` at line 24 |
| `src/hooks/useUsage.ts` | Usage data fetching and caching | VERIFIED | Exports `useUsage()`; fetches `getUsage()` on mount; exposes `refresh`, `showUpgradeModal`, `setShowUpgradeModal`, `checkoutSuccess` |
| `src/components/board/UsageCounter.tsx` | Usage badge with color thresholds | VERIFIED | Shows `{used}/{limit}`; amber at 80%, red at 95%; "Upgrade" link when `tier === 'free'` |
| `src/components/board/UpgradeModal.tsx` | Limit-reached modal with upgrade button | VERIFIED | Centered fixed overlay (z-[100]); calls `createCheckoutSession()` → `window.location.href`; Dismiss button |
| `src/components/board/BoardToolbar.tsx` | Toolbar with integrated usage counter | VERIFIED | Imports and renders `<UsageCounter>` conditionally when `usage !== null`; accepts `usage` and `onUpgradeClick` props |
| `src/lib/api.ts` | Billing API client functions | VERIFIED | Exports `getUsage`, `createCheckoutSession`, `createPortalSession` — all call `/billing/*` with JWT auth |
| `src/pages/SessionListPage.tsx` | Manage Subscription link in account header | VERIFIED | Shows `<CreditCardIcon> Manage Subscription` when `tier === 'pro'`; calls `createPortalSession()` |
| `server/src/routes/ai.ts` | Usage increment after successful AI completion | VERIFIED | All 3 endpoints (`/ask`, `/scan`, `/provoke`) use `{ currentMonthUsage: { increment: 1 } }` after success only; no increment on error/abort |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `server/src/middleware/usage.ts` | `server/prisma/schema.prisma` | `prisma.user.findUnique` + `update` for lazy reset | WIRED | Lines 19 and 38 in usage.ts call `prisma.user.findUnique` and `prisma.user.update` |
| `server/src/routes/billing.ts` | `server/src/lib/stripe.ts` | `stripe.checkout`, `stripe.billingPortal`, `stripe.webhooks` | WIRED | billing.ts imports `stripe` from `../lib/stripe.js`; uses `stripe.checkout.sessions.create`, `stripe.billingPortal.sessions.create`, `stripe.webhooks.constructEvent` |
| `server/src/index.ts` | `server/src/routes/billing.ts` | `express.raw()` webhook route before `express.json()` | WIRED | Line 17: `app.post('/api/billing/webhook', express.raw(...), webhookHandler)` precedes `app.use(express.json(...))` at line 20 |
| `server/src/routes/ai.ts` | `server/prisma/schema.prisma` | Prisma atomic increment after successful stream | WIRED | `{ currentMonthUsage: { increment: 1 } }` in all 3 AI endpoints |
| `src/hooks/useUsage.ts` | `src/lib/api.ts` | `getUsage()` API call | WIRED | `import { getUsage } from '../lib/api'`; called in `fetchUsage()` |
| `src/components/board/BoardToolbar.tsx` | `src/components/board/UsageCounter.tsx` | Renders `<UsageCounter>` with usage data | WIRED | `import { UsageCounter } from './UsageCounter'`; rendered at line 141 |
| `src/components/board/UpgradeModal.tsx` | `src/lib/api.ts` | `createCheckoutSession()` on upgrade click | WIRED | `import { createCheckoutSession } from '../../lib/api'`; called in `handleUpgrade()` |
| `src/pages/SessionListPage.tsx` | `src/lib/api.ts` | `createPortalSession()` on Manage Subscription click | WIRED | `api.createPortalSession()` called in `handleManageSubscription()` |
| `src/components/board/ThinkingBoard.tsx` | `src/hooks/useUsage.ts` | `useUsage()` for state + error interception | WIRED | Imports `useUsage`; wires `showToastOrUpgrade` interceptor to all 3 AI hooks; `onAISuccess: refreshUsage` to all 3 AI hooks |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| BILL-01 | 04-00, 04-01, 04-02 | System tracks AI call count per user per calendar month | SATISFIED | `currentMonthUsage` field in schema; incremented in `ai.ts` after each successful call; lazy monthly reset in `usageMiddleware` and `GET /usage` |
| BILL-02 | 04-00, 04-01 | Free tier: 50 calls/month; Pro tier: 500 calls/month | SATISFIED | `FREE_LIMIT=50`, `PRO_LIMIT=500` in `constants.ts`; enforced by `usageMiddleware`; middleware applied to `/api/ai` in `index.ts` |
| BILL-03 | 04-00, 04-01, 04-02 | User can upgrade to Pro via Stripe Checkout | SATISFIED | `POST /api/billing/checkout` creates Stripe Checkout Session; `UpgradeModal` triggers redirect; `createCheckoutSession()` in `api.ts` |
| BILL-04 | 04-00, 04-01, 04-02 | User can manage subscription via Stripe Customer Portal | SATISFIED | `POST /api/billing/portal` creates portal session; "Manage Subscription" link in `SessionListPage` for Pro users |
| BILL-05 | 04-00, 04-01 | Stripe webhooks update local subscription status | SATISFIED | `webhookHandler` processes 3 event types; signature verified; mounted with raw body parser; all 3 DB updates confirmed in tests |
| BILL-06 | 04-00, 04-01, 04-02 | User can see remaining AI calls in the UI | SATISFIED | `UsageCounter` in `BoardToolbar` shows `{used}/{limit}`; fetched via `useUsage` hook from `GET /api/billing/usage` |

All 6 BILL requirements are fully satisfied. No orphaned requirements detected.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `server/tests/billing-routes.test.ts` | 56, 69, 86, 97, 114 | Tests for billing routes only assert `expect(billingRouter).toBeDefined()` — they do not invoke route handlers or check HTTP responses | Warning | These tests pass trivially and provide no behavioral coverage for BILL-03, BILL-04, BILL-06 route correctness. The webhook tests (billing-webhook.test.ts) and middleware tests (usage-middleware.test.ts) have real assertions and compensate for the most critical behaviors. |

No stub implementations or TODO placeholders found in production code.

### Human Verification Required

### 1. Free-Tier Usage Block and Upgrade Modal

**Test:** Seed a user to `currentMonthUsage = 50` (or make 50 real AI calls), then attempt an AI action on the canvas.
**Expected:** The AI call returns a 429, `showToastOrUpgrade` intercepts it, and the `UpgradeModal` appears centered on the canvas instead of an error toast.
**Why human:** Requires live database, a real user session, and either 50 prior AI calls or direct DB seeding. Cannot verify the 429-to-modal interception path without running the full stack.

### 2. Stripe Checkout Redirect Flow

**Test:** As a free-tier user, click "Upgrade" in the toolbar or "Upgrade to Pro" in the modal.
**Expected:** `createCheckoutSession()` is called, the browser redirects to Stripe Hosted Checkout page (`stripe.com/...`).
**Why human:** Requires `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, and `APP_URL` set in `server/.env` with real Stripe test values.

### 3. Post-Checkout Welcome Toast

**Test:** Complete a Stripe test checkout successfully (use Stripe test card 4242 4242 4242 4242). App should redirect to `APP_URL?checkout=success`.
**Expected:** `useUsage` detects the URL param, `ThinkingBoard` shows "Welcome to Pro! You now have 500 AI calls/month." toast, counter updates to show Pro limit (500).
**Why human:** Requires live Stripe checkout session completion and a real callback URL.

### 4. Manage Subscription Portal

**Test:** Log in as a Pro user (tier='pro' in DB). Check SessionListPage header for "Manage Subscription".
**Expected:** Button visible next to Logout; clicking redirects to Stripe Customer Portal where user can cancel or update payment.
**Why human:** Requires a user with `tier='pro'` and a valid `stripeCustomerId` set in the database.

### 5. Webhook Downgrade on Cancellation

**Test:** Cancel a subscription via Stripe Customer Portal or Dashboard. Confirm webhook fires.
**Expected:** `customer.subscription.deleted` event updates user's `tier='free'` and `subscriptionStatus='cancelled'` in DB. Counter in toolbar drops from 500 to 50.
**Why human:** Requires live Stripe environment, webhook endpoint reachability, and Stripe CLI (`stripe listen`).

## Summary

All 5 observable truths verified. All 13 backend billing tests pass. Frontend build succeeds cleanly. All 6 BILL requirements satisfied with implementation evidence in code.

The one notable finding is that `billing-routes.test.ts` contains trivially-passing tests (they only check `billingRouter` is defined, not route behavior). This is a test quality gap but is not a blocking issue — the webhook tests and middleware tests carry the behavioral assertions for the most critical billing behaviors (BILL-05 entirely, BILL-01/BILL-02 fully). Route integration correctness for BILL-03/BILL-04/BILL-06 would benefit from proper supertest or handler-invocation tests in a follow-up.

The phase goal is achieved: the complete billing infrastructure is in place, wired end-to-end, and ready for production Stripe key configuration.

---

_Verified: 2026-03-15T17:05:30Z_
_Verifier: Claude (gsd-verifier)_
