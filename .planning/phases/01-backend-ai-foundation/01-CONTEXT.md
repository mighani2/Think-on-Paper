# Phase 1: Backend AI Foundation - Context

**Gathered:** 2026-03-14
**Status:** Ready for planning

<domain>
## Phase Boundary

A working LLM proxy that receives graph context, enforces Socratic constraints, and streams responses — testable end-to-end via curl before any frontend work begins. Includes OpenRouter integration, graph serialization, prompt architecture, Advisors Prisma model with seed data, and SSE streaming endpoint.

</domain>

<decisions>
## Implementation Decisions

### Graph Serialization Format
- Claude's discretion on hierarchical vs flat structure — pick what works best for LLM comprehension
- Include **full node content**: title + complete rich text notes (no truncation)
- Include **full edge metadata**: label, direction, thickness, and edge notes
- **Logical structure only** — no spatial coordinates (x/y positions), LLMs don't reason well about layout
- Group membership must be represented (which nodes belong to which groups)

### Socratic Prompt Architecture
- **Immutable system prompt prefix** wraps every persona prompt — hardcoded on server, personas cannot override
- AI behavior: **questions + hints + observations** — can ask probing questions, give directional hints ("consider looking at X"), and make observations about graph structure — but never writes conclusions or solutions for the user. Guides the thinking, doesn't do the thinking.
- **Base wrapper + interaction-specific instructions** — core Socratic rules shared across all interaction types, but each type (advisor node, ghost edges, provocation) gets additional context-specific instructions
- Phase 1 implements the base Socratic wrapper; interaction-specific instructions are added in Phases 2 and 3

### Default Advisor Personas
- Ship with 4 default advisors: **Solution Architect**, **Devil's Advocate**, **McKinsey Consultant**, **SaaS GTM Engineer**
- **Strongly distinct personalities** — each has a unique communication style, not just domain focus:
  - Devil's Advocate: confrontational, challenges assumptions
  - McKinsey Consultant: structured, framework-heavy, analytical
  - Solution Architect: technical, systems-thinking oriented
  - SaaS GTM Engineer: metrics-driven, market-focused
- **Same default model for all** advisors — user can override per-request later
- Claude's discretion on which OpenRouter model to default to (best quality/cost ratio for Socratic questioning)

### Error & Rate Limit Handling
- **Friendly error messages** — hide technical details, show user-facing messages like "AI is temporarily unavailable"
- Leverage **OpenRouter's built-in fallback model strategy** — retry once with same model, then transparently fail over
- Frontend must always show a **loading indicator** (spinner/progress) during AI calls so user knows something is happening
- Claude's discretion on streaming UX (stream tokens vs reveal complete) — pick what works best for question nodes on canvas
- Claude's discretion on rate limit response format (HTTP 429 vs 200 with payload)

### Claude's Discretion
- Graph serialization structure (hierarchical vs flat JSON)
- Default OpenRouter model selection
- SSE streaming implementation details
- Rate limit response format
- Streaming UX pattern for frontend consumption

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `server/src/middleware/auth.ts`: JWT auth middleware — reuse for AI endpoint authentication
- `server/src/lib/prisma.ts`: Prisma client singleton — extend for Advisors model
- `src/lib/api.ts`: Frontend API wrapper with JWT injection — extend for AI calls
- `src/lib/canvasSerializer.ts`: DB persistence serializer — reference for graph structure (but AI serialization needs different format)

### Established Patterns
- Express routes pattern: `server/src/routes/auth.ts`, `server/src/routes/sessions.ts` — follow same pattern for AI routes
- Prisma schema at `server/prisma/schema.prisma` — add Advisors model here
- JWT auth via localStorage token + Authorization header — AI endpoints use same auth flow
- Environment variables via `dotenv` in server `.env` — add OPENROUTER_API_KEY here

### Integration Points
- New route file: `server/src/routes/ai.ts` — register in `server/src/index.ts`
- New Prisma model: `Advisor` in `schema.prisma` — run migration
- Frontend proxy: Vite proxies `/api` to `localhost:3001` — AI endpoints accessible at `/api/ai/*`

</code_context>

<specifics>
## Specific Ideas

- OpenRouter has built-in fallback model strategy — use this rather than custom retry logic
- User emphasized that loading indicators are important — users should always know the AI is working
- The "Socratic" label should be updated in thinking — it's more "guided thinking partner" than strict Socratic method. The AI guides but doesn't do the work.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-backend-ai-foundation*
*Context gathered: 2026-03-14*
