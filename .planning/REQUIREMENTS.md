# Requirements: Think on Paper — Socratic AI Graph Integration

**Defined:** 2026-03-14
**Core Value:** The AI preserves cognitive ownership — it asks, it doesn't answer. Every interaction forces the user to think, type, and decide.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### AI Infrastructure

- [x] **AI-01**: Backend proxies all LLM calls through OpenRouter with server-side API key (user never sees keys)
- [x] **AI-02**: Backend serializes graph topology (nodes, edges, group membership) as structured JSON for LLM context — not raw text
- [x] **AI-03**: Immutable Socratic system prompt wraps all persona prompts server-side — personas cannot override the "never give answers" directive
- [x] **AI-04**: Backend supports model selection per advisor (different OpenRouter models per persona)
- [x] **AI-05**: LLM responses stream to frontend via SSE for perceived latency improvement

### Personas

- [x] **PERS-01**: User can select an active advisor persona from a dropdown in the toolbar
- [x] **PERS-02**: System ships with 4+ default advisors (e.g., "Solution Architect", "Devil's Advocate", "McKinsey Consultant", "SaaS GTM Engineer")
- [x] **PERS-03**: Advisors table stores name, system_prompt, creator_id (null for defaults), is_public flag
- [x] **PERS-04**: Backend enforces Socratic wrapper around persona prompt before sending to LLM

### Advisor Node

- [x] **ADV-01**: User can drag an Advisor avatar from the toolbar onto the canvas, creating a non-editable AdvisorNode
- [x] **ADV-02**: User can draw a standard edge from the AdvisorNode to an existing thought/group node to trigger AI analysis
- [x] **ADV-03**: System passes only the connected sub-graph (target node + its neighbors) to the LLM, not the full canvas
- [x] **ADV-04**: System generates 1-3 QuestionNodes that auto-attach via edges to the AdvisorNode
- [x] **ADV-05**: QuestionNodes have a distinct visual style (border/color) distinguishing them from user-created thoughts

### Ghost Edges

- [x] **GHOST-01**: User can click a "Scan Graph" button in the toolbar to trigger full-canvas AI analysis
- [x] **GHOST-02**: System generates 1-3 ghost edges connecting existing nodes that lack a direct relationship
- [x] **GHOST-03**: Ghost edges render as pulsating, dashed, amber-colored lines distinct from regular edges
- [x] **GHOST-04**: Each ghost edge has a label indicating the suggested relationship (e.g., "[Contradicts?]", "[Missing Dependency?]")
- [x] **GHOST-05**: Hovering over ghost edge label shows tooltip with AI rationale
- [x] **GHOST-06**: Ghost edge has accept (✓) and reject (✗) buttons — accept converts to permanent edge, reject deletes it

### Split-Path Provocation

- [x] **SPLIT-01**: User can right-click a node and select "Provoke → [Current Persona]" from context menu
- [x] **SPLIT-02**: System reads target node and its direct ancestors, generates a provocation question
- [x] **SPLIT-03**: System creates a new edge with the question as label, pointing to a newly created empty node
- [x] **SPLIT-04**: Empty node shows glowing placeholder text "Type your answer here..." forcing user to think and type

### Billing

- [x] **BILL-01**: System tracks AI call count per user per calendar month in the database
- [x] **BILL-02**: Free tier users are limited to 50 AI calls/month; Pro tier users get 500 AI calls/month
- [x] **BILL-03**: User can upgrade to Pro via Stripe Checkout (hosted payment page)
- [x] **BILL-04**: User can manage subscription (cancel, update payment) via Stripe Customer Portal
- [x] **BILL-05**: Stripe webhooks update local subscription status in real-time
- [x] **BILL-06**: User can see remaining AI calls for the current month in the UI

### Telemetry

- [x] **TEL-01**: System logs `ai_ghost_edge_generated` event with persona_used and distance_between_nodes
- [x] **TEL-02**: System logs `ai_ghost_edge_resolved` event with action_taken (accepted/rejected)
- [x] **TEL-03**: System logs `ai_advisor_node_dropped` event with persona_used
- [x] **TEL-04**: System logs `ai_provocation_answered` event with time_to_answer_seconds

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Personas Marketplace

- **MKTP-01**: User can create custom advisor personas with custom system prompts
- **MKTP-02**: User can publish custom personas to community marketplace
- **MKTP-03**: User can browse and install community-created personas

### Advanced AI

- **AAI-01**: AI can suggest node merges when two nodes express similar ideas
- **AAI-02**: AI can generate summary nodes that synthesize a cluster of thoughts
- **AAI-03**: Interaction history (accepted/rejected suggestions) improves future AI suggestions

### Collaboration

- **COLLAB-01**: Real-time multi-user canvas editing
- **COLLAB-02**: Shared advisor sessions across collaborators

## Out of Scope

| Feature | Reason |
|---------|--------|
| Chat sidebar / linear conversation UI | Breaks spatial thinking model — core guardrail |
| AI content generation (writing answers) | Destroys core value proposition of forced user thinking |
| OAuth / social login | Email/password sufficient for v1 |
| Mobile app | Web-first strategy |
| Custom persona creation (user-facing) | v2 marketplace feature; DB schema prepared with creator_id/is_public |
| WebSocket real-time collaboration | Single-user canvas for v1 |
| Direct LLM provider APIs (bypassing OpenRouter) | OpenRouter provides multi-model flexibility with single integration |
| BYOK (Bring Your Own Key) | Backend proxy model enables metering and billing |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AI-01 | Phase 1 | Complete |
| AI-02 | Phase 1 | Complete |
| AI-03 | Phase 1 | Complete |
| AI-04 | Phase 1 | Complete |
| AI-05 | Phase 1 | Complete |
| PERS-01 | Phase 2 | Complete |
| PERS-02 | Phase 2 | Complete |
| PERS-03 | Phase 1 | Complete |
| PERS-04 | Phase 1 | Complete |
| ADV-01 | Phase 2 | Complete |
| ADV-02 | Phase 2 | Complete |
| ADV-03 | Phase 2 | Complete |
| ADV-04 | Phase 2 | Complete |
| ADV-05 | Phase 2 | Complete |
| GHOST-01 | Phase 3 | Complete |
| GHOST-02 | Phase 3 | Complete |
| GHOST-03 | Phase 3 | Complete |
| GHOST-04 | Phase 3 | Complete |
| GHOST-05 | Phase 3 | Complete |
| GHOST-06 | Phase 3 | Complete |
| SPLIT-01 | Phase 3 | Complete |
| SPLIT-02 | Phase 3 | Complete |
| SPLIT-03 | Phase 3 | Complete |
| SPLIT-04 | Phase 3 | Complete |
| BILL-01 | Phase 4 | Complete |
| BILL-02 | Phase 4 | Complete |
| BILL-03 | Phase 4 | Complete |
| BILL-04 | Phase 4 | Complete |
| BILL-05 | Phase 4 | Complete |
| BILL-06 | Phase 4 | Complete |
| TEL-01 | Phase 5 | Complete |
| TEL-02 | Phase 5 | Complete |
| TEL-03 | Phase 5 | Complete |
| TEL-04 | Phase 5 | Complete |

**Coverage:**
- v1 requirements: 34 total
- Mapped to phases: 34
- Unmapped: 0

---
*Requirements defined: 2026-03-14*
*Last updated: 2026-03-14 after roadmap creation*
