# Architecture Patterns

**Domain:** Socratic AI graph integration for spatial thinking tool
**Researched:** 2026-03-14

## Recommended Architecture

The AI integration adds four new subsystems to the existing Express + React Flow stack. The design principle is **additive extension** -- no rewrites, just new routes, new Prisma models, new React Flow node/edge types, and a thin LLM proxy layer.

```
+------------------------------------------------------------------+
|  FRONTEND (React + React Flow)                                    |
|                                                                   |
|  ThinkingBoard                                                    |
|    +-- ThoughtNode (existing)                                     |
|    +-- GroupNode (existing)                                       |
|    +-- AdvisorNode (NEW) ---- drops onto canvas, triggers AI      |
|    +-- QuestionNode (NEW) --- renders AI-generated questions       |
|    +-- GhostEdge (NEW) ------ pulsating suggested connections     |
|                                                                   |
|  AdvisorPanel (NEW) --------- persona selector UI                 |
|  UsageMeter (NEW) ----------- shows remaining AI calls            |
|                                                                   |
|  GraphSerializer (NEW) ------ extracts topology for LLM context   |
|  AIService (NEW) ------------ API client for /api/ai/* routes     |
+------------------------------------------------------------------+
                          |  HTTP (JWT auth)
                          v
+------------------------------------------------------------------+
|  BACKEND (Express + Prisma)                                       |
|                                                                   |
|  /api/ai/ask ----------- Advisor question generation              |
|  /api/ai/ghost-edges --- Full-canvas edge suggestion              |
|  /api/ai/provoke ------- Split-path provocation                   |
|                                                                   |
|  UsageGate middleware --- checks monthly limit before LLM call    |
|  PromptAssembler -------- wraps persona + Socratic shell + graph  |
|  OpenRouterClient ------- proxies to OpenRouter API               |
|                                                                   |
|  /api/advisors ---------- CRUD for advisor personas               |
|  /api/subscription ------ Stripe checkout + portal + status       |
|  /api/webhooks/stripe --- Stripe webhook receiver                 |
|                                                                   |
|  Prisma Models (NEW):                                             |
|    Advisor, Subscription, UsageRecord, TelemetryEvent             |
+------------------------------------------------------------------+
                          |
          +---------------+---------------+
          v                               v
  +----------------+           +---------------------+
  |  PostgreSQL    |           |  OpenRouter API      |
  |  (existing DB) |           |  api.openrouter.ai   |
  +----------------+           +---------------------+
                                          |
                                    +-----+-----+
                                    | Claude     |
                                    | GPT-4o     |
                                    | Llama      |
                                    | etc.       |
                                    +------------+
```

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| **GraphSerializer** (frontend) | Converts React Flow nodes/edges into structured JSON topology for LLM context | ThinkingBoard state, AIService |
| **AIService** (frontend) | API client for all `/api/ai/*` endpoints, handles streaming responses | Express backend via fetch |
| **AdvisorNode** (frontend) | Custom React Flow node type; non-editable avatar that triggers AI calls on drop | ThinkingBoard, AIService, GraphSerializer |
| **QuestionNode** (frontend) | Custom React Flow node type; renders AI-generated Socratic questions | ThinkingBoard (created by AI response handler) |
| **GhostEdge** (frontend) | Custom React Flow edge type; pulsating amber dashed edge with accept/reject | ThinkingBoard, CustomEdge (promotes to on accept) |
| **UsageMeter** (frontend) | Displays remaining AI calls for current billing period | `/api/subscription/status` endpoint |
| **AdvisorPanel** (frontend) | Sidebar/popover for browsing and selecting advisor personas | `/api/advisors` endpoint |
| **UsageGate** (backend middleware) | Checks user's monthly AI call count against tier limit before allowing LLM call | Prisma UsageRecord table, Subscription table |
| **PromptAssembler** (backend) | Constructs final LLM prompt: immutable Socratic wrapper + persona system prompt + serialized graph context | OpenRouterClient, Advisor table |
| **OpenRouterClient** (backend) | HTTP client wrapping OpenRouter chat completions API with error handling and streaming | OpenRouter external API |
| **StripeService** (backend) | Creates Checkout sessions, manages customer portal, processes webhooks | Stripe API, Prisma Subscription table |
| **AI Routes** (backend) | Express router handling `/api/ai/ask`, `/api/ai/ghost-edges`, `/api/ai/provoke` | UsageGate, PromptAssembler, OpenRouterClient, Prisma |
| **Advisor Routes** (backend) | CRUD for advisor personas with `is_public` / `creator_id` scoping | Prisma Advisor table |
| **Subscription Routes** (backend) | Checkout session creation, portal redirect, usage status | StripeService, Prisma |
| **Stripe Webhook Route** (backend) | Receives `checkout.session.completed`, `customer.subscription.updated/deleted` events | StripeService, Prisma Subscription table |

