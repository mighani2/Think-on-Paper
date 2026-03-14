# Project Research Summary

**Project:** Think on Paper — Socratic AI Graph Integration
**Domain:** AI-augmented spatial thinking canvas with subscription billing
**Researched:** 2026-03-14
**Confidence:** HIGH (stack, architecture, pitfalls) / MEDIUM (features — unique niche)

## Executive Summary

Think on Paper is extending an established React Flow canvas with a Socratic AI layer — an architecturally novel combination that has no direct competitor. The recommended approach is additive: no rewrites, just new backend routes, new Prisma models, new React Flow custom node/edge types, and an OpenRouter proxy. The stack additions are minimal and deliberate: `openai` SDK (pointed at OpenRouter), `stripe` for subscriptions, `zod` for validation, and `express-rate-limit` for rate protection. All LLM interactions must be proxied through the Express backend — this is non-negotiable because it enables the immutable Socratic system prompt, usage metering, and billing enforcement.

The defining product decision — and the hardest architectural challenge — is the "canvas-native AI" constraint: AI output must manifest as spatial elements (AdvisorNodes, QuestionNodes, GhostEdges) never as a chat sidebar. This requires a graph serialization layer that converts React Flow state into structured LLM context, a prompt assembly architecture that wraps every persona in an immutable Socratic shell, and a response-to-canvas mapping layer that places AI-generated nodes correctly in 2D space. These three components form the core of the AI loop and must be built before any user-facing AI feature.

The top risks are: (1) graph context blowing the LLM's context window when canvases grow large — mitigated by subgraph extraction and compact triple serialization; (2) the Socratic system prompt being bypassed via persona prompt injection — mitigated by layered prompt architecture and output validation; and (3) usage metering race conditions enabling free-tier abuse — mitigated by atomic database operations. Autosave conflicts with async AI node insertion are a near-certain bug waiting to happen and must be explicitly designed around before building the Advisor Node feature.

## Key Findings

### Recommended Stack

The existing stack (React 18, Vite 5, Tailwind 3, Express 4, Prisma 6, PostgreSQL, JWT) handles everything. Only four new server-side packages are required. The `openai` SDK v4.x is the right choice for OpenRouter integration — the `@openrouter/sdk` is still beta with documented breaking changes, and the Vercel AI SDK adds Next.js abstractions that fight the Express + vanilla React setup. Stripe SDK should be pinned to a specific version (v17.x is the safe baseline; v20.x is production-proven as of March 2026). No new frontend libraries are needed — AdvisorNode, QuestionNode, and GhostEdge are standard React Flow custom types using the established `nodeTypes`/`edgeTypes` registration pattern already in the codebase.

**Core technologies:**
- `openai` v4.x with custom `baseURL`: LLM proxy — OpenAI SDK is OpenRouter-compatible, stable, and well-documented
- `stripe` v17.x (or v20.x pinned): Subscription billing — industry standard with mature TypeScript types
- `zod` v3.23: Request and LLM payload validation — superior TypeScript inference over joi/yup
- `express-rate-limit` v7.x: Per-route rate limiting — simple, battle-tested
- Custom Prisma usage counter: AI call metering — simpler and more controllable than Stripe Usage Records for fixed-tier limits
- Native SSE (`EventSource`): LLM streaming — unidirectional, no socket.io overhead needed
- `@xyflow/react` v12.10.1: Minor upgrade from 12.3.0 — same major version, non-breaking, includes bug fixes

### Expected Features

The research identified a genuinely unoccupied market position: no existing tool combines a spatial canvas, Socratic-only AI, and graph-native AI output (no chat sidebar). This makes the "canvas-native AI" constraint the core differentiator — it must be protected as a product principle throughout development.

**Must have (table stakes):**
- AI question generation from graph context — the core AI promise; nothing else works without it
- Graph-aware context injection — AI must "see" the canvas structure, not just individual nodes
- Accept/reject interaction for AI suggestions — industry UX standard for AI tools
- Visual distinction of AI-generated elements — users must instantly know human vs AI content
- Persona/advisor selection — users expect control over what kind of AI they interact with
- Usage limits with visible feedback — freemium AI tools always surface quota status
- Loading/streaming states — LLM calls take 2-10 seconds; silence reads as broken
- Undo/dismiss for AI output — reversibility is table stakes in all creative AI tools

