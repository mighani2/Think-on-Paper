# Coding Conventions

**Analysis Date:** 2026-03-14

## Naming Patterns

**Files:**
- PascalCase for React component files: `ThinkingBoard.tsx`, `ThoughtNode.tsx`, `CustomEdge.tsx`
- camelCase for utility/hook files: `useBoardTheme.ts`, `useAutosave.ts`, `canvasSerializer.ts`
- Files placed in descriptive directories: `components/board/`, `hooks/`, `lib/`, `pages/`, `contexts/`

**Functions:**
- camelCase for all functions: `handleSubmit()`, `scheduleAutosave()`, `getAlignmentGuides()`
- Handler functions use `handle` prefix: `handleStart()`, `handleAuthSuccess()`, `handleSave()`
- Custom hooks use `use` prefix: `useBoardTheme()`, `useAutosave()`, `useAuth()`
- Utility functions are descriptive: `stripFields()`, `serializeNodes()`, `getMarkers()`

**Variables:**
- camelCase for all variables and state: `isLoading`, `pendingData`, `editLabel`, `nodeTypes`
- Boolean flags use `is`/`has` prefix: `isEditing`, `isLocked`, `hasError`
- Refs use `Ref` suffix: `timerRef`, `inputRef`, `pendingData` (for useRef)
- Constants use UPPERCASE_SNAKE_CASE: `NEURON_COLORS`, `EDGE_COLOR`, `NODE_STRIP_FIELDS`
- Const objects/arrays documenting purposes: `NODE_STRIP_FIELDS = ['measured', 'selected', ...]`

**Types:**
- PascalCase for interfaces and types: `BoardTheme`, `ThoughtNodeData`, `SessionMeta`, `AuthContextType`
- Suffix `Props` for component prop interfaces: `ThinkingBoardProps`, `AuthPageProps`
- Suffix `Data` for node data types: `ThoughtNodeData`, `GroupNodeData`, `CustomEdgeData`
- Suffix `Handle` for forwarded ref handles: `ThinkingBoardHandle`

**Type Unions:**
- Pipe-separated for view states: `type ViewState = 'landing' | 'auth' | 'sessions' | 'workspace'`
- Descriptive literal types: `direction?: 'forward' | 'reverse' | 'both'`

## Code Style

**Formatting:**
- No explicit formatter configured (no .prettierrc)
- Consistent 2-space indentation observed throughout
- Line length: Most lines <100 chars, some edge functions approach 150+ (e.g., bezier path calculations)

**Linting:**
- ESLint enabled with config: `.eslintrc.cjs`
- Extends: `eslint:recommended`, `@typescript-eslint/recommended`, `react-hooks/recommended`
- React refresh rule with `allowConstantExport: true`
- Run with: `npm run lint`

**TypeScript:**
- Strict mode enabled: `strict: true`
- Unused locals/parameters checked: `noUnusedLocals: true`, `noUnusedParameters: true`
- JSX: `react-jsx` (modern JSX transform)
- Target: ES2020

## Import Organization

**Order:**
1. React and framework imports: `import React, { useState } from 'react'`
2. Third-party libraries: `import { useReactFlow } from '@xyflow/react'`
3. Component imports: `import { ThoughtNode } from './ThoughtNode'`
4. Type imports: `import { Node, Edge } from '@xyflow/react'`
5. Hooks imports: `import { useBoardTheme } from '../../hooks/useBoardTheme'`
6. Utility imports: `import * as api from '../lib/api'`
7. CSS imports: `import '@xyflow/react/dist/style.css'`

**Path Aliases:**
- Relative paths used throughout: `'../../hooks/'`, `'./CustomEdge'`, `'../contexts/'`
- No path aliases configured in tsconfig (moduleResolution: bundler)

**Barrel Files:**
- Not used; imports reference specific modules directly

## Error Handling