### Data Flow

**AI Question Generation (Advisor Node Drop):**

```
1. User drags AdvisorNode onto canvas near target nodes
2. ThinkingBoard.onNodeDragStop() detects AdvisorNode placement
3. GraphSerializer.serializeSubgraph(nearbyNodes, edges) builds context JSON
4. AIService.askAdvisor({ advisorId, graphContext, targetNodeIds }) -> POST /api/ai/ask
5. UsageGate middleware: query UsageRecord count for user+month, compare to tier limit
   - If over limit: return 429 with { error, remaining: 0, upgradeUrl }
   - If under limit: call next()
6. PromptAssembler builds messages array:
   - system: SOCRATIC_WRAPPER (immutable) + advisor.systemPrompt
   - user: serialized graph context + "Ask probing questions about these ideas"
7. OpenRouterClient.chatCompletion({ model: advisor.model, messages }) -> OpenRouter API
8. Response parsed: extract questions array
9. UsageRecord created (userId, type: 'advisor_ask', tokensUsed, advisorId)
10. Response returned to frontend: { questions: [...], remaining: N }
11. Frontend creates QuestionNode(s) on canvas, connected to target nodes
12. Autosave persists new nodes/edges
```

**Ghost Edge Suggestion (Full Canvas Scan):**

```
1. User triggers ghost edge scan (toolbar button or auto-trigger after N nodes)
2. GraphSerializer.serializeFullGraph(allNodes, allEdges) builds complete topology
3. AIService.suggestGhostEdges({ graphContext }) -> POST /api/ai/ghost-edges
4. UsageGate checks limit (same as above)
5. PromptAssembler builds messages:
   - system: SOCRATIC_WRAPPER + ghost-edge-specific instructions
   - user: full graph JSON + "Suggest missing semantic connections"
6. LLM returns suggested edges: [{ sourceId, targetId, reason }]
7. Frontend renders GhostEdge instances (amber pulsating dashed)
8. User accepts -> GhostEdge promoted to CustomEdge; rejects -> GhostEdge removed
9. TelemetryEvent logged: ghost_edge_generated, ghost_edge_resolved
```

**Subscription Flow:**

```
1. User clicks "Upgrade to Pro" -> frontend calls POST /api/subscription/checkout
2. Backend creates Stripe Checkout Session with price_id for Pro tier
3. Frontend redirects to Stripe-hosted checkout page
4. On success, Stripe sends webhook: checkout.session.completed
5. Webhook handler: create/update Subscription record in Prisma
6. UsageMeter component polls GET /api/subscription/status
7. UsageGate reads Subscription to determine tier limit (50 vs 500)
```

**Usage Metering (Internal, Not Stripe Meters):**

```
For the Free/Pro 50/500 model, Stripe meters are overkill.
Instead, use a simple UsageRecord table in PostgreSQL:

1. Every AI call -> INSERT UsageRecord (userId, type, createdAt)
2. UsageGate: SELECT COUNT(*) WHERE userId = ? AND createdAt >= firstOfMonth
3. Compare count to tier limit from Subscription table
4. Return remaining count in every AI response header: X-AI-Remaining

This is simpler, cheaper, and fully under your control.
Stripe meters are designed for pay-per-unit billing at scale.
Fixed-tier limits are better served by local counting.
```

