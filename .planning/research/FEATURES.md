# Feature Landscape: Socratic AI Graph Integration

**Domain:** AI-augmented spatial thinking / knowledge graph with Socratic questioning
**Researched:** 2026-03-14
**Overall Confidence:** MEDIUM — unique product niche with limited direct competitors; findings synthesized from adjacent tools (InfraNodus, Miro AI, Heptabase, tldraw, Obsidian plugins)

## Table Stakes

Features users expect from an AI-augmented thinking canvas. Missing any of these and the AI layer feels broken or incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **AI question generation from graph context** | Core promise — AI reads what's on canvas and asks relevant questions. Without this, there's no AI partner. | High | Must serialize graph topology (nodes + edges + groups) into LLM-digestible format. Research shows adjacency-list or structured JSON serialization works best for LLMs. Keep payloads local to relevant subgraph to avoid context window waste. |
| **Graph-aware context injection** | Users expect AI to "see" their canvas, not just individual nodes. Miro AI and InfraNodus both provide context-aware analysis. | High | Send node content + edge relationships + group membership. Research on structured context injection (arxiv 2509.00740) shows single-call approaches with structural cues outperform iterative prompting. |
| **Accept/reject interaction for AI suggestions** | Industry standard UX for AI suggestions (Miro, Obsidian plugins, knowledge management tools all use this). Without it, AI feels forced on users. | Low | Binary accept/dismiss on ghost edges and question nodes. Log decisions for telemetry. |
| **Visual distinction of AI-generated elements** | Users must instantly know what's human vs AI. Miro uses distinct styling; InfraNodus uses color-coded clusters. | Low | Ghost edges (pulsating amber dashed), QuestionNodes (distinct visual style). Already planned in PROJECT.md. |
| **Persona/advisor selection** | Users expect to choose what kind of AI they interact with. Multi-persona is standard in LLM tools (ChatGPT custom GPTs, Character.ai). | Medium | Dropdown or drag-to-canvas selector. Each persona = system prompt + display metadata. |
| **Usage limits and feedback** | Freemium AI tools always show remaining quota. Users panic without visibility into how many AI calls remain. | Low | Counter in toolbar or settings. Clear messaging when approaching/hitting limit. |
| **Loading/streaming states for AI responses** | LLM calls take 2-10+ seconds. Without feedback, users think the app is broken. | Low | Skeleton/pulse animation on pending QuestionNodes and ghost edges. |
| **Undo/dismiss AI output** | Users must be able to remove any AI-generated element easily. Reversibility is table stakes for AI suggestions in all creative tools. | Low | Delete key on QuestionNodes, dismiss button on ghost edges. Standard React Flow node deletion. |

## Differentiators

Features that set Think on Paper apart. These create competitive moats.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Canvas-native AI (no chat sidebar)** | Every competitor (Miro, Heptabase, tldraw) puts AI in a sidebar or chat panel. Making AI output appear directly as canvas elements (nodes, edges) is genuinely novel for this category. This is THE differentiator. | High | Requires custom node types (AdvisorNode, QuestionNode) and ghost edge rendering. No existing library does this out of the box — it's custom React Flow work. |
| **Ghost edge gap detection** | InfraNodus pioneered structural hole detection in text graphs — detecting topical clusters that should be connected but aren't. Bringing this to a spatial canvas with visual ghost edges (pulsating, accept/reject) is powerful and novel. | High | LLM analyzes full graph topology, identifies semantically related but unconnected nodes, suggests edges. Must handle false positives gracefully — too many ghost edges = noise. Rate-limit suggestions (3-5 per invocation). |
| **Socratic-only constraint (immutable system prompt)** | Most AI tools generate answers. The immutable "never give answers, only ask questions" wrapper is philosophically distinct and protects cognitive ownership. No major competitor enforces this at the system prompt level. | Medium | Immutable system prompt wraps all persona prompts. Backend must enforce this — cannot be overridden by persona creators. This is an architectural decision, not just a feature. |
| **Advisor-as-node (spatial AI identity)** | Dragging an advisor onto the canvas and having it "observe" nearby nodes creates a spatial metaphor for AI interaction. No competitor does this — Miro's Sidekicks float in a panel, tldraw's agents work through chat. | Medium | AdvisorNode placed on canvas, reads nearby subgraph (nodes within proximity or same group), generates QuestionNodes attached to it. Visual identity (avatar, name, specialty). |
| **Split-path provocation** | Right-click a "stuck" node to get a provocative question that challenges assumptions. This is a micro-interaction that feels like having a real thinking partner. No direct competitor equivalent. | Medium | Context menu integration. Sends single node + its connections to LLM with provocation-focused prompt. Returns one QuestionNode attached to the target node. |
| **Subgraph-scoped AI (advisor reads local context)** | Instead of analyzing the entire canvas, the advisor reads only the subgraph it's placed near. This gives users spatial control over AI attention — a novel interaction pattern. | Medium | Proximity-based or group-based scoping. User controls what the AI "sees" by where they place the advisor. More intuitive than selecting nodes manually. |
| **Telemetry-informed ghost edge quality** | Tracking accept/reject rates on ghost edges creates a feedback loop. Over time, you can tune prompts and even fine-tune model selection based on which suggestions users actually find valuable. | Low | Log ghost_edge_generated, ghost_edge_resolved (accepted/rejected/ignored). Analyze patterns per persona, per model. |