**Should have (competitive differentiators):**
- Canvas-native AI with no chat sidebar — THE differentiator; every competitor uses sidebars
- Ghost edge gap detection — structural hole detection visualized as pulsating suggested connections
- Socratic-only constraint enforced at the system prompt level — philosophical differentiation
- Advisor-as-node spatial metaphor — drag a persona onto the canvas, it reads the local subgraph
- Split-path provocation — right-click a stuck node for a challenging question
- Subgraph-scoped AI attention — users control what the AI sees via spatial placement
- Telemetry-informed ghost edge quality — accept/reject tracking for prompt tuning

**Defer (v2+):**
- Community persona marketplace — data model should prepare for it (`isPublic`, `creatorId`), but marketplace UI is a separate milestone
- Real-time collaboration with shared AI — multiplayer AI creates quota and conflict nightmares
- Persistent AI memory across sessions — the canvas in PostgreSQL IS the memory; vector stores add complexity for marginal gain
- BYOK (Bring Your Own Key) — bypasses billing and quality control

### Architecture Approach

The architecture is strictly additive: four new backend subsystems (OpenRouterClient, PromptAssembler, UsageGate middleware, StripeService) layered onto the existing Express + Prisma setup, plus three new React Flow node/edge types (AdvisorNode, QuestionNode, GhostEdge) extending the existing ThinkingBoard. The frontend is the single source of truth for canvas state — the backend returns AI content (question text, suggested edge endpoints) and the frontend inserts it into React Flow state. This is critical to avoid autosave conflicts. All LLM calls go through the backend proxy; the frontend never touches the OpenRouter API key.

**Major components:**
1. **GraphSerializer** (frontend) — converts React Flow state to compact LLM-digestible JSON; strips all visual metadata; supports subgraph extraction (1-2 hops from focal node)
2. **PromptAssembler** (backend) — enforces the layered prompt architecture: immutable Socratic wrapper → persona system prompt → task instruction → serialized graph context
3. **UsageGate middleware** (backend) — single enforcement point on all `/api/ai/*` routes; atomic counter check against tier limits; increments after LLM call succeeds
4. **AdvisorNode / QuestionNode / GhostEdge** (frontend) — custom React Flow types; placement uses radial positioning to avoid overlaps; `data.placedByAI = true` flag skips group reparenting logic
5. **StripeService** (backend) — Checkout Sessions for upgrades, Customer Portal for self-service, webhook handler for subscription lifecycle events

**New Prisma models required:** `Advisor`, `Subscription`, `UsageRecord`, `TelemetryEvent`

### Critical Pitfalls

1. **Graph context blows context window** — serialize compact triples (`"A" --[label]--> "B"`), extract subgraphs (1-2 hops), strip all visual metadata, enforce a 2K token budget. Monitor `prompt_tokens` in OpenRouter responses; alert if median exceeds 3K.

2. **Socratic system prompt bypassed via persona injection** — place Socratic rules in both the system message AND as a suffix on every user message. Validate all LLM output before rendering: reject responses without question marks or over 200 words. Limit user-created persona prompts to 500 characters.

3. **Usage metering race conditions** — use atomic DB operations: `UPDATE usage SET count = count + 1 WHERE userId = ? AND count < limit RETURNING count`. If no row returned, reject. Never check the limit in the frontend.

4. **Autosave conflicts with AI node insertion** — the backend returns content; the frontend inserts into React Flow state; autosave captures the combined result. The backend must never mutate `nodes`/`edges` JSON directly. Add session versioning (`version INT`) to reject stale saves.

5. **Stripe webhook idempotency** — store processed event IDs (`INSERT ... ON CONFLICT DO NOTHING`). Always verify webhook signatures via `stripe.webhooks.constructEvent()`. Keep handlers under 5 seconds.

## Implications for Roadmap

Research is unanimous on build order: the backend foundation must precede the canvas UX, and the canvas UX must precede billing. Dependencies flow strictly downward.

### Phase 1: Backend Foundation + AI Proxy

**Rationale:** Everything downstream depends on the database schema and LLM connectivity being established first. The OpenRouter proxy, PromptAssembler, and UsageGate are the infrastructure that all AI features sit on top of. There is no value in building canvas UI without working backend endpoints.

