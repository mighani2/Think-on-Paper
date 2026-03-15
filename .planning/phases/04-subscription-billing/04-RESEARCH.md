# Phase 4: Subscription Billing - Research

**Researched:** 2026-03-15
**Domain:** Stripe payment integration, usage metering, subscription management
**Confidence:** HIGH

## Summary

Phase 4 adds subscription billing to an existing Express + Prisma + React app. The core integration is Stripe Checkout (hosted) for payment, Stripe Customer Portal for self-service management, and a usage metering middleware that gates three AI endpoints (`/ask`, `/scan`, `/provoke`). The backend already has a clean middleware chain (`authMiddleware` -> handler) that the usage middleware slots into naturally.

The Stripe Node.js SDK (`stripe` npm package, currently at v20.x) provides a well-documented TypeScript API. The critical technical challenge is the webhook endpoint: it requires raw body parsing (not JSON) for signature verification, which conflicts with the global `express.json()` middleware currently applied in `server/src/index.ts`. The webhook route must be registered BEFORE the JSON body parser.

**Primary recommendation:** Use `stripe` npm package with Stripe Hosted Checkout (mode: 'subscription'), raw body middleware for webhooks, Prisma atomic increment for usage counting, and extend the existing User model with billing fields.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Usage counter displayed in **BoardToolbar** -- always visible while working (e.g., "42/50")
- Counter color changes at thresholds: **amber/orange at 80%** (40/50), **red at 95%** (48/50) -- no interrupting notifications
- When limit is hit, a **centered modal dialog** appears with Upgrade + Dismiss buttons
- AI buttons **stay enabled** after limit hit -- clicking triggers the upgrade modal
- **Small "Upgrade" link** in the toolbar near the usage counter for free-tier users -- disappears for Pro users
- **Stripe Hosted Checkout** -- redirect to Stripe's hosted payment page (no embedded checkout)
- After payment: **redirect back to canvas** with success toast using existing Toast system
- **"Manage Subscription" link** in the user/account menu -- opens Stripe Customer Portal
- **Shared `usageMiddleware`** runs before all three AI endpoints (`/ask`, `/scan`, `/provoke`)
- **All AI actions cost 1 call** -- ask = 1, scan = 1, provoke = 1
- **Calendar month** reset -- usage resets on 1st of every month at midnight UTC
- **Failed AI calls don't count** -- increment after successful AI completion, not before
- **Extend existing User model** with billing fields (stripeCustomerId, subscriptionStatus, tier, currentMonthUsage, usageResetDate) -- no separate Subscription table
- **Hardcoded constants** for tier limits: `FREE_LIMIT = 50`, `PRO_LIMIT = 500`. Stripe price ID in `.env`
- **Stripe webhook signature verification** required
- **Immediate downgrade** on payment failure -- no grace period
- Webhook events: `checkout.session.completed`, `customer.subscription.deleted`, `invoice.payment_failed`

### Claude's Discretion
- Exact usage counter component styling and positioning within BoardToolbar
- Upgrade modal design details (copy, button styling)
- Stripe Checkout session configuration details (trial periods, tax handling)
- Usage middleware implementation details (atomic increment strategy)
- Webhook endpoint URL structure and error handling
- How to handle edge case of usage reset happening mid-session

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| BILL-01 | System tracks AI call count per user per calendar month in the database | Prisma atomic increment on User.currentMonthUsage; usageResetDate field for calendar month tracking |
| BILL-02 | Free tier users limited to 50 AI calls/month; Pro tier get 500 | usageMiddleware checks tier + currentMonthUsage before AI handlers; hardcoded constants |
| BILL-03 | User can upgrade to Pro via Stripe Checkout | POST /api/billing/checkout creates Stripe Checkout Session in subscription mode; redirects to Stripe hosted page |
| BILL-04 | User can manage subscription via Stripe Customer Portal | POST /api/billing/portal creates billingPortal.sessions; returns URL for redirect |
| BILL-05 | Stripe webhooks update local subscription status in real-time | POST /api/billing/webhook with raw body parser; handles 3 event types |
| BILL-06 | User can see remaining AI calls in the UI | useUsage hook fetches GET /api/billing/usage; displayed in BoardToolbar |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| stripe | ^17.x+ | Stripe API client for Node.js | Official SDK, TypeScript types included, handles all Stripe API calls |
| @prisma/client | ^6.5.0 | Database ORM (already installed) | Already in stack; supports atomic increment operations |
| express | ^4.21.0 | HTTP server (already installed) | Already in stack; express.raw() for webhook body |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none) | - | No additional libraries needed | Stripe SDK + existing stack covers all requirements |