## Graph-to-Prompt Serialization Format

The serialization layer is the most architecturally novel component. It transforms React Flow's visual state into structured LLM context.

### Recommended Format

```typescript
interface GraphContext {
  nodes: {
    id: string;
    label: string;        // node title text
    content: string;      // rich text notes (stripped to plain text)
    group?: string;       // parent group label if nested
    connections: {
      to: string[];       // labels of connected nodes (outgoing)
      from: string[];     // labels of connected nodes (incoming)
    };
  }[];
  groups: {
    label: string;
    children: string[];   // node labels within group
  }[];
  edgeLabels: {
    from: string;         // source node label
    to: string;           // target node label
    label?: string;       // edge label if present
  }[];
  metadata: {
    totalNodes: number;
    totalEdges: number;
    totalGroups: number;
    isolatedNodes: string[];  // nodes with zero connections
  };
}
```

### Why This Format

- **Labels over IDs in prompt**: LLMs reason better about semantic content than opaque IDs. Use IDs for response mapping, labels for prompt context.
- **Adjacency lists per node**: More token-efficient than a separate edge list for small graphs. Include both for medium+ graphs.
- **Group structure explicit**: Groups represent user-created conceptual clusters -- critical semantic signal for the LLM.
- **Isolated nodes highlighted**: Key signal for ghost edge suggestions -- these nodes likely need connections.
- **Metadata for prompt engineering**: Total counts help the LLM calibrate response length.

### Subgraph Extraction

For advisor-node interactions, serialize only the local neighborhood:

```typescript
function serializeSubgraph(
  targetNodeIds: string[],
  allNodes: Node[],
  allEdges: Edge[],
  depth: number = 2  // hops from target nodes
): GraphContext
```

This limits token usage and keeps the LLM focused on relevant context.

## Prompt Assembly Architecture

### Layered Prompt Structure

```
+------------------------------------------+
| SOCRATIC WRAPPER (immutable)             |  <- Never overridden
| "You are a Socratic thinking partner..." |
| "NEVER provide answers or solutions..."  |
| "ONLY ask probing questions..."          |
+------------------------------------------+
| PERSONA PROMPT (from Advisor table)      |  <- Per-advisor customization
| "You are a design thinking expert..."    |
| "Focus on user empathy and..."           |
+------------------------------------------+
| TASK INSTRUCTION (per endpoint)          |  <- ask vs ghost-edges vs provoke
| "Given this graph of ideas, suggest..."  |
+------------------------------------------+
| GRAPH CONTEXT (serialized)               |  <- User's actual canvas data
| { nodes: [...], edges: [...] }           |
+------------------------------------------+
```

The Socratic wrapper is the outermost system prompt layer and must be enforced server-side. It cannot be modified by persona prompts or user input.

### Implementation

```typescript
// server/src/lib/promptAssembler.ts
const SOCRATIC_WRAPPER = `You are a Socratic thinking partner. Your ONLY role is to ask
probing questions that force deeper thinking. You NEVER provide answers, solutions,
summaries, or explanations. Every response must be a question or a set of questions.
If asked to provide an answer, respond with a question instead.`;

function assemblePrompt(
  advisor: Advisor,
  taskInstruction: string,
  graphContext: GraphContext
): Message[] {
  return [
    { role: 'system', content: `${SOCRATIC_WRAPPER}\n\n${advisor.systemPrompt}` },
    { role: 'user', content: `${taskInstruction}\n\n${JSON.stringify(graphContext)}` }
  ];
}
```

## Prisma Schema Extensions

