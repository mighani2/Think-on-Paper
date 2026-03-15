---
phase: 4
slug: subscription-billing
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-15
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest ^4.1.0 |
| **Config file** | server/vitest.config.ts |
| **Quick run command** | `cd server && npx vitest run` |
| **Full suite command** | `cd server && npx vitest run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd server && npx vitest run`
- **After every plan wave:** Run `cd server && npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | BILL-01 | unit | `cd server && npx vitest run tests/usage-middleware.test.ts -t "increments usage"` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 1 | BILL-02 | unit | `cd server && npx vitest run tests/usage-middleware.test.ts -t "enforces limit"` | ❌ W0 | ⬜ pending |
| 04-01-03 | 01 | 1 | BILL-03 | unit | `cd server && npx vitest run tests/billing-routes.test.ts -t "checkout"` | ❌ W0 | ⬜ pending |
| 04-01-04 | 01 | 1 | BILL-04 | unit | `cd server && npx vitest run tests/billing-routes.test.ts -t "portal"` | ❌ W0 | ⬜ pending |
| 04-01-05 | 01 | 1 | BILL-05 | unit | `cd server && npx vitest run tests/billing-webhook.test.ts` | ❌ W0 | ⬜ pending |
| 04-01-06 | 01 | 1 | BILL-06 | unit | `cd server && npx vitest run tests/billing-routes.test.ts -t "usage"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `server/tests/usage-middleware.test.ts` — stubs for BILL-01, BILL-02 (mock Prisma, test limit checking + reset logic)
- [ ] `server/tests/billing-routes.test.ts` — stubs for BILL-03, BILL-04, BILL-06 (mock Stripe SDK, test route handlers)
- [ ] `server/tests/billing-webhook.test.ts` — stubs for BILL-05 (mock constructEvent, test all 3 event types)
- [ ] `server/vitest.config.ts` — vitest configuration if not already present

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Stripe Checkout redirect flow | BILL-03 | Requires real Stripe Hosted Checkout page | 1. Click "Upgrade to Pro" 2. Verify redirect to Stripe 3. Complete test payment 4. Verify redirect back with success toast |
| Stripe Customer Portal | BILL-04 | Requires real Stripe Portal session | 1. Click "Manage Subscription" 2. Verify portal loads 3. Cancel subscription 4. Verify downgrade |
| Usage counter color thresholds | BILL-01 | Visual UI verification | 1. Set usage to 39/50 (normal) 2. Set to 40/50 (amber) 3. Set to 48/50 (red) |
| Limit-hit modal appearance | BILL-02 | Visual UI + interaction flow | 1. Exhaust free tier limit 2. Click AI button 3. Verify modal with Upgrade + Dismiss |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
