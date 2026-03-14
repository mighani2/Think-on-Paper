# Technology Stack

**Project:** Think on Paper -- Socratic AI Graph Integration
**Researched:** 2026-03-14
**Scope:** New libraries/tools only. Existing stack (React 18, Vite 5, Tailwind 3, Express 4, Prisma 6, PostgreSQL, JWT auth) is documented in `.planning/codebase/STACK.md` and not repeated here.

---

## Recommended Stack

### LLM Integration -- OpenRouter Proxy

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| `openai` | ^4.x (pin to 4.latest) | OpenAI-compatible SDK to call OpenRouter | OpenRouter is fully OpenAI-compatible (`POST /api/v1/chat/completions`). Using the battle-tested `openai` package with a custom `baseURL` is simpler, more stable, and better documented than the `@openrouter/sdk` which is still in beta with possible breaking changes between versions. Every OpenRouter quickstart example works with the OpenAI SDK. | HIGH |

**Why NOT `@openrouter/sdk`:** Still in beta. Docs warn of breaking changes between minor versions. The OpenAI SDK pointed at `https://openrouter.ai/api/v1` gives identical functionality with a mature, stable API surface. If the OpenRouter SDK reaches 1.0+ stable, reconsider.

**Why NOT Vercel AI SDK (`ai` + `@openrouter/ai-sdk-provider`):** Designed for Next.js streaming patterns (RSC, `useChat`). This project uses vanilla Express + React -- adding the Vercel AI SDK introduces unnecessary abstraction. The `openai` package handles streaming via SSE natively.

**Configuration pattern:**

```typescript
import OpenAI from 'openai';

const llm = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: 'https://openrouter.ai/api/v1',
  defaultHeaders: {
    'HTTP-Referer': process.env.APP_URL,       // required by OpenRouter
    'X-Title': 'Think on Paper',               // optional attribution
  },
});

// Per-persona model selection
const response = await llm.chat.completions.create({
  model: 'anthropic/claude-sonnet-4', // or any OpenRouter model slug
  messages: [...systemPrompt, ...graphContext, ...userMessage],
  stream: true,
});
```

### Payments -- Stripe Subscriptions

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| `stripe` | ^17.x | Server-side Stripe SDK for subscriptions, webhooks, customer portal | Industry standard. v17+ supports the latest API version (2025-06-30.basil). Excellent TypeScript types. Direct Express middleware for webhooks. Note: v20.4.1 is latest but pins to API version 2025-11-17.clover -- use v17.x for stability with the basil API. | HIGH |

**Why v17.x and not latest v20.x:** The stripe-node SDK pins to Stripe API versions. v20.x pins to `2025-11-17.clover` which is very recent and may have edge cases. v17.x is the stable baseline that most tutorials and production apps use. Upgrade after Stripe API stabilizes.

**UPDATE (March 2026):** v20.4.1 is production-proven at this point. Either v17.x or v20.x works. The key is to pin the version and not use `^` -- Stripe SDK major versions correspond to API version changes.

**Architecture pattern:**

- **Stripe Checkout** for subscription creation (hosted page, minimal frontend code)
- **Stripe Customer Portal** for subscription management (cancel, upgrade -- zero custom UI)
- **Webhooks** on Express for `checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`
- **Raw body parsing** on webhook route: `express.raw({ type: 'application/json' })` -- critical for signature verification
- Store `stripeCustomerId` and `stripeSubscriptionId` on the User model in Prisma