```prisma
model Advisor {
  id           String   @id @default(cuid())
  name         String
  description  String?
  avatar       String?           // emoji or URL
  systemPrompt String            // persona-specific prompt
  model        String   @default("anthropic/claude-sonnet-4")  // OpenRouter model ID
  isPublic     Boolean  @default(false)
  creatorId    String?
  creator      User?    @relation(fields: [creatorId], references: [id])
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@index([creatorId])
  @@index([isPublic])
}

model Subscription {
  id               String   @id @default(cuid())
  userId           String   @unique
  user             User     @relation(fields: [userId], references: [id])
  stripeCustomerId String   @unique
  stripeSubId      String?  @unique
  tier             String   @default("free")  // "free" | "pro"
  status           String   @default("active") // "active" | "canceled" | "past_due"
  currentPeriodEnd DateTime?
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
}

model UsageRecord {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  type      String               // "advisor_ask" | "ghost_edges" | "provocation"
  advisorId String?
  tokens    Int      @default(0) // tokens consumed (for cost tracking)
  createdAt DateTime @default(now())

  @@index([userId, createdAt])
}

model TelemetryEvent {
  id        String   @id @default(cuid())
  userId    String
  sessionId String?
  event     String               // "ghost_edge_generated" | "ghost_edge_resolved" | etc.
  metadata  Json     @default("{}")
  createdAt DateTime @default(now())

  @@index([userId, createdAt])
  @@index([event])
}
```

## Patterns to Follow

### Pattern 1: Backend-Only LLM Proxy
**What:** All LLM API calls go through the Express backend. The frontend never has an OpenRouter API key.
**When:** Always. No exceptions.
**Why:** Enables metering, billing enforcement, prompt security (immutable Socratic wrapper), and cost control.

```typescript
// server/src/lib/openRouterClient.ts
import fetch from 'node-fetch';

interface ChatRequest {
  model: string;
  messages: { role: string; content: string }[];
  temperature?: number;
  max_tokens?: number;
}

export async function chatCompletion(req: ChatRequest) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.APP_URL || 'https://thinkonpaper.app',
      'X-OpenRouter-Title': 'Think on Paper',
    },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`OpenRouter error ${res.status}: ${err.error?.message || 'Unknown'}`);
  }
  return res.json();
}
```

### Pattern 2: Middleware-Based Usage Gating
**What:** An Express middleware that checks usage before any AI route handler executes.
**When:** Applied to all `/api/ai/*` routes.
**Why:** Single enforcement point. Cannot be bypassed by adding new AI endpoints without the middleware.

```typescript
// server/src/middleware/usageGate.ts
const TIER_LIMITS = { free: 50, pro: 500 };

export async function usageGate(req: AuthRequest, res: Response, next: NextFunction) {
  const subscription = await prisma.subscription.findUnique({ where: { userId: req.userId } });
  const tier = subscription?.tier || 'free';
  const limit = TIER_LIMITS[tier];

  const startOfMonth = new Date();
  startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);

  const count = await prisma.usageRecord.count({
    where: { userId: req.userId, createdAt: { gte: startOfMonth } }
  });

  if (count >= limit) {
    return res.status(429).json({ error: 'Monthly AI limit reached', remaining: 0, tier, limit });
  }

  req.aiRemaining = limit - count;
  next();
}
```

### Pattern 3: Response-to-Canvas Mapping
**What:** AI responses are parsed and mapped back to canvas operations (create nodes, create edges).
**When:** Every AI endpoint response triggers canvas mutations.
**Why:** The "no chat sidebar" constraint means all AI output must become spatial elements.

