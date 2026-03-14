# Architecture

**Analysis Date:** 2026-03-14

## Pattern Overview

**Overall:** Multi-layer React SPA with state-driven view routing, canvas-based visual graph editor, and backend persistence.

**Key Characteristics:**
- Context-based authentication and authorization
- React Flow library for node/edge graph manipulation
- Theme-based visual rendering (neuron vs clean aesthetics)
- Autosave mechanism with debounced persistence
- Two-view navigation (landing → authentication/sessions → workspace)

## Layers

**Presentation Layer:**
- Purpose: React components rendering UI and handling user interaction
- Location: `src/components/`, `src/pages/`
- Contains: Page components (LandingPage, AuthPage, SessionListPage, WorkspacePage), board components (ThinkingBoard, ThoughtNode, GroupNode, CustomEdge), UI elements (EdgePanel, BoardToolbar, AlignmentGuides)
- Depends on: Hooks, contexts, React Flow
- Used by: App.tsx root component

**View State Management Layer:**
- Purpose: High-level view routing and session coordination
- Location: `src/App.tsx` (view state), `src/pages/WorkspacePage.tsx` (canvas state)
- Contains: View routing logic (landing/auth/sessions/workspace), session ID tracking, board reference management
- Depends on: AuthContext, API layer, board component
- Used by: React root, all page components

**Domain Logic Layer:**
- Purpose: Business logic for authentication, sessions, and board operations
- Location: `src/contexts/AuthContext.tsx`, `src/hooks/useAutosave.ts`, `src/hooks/useBoardTheme.ts`
- Contains: Authentication context, autosave coordinator, theme toggle logic
- Depends on: API layer, React hooks, localStorage
- Used by: Components, pages, App.tsx

**Data Persistence Layer:**
- Purpose: API communication and state serialization
- Location: `src/lib/api.ts`, `src/lib/canvasSerializer.ts`
- Contains: HTTP request wrapper with JWT authentication, session CRUD operations, node/edge serialization/deserialization
- Depends on: localStorage for token management
- Used by: Hooks, contexts, pages, components

**Component State Layer (React Flow):**
- Purpose: Graph visualization state management via React Flow library
- Location: `src/components/board/ThinkingBoard.tsx` (primary state holder)
- Contains: nodes and edges arrays, viewport zoom/pan, connection/reconnection handlers
- Depends on: React Flow hooks (useNodesState, useEdgesState, useReactFlow)
- Used by: Child board components (ThoughtNode, GroupNode, CustomEdge, EdgePanel)

## Data Flow

**Initial Page Load:**

1. `src/index.tsx` renders `App.tsx`
2. `AuthProvider` checks localStorage for token and calls `api.getMe()` to verify user
3. `App.tsx` (AppInner) sets view state based on auth status and navigates to landing/sessions
4. If user selects session, `handleOpenSession()` stores sessionId and switches to workspace view
5. `WorkspacePage` calls `api.getSession(sessionId)` to fetch canvas data
6. `deserializeNodes()` and `deserializeEdges()` reconstruct React Flow state
7. `ThinkingBoard` receives initialData and populates its nodes/edges state

**User Interaction (Create Node):**

1. User double-clicks canvas or clicks "Add Thought" in `BoardToolbar`
2. `ThinkingBoard.onPaneDoubleClick()` or `onAddNode()` creates new node
3. Node appended to nodes array, triggering React re-render
4. Component state syncs to canvas via `useNodesState` and `useEdgesState`
5. `onCanvasChange()` callback fires with current state
6. `WorkspacePage` calls `scheduleAutosave()` with new state
7. `useAutosave` debounces and calls `api.updateSession()` after 3s idle time

**Edge Connection:**

1. User drags from connection handle on ThoughtNode
2. `ThinkingBoard.onConnect()` receives Connection object
3. `addEdge()` utility merges new edge into edges array
4. CustomEdge renders with theme-specific styling (neuron: animated bezier, clean: step)
5. `onCanvasChange()` triggers autosave flow

**Theme Toggle:**

1. `BoardToolbar` calls `toggleTheme()` from `useBoardTheme()`
2. `BoardThemeContext` updates theme value
3. All consuming components (ThoughtNode, GroupNode, CustomEdge) re-render with new theme
4. Canvas state includes serialized theme preference
5. Next autosave persists theme choice to backend

**Group Node Parenting:**

1. User drags ThoughtNode over locked GroupNode
2. `ThinkingBoard.onNodeDragStop()` detects parent-child proximity
3. `toAbsolute()` converts child position from relative to absolute coordinates
4. Child node's `parentId` updated to group node's ID
5. Child position converted back to relative when dropped in group
6. Group nodes always prepended in nodes array to maintain parent-before-children ordering