**Delivers:** Working LLM proxy testable via curl; advisor CRUD; database schema for all new models; Socratic prompt architecture enforced server-side.

**Addresses:** Graph serialization (backend validation layer), persona engine, immutable Socratic wrapper.

**Avoids:** API key exposure (server-only keys from day one), prompt injection (architecture designed before any persona CRUD), usage race conditions (atomic counter in UsageGate before any endpoint is exposed).

**Stack used:** `openai` SDK, `zod` validation, `express-rate-limit`, Prisma schema migrations.

**Research flag:** Standard patterns — well-documented OpenRouter + Express integration. Skip research-phase.

### Phase 2: Canvas AI Loop

**Rationale:** This is the product's core experience and the largest implementation phase. It requires Phase 1's backend endpoints to exist. GraphSerializer (frontend), AIService (frontend API client), and the three new React Flow types (AdvisorNode, QuestionNode, GhostEdge) all build on the backend established in Phase 1.

**Delivers:** Full AI loop working on canvas — drag an advisor, get question nodes; trigger ghost edge scan, get suggested connections with accept/reject; right-click provocation; usage counter visible in toolbar.

**Addresses:** Canvas-native AI (no sidebar), advisor-as-node spatial metaphor, ghost edge detection, split-path provocation, visual distinction of AI elements, loading states.

**Avoids:** Context window explosion (GraphSerializer with subgraph extraction and token budgets), autosave conflicts (frontend-as-source-of-truth, AI nodes inserted via React Flow state), position placement bugs (radial positioning utility, `placedByAI` flag), React Flow performance (React.memo on all AI node types, nodeTypes/edgeTypes defined outside component).

**Research flag:** Needs careful attention — graph serialization format and response-to-canvas mapping have no established library patterns. The GraphSerializer is the most architecturally novel component. Consider a spike/validation step before full implementation.

### Phase 3: Subscription Billing

**Rationale:** Billing should only be added after core AI features are demonstrably working. Building payment infrastructure before the product exists wastes effort and complicates development. Free tier (50 calls/month) works during Phases 1-2.

**Delivers:** Stripe Checkout for Pro upgrades, Customer Portal for self-service management, webhook handling for subscription lifecycle, frontend upgrade flow, tier limits enforced by UsageGate.

**Addresses:** Free (50 calls) / Pro (500 calls) tiers, usage feedback, graceful 429 handling.

**Avoids:** Stripe webhook idempotency (event deduplication table from day one), hardcoded pricing (store tier limits in database, not code constants), usage reset timing (align with Stripe billing period, not calendar months).

**Stack used:** `stripe` SDK, Prisma Subscription model, raw body parsing for webhook route.

**Research flag:** Standard patterns — Stripe subscription integration is extremely well-documented. Skip research-phase.

### Phase 4: Telemetry and Polish

**Rationale:** Instrument only after AI features are stable. Adding telemetry to a moving target wastes effort. This phase also hardens error handling, adds interaction history for ghost edge feedback loops, and ships default curated personas.

**Delivers:** `TelemetryEvent` logging across all AI interactions, ghost edge accept/reject tracking with feedback loop to LLM context, error UX for LLM failures, 5-8 curated default advisors, streaming placeholder UX.

**Addresses:** Telemetry-informed ghost edge quality, error handling, loading states polish.

**Avoids:** Ghost edge repetition (interaction history table, rejected suggestions fed back into prompt context), missing error UX (map all OpenRouter error codes to user-friendly messages).

**Research flag:** Standard patterns — telemetry and error handling are well-documented. Skip research-phase.

### Phase Ordering Rationale