```typescript
// Frontend: after receiving AI response
function handleAdvisorResponse(response: AdvisorResponse, advisorNode: Node) {
  const newNodes = response.questions.map((q, i) => ({
    id: `question-${Date.now()}-${i}`,
    type: 'questionNode',
    position: calculateRadialPosition(advisorNode.position, i, response.questions.length),
    data: { question: q.text, advisorId: advisorNode.data.advisorId },
  }));

  const newEdges = newNodes.map(n => ({
    id: `edge-${advisorNode.id}-${n.id}`,
    source: advisorNode.id,
    target: n.id,
    type: 'default',
  }));

  setNodes(nds => [...nds, ...newNodes]);
  setEdges(eds => [...eds, ...newEdges]);
}
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Client-Side LLM Calls
**What:** Letting the frontend call OpenRouter directly with a user-provided or embedded API key.
**Why bad:** Cannot enforce Socratic wrapper, cannot meter usage, API key exposure, no billing control.
**Instead:** Always proxy through Express backend.

### Anti-Pattern 2: Stripe Meters for Fixed-Tier Limits
**What:** Using Stripe's Billing Meters API to track 50/500 monthly calls.
**Why bad:** Stripe meters are designed for pay-per-unit billing (charge $0.01 per API call). For fixed tiers with hard limits, you need a local counter that can synchronously block requests. Stripe meter events are asynchronous and not designed for real-time enforcement.
**Instead:** Use a `UsageRecord` table in PostgreSQL with a simple COUNT query in the UsageGate middleware.

### Anti-Pattern 3: Storing Full LLM Responses in Session Data
**What:** Persisting AI-generated question text in the same JSON blob as regular nodes/edges.
**Why bad:** Inflates session payload, mixes user-created content with AI-generated content, makes it impossible to distinguish user work from AI suggestions.
**Instead:** QuestionNodes and GhostEdges should have a `source: 'ai'` field. The autosave serializer already handles all node types -- just ensure the type field is preserved.

### Anti-Pattern 4: Monolithic AI Route Handler
**What:** One massive route handler that does auth check, usage gating, prompt assembly, LLM call, response parsing, and telemetry in a single function.
**Why bad:** Untestable, hard to modify individual steps, violates single responsibility.
**Instead:** Compose middleware (auth -> usageGate) and separate concerns (PromptAssembler, OpenRouterClient, TelemetryLogger).

### Anti-Pattern 5: Sending Raw React Flow State to LLM
**What:** Serializing the entire React Flow nodes/edges arrays (with positions, styles, handles, etc.) as LLM context.
**Why bad:** Wastes tokens on visual metadata the LLM cannot use (x/y positions, CSS classes, handle configs). Increases cost and reduces response quality.
**Instead:** Use GraphSerializer to extract only semantic content: labels, text content, connection topology, group membership.

## Backend Route Structure

```
server/src/
  routes/
    auth.ts          (existing)
    sessions.ts      (existing)
    ai.ts            (NEW) - /api/ai/ask, /api/ai/ghost-edges, /api/ai/provoke
    advisors.ts      (NEW) - /api/advisors CRUD
    subscription.ts  (NEW) - /api/subscription/checkout, /api/subscription/portal, /api/subscription/status
    webhooks.ts      (NEW) - /api/webhooks/stripe (raw body parsing, no JWT)
  middleware/
    auth.ts          (existing)
    usageGate.ts     (NEW)
  lib/
    prisma.ts        (existing)
    openRouterClient.ts   (NEW)
    promptAssembler.ts    (NEW)
    graphSerializer.ts    (NEW) - optional server-side validation of graph context
    stripeService.ts      (NEW)
    telemetry.ts          (NEW)
```

### Webhook Route Note

The Stripe webhook route needs raw body access for signature verification. It must be registered **before** `express.json()` middleware, or use a route-specific raw body parser:

```typescript
// In server/src/index.ts
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), webhookHandler);
// THEN
app.use(express.json({ limit: '10mb' }));
```

## Frontend Component Structure

```
src/
  components/board/
    ThinkingBoard.tsx     (existing, extended)
    ThoughtNode.tsx       (existing)
    GroupNode.tsx          (existing)
    AdvisorNode.tsx        (NEW) - custom React Flow node for AI persona
    QuestionNode.tsx       (NEW) - custom React Flow node for AI questions
    GhostEdge.tsx          (NEW) - custom React Flow edge with accept/reject
    CustomEdge.tsx         (existing)
    BoardToolbar.tsx       (existing, extended with ghost-edge trigger)
    AdvisorPanel.tsx       (NEW) - persona browser/selector
  hooks/
    useAI.ts               (NEW) - manages AI call state, loading, errors
    useUsage.ts            (NEW) - tracks remaining AI calls
    useBoardTheme.ts       (existing)
    useAutosave.ts         (existing)
  lib/
    api.ts                 (existing, extended with AI + subscription endpoints)
    graphSerializer.ts     (NEW) - React Flow state -> GraphContext
    canvasSerializer.ts    (existing)