## Anti-Features

Features to deliberately NOT build. These would undermine the product's core value or lead to scope creep.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Chat sidebar / linear conversation** | Breaks spatial thinking model. Every competitor has chat — this is not differentiation, it's regression. Linear conversation undermines the graph-native interaction model. | All AI output manifests as canvas elements (nodes, edges, tooltips). |
| **AI content generation (writing answers)** | Destroys the core "cognitive ownership" value proposition. The moment AI writes answers, users stop thinking. This is explicitly the anti-thesis of the product. | Enforce immutable Socratic system prompt. AI asks questions only. If users want answers, they use ChatGPT separately. |
| **Auto-organize / auto-layout** | Spatial arrangement IS the thinking. If AI moves nodes around, it takes away the user's spatial reasoning. Tools like Miro offer this, but it fights the "think on paper" metaphor. | Suggest connections (ghost edges) but never move nodes. User retains full spatial control. |
| **AI summarization of canvas** | Summarizing removes the need to engage with the material. Summaries are answers in disguise. | AI can ask "What's the relationship between X and Y?" but should never say "X and Y are related because..." |
| **Community marketplace for personas (v1)** | Scope creep. Data model should prepare for it (is_public, creator_id), but building the marketplace UI, moderation, and discovery features is a separate milestone. | Ship with 5-8 curated default personas. Allow custom persona creation for Pro users. Marketplace is a future milestone. |
| **Real-time collaboration with shared AI** | Multiplayer AI interactions create UX nightmares (whose AI call? whose quota? conflicting suggestions). Single-user first. | Single-user canvas. Collaboration is a separate future milestone. |
| **BYOK (Bring Your Own Key)** | Bypasses metering, billing, and quality control. Backend proxy is the right architecture for a product with subscription tiers. | Backend proxies all LLM calls through OpenRouter. User never touches API keys. |
| **Model selection UI for end users** | Exposes implementation details. Users don't care about "Claude vs GPT-4o" — they care about the persona's personality. Model selection is a creator/admin concern. | Personas have a model field set by the creator. Users pick personas, not models. |
| **Persistent AI memory across sessions** | Massive complexity (vector stores, retrieval, privacy concerns) for marginal benefit at this stage. The canvas IS the memory — it persists in PostgreSQL. | Canvas persistence serves as the "memory." AI reads the current graph state each time. |

## Feature Dependencies

