---
phase: 03-ghost-edges-and-split-path-provocation
plan: 02
subsystem: ui
tags: [react, xyflow, css-animations, ghost-edge, context-menu]

requires:
  - phase: 01-backend-ai-foundation
    provides: "Edge color constants and theme patterns"
provides:
  - "GhostEdge React Flow edge component with accept/reject UI"
  - "ContextMenu reusable component with dismiss handling"
  - "ScanOverlay blocking overlay component"
  - "Ghost pulse/accept/reject CSS keyframe animations"
  - "Provocation glow CSS class"
  - "Amber theme CSS custom properties (light + dark)"
affects: [03-ghost-edges-and-split-path-provocation]

tech-stack:
  added: []
  patterns: [ghost-edge-amber-theme, context-menu-dismiss-pattern, css-transition-classes]

key-files:
  created:
    - src/components/board/GhostEdge.tsx
    - src/components/board/ContextMenu.tsx
    - src/components/board/ScanOverlay.tsx
  modified:
    - src/index.css

key-decisions:
  - "Ghost edges use getBezierPath (simpler than CustomEdge bendable bezier) since they are static suggestions"
  - "Accept/reject buttons use same opacity-0 group-hover pattern as ThoughtNode delete button for consistency"
  - "ContextMenu uses fixed positioning with CSS custom properties for theme, not Tailwind dark: classes"

patterns-established:
  - "Ghost amber theme: --ghost-amber, --ghost-amber-light, --ghost-amber-border CSS variables"
  - "CSS transition classes: .ghost-accepting / .ghost-rejecting for animation state via className swap"
  - "Context menu dismiss: mousedown + keydown listeners with ref.contains check"

requirements-completed: [GHOST-03, GHOST-04, GHOST-05, GHOST-06, SPLIT-01, SPLIT-04]

duration: 1min
completed: 2026-03-14
---

# Phase 3 Plan 02: Static UI Components Summary

**GhostEdge, ContextMenu, and ScanOverlay components with amber ghost-pulse CSS animations for light and dark themes**

## Performance

- **Duration:** 1 min
- **Started:** 2026-03-14T21:38:24Z
- **Completed:** 2026-03-14T21:39:52Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- GhostEdge component renders amber pulsating dashed bezier with label pill, rationale tooltip, and hover-reveal accept/reject buttons
- ContextMenu component with fixed positioning, icon+label items, click-away and Escape dismiss
- ScanOverlay component with semi-transparent blocking overlay, Sparkles icon, and pulse animation
- Ghost-pulse, ghost-accept, ghost-reject keyframes plus provocation-glow class in index.css
- Amber CSS custom properties for both light and dark themes

## Task Commits

Each task was committed atomically:

1. **Task 1: Create GhostEdge component with accept/reject UI** - `69b4db7` (feat)
2. **Task 2: Create ContextMenu and ScanOverlay components** - `46c7098` (feat)
3. **Task 3: Add ghost edge and provocation CSS animations and variables** - `41dede5` (feat)

## Files Created/Modified
- `src/components/board/GhostEdge.tsx` - Ghost edge React Flow edge type with amber styling, label tooltip, accept/reject buttons
- `src/components/board/ContextMenu.tsx` - Reusable context menu with dismiss handling and icon support
- `src/components/board/ScanOverlay.tsx` - Full-screen blocking overlay for AI scan operations
- `src/index.css` - Ghost pulse/accept/reject animations, provocation glow, amber CSS variables

## Decisions Made
- Used `getBezierPath` from @xyflow/react for GhostEdge (simpler than CustomEdge's bendable bezier since ghost edges are non-interactive path-wise)
- Accept/reject buttons follow the same `opacity-0 group-hover:opacity-100` pattern as ThoughtNode's delete button for UX consistency
- ContextMenu uses CSS custom properties (`--context-menu-bg`, `--context-menu-border`) for theme support rather than Tailwind dark: classes, matching the project's existing custom property pattern
- Added `--edge-color` CSS variable so ghost-accept animation can transition to the normal edge color

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All three components are self-contained and ready for integration into ThinkingBoard (Plan 03)
- CSS animations and custom properties are globally available
- GhostEdge exports GhostEdgeData interface for use in edge type registration

## Self-Check: PASSED

All 3 created files verified on disk. All 3 task commits verified in git log.

---
*Phase: 03-ghost-edges-and-split-path-provocation*
*Completed: 2026-03-14*