### Request Validation

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| `zod` | ^3.23 | Schema validation for API requests, LLM payloads, webhook events | TypeScript-native, zero dependencies, excellent inference. Use v3.x (stable) not v4.x (just released, ecosystem hasn't caught up). Validates graph topology payloads before sending to LLM. | HIGH |

**Why v3.x not v4.x:** Zod 4.x (released recently as 4.3.6) has breaking API changes and the Express middleware ecosystem (`zod-express-middleware`, etc.) hasn't fully migrated. Stick with v3.23 for now. Upgrade to v4 in a future milestone.

**Why NOT `joi` or `yup`:** Zod has first-class TypeScript inference (`z.infer<typeof schema>`). Define the schema once, get the type for free. Joi/Yup require separate type definitions.

### Rate Limiting & Usage Metering

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| `express-rate-limit` | ^7.x | Per-route rate limiting for API endpoints | Simple, battle-tested, zero config for basic use. Protects LLM proxy from abuse. | HIGH |
| Custom Prisma counter | -- | Monthly AI call metering (50 free / 500 pro) | Business logic is too specific for a generic library. Simple `UPDATE ... SET ai_calls_used = ai_calls_used + 1 WHERE ai_calls_used < limit` atomic query in Prisma. Reset monthly via cron or on-read check. | HIGH |

**Why NOT a dedicated metering service (e.g., Stripe Usage Records):** Overkill for two tiers with fixed limits. A simple integer column on the User table with a `billing_period_start` date is sufficient. Stripe Usage Records add complexity and latency for a problem solved by one database column.

### Streaming (Backend to Frontend)

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Native `EventSource` / SSE | -- | Stream LLM responses from backend to frontend | Express supports SSE natively (`res.setHeader('Content-Type', 'text/event-stream')`). No library needed. OpenRouter returns SSE chunks; the backend pipes them to the frontend with the same protocol. | HIGH |

**Why NOT WebSockets (`socket.io`):** SSE is unidirectional (server-to-client), which is exactly what LLM streaming needs. WebSockets are bidirectional and add connection management complexity. The app already uses REST for everything else -- SSE fits naturally as a one-off streaming endpoint.

**Why NOT `eventsource-parser`:** The `openai` SDK already handles SSE parsing internally when `stream: true`. On the frontend, the native `EventSource` API or a simple `fetch` with `ReadableStream` handles the response. No parsing library needed.

### React Flow Extensions (Frontend)

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| `@xyflow/react` | ^12.10.1 | Upgrade existing 12.3.0 to latest for bug fixes and new features | v12.10.1 is latest stable. Same major version, non-breaking upgrade. Adds improved server-side rendering support and performance fixes. | HIGH |

**New custom node types (no new libraries needed):**

- **`AdvisorNode`** -- Custom React Flow node. Avatar + persona name, non-editable. Uses existing `nodeTypes` registration pattern from `ThoughtNode`.
- **`QuestionNode`** -- Custom React Flow node. AI-generated question text, distinct visual styling (e.g., italic, question mark icon). Read-only with accept/dismiss actions.
- **Ghost Edges** -- Custom edge type extending `CustomEdge`. Animated dashed amber stroke with accept/reject overlay buttons. Uses React Flow's `edgeTypes` prop.

All three are standard React components registered via `nodeTypes`/`edgeTypes`. No additional libraries required -- the project already has the pattern established with `ThoughtNode`, `GroupNode`, and `CustomEdge`.

### Telemetry / Analytics

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Custom event table in PostgreSQL | -- | Track `ghost_edge_generated`, `advisor_node_dropped`, etc. | For an early-stage product, a simple `events` table with `(user_id, event_type, metadata JSONB, created_at)` is sufficient. No need for Mixpanel/Amplitude/PostHog until there's a dedicated analytics team or >1K users. | MEDIUM |

**Why NOT PostHog/Mixpanel now:** Adds a third-party dependency, privacy concerns, and cookie consent requirements. A PostgreSQL table with simple `INSERT` calls gives full data ownership. Migrate to a proper analytics platform when the product needs funnels, cohorts, or dashboards.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| LLM SDK | `openai` (with custom baseURL) | `@openrouter/sdk` | Beta, breaking changes warned, less documentation |
| LLM SDK | `openai` (with custom baseURL) | Vercel AI SDK (`ai`) | Over-abstraction for Express + vanilla React stack |
| Payments | `stripe` | Paddle, LemonSqueezy | Stripe is industry standard; team likely has experience |
| Validation | `zod` v3.x | `joi`, `yup` | Zod has superior TypeScript inference |
| Streaming | Native SSE | `socket.io` | Unidirectional streaming doesn't need WebSockets |
| Rate limiting | `express-rate-limit` | `rate-limiter-flexible` | Simpler API, sufficient for this use case |
| Metering | Prisma counter column | Stripe Usage Records | Overkill for 2-tier fixed limits |
| Analytics | PostgreSQL events table | PostHog, Mixpanel | Premature for early-stage; adds privacy complexity |

---

## Installation

### Server (new dependencies)

```bash
cd server
npm install openai stripe zod express-rate-limit
npm install -D @types/express-serve-static-core  # if not already present
```

### Frontend (upgrades only)

```bash
npm install @xyflow/react@^12.10.1
```

No new frontend libraries needed. The AI node types and ghost edges are custom React components using existing React Flow APIs.

---

## New Environment Variables

```bash
# server/.env additions

# OpenRouter
OPENROUTER_API_KEY=sk-or-...          # from openrouter.ai/keys
APP_URL=http://localhost:5173          # for HTTP-Referer header

# Stripe
STRIPE_SECRET_KEY=sk_test_...         # from Stripe dashboard
STRIPE_WEBHOOK_SECRET=whsec_...       # from Stripe CLI or dashboard
STRIPE_PRICE_ID_PRO=price_...         # Pro tier price ID from Stripe
```

---

## Prisma Schema Additions (Preview)

New models needed for this milestone:

```prisma
model User {
  // ... existing fields ...
  stripeCustomerId      String?   @unique
  stripeSubscriptionId  String?
  subscriptionTier      String    @default("free")  // "free" | "pro"
  aiCallsUsed           Int       @default(0)
  billingPeriodStart    DateTime  @default(now())
  advisors              Advisor[]
  telemetryEvents       TelemetryEvent[]
}

model Advisor {
  id           String   @id @default(cuid())
  name         String
  description  String?
  systemPrompt String
  avatarUrl    String?
  modelSlug    String   @default("anthropic/claude-sonnet-4")
  isPublic     Boolean  @default(false)
  creatorId    String
  creator      User     @relation(fields: [creatorId], references: [id])
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([creatorId])
  @@index([isPublic])
}

model TelemetryEvent {
  id        String   @id @default(cuid())
  eventType String
  metadata  Json     @default("{}")
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  createdAt DateTime @default(now())

  @@index([userId])
  @@index([eventType])
  @@index([createdAt])
}
```

---

## Sources

- [OpenRouter Quickstart](https://openrouter.ai/docs/quickstart) -- Official docs confirming OpenAI SDK compatibility
- [OpenRouter OpenAI SDK Guide](https://openrouter.ai/docs/guides/community/openai-sdk) -- baseURL configuration pattern
- [OpenRouter TypeScript SDK Docs](https://openrouter.ai/docs/sdks/typescript) -- SDK is beta, streaming support details
- [OpenRouter API Reference](https://openrouter.ai/docs/api/reference/overview) -- Chat completions endpoint spec
- [Stripe Build Subscriptions](https://docs.stripe.com/billing/subscriptions/build-subscriptions) -- Official subscription integration guide
- [Stripe Webhooks with Subscriptions](https://docs.stripe.com/billing/subscriptions/webhooks) -- Webhook event handling best practices
- [stripe-node Releases](https://github.com/stripe/stripe-node/releases) -- v20.4.1 latest, API version pinning
- [React Flow Custom Nodes](https://reactflow.dev/learn/customization/custom-nodes) -- Custom node type registration
- [xyflow/xyflow Releases](https://github.com/xyflow/xyflow/releases) -- v12.10.1 latest stable
- [Zod npm](https://www.npmjs.com/package/zod) -- v4.3.6 latest, v3.23 recommended for stability
- [express-rate-limit npm](https://www.npmjs.com/package/express-rate-limit) -- v8.3.1 latest
- [openai npm](https://www.npmjs.com/package/openai) -- v6.27.0 latest (but use v4.x for stability with OpenRouter)
