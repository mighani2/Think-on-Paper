# Think on Paper — Socratic AI Graph Integration

## What This Is

A spatial thinking tool built on React Flow where users organize thoughts as nodes and edges on an interactive canvas. The next milestone adds an AI layer that acts as a Socratic sparring partner — reading the user's graph topology and suggesting structural connections, asking probing questions, and provoking deeper thinking. All AI interactions live natively on the canvas (no chat sidebar). The AI never writes answers; it only asks questions and suggests relationships.

## Core Value

The AI must preserve the user's cognitive ownership — it asks, it doesn't answer. Every AI interaction forces the user to think, type, and decide. The spatial graph context (how ideas are linked) is what makes this different from a chatbot.

## Requirements

### Validated

- ✓ User authentication (email/password, JWT sessions) — existing
- ✓ Canvas persistence (PostgreSQL, autosave with 3s debounce) — existing
- ✓ Interactive node/edge graph editor (React Flow) — existing
- ✓ Thought nodes with inline editing, color picker, rich text notes — existing
- ✓ Group nodes with lock/unlock, drag-to-parent, resize — existing
- ✓ Custom edges with direction, thickness, labels, notes — existing
- ✓ Two visual themes (neuron/clean) — existing
- ✓ Session management (create, list, open, delete) — existing
- ✓ Alignment snapping during drag — existing

### Active

- [ ] Persona Engine — AI advisor selector with Socratic system prompt wrapper
- [ ] Advisor Node — drag advisor onto canvas, get probing questions on specific sub-graph
- [ ] Ghost Edges — AI scans full canvas to suggest missing semantic relationships
- [ ] Split-Path Provocation — right-click to get provocation question on stuck nodes
- [ ] OpenRouter LLM proxy — backend routes for LLM calls via OpenRouter (multi-model)
- [ ] Advisors database table — personas with system prompts, creator_id, is_public flag
- [ ] Subscription tiers — Free (50 AI calls/month) vs Pro (500 AI calls/month)
- [ ] Stripe integration — payment processing for Pro tier subscriptions
- [ ] Usage metering — track and enforce per-user monthly AI call limits
- [ ] Telemetry events — instrument ghost_edge_generated, ghost_edge_resolved, advisor_node_dropped, provocation_answered

### Out of Scope

- Chat sidebar or linear conversation UI — breaks spatial thinking model
- AI content generation (writing answers for users) — destroys core value proposition
- Community marketplace for personas — future milestone, but data model prepares for it
- Mobile app — web-first
- OAuth/social login — email/password sufficient for now
- Real-time collaboration — single-user canvas for now

## Context

**Existing Architecture:**
- Frontend: React 18 + TypeScript, Vite 5, Tailwind CSS 3, @xyflow/react v12
- Backend: Express 4 + Prisma 6 + PostgreSQL, JWT auth, running on port 3001
- Canvas state: Full persistence with autosave (nodes, edges, viewport, theme)
- Dev: `npm run dev:all` runs frontend + backend concurrently

**AI Integration Approach:**
- OpenRouter as LLM gateway (supports Claude, GPT-4o, Llama, etc.)
- Backend proxies all LLM calls (user never touches API keys directly)
- Graph topology sent as structured JSON payload to LLM (nodes + edges + relationships)
- Immutable Socratic system prompt wraps all persona prompts

**New Node Types Required:**
- `AdvisorNode` — non-editable avatar node representing an AI persona
- `QuestionNode` — AI-generated question node with distinct visual styling
- Ghost Edges — pulsating dashed amber edges with accept/reject buttons

**Business Model:**
- Free tier: 50 AI calls/month
- Pro tier: 500 AI calls/month via Stripe subscription
- Metering at backend proxy level

## Constraints

- **LLM Provider**: OpenRouter API — must support model selection per persona
- **No Chat UI**: All AI output must manifest as canvas elements (nodes, edges, tooltips)
- **Socratic Only**: System prompt must be immutable — personas cannot override the "never give answers" directive
- **Existing Stack**: Must extend current Express + Prisma + React Flow architecture, no rewrites
- **Graph Context**: LLM calls must include topological graph structure, not just raw text from nodes

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| OpenRouter over direct provider APIs | Flexibility to use multiple models without multiple integrations | — Pending |
| Backend proxy over BYOK | Enables metering, billing, and usage control; better UX | — Pending |
| Stripe for payments | Industry standard for subscription billing | — Pending |
| All 4 AI epics in v1 | Complete AI feature set delivers the full "Socratic partner" experience | — Pending |
| Advisors table with is_public/creator_id | Future-proofs for community marketplace without requiring migration | — Pending |
| 50/500 monthly call limits | Generous free tier for adoption, clear upgrade path | — Pending |

---
*Last updated: 2026-03-14 after initialization*