- **Phase 1 before Phase 2:** The LLM proxy, prompt architecture, and database schema are hard dependencies for every AI feature. No canvas work is possible without them.
- **Phase 2 before Phase 3:** Billing gates access to features that must exist first. Free tier covers development; adding payment complexity before the product works is premature.
- **Phase 3 before Phase 4:** Telemetry should measure stable features. Instrumenting an unfinished AI loop produces noisy, misleading data.
- **Separation of canvas AI (Phase 2) from billing (Phase 3):** These are independent subsystems that share only the UsageGate middleware. Keeping them in separate phases reduces risk and allows each to be validated independently.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 2 (Canvas AI Loop):** The GraphSerializer format and response-to-canvas placement algorithms are novel. No established library covers graph-to-LLM-context serialization for React Flow specifically. Plan a validation spike for the serialization format before full implementation.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Backend Foundation):** OpenRouter + Express + Prisma integration has clear documentation and reference implementations.
- **Phase 3 (Stripe Billing):** Stripe subscription integration is among the best-documented patterns in SaaS development.
- **Phase 4 (Telemetry/Polish):** Standard logging, error handling, and UI polish patterns apply directly.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All recommendations backed by official docs; version choices are conservative and well-justified |
| Features | MEDIUM | Unique product niche with no direct competitors; feature set inferred from adjacent tools (InfraNodus, Miro AI, Heptabase). Core differentiators are well-reasoned but market validation needed. |
| Architecture | HIGH | Additive design is well-suited to the existing codebase; component boundaries are clear; all patterns have reference implementations |
| Pitfalls | HIGH | Most critical pitfalls (context window, prompt injection, race conditions, autosave conflicts) are directly observed in the codebase or backed by authoritative sources (OWASP, React Flow docs, Stripe docs) |

**Overall confidence:** HIGH

### Gaps to Address

- **Ghost edge LLM prompt quality:** Research recommends 3-5 suggestions per invocation to avoid noise, but the optimal prompt structure for detecting semantic gaps in a visual canvas is not well-documented. Plan for prompt iteration during Phase 2.
- **Subgraph proximity algorithm:** The "nearby nodes" detection for AdvisorNode spatial scoping (how to define "nearby" — Euclidean distance vs graph hops vs group membership) needs a concrete decision before Phase 2 implementation. Recommend defaulting to group membership first, then 2-hop graph traversal, then proximity radius as a fallback.
- **OpenRouter provider consistency:** Provider routing inconsistency is documented anecdotally but not with hard data. Pin Anthropic as the primary provider for all default personas; monitor provider field in OpenRouter response headers from the first deployment.
- **Usage reset alignment for free users:** Calendar-month reset on UTC 1st is the simplest approach for free tier; validate this is acceptable before launch.

## Sources

### Primary (HIGH confidence)
- [OpenRouter Quickstart](https://openrouter.ai/docs/quickstart) — SDK compatibility, baseURL configuration pattern
- [OpenRouter API Reference](https://openrouter.ai/docs/api/reference/overview) — Chat completions endpoint spec, error codes
- [Stripe Build Subscriptions](https://docs.stripe.com/billing/subscriptions/build-subscriptions) — Checkout + webhook flow
- [Stripe Webhook Integration](https://docs.stripe.com/billing/subscriptions/webhooks) — Event handling and idempotency
- [React Flow Custom Nodes](https://reactflow.dev/learn/customization/custom-nodes) — Custom node type registration
- [React Flow Performance Guide](https://reactflow.dev/learn/advanced-use/performance) — Memoization requirements
- [OWASP Top 10 LLM 2025 - Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) — Socratic wrapper security
- [Graph Context Injection for LLMs](https://arxiv.org/html/2509.00740v1) — Structured serialization outperforms iterative prompting
- [Knowledge Graph + LLMs Research](https://www.sciencedirect.com/science/article/pii/S0950705125001078) — Linearized triples outperform verbose JSON

### Secondary (MEDIUM confidence)
- [InfraNodus](https://infranodus.com) — Ghost edge gap detection competitive reference
- [Miro AI 2025 Recap](https://miro.com/blog/2025-recap/) — Competitor AI canvas patterns
- [tldraw Agent Starter Kit](https://tldraw.dev/starter-kits/agent) — Competitor canvas AI approach
- [OpenRouter Review 2026](https://deepreviewai.com/reviews/2026-02-05_openrouter-review/) — Provider routing inconsistency reports
- [LLM Proxy Rate Limiting Architecture](https://api7.ai/learning-center/api-gateway-guide/api-gateway-proxy-llm-requests) — 340% overrun stat for unmetered multi-tenant LLM systems
- [SaaS Stripe Integration Guide](https://designrevision.com/blog/saas-stripe-integration) — Hardcoded pricing anti-pattern
- [Streaming LLM UI Patterns](https://dev.to/pockit_tools/the-complete-guide-to-streaming-llm-responses-in-web-applications-from-sse-to-real-time-ui-3534) — Placeholder-then-replace UX pattern

---
*Research completed: 2026-03-14*
*Ready for roadmap: yes*
