# Codebase Structure

**Analysis Date:** 2026-03-14

## Directory Layout

```
think-on-paper/
├── src/                          # Frontend React application
│   ├── components/               # Reusable React components
│   │   ├── board/                # Canvas board components (React Flow)
│   │   │   ├── AlignmentGuides.tsx
│   │   │   ├── BoardToolbar.tsx
│   │   │   ├── CustomEdge.tsx
│   │   │   ├── EdgePanel.tsx
│   │   │   ├── GroupNode.tsx
│   │   │   ├── RichTextNotes.tsx
│   │   │   ├── ThinkingBoard.tsx  # Core canvas orchestrator
│   │   │   └── ThoughtNode.tsx
│   │   ├── BrainDump.tsx         # Legacy (unused)
│   │   ├── Distill.tsx           # Legacy (unused)
│   │   ├── PhaseIndicator.tsx    # Legacy (unused)
│   │   ├── Reorganize.tsx        # Legacy (unused)
│   │   └── ThoughtCard.tsx       # Legacy (unused)
│   ├── contexts/                 # React context providers
│   │   └── AuthContext.tsx       # Authentication state & hooks
│   ├── hooks/                    # Custom React hooks
│   │   ├── useAutosave.ts        # Debounced save coordinator
│   │   ├── useBoardTheme.ts      # Theme context hook
│   │   └── useThoughts.ts        # Unused thought state manager
│   ├── lib/                      # Utilities and helpers
│   │   ├── api.ts                # HTTP API client with JWT auth
│   │   └── canvasSerializer.ts   # Node/edge serialization
│   ├── pages/                    # Page-level components
│   │   ├── AuthPage.tsx          # Login/register form
│   │   ├── LandingPage.tsx       # Marketing homepage
│   │   ├── SessionListPage.tsx   # Session list & creation
│   │   └── WorkspacePage.tsx     # Canvas container with autosave
│   ├── App.tsx                   # Root app with view routing
│   ├── index.tsx                 # React root render
│   └── index.css                 # Global styles & CSS custom properties
├── server/                       # Backend (Node.js/Express/PostgreSQL)
│   ├── src/
│   │   ├── middleware/           # Express middleware (auth, error handling)
│   │   ├── routes/               # API endpoint handlers
│   │   ├── lib/                  # Utilities (JWT, crypto)
│   │   └── index.ts              # Express app entry
│   └── prisma/                   # Database schema & migrations
├── .planning/codebase/           # GSD analysis documents
├── dist/                         # Built frontend (Vite output)
├── public/                       # Static assets (index.html)
├── package.json                  # Frontend dependencies
├── vite.config.ts                # Vite build configuration
├── tsconfig.json                 # TypeScript config
├── tailwind.config.js            # Tailwind CSS theme config
├── index.html                    # HTML entry point
└── .eslintrc.cjs                 # ESLint configuration
```

## Directory Purposes

**src/components/board:**
- Purpose: React Flow canvas components (nodes, edges, toolbar, guides)
- Contains: Custom node types (thought, group), custom edge, toolbar, alignment guides, edge properties panel, rich text editor
- Key files: `ThinkingBoard.tsx` (state orchestrator), `ThoughtNode.tsx` (thought cards), `GroupNode.tsx` (container groups), `CustomEdge.tsx` (themed connections)

**src/components (legacy):**
- Purpose: Phase-based UI components from earlier product iteration
- Contains: BrainDump, Distill, Reorganize phase screens and thought card component
- Status: Not actively used; kept in codebase for potential future reference

**src/contexts:**
- Purpose: React context providers for cross-component state
- Contains: AuthContext with login/register/logout logic, token management, user state
- Key pattern: AuthProvider wraps entire app, useAuth() hook provides authentication state to components

**src/hooks:**
- Purpose: Custom React hooks for domain logic and state coordination
- Contains: useAutosave (debounced save), useBoardTheme (theme toggle context), useThoughts (unused state manager)
- Key pattern: Hooks encapsulate side effects and state management outside components

**src/lib:**
- Purpose: Utility modules for API communication and data transformation
- Contains: api.ts (HTTP client with JWT), canvasSerializer.ts (node/edge serialization)
- Key pattern: Stateless utility functions with no side effects except fetch calls

**src/pages:**
- Purpose: Page-level container components for different app views
- Contains: LandingPage (marketing), AuthPage (login/register), SessionListPage (session browser), WorkspacePage (canvas editor)
- Key pattern: Each page receives callbacks to coordinate navigation with App.tsx

## Key File Locations