```

## Suggested Build Order

Dependencies flow downward. Each layer depends on the one above it being complete.

```
Phase 1: Database + Backend Foundation
  1a. Prisma schema migration (Advisor, Subscription, UsageRecord, TelemetryEvent)
  1b. OpenRouterClient (standalone, testable with curl)
  1c. PromptAssembler (pure function, unit testable)
  1d. Advisor routes (CRUD, seed default advisors)
  -> Checkpoint: can create advisors and call OpenRouter from backend

Phase 2: AI Core Loop
  2a. UsageGate middleware
  2b. AI routes (/api/ai/ask, /api/ai/ghost-edges, /api/ai/provoke)
  2c. GraphSerializer (frontend)
  2d. AIService (frontend API client)
  -> Checkpoint: can make AI calls from frontend, usage is counted

Phase 3: Canvas Integration
  3a. AdvisorNode (React Flow custom node type)
  3b. QuestionNode (React Flow custom node type)
  3c. GhostEdge (React Flow custom edge type)
  3d. AdvisorPanel (persona selector UI)
  3e. ThinkingBoard extensions (register new types, handle AI responses)
  3f. UsageMeter component
  -> Checkpoint: full AI loop works on canvas

Phase 4: Billing
  4a. StripeService (checkout sessions, customer portal)
  4b. Subscription routes
  4c. Stripe webhook handler
  4d. Frontend upgrade flow
  -> Checkpoint: users can subscribe and limits are enforced

Phase 5: Telemetry + Polish
  5a. TelemetryEvent logging across all AI endpoints
  5b. Ghost edge accept/reject tracking
  5c. Error handling hardening
  5d. Rate limiting (beyond usage gates)
```

**Build order rationale:**
- Phase 1 first because everything depends on the data model and LLM connectivity.
- Phase 2 before Phase 3 because the frontend canvas integration needs working backend endpoints.
- Phase 3 is the largest phase -- the canvas UX is the core product experience.
- Phase 4 after Phase 3 because billing without features to gate is pointless, and free tier works during development.
- Phase 5 last because telemetry and polish are valuable but not blocking.

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|--------------|--------------|-------------|
| LLM proxy latency | Direct fetch to OpenRouter, ~2-5s per call | Same, OpenRouter handles scaling | Add response caching for repeated graph patterns |
| Usage counting | Simple COUNT query per request | Add Redis cache for current month count | Denormalize count into Subscription row, update async |
| Graph serialization | Serialize in browser, send full JSON | Same, typical graphs <100 nodes | Limit max nodes sent to LLM (~200), paginate large canvases |
| Stripe webhooks | Direct processing in request handler | Same | Move to background queue (Bull/BullMQ) |
| Database connections | Prisma default pool (5 connections) | Increase pool size, add connection pooler (PgBouncer) | Read replicas for usage counting |

## Sources

- [OpenRouter Quickstart](https://openrouter.ai/docs/quickstart) - API format and authentication (HIGH confidence)
- [OpenRouter API Reference](https://openrouter.ai/docs/api/reference/overview) - Endpoint specifications (HIGH confidence)
- [OpenRouter Node.js Proxy](https://github.com/pmbstyle/openrouter-proxy) - Reference implementation pattern (MEDIUM confidence)
- [Stripe Usage-Based Billing](https://docs.stripe.com/billing/subscriptions/usage-based) - Meter events API (HIGH confidence)
- [Stripe Build Subscriptions](https://docs.stripe.com/billing/subscriptions/build-subscriptions) - Checkout + webhook flow (HIGH confidence)
- [Stripe Customer Portal](https://docs.stripe.com/customer-management/integrate-customer-portal) - Self-service management (HIGH confidence)
- [Stripe Webhook Integration](https://docs.stripe.com/billing/subscriptions/webhooks) - Event handling patterns (HIGH confidence)
- [Graph Context Injection for LLMs](https://arxiv.org/html/2509.00740v1) - Academic research on graph-to-prompt serialization (MEDIUM confidence)

---

*Architecture research: 2026-03-14*