**Note:** No frontend Stripe library is needed. Stripe Hosted Checkout works via redirect (no `@stripe/stripe-js` or `@stripe/react-stripe-js` required). The frontend simply redirects to the `session.url` returned by the backend.

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Stripe Hosted Checkout | Stripe Elements (embedded) | More customization but requires PCI compliance work, `@stripe/stripe-js` dep -- LOCKED: user chose hosted |
| User model billing fields | Separate Subscription table | Better normalization but unnecessary complexity for single-tier -- LOCKED: user chose flat model |

**Installation:**
```bash
cd server && npm install stripe
```

## Architecture Patterns

### Recommended Project Structure
```
server/src/
├── middleware/
│   ├── auth.ts              # Existing JWT auth
│   └── usage.ts             # NEW: Usage metering middleware
├── routes/
│   ├── ai.ts                # Existing AI routes (add usage middleware)
│   ├── auth.ts              # Existing auth routes
│   ├── billing.ts           # NEW: Checkout, portal, usage, webhook routes
│   └── sessions.ts          # Existing session routes
├── lib/
│   ├── stripe.ts            # NEW: Stripe client singleton + helpers
│   ├── prisma.ts            # Existing Prisma client
│   └── constants.ts         # NEW: FREE_LIMIT, PRO_LIMIT constants
└── index.ts                 # Modified: webhook route before json parser

src/
├── components/board/
│   ├── BoardToolbar.tsx      # Modified: add usage counter + upgrade link
│   ├── UsageCounter.tsx      # NEW: usage badge component
│   └── UpgradeModal.tsx      # NEW: limit-reached modal
├── hooks/
│   └── useUsage.ts           # NEW: fetch + cache usage data
└── lib/
    └── api.ts                # Modified: add billing API functions
```

