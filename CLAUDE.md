# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server**: `npm run dev`
- **Build**: `npm run build`
- **Lint**: `npm run lint`
- **Preview production build**: `npm run preview`

No test framework is configured.

## Tech Stack

- React 18 + TypeScript, Vite 5, Tailwind CSS 3
- `@xyflow/react` (v12) for the interactive node/edge canvas
- `lucide-react` for icons, `@emotion/react` for CSS-in-JS
- Uses legacy `react-dom` render API (`render()` not `createRoot()`) in `src/index.tsx`
- Dark mode via Tailwind `selector` strategy with CSS custom properties defined in `src/index.css`

## Architecture

**Two-view SPA** controlled by `App.tsx` state (`'landing' | 'workspace'`):

1. **LandingPage** (`src/pages/LandingPage.tsx`) — Static marketing page explaining the "Think on Paper" methodology (Brain Dump → Distill → Reorganize).

2. **WorkspacePage** (`src/pages/WorkspacePage.tsx`) — Wraps `ReactFlowProvider` around the main canvas.

**Board system** (`src/components/board/`):
- **ThinkingBoard** — Core orchestrator. Manages all React Flow state (nodes, edges), handles node creation (double-click or toolbar), edge connections/reconnections, drag-and-drop grouping, alignment snapping, and theme toggling. This is the largest and most complex component.
- **ThoughtNode** — Custom React Flow node. Supports inline editing (double-click), color picker (9 pastel colors per theme), rich text notes panel, and delete. Has 4 connection handles (top/right/bottom/left).
- **GroupNode** — Resizable container node with lock/unlock behavior. When locked, dragged thoughts auto-parent to the group. Handles child node reparenting with absolute-to-relative position conversion.
- **CustomEdge** — Themed edge with configurable direction (forward/reverse/both), thickness, labels, and notes indicator. Neuron theme uses animated dashed bezier paths; clean theme uses smooth step paths.
- **EdgePanel** — Properties panel for selected edges (label, direction, thickness, notes).
- **BoardToolbar** — Floating toolbar for add node/group, zoom controls, theme toggle, clear board.
- **AlignmentGuides** — Visual snap guides shown during node drag.
- **RichTextNotes** — contentEditable rich text editor with markdown-like formatting.

**Hooks** (`src/hooks/`):
- `useBoardTheme` — Context-based theme toggle between `'neuron'` (organic blob shapes, animated synaptic edges) and `'clean'` (rectangular cards, step edges).
- `useThoughts` — Simple state manager for thoughts/groups (currently unused — the board manages its own React Flow state directly).

**Legacy components** (`src/components/`): `BrainDump`, `Distill`, `Reorganize`, `PhaseIndicator`, `ThoughtCard` — These are from an earlier phase-based UI and are not currently used by the board system.

## Key Patterns

- **Theme system**: Two visual themes (`neuron` / `clean`) affect node shapes, colors, edge rendering, and animations. Theme state lives in `ThinkingBoard` and is distributed via `BoardThemeContext`.
- **Node ordering**: Group nodes must appear before their children in the nodes array for React Flow parent-child rendering to work correctly. New groups are prepended with `[newGroup, ...nds]`.
- **Connection UX**: A CSS class `is-connecting` is toggled on the container during edge drawing to reveal all handles and add hover effects.
- **Position handling**: Child nodes store relative positions to their parent group. The `toAbsolute` helper and position conversion logic in `onNodeDragStop` handle absolute↔relative conversions when reparenting.
- **Group deletion**: When a group is deleted, `onNodesChange` intercepts the removal and converts child positions back to absolute before the parent is removed.
- **All colors are CSS custom properties** defined in `:root` and `:root[class~="dark"]` in `index.css`, mapped through `tailwind.config.js`.

## Design Language

**AI feature buttons use Capacities-inspired pastel color scheme** — soft, distinct background colors per feature so each AI tool is visually identifiable at a glance:
- **Advisor (ask questions)**: Violet — `bg-violet-50 text-violet-500` / dark: `bg-violet-950/30 text-violet-400`
- **Scan (discover connections)**: Teal — `bg-teal-50 text-teal-500` / dark: `bg-teal-950/30 text-teal-400`
- **Theme toggle (neuron active)**: Purple — `bg-purple-100 text-purple-700`

When adding new AI or interactive features to the toolbar, follow this pattern: pick a unique pastel color pair (light bg + saturated text) that doesn't overlap with existing features. Keep buttons feeling soft and approachable, not heavy.