```
Graph Serialization Engine
  |
  +---> Ghost Edge Detection (needs full graph topology)
  |       |
  |       +---> Ghost Edge Accept/Reject UX
  |               |
  |               +---> Telemetry (ghost_edge_resolved)
  |
  +---> Advisor Node Subgraph Scoping (needs graph traversal)
  |       |
  |       +---> Question Node Generation
  |               |
  |               +---> Telemetry (advisor_node_dropped, provocation_answered)
  |
  +---> Split-Path Provocation (needs node + neighbors)

OpenRouter Backend Proxy
  |
  +---> All AI features (every LLM call goes through proxy)
  |
  +---> Usage Metering
          |
          +---> Subscription Tiers (Free/Pro)
                  |
                  +---> Stripe Integration

Persona Engine (system prompt + Socratic wrapper)
  |
  +---> Advisor Node (visual representation of persona)
  |
  +---> Ghost Edge Detection (persona influences question style)
  |
  +---> Split-Path Provocation (persona shapes provocation tone)

Advisors Database Table
  |
  +---> Persona Selection UI
  |
  +---> Default Curated Personas (seed data)
```

## MVP Recommendation

### Phase 1: AI Foundation (build first)
1. **OpenRouter backend proxy** — all downstream AI features depend on this
2. **Graph serialization engine** — converts React Flow state to LLM-digestible JSON
3. **Persona engine with immutable Socratic wrapper** — the philosophical core
4. **Advisors database table** — storage layer for personas

### Phase 2: Core AI Interactions (the "wow" features)
5. **Advisor Node** — drag advisor onto canvas, get questions on local subgraph
6. **Question Node rendering** — visually distinct AI question nodes
7. **Ghost edge detection** — structural gap suggestions with accept/reject
8. **Split-path provocation** — right-click provocation on stuck nodes

### Phase 3: Business Model
9. **Usage metering** — track AI calls per user per month
10. **Subscription tiers** — Free (50) / Pro (500) limits
11. **Stripe integration** — payment processing

### Phase 4: Polish
12. **Telemetry events** — instrument all AI interactions
13. **Loading states** — streaming/skeleton UX for AI responses
14. **Default curated personas** — 5-8 well-crafted advisors out of the box

**Defer:** Community marketplace, real-time collaboration, persistent AI memory, auto-layout.

## Competitive Landscape Summary

| Competitor | What They Do | Think on Paper Advantage |
|------------|-------------|------------------------|
| **InfraNodus** | Text network analysis with AI gap detection and research questions | Think on Paper is spatial-first (manual canvas) vs text-analysis-first. InfraNodus auto-generates graphs from text; Think on Paper has users build graphs manually (the thinking IS the building). |
| **Miro AI (Sidekicks)** | AI agents on collaborative whiteboards | Miro is team-collaboration-first. Its AI generates content (slides, diagrams). Think on Paper is solo-thinking-first with Socratic-only AI. |
| **Heptabase** | Card-based spatial thinking for researchers | Has an AI assistant, but it's a sidebar chatbot. No graph-native AI interactions. |
| **tldraw (computer)** | AI-powered infinite canvas with agent toolkit | tldraw's AI generates and manipulates shapes. It's a creation tool, not a thinking partner. |
| **Obsidian + InfraNodus plugin** | AI graph view for note vaults | Post-hoc analysis of existing notes. Not real-time canvas interaction. |

**Key Insight:** No tool in this space combines (1) spatial canvas, (2) Socratic-only AI, and (3) graph-native AI output (no chat sidebar). This intersection is genuinely unoccupied.

## Sources

- [InfraNodus - AI Text Analysis & Insight Tool](https://infranodus.com)
- [Miro 2025 Recap - AI Innovation Workspace](https://miro.com/blog/2025-recap/)
- [tldraw Agent Starter Kit](https://tldraw.dev/starter-kits/agent)
- [InfraNodus Obsidian Graph View Plugin](https://infranodus.com/obsidian-plugin)
- [Efficient Graph Understanding with LLMs via Structured Context Injection](https://arxiv.org/html/2509.00740v1)
- [Heptabase Alternatives Comparison - Kosmik](https://www.kosmik.app/blog/heptabase-alternatives)
- [Building a Multi-Persona Chat App with LLMs](https://medium.com/researchable/building-a-multi-persona-chat-app-with-llms-prompt-engineering-reasoning-and-api-challenges-239244931c60)
- [LLM Personas - System Prompts Influence Style and Tone](https://brimlabs.ai/blog/llm-personas-how-system-prompts-influence-style-tone-and-intent/)
- [Scrintal vs Heptabase Alternative](https://scrintal.com/comparisons/heptabase-alternative)