### Pattern 1: Webhook Route Before JSON Parser
**What:** The Stripe webhook endpoint needs the raw request body for signature verification. Express's `express.json()` parses the body, breaking verification.
**When to use:** Always -- this is mandatory for Stripe webhook integration.
**Example:**
```typescript
// server/src/index.ts -- CRITICAL: order matters
import billingWebhookRoute from './routes/billing-webhook.js';

// 1. Webhook route FIRST (uses express.raw)
app.use('/api/billing/webhook', express.raw({ type: 'application/json' }), billingWebhookRoute);

// 2. JSON parser AFTER webhook route
app.use(express.json({ limit: '10mb' }));

// 3. All other routes
app.use('/api/auth', authRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/billing', billingRoutes); // checkout, portal, usage (these use JSON)
```
**Source:** [Stripe official docs - webhook signature verification](https://docs.stripe.com/webhooks/signature), [stripe-node examples](https://github.com/stripe/stripe-node/blob/master/examples/webhook-signing/express/main.ts)

### Pattern 2: Usage Middleware Chain
**What:** A middleware that checks usage limits before AI route handlers execute. Chains after authMiddleware.
**When to use:** Applied to all three AI endpoints.
**Example:**
```typescript
// server/src/middleware/usage.ts
import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.js';
import prisma from '../lib/prisma.js';
import { FREE_LIMIT, PRO_LIMIT } from '../lib/constants.js';

export async function usageMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { tier: true, currentMonthUsage: true, usageResetDate: true },
  });

  if (!user) { res.status(401).json({ error: 'User not found' }); return; }

  // Check if usage needs reset (new calendar month)
  const now = new Date();
  const resetDate = user.usageResetDate ? new Date(user.usageResetDate) : null;
  if (!resetDate || now >= resetDate) {
    // Reset usage and set next reset date
    const nextReset = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    await prisma.user.update({
      where: { id: req.userId },
      data: { currentMonthUsage: 0, usageResetDate: nextReset },
    });
    user.currentMonthUsage = 0;
  }

  const limit = user.tier === 'pro' ? PRO_LIMIT : FREE_LIMIT;
  if (user.currentMonthUsage >= limit) {
    res.status(429).json({
      error: 'Usage limit reached',
      limit,
      used: user.currentMonthUsage,
      tier: user.tier,
    });
    return;
  }

  next();
}
```

### Pattern 3: Post-Completion Usage Increment
**What:** Increment usage count AFTER the AI call succeeds, not before. For streaming endpoints, increment after the stream completes successfully.
**When to use:** All three AI endpoints (`/ask`, `/scan`, `/provoke`).
**Example:**
```typescript
// After successful stream/response in ai.ts route handlers:
// Use Prisma atomic increment to avoid race conditions
await prisma.user.update({
  where: { id: req.userId },
  data: { currentMonthUsage: { increment: 1 } },
});
```
**Source:** [Prisma atomic operations](https://www.prisma.io/docs/orm/reference/prisma-client-reference)

### Pattern 4: Stripe Checkout Session Creation
**What:** Create a Stripe Checkout Session for subscription upgrade.
**Example:**
```typescript
// POST /api/billing/checkout
const session = await stripe.checkout.sessions.create({
  mode: 'subscription',
  customer_email: user.email, // or customer: user.stripeCustomerId if exists
  line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
  success_url: `${process.env.APP_URL}?checkout=success`,
  cancel_url: `${process.env.APP_URL}?checkout=cancel`,
  metadata: { userId: req.userId },
  subscription_data: { metadata: { userId: req.userId } },
});
res.json({ url: session.url });
```

### Pattern 5: Stripe Webhook Handler
**What:** Verify and handle Stripe webhook events.
**Example:**
```typescript
// POST /api/billing/webhook (with raw body)
const sig = req.headers['stripe-signature'] as string;
let event: Stripe.Event;

try {
  event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
} catch (err) {
  console.error('Webhook signature verification failed:', err);
  res.status(400).send('Webhook Error');
  return;
}

switch (event.type) {
  case 'checkout.session.completed': {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.userId;
    await prisma.user.update({
      where: { id: userId },
      data: {
        tier: 'pro',
        subscriptionStatus: 'active',
        stripeCustomerId: session.customer as string,
      },
    });
    break;
  }
  case 'customer.subscription.deleted': {
    const sub = event.data.object as Stripe.Subscription;
    const customerId = sub.customer as string;
    await prisma.user.update({
      where: { stripeCustomerId: customerId },
      data: { tier: 'free', subscriptionStatus: 'cancelled' },
    });
    break;
  }
  case 'invoice.payment_failed': {
    const invoice = event.data.object as Stripe.Invoice;
    const customerId = invoice.customer as string;
    await prisma.user.update({
      where: { stripeCustomerId: customerId },
      data: { tier: 'free', subscriptionStatus: 'past_due' },
    });
    break;
  }
}

res.json({ received: true });
```

### Pattern 6: Customer Portal Session
**What:** Create a Stripe Customer Portal session for subscription management.
**Example:**
```typescript
// POST /api/billing/portal
const portalSession = await stripe.billingPortal.sessions.create({
  customer: user.stripeCustomerId,
  return_url: process.env.APP_URL,
});
res.json({ url: portalSession.url });
```
**Source:** [Stripe Customer Portal API](https://docs.stripe.com/api/customer_portal/sessions/create)

### Anti-Patterns to Avoid
- **Parsing webhook body as JSON before verification:** Breaks Stripe signature verification. Always use `express.raw()` for the webhook route.
- **Incrementing usage before AI call completes:** User decision says failed calls should not count. Increment only after success.
- **Using read-modify-write for counters:** Use Prisma's `{ increment: 1 }` atomic operation instead of reading count, adding 1, then writing back. Avoids race conditions.
- **Storing Stripe price ID in code:** Put `STRIPE_PRICE_ID` in `.env` so it can differ between test/live modes.
- **Looking up users by stripeCustomerId without a unique index:** The `customer.subscription.deleted` and `invoice.payment_failed` events identify users by Stripe customer ID, not app user ID. Ensure `stripeCustomerId` has a unique index in Prisma schema.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Payment page | Custom payment form | Stripe Hosted Checkout | PCI compliance, card handling, 3D Secure -- all handled by Stripe |
| Subscription management UI | Custom cancel/update forms | Stripe Customer Portal | Invoice history, payment method updates, cancellation flows -- all built-in |
| Webhook signature verification | Custom HMAC validation | `stripe.webhooks.constructEvent()` | Handles timing attacks, key rotation, signature format |
| Atomic counter increment | Manual read-update-write | `prisma.user.update({ data: { field: { increment: 1 } } })` | Database-level atomicity, no race conditions |

**Key insight:** Stripe's hosted solutions (Checkout + Customer Portal) eliminate 80% of the billing UI work. The only custom UI needed is the usage counter badge, upgrade link, and limit-reached modal.

## Common Pitfalls

### Pitfall 1: Webhook Body Parsing Order
**What goes wrong:** `express.json()` parses the webhook request body before `constructEvent()` can verify the raw signature, causing "No signatures found matching" errors.
**Why it happens:** Express middleware runs in registration order. If `app.use(express.json())` comes before the webhook route, it's too late.
**How to avoid:** Register the webhook route with `express.raw({ type: 'application/json' })` BEFORE the global `express.json()` middleware in `server/src/index.ts`.
**Warning signs:** "Webhook Error: No signatures found matching the expected signature for payload" in logs.

### Pitfall 2: Missing stripeCustomerId Lookup Path
**What goes wrong:** Webhook events like `customer.subscription.deleted` only carry `customer` (Stripe customer ID), not your app's `userId`. If you can't look up users by `stripeCustomerId`, you can't process these events.
**Why it happens:** Only `checkout.session.completed` carries your `metadata.userId`. Subsequent events use Stripe's customer ID.
**How to avoid:** Store `stripeCustomerId` on the User model during checkout completion. Add a unique index on it. Use `findUnique({ where: { stripeCustomerId } })` for webhook lookups.
**Warning signs:** Subscription deletions or payment failures not reflected in the app.

### Pitfall 3: Usage Counter Not Resetting
**What goes wrong:** Users stuck at their limit on the 1st of a new month because no cron job or reset mechanism exists.
**Why it happens:** Calendar month reset needs a trigger. Without a scheduled job, it must happen lazily.
**How to avoid:** Lazy reset in `usageMiddleware`: check `usageResetDate`, if current date is past it, reset counter and set next reset date. This is simpler than running a cron job.
**Warning signs:** Users reporting they can't use AI at the start of a new month.

### Pitfall 4: Streaming Endpoint Usage Counting
**What goes wrong:** The `/ask` and `/provoke` endpoints use SSE streaming. You need to increment usage after the stream completes successfully, but the response is already being written.
**Why it happens:** SSE responses flush headers immediately and write chunks. You can't use standard response lifecycle hooks.
**How to avoid:** Track stream completion: when the parser receives `[DONE]`, increment usage before ending the response. For `/scan` (non-streaming), increment after `res.json()`.
**Warning signs:** Usage not incrementing for streaming endpoints, or incrementing on failed streams.

### Pitfall 5: Customer Portal Not Configured
**What goes wrong:** `stripe.billingPortal.sessions.create()` fails with "You need to create customer portal settings" error.
**Why it happens:** Stripe requires portal settings to be configured in the Dashboard before creating sessions.
**How to avoid:** Configure the Customer Portal in Stripe Dashboard (Settings > Customer Portal) before testing. Enable subscription cancellation and payment method updates.
**Warning signs:** 400 errors when trying to create portal sessions.

### Pitfall 6: Duplicate Webhook Event Processing
**What goes wrong:** Stripe retries webhook deliveries if your endpoint was slow or returned non-2xx. The same event processes twice, potentially corrupting state.
**Why it happens:** Stripe has retry logic with exponential backoff up to 3 days.
**How to avoid:** Make webhook handlers idempotent. Setting `tier = 'pro'` is naturally idempotent. For extra safety, you could check if the event was already processed, but for this simple use case the operations are already idempotent (setting a value, not incrementing).
**Warning signs:** Logs showing the same webhook event ID processed multiple times.

## Code Examples

### Prisma Schema Extension
```prisma
// Add to existing User model in server/prisma/schema.prisma
model User {
  id                 String    @id @default(cuid())
  email              String    @unique
  password           String
  name               String?
  // Billing fields
  tier               String    @default("free")     // "free" | "pro"
  stripeCustomerId   String?   @unique @map("stripe_customer_id")
  subscriptionStatus String?   @map("subscription_status") // "active" | "cancelled" | "past_due"
  currentMonthUsage  Int       @default(0) @map("current_month_usage")
  usageResetDate     DateTime? @map("usage_reset_date")
  createdAt          DateTime  @default(now())
  updatedAt          DateTime  @updatedAt
  sessions           Session[]
  advisors           Advisor[]
}
```

### Environment Variables
```bash
# Add to server/.env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_ID=price_...
```

### Stripe Client Singleton
```typescript
// server/src/lib/stripe.ts
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-12-15.clover', // or latest stable
});

export default stripe;
```

### Frontend Usage Hook
```typescript
// src/hooks/useUsage.ts
import { useState, useEffect, useCallback } from 'react';

interface UsageData {
  used: number;
  limit: number;
  tier: 'free' | 'pro';
}

export function useUsage() {
  const [usage, setUsage] = useState<UsageData | null>(null);

  const refresh = useCallback(async () => {
    const data = await request<UsageData>('/billing/usage');
    setUsage(data);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { usage, refresh };
}
```

### Frontend API Extensions
```typescript
// Add to src/lib/api.ts
export async function createCheckoutSession(): Promise<{ url: string }> {
  return request('/billing/checkout', { method: 'POST' });
}

export async function createPortalSession(): Promise<{ url: string }> {
  return request('/billing/portal', { method: 'POST' });
}

export async function getUsage(): Promise<{ used: number; limit: number; tier: string }> {
  return request('/billing/usage');
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Stripe Charges API | Stripe Checkout Sessions | 2019+ | Hosted checkout handles SCA/3DS, PCI compliance |
| Custom billing portal | Stripe Customer Portal | 2020+ | Self-service subscription management built-in |
| stripe npm v14 (callbacks) | stripe npm v17+ (promises/TS) | 2023+ | Full TypeScript support, ESM, async/await native |
| Manual webhook HMAC | `constructEvent()` | Long-standing | Handles timing attacks and key rotation |

**Deprecated/outdated:**
- `stripe.charges.create()`: Use Checkout Sessions or Payment Intents instead
- Stripe npm < v14: No native TypeScript types
- Manual HMAC verification: Use `stripe.webhooks.constructEvent()` instead

## Open Questions

1. **Stripe API Version Pinning**
   - What we know: Latest is `2025-12-15.clover` but the stripe npm package pins its own version
   - What's unclear: Whether to explicitly set `apiVersion` or let the SDK default
   - Recommendation: Let the SDK default unless a specific version feature is needed. The SDK handles compatibility.

2. **Usage Reset Timezone Edge Cases**
   - What we know: Calendar month reset at midnight UTC is decided
   - What's unclear: If a user is mid-AI-call when the month rolls over, what happens
   - Recommendation: The lazy reset in middleware handles this -- on next request, the counter resets. A mid-stream call that started before midnight but completes after will still increment the old month's counter (since the increment happens at completion), which is fine because the next request will trigger the reset.

3. **Stripe Test Mode vs Live Mode**
   - What we know: Development uses Stripe test keys; production uses live keys
   - What's unclear: Whether Stripe CLI for local webhook testing is in scope for this phase
   - Recommendation: Document `stripe listen --forward-to localhost:3001/api/billing/webhook` in setup instructions but don't automate it. Developers run it manually during testing.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest ^4.1.0 |
| Config file | server/vitest.config.ts |
| Quick run command | `cd server && npx vitest run` |
| Full suite command | `cd server && npx vitest run` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BILL-01 | Usage tracking per user per month | unit | `cd server && npx vitest run tests/usage-middleware.test.ts -t "increments usage"` | No - Wave 0 |
| BILL-02 | Free tier 50 limit / Pro tier 500 limit enforcement | unit | `cd server && npx vitest run tests/usage-middleware.test.ts -t "enforces limit"` | No - Wave 0 |
| BILL-03 | Checkout session creation | unit | `cd server && npx vitest run tests/billing-routes.test.ts -t "checkout"` | No - Wave 0 |
| BILL-04 | Portal session creation | unit | `cd server && npx vitest run tests/billing-routes.test.ts -t "portal"` | No - Wave 0 |
| BILL-05 | Webhook event handling | unit | `cd server && npx vitest run tests/billing-webhook.test.ts` | No - Wave 0 |
| BILL-06 | Usage data API endpoint | unit | `cd server && npx vitest run tests/billing-routes.test.ts -t "usage"` | No - Wave 0 |

### Sampling Rate
- **Per task commit:** `cd server && npx vitest run`
- **Per wave merge:** `cd server && npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `server/tests/usage-middleware.test.ts` -- covers BILL-01, BILL-02 (mock Prisma, test limit checking + reset logic)
- [ ] `server/tests/billing-routes.test.ts` -- covers BILL-03, BILL-04, BILL-06 (mock Stripe SDK, test route handlers)
- [ ] `server/tests/billing-webhook.test.ts` -- covers BILL-05 (mock constructEvent, test all 3 event types)

## Sources

### Primary (HIGH confidence)
- [Stripe Checkout Sessions API](https://docs.stripe.com/api/checkout/sessions/create) -- checkout session creation parameters and subscription mode
- [Stripe Customer Portal API](https://docs.stripe.com/api/customer_portal/sessions/create) -- portal session creation
- [Stripe Webhook Signature Verification](https://docs.stripe.com/webhooks/signature) -- constructEvent pattern, raw body requirement
- [Stripe Webhooks docs](https://docs.stripe.com/webhooks) -- event types, retry behavior, idempotency
- [Prisma Client Reference](https://www.prisma.io/docs/orm/reference/prisma-client-reference) -- atomic increment operations
- [stripe-node GitHub examples](https://github.com/stripe/stripe-node/blob/master/examples/webhook-signing/express/main.ts) -- Express webhook TypeScript example

### Secondary (MEDIUM confidence)
- [Stripe npm releases](https://github.com/stripe/stripe-node/releases) -- v20.x is latest as of 2025, v17+ confirmed stable
- [Prisma atomic operations discussion](https://github.com/prisma/prisma/discussions/3176) -- confirms `{ increment: 1 }` syntax

### Tertiary (LOW confidence)
- None -- all findings verified with official sources

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- Stripe SDK is the only addition; well-documented, official package
- Architecture: HIGH -- Patterns verified against Stripe official docs and existing codebase patterns
- Pitfalls: HIGH -- Webhook body parsing order is extensively documented as a known gotcha; all pitfalls sourced from official docs

**Research date:** 2026-03-15
**Valid until:** 2026-04-15 (Stripe SDK is stable, patterns unlikely to change)