**Session Persistence:**

1. `WorkspacePage` tracks canvas state via `onCanvasChange`
2. `useAutosave` debounces updates and buffers in `pendingData` ref
3. After 3s idle, `doSave()` calls `api.updateSession()` with full canvas state
4. API serializes nodes/edges (stripping runtime fields), persists to backend
5. Header shows "Saving..." then "Saved" with timestamp
6. User can call `saveNow()` before leaving to force immediate save

**Logout Flow:**

1. User clicks logout button
2. `AuthContext.logout()` clears localStorage token and resets user state
3. App routing returns to landing view
4. All subsequent requests lack authorization header

## Key Abstractions

**Canvas State Serialization:**
- Purpose: Separate runtime-only fields from persistent data
- Examples: `src/lib/canvasSerializer.ts`
- Pattern: `stripFields()` removes measured/selected/dragging/resizing from nodes and edges before API calls; `deserializeNodes()` ensures group nodes appear first in array for React Flow parent-child rendering

**Board Theme Context:**
- Purpose: Distribute theme preference throughout component tree without prop drilling
- Examples: `src/hooks/useBoardTheme.ts`, `src/contexts/AuthContext.tsx` (similar pattern)
- Pattern: React context with hook interface; theme consumed via `useBoardTheme()` in `ThoughtNode`, `GroupNode`, `CustomEdge`, `BoardToolbar`

**Autosave Coordinator:**
- Purpose: Debounce rapid canvas changes and persist only idle state
- Examples: `src/hooks/useAutosave.ts`
- Pattern: `scheduleAutosave()` buffers state in ref, `setTimeout` with clearTimeout prevents double-saves; `saveNow()` forces immediate flush

**API Request Wrapper:**
- Purpose: Centralize JWT token management and error handling
- Examples: `src/lib/api.ts` `request<T>()` function
- Pattern: Reads token from localStorage, adds Authorization header, parses JSON response, throws on non-2xx status

**Position Conversion Utilities:**
- Purpose: Handle absolute ↔ relative coordinate conversion for nested nodes
- Examples: `toAbsolute()` function in `ThinkingBoard.onNodeDragStop()`
- Pattern: When child reparented to group, recalculate position relative to parent; when group deleted, convert children back to absolute coordinates

## Entry Points

**Web Application:**
- Location: `src/index.tsx`
- Triggers: Page load in browser
- Responsibilities: Renders React root and mounts `App` component

**App Router:**
- Location: `src/App.tsx` (AppInner function)
- Triggers: App initialization and user auth state changes
- Responsibilities: Manages view state, routes between landing/auth/sessions/workspace, coordinates session selection

**Canvas Editor:**
- Location: `src/pages/WorkspacePage.tsx`
- Triggers: User clicks "Open Session" on SessionListPage
- Responsibilities: Fetches session data, deserializes canvas state, wraps board in ReactFlowProvider, coordinates autosave, manages title editing

**Board Component:**
- Location: `src/components/board/ThinkingBoard.tsx`
- Triggers: WorkspacePage renders with initialData
- Responsibilities: Manages all React Flow state (nodes/edges/viewport), handles drag-and-drop parenting, renders board toolbar and alignment guides, distributes theme context

## Error Handling

**Strategy:** Try-catch at API layer with console.error logging; graceful degradation in UI.

**Patterns:**
- API failures: `request()` throws, callers handle with .catch(); `AuthContext` removes invalid token on `getMe()` failure
- Autosave failures: `useAutosave.doSave()` catches errors, logs to console, continues operation
- Missing data: WorkspacePage shows loading spinner during fetch; deserializers return empty arrays if raw data is not array-like
- Form validation: Title update validates trimmed string; falls back to "Untitled Session" if empty

## Cross-Cutting Concerns

**Logging:** Console.error for API failures and autosave errors; no centralized logging framework configured.

**Validation:** Input validation happens at form level (title blur handler trims and provides default); API layer does not validate.

**Authentication:** JWT token stored in localStorage; AuthProvider checks token on mount; request wrapper automatically injects Authorization header for all API calls.

**Theme Persistence:** Theme serialized as string in session data; deserialized on WorkspacePage mount; BoardThemeContext distributed to all components needing theme-aware styling.

**Autosave:** Triggered by canvas change events with 3s debounce; works silently in background; persists full state (nodes, edges, theme, viewport, counters).

---

*Architecture analysis: 2026-03-14*