**Entry Points:**
- `src/index.tsx`: React DOM root render with legacy `render()` API
- `src/App.tsx`: View state router (landing/auth/sessions/workspace)
- `public/index.html`: HTML file served by Vite dev server

**Configuration:**
- `vite.config.ts`: Vite build tool configuration
- `tsconfig.json`: TypeScript compiler options
- `tailwind.config.js`: Tailwind CSS color palette and theme extensions
- `.eslintrc.cjs`: ESLint rules for code quality

**Core Logic:**
- `src/contexts/AuthContext.tsx`: Authentication provider and hooks
- `src/components/board/ThinkingBoard.tsx`: Canvas state management and React Flow orchestration
- `src/lib/api.ts`: HTTP client with centralized request handling and JWT injection
- `src/hooks/useAutosave.ts`: Debounced save mechanism with state buffering

**Testing:**
- None configured (package.json has no test script or testing framework)

## Naming Conventions

**Files:**
- Components: `PascalCase.tsx` (e.g., `ThinkingBoard.tsx`, `ThoughtNode.tsx`)
- Utilities: `camelCase.ts` (e.g., `api.ts`, `canvasSerializer.ts`)
- Hooks: `camelCase.ts` prefixed with `use` (e.g., `useAutosave.ts`, `useBoardTheme.ts`)
- Contexts: `PascalCase.tsx` suffixed with Context (e.g., `AuthContext.tsx`)

**Directories:**
- Feature domains: lowercase plural (e.g., `components`, `contexts`, `hooks`, `pages`, `lib`)
- Logical groupings within components: lowercase (e.g., `src/components/board`)

**Component Props:**
- Event callbacks: `on[Event]` pattern (e.g., `onCanvasChange`, `onBackToSessions`, `onNodeDragStop`)
- Data props: descriptive camelCase (e.g., `sessionId`, `initialData`, `activeSessionId`)

**React Flow Node Types:**
- Exported from ThinkingBoard: `nodeTypes` object maps type strings to component (e.g., `{ thought: ThoughtNode, group: GroupNode }`)
- Data interfaces: `[Component]Data` pattern (e.g., `ThoughtNodeData`, `GroupNodeData`)

## Where to Add New Code

**New Feature (e.g., tags, filtering):**
- Primary code: `src/components/board/` for UI, `src/hooks/` for state logic
- Tests: None currently—would go in `tests/` or `src/__tests__/` if framework added
- API integration: Add endpoint to `src/lib/api.ts`, context to `src/contexts/` if cross-app state needed

**New Component/Module:**
- Reusable component: `src/components/` (flat if simple, subdirectory if feature-specific like `board/`)
- Page-level component: `src/pages/` with `export function PageName()`
- State management: `src/contexts/` for global state, `src/hooks/` for local logic
- Domain utilities: `src/lib/` for stateless functions

**Utilities and Helpers:**
- Shared API logic: `src/lib/api.ts` (add new endpoint functions here)
- Data transformation: `src/lib/` (create new file if utility grows beyond ~100 lines)
- Serialization: `src/lib/canvasSerializer.ts` (add serialization/deserialization functions)

## Special Directories

**server/:**
- Purpose: Backend Express.js application with PostgreSQL database
- Generated: No; source code checked in
- Committed: Yes; separate package with own `package.json`
- Note: Accessed via `npm run dev:server` and `npm run dev:all` for concurrent dev

**dist/:**
- Purpose: Vite build output for production deployment
- Generated: Yes; created by `npm run build`
- Committed: No; listed in `.gitignore`
- Deployment: This directory served as static frontend

iserializeNodes(sessionData.nodes)`.

**node_modules/:**
- Purpose: npm package dependencies
- Generated: Yes; created by `npm install` and `npm ci`
- Committed: No; listed in `.gitignore`
- Management: Use `package-lock.json` for version pinning

**.planning/codebase/:**
- Purpose: GSD analysis documents (ARCHITECTURE.md, STRUCTURE.md, etc.)
- Generated: No; written by Claude mapping agent
- Committed: Yes; reference documents for development planning
- Audience: Other Claude instances executing `/gsd` commands

## Import Paths and Aliases

**Current approach:** Relative imports with no path aliases configured.
- Pattern: `import { useBoardTheme } from '../../hooks/useBoardTheme'`
- Note: TypeScript compiles relative paths correctly; no `tsconfig` paths entries

**Modules frequently imported:**
- `@xyflow/react`: React Flow library for graph visualization
- `lucide-react`: Icon library (used in BoardToolbar, WorkspacePage, components)
- `@emotion/react`: CSS-in-JS support (installed but usage not dominant in codebase)
- `react`, `react-dom`: React framework and DOM rendering

---

*Structure analysis: 2026-03-14*
