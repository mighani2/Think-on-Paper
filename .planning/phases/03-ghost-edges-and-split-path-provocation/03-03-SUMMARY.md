---
phase: 03-ghost-edges-and-split-path-provocation
plan: 03
subsystem: ui
tags: [react-flow, ghost-edges, provocation, context-menu, sse, hooks]

# Dependency graph
requires:
  - phase: 03-ghost-edges-and-split-path-provocation
    plan: 01
    provides: "Backend scan/provoke endpoints, streamScan/streamProvoke client helpers, subgraph extraction"
  - phase: 03-ghost-edges-and-split-path-provocation
    plan: 02
    provides: "GhostEdge component, ContextMenu, ScanOverlay, CSS animations"
provides:
  - "useGhostScan hook -- full scan lifecycle with accept/reject animations"
  - "useProvocation hook -- skeleton creation, SSE streaming, max-3 enforcement"
  - "Ghost edge type registered in ThinkingBoard edgeTypes"
  - "Right-click context menu with Provoke action"
  - "Scan Graph toolbar button"
  - "Provocation node amber glow styling in ThoughtNode"
  - "Ghost edge exclusion from autosave serialization"
affects: [04-refinement-and-polish, 05-final-integration]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Hook-based AI interaction lifecycle (trigger -> skeleton -> stream -> finalize)"
    - "Two-phase edge transition: ghost -> animation -> permanent"
    - "Provocation count enforcement via edge data flags"
    - "Ghost edge filtering in autosave pipeline"

key-files:
  created:
    - src/hooks/useGhostScan.ts
    - src/hooks/useProvocation.ts
  modified:
    - src/components/board/ThinkingBoard.tsx
    - src/components/board/BoardToolbar.tsx
    - src/components/board/ThoughtNode.tsx

key-decisions:
  - "Ghost edges use getBezierPath (simpler than CustomEdge bendable bezier) since they are static suggestions"
  - "Accept/reject buttons use same opacity-0 group-hover pattern as ThoughtNode delete button for consistency"
  - "Added --edge-color CSS variable so ghost-accept animation can transition to normal edge color"

patterns-established:
  - "Hook lifecycle pattern: useGhostScan/useProvocation follow same trigger->skeleton->stream->finalize as useAdvisorAI"
  - "Ghost edge filtering: type !== 'ghost' filter in autosave prevents session-only edges from persisting"
  - "Context menu pattern: onNodeContextMenu -> state -> ContextMenu component -> dismiss on pane click"

requirements-completed: [GHOST-01, GHOST-02, GHOST-03, GHOST-04, GHOST-05, GHOST-06, SPLIT-01, SPLIT-02, SPLIT-03, SPLIT-04]

# Metrics
duration: 2min
completed: 2026-03-14
---

# Phase 3 Plan 03: Wire Ghost Edges and Provocation Summary

**End-to-end ghost edge scanning (toolbar -> overlay -> accept/reject) and split-path provocation (right-click -> context menu -> skeleton -> SSE question) wired into the live canvas via useGhostScan and useProvocation hooks**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-14T21:47:52Z
- **Completed:** 2026-03-14T21:48:02Z
- **Tasks:** 3 (2 auto + 1 human-verify)
- **Files modified:** 5

## Accomplishments
- Created useGhostScan hook managing full scan lifecycle: trigger, overlay, ghost edge creation, accept (solidify animation -> permanent edge), reject (fade-out -> remove)
- Created useProvocation hook managing provocation lifecycle: skeleton creation, SSE streaming, max-3 enforcement per node
- Wired ghost edge type, context menu, scan button, provocation node styling, and autosave filtering into ThinkingBoard
- All 10 requirements (GHOST-01 through GHOST-06, SPLIT-01 through SPLIT-04) verified working on live canvas

## Task Commits

Each task was committed atomically:

1. **Task 1: Create useGhostScan and useProvocation hooks** - `2637fad` (feat)
2. **Task 2: Wire hooks and components into ThinkingBoard and BoardToolbar** - `7e8ff06` (feat)
3. **Task 3: Verify ghost edge scanning and provocation flows** - checkpoint:human-verify (approved, no code commit)

## Files Created/Modified
- `src/hooks/useGhostScan.ts` - Scan lifecycle hook: trigger scan, create ghost edges, handle accept/reject with animations
- `src/hooks/useProvocation.ts` - Provocation lifecycle hook: skeleton creation, SSE streaming, max-3 enforcement
- `src/components/board/ThinkingBoard.tsx` - Ghost edge type registration, context menu wiring, scan overlay, autosave filtering
- `src/components/board/BoardToolbar.tsx` - Scan Graph button with Sparkles icon
- `src/components/board/ThoughtNode.tsx` - Provocation node amber glow and placeholder styling

## Decisions Made
- Ghost edges use getBezierPath (simpler than CustomEdge bendable bezier) since they are static suggestions
- Accept/reject buttons use same opacity-0 group-hover pattern as ThoughtNode delete button for consistency
- Added --edge-color CSS variable so ghost-accept animation can transition to normal edge color

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Phase 3 is now complete -- all ghost edge and provocation functionality is wired and verified
- Canvas has two complete AI interaction loops: scan-for-connections and right-click-provoke
- Ready for Phase 4 refinement and polish

## Self-Check: PASSED

All files exist, all commits verified.

---
*Phase: 03-ghost-edges-and-split-path-provocation*
*Completed: 2026-03-14*
