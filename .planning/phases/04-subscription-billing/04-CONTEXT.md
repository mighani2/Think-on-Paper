# Phase 4: Subscription Billing - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Users on the free tier hit a usage limit after 50 AI calls/month and can upgrade to Pro (500 calls/month) via Stripe — with self-service subscription management. Includes usage metering middleware, Stripe Checkout integration, Customer Portal link, webhook handling, and usage display in the toolbar. Telemetry instrumentation is out of scope (Phase 5).

</domain>

<decisions>
## Implementation Decisions

### Usage Display & Limit UX
- Usage counter displayed in **BoardToolbar** — always visible while working (e.g., "42/50")
- Counter color changes at thresholds: **amber/orange at 80%** (40/50), **red at 95%** (48/50) — no interrupting notifications
- When limit is hit, a **centered modal dialog** appears: "You've used all 50 free calls this month. Upgrade to Pro for 500/month." with Upgrade + Dismiss buttons
- AI buttons **stay enabled** after limit hit — clicking triggers the upgrade modal (keeps upgrade path discoverable)
- **Small "Upgrade" link** in the toolbar near the usage counter for free-tier users — disappears for Pro users

### Stripe Checkout Flow
- **Stripe Hosted Checkout** — redirect to Stripe's hosted payment page (simplest, handles PCI compliance)
- After payment: **redirect back to canvas** with a success toast: "Welcome to Pro! You now have 500 AI calls/month." Counter updates immediately
- **"Manage Subscription" link** in the user/account menu (wherever logout lives) — opens Stripe Customer Portal for cancel/update payment
- No embedded checkout or custom payment form

### Metering Enforcement
- **Shared `usageMiddleware`** that runs before all three AI endpoints (`/ask`, `/scan`, `/provoke`) — checks count, returns 429 if over limit
- **All AI actions cost 1 call** — ask = 1, scan = 1, provoke = 1. Simple to understand and implement
- **Calendar month** reset — usage resets on the 1st of every month at midnight UTC
- **Failed AI calls don't count** — only increment usage when AI returns a successful response (increment after completion, not before)

### Data Model & Webhooks
- **Extend existing User model** with billing fields: stripeCustomerId, subscriptionStatus, tier, currentMonthUsage, usageResetDate — no separate Subscription table
- **Hardcoded constants** for tier limits: `FREE_LIMIT = 50`, `PRO_LIMIT = 500`. Stripe price ID in `.env`
- **Stripe webhook signature verification** required — use signing secret to verify event authenticity
- **Immediate downgrade** on payment failure — as soon as Stripe sends `invoice.payment_failed`, downgrade to free tier. No grace period.
- Key webhook events to handle: `checkout.session.completed`, `customer.subscription.deleted`, `invoice.payment_failed`

### Claude's Discretion
- Exact usage counter component styling and positioning within BoardToolbar
- Upgrade modal design details (copy, button styling)
- Stripe Checkout session configuration details (trial periods, tax handling)
- Usage middleware implementation details (atomic increment strategy)
- Webhook endpoint URL structure and error handling
- How to handle edge case of usage reset happening mid-session

</decisions>

<specifics>
## Specific Ideas

- Usage counter should feel lightweight — a small badge, not a prominent element. Only draws attention via color when approaching limit.
- The upgrade modal should appear contextually (when user tries an AI action) — feels like a natural upsell moment, not a random popup.
- "Manage Subscription" link should be in the account area to keep the workspace clean — subscription management is an account-level concern.

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `authMiddleware` (server/src/middleware/auth.ts): JWT auth — usage middleware chains after this, has access to `req.userId`
- `BoardToolbar` (src/components/board/BoardToolbar.tsx): ToolButton pattern — extend with usage counter badge and upgrade link
- `Toast` + `useToast` (src/components/board/Toast.tsx): Notification system — reuse for post-checkout success message
- `api.ts` request wrapper (src/lib/api.ts): JWT-injected API calls — extend with usage/subscription endpoints

### Established Patterns
- Express middleware chain: `authMiddleware` → route handler. Usage middleware slots between auth and AI handlers
- Prisma schema extension: add fields to existing User model in `server/prisma/schema.prisma`
- Environment variables via `dotenv` in server `.env` — add STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_ID
- Frontend API calls return typed JSON — extend for `GET /usage` and `POST /checkout` endpoints

### Integration Points
- New route file: `server/src/routes/billing.ts` — register in `server/src/index.ts`
- New middleware: `server/src/middleware/usage.ts` — apply to all routes in `ai.ts`
- Prisma migration: add billing fields to User model
- Frontend: new `useUsage` hook to fetch and cache usage data, consumed by BoardToolbar
- Stripe webhook endpoint: `POST /api/billing/webhook` — must use raw body parser (not JSON) for signature verification

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 04-subscription-billing*
*Context gathered: 2026-03-15*