**Patterns:**
- Try-catch blocks with `.catch()` fallback in async operations
- Error casting: `err instanceof Error ? err.message : 'Something went wrong'`
- Silent logging with `console.error()` in catch blocks: `catch (err) { console.error('...:', err) }`
- No custom error classes; uses native Error
- API errors extracted from response body: `await res.json().catch(() => ({}))` then `throw new Error(body.error || ...)`
- Null checks on context usage: `useAuth()` throws if context is null: `if (!ctx) throw new Error('useAuth must be used within AuthProvider')`

**Observable pattern:**
- useEffect cleanup for timers/subscriptions: `useEffect(() => { return () => { clearTimeout(timerRef.current) } }, [])`
- State updates wrapped in try-finally: `finally { setLoading(false) }`

## Logging

**Framework:** Native `console` object

**Patterns:**
- `console.error()` for failure states: `console.error('Autosave error:', err)`
- Called immediately in catch blocks without structured logging
- No info/warn/debug levels; only error is used

## Comments

**When to Comment:**
- Complex algorithms documented inline: "Direction vector for each handle position", "Build a cubic bezier that exits handles correctly..."
- Field documentation for constants: `const NODE_STRIP_FIELDS = ['measured', 'selected', 'dragging', 'resizing']; // runtime-only`
- Algorithm explanation for non-obvious logic (e.g., bezier curve math in CustomEdge.tsx lines 40-60)
- No JSDoc/TSDoc observed in codebase

**JSDoc/TSDoc:**
- Not used; interfaces serve as documentation
- Type annotations used to document intent: `nodes: Node[]` instead of comments

## Function Design

**Size:**
- Small utility functions: 3-15 lines (e.g., `stripFields()`, `getHandleDir()`)
- Component handlers: 5-25 lines (e.g., `handleSubmit()`, `handleSave()`)
- Larger orchestration functions: 50-150+ lines (e.g., `ThinkingBoard` component body)
- Complex calculations: 30-60 lines with inline comments (e.g., `buildBendableBezier()`)

**Parameters:**
- Destructured from props: `{ onStart }` rather than full Props object
- Function parameters grouped in TypeScript interfaces for components
- Callback functions strongly typed: `(e: React.FormEvent) => void`, `(id: string) => void`

**Return Values:**
- Explicit return types on all functions except simple rendering
- JSX components return TSX/ReactElement
- Custom hooks return object with named properties: `{ isSaving, lastSaved, scheduleAutosave, saveNow }`
- Utility functions return typed values: `Promise<AuthResponse>`, `Node[]`

## Module Design

**Exports:**
- Named exports for all components: `export function ThinkingBoard(...) { }`
- Named exports for hooks: `export function useBoardTheme() { }`
- Named exports for utilities: `export function serializeNodes(...) { }`
- Default exports: Not used

**Component Organization:**
- Single component per file
- Interfaces defined above component in same file
- Constants (color arrays, type mappings) defined at top of file
- Helper functions (non-exported) defined after constants, before main component

**API/Lib Organization:**
- All API functions grouped in `src/lib/api.ts`: auth, sessions
- Utility functions in dedicated files: `canvasSerializer.ts`, `useBoardTheme.ts`
- Context providers bundled with hook in same file: `BoardThemeContext` + `useBoardTheme()`

## React Patterns

**Hooks:**
- `useState()` for local component state
- `useCallback()` for stable handler references in callbacks/effects
- `useEffect()` for side effects with explicit dependency arrays
- `useRef()` for DOM refs and mutable values: `timerRef`, `inputRef`, `pendingData`
- `useContext()` for accessing created contexts
- `useImperativeHandle()` with `forwardRef()` for exposing ref API: `ThinkingBoard` component
- `useReactFlow()` for React Flow API access: `setNodes()`, `deleteElements()`
- `useStore()` for React Flow state access: `nodeLookup`

**State Management:**
- Local state via `useState()` for component-level data
- Context API for app-level (AuthContext) and feature-level (BoardThemeContext)
- React Flow manages all node/edge state internally
- Autosave queues changes via `useRef()` and `setTimeout()` for debouncing

**Props Drilling:**
- Context API used to avoid deep drilling of `theme` prop through board components
- Callbacks passed down explicitly: `onStart()`, `onSuccess()`, `onOpenSession()`

---

*Convention analysis: 2026-03-14*
