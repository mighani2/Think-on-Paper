---
phase: 02-personas-and-advisor-node
plan: 01
subsystem: ui
tags: [react, xyflow, tailwind, custom-nodes, advisor, persona]

requires:
  - phase: 01-backend-ai-foundation
    provides: Advisor DB model with 4 seeded personas, SSE streaming endpoint
provides:
  - AdvisorNodeData, QuestionNodeData, Advisor type interfaces
  - AdvisorNode circular avatar React Flow component
  - QuestionNode read-only dashed-border React Flow component
  - AdvisorDropdown toolbar persona selector
  - Toast auto-dismiss notification hook
  - Advisor emoji mapping utility
  - CSS animations (shimmer, fadeSlideIn, advisorPulse)
affects: [02-personas-and-advisor-node]

tech-stack:
  added: []
  patterns: [circular-avatar-node, read-only-question-node, custom-event-dispatch-for-reask, useToast-hook-pattern]

key-files:
  created:
    - src/types/advisor.ts
    - src/lib/advisorEmojis.ts
    - src/components/board/AdvisorNode.tsx
    - src/components/board/QuestionNode.tsx
    - src/components/board/AdvisorDropdown.tsx
    - src/components/board/Toast.tsx
  modified:
    - src/index.css

key-decisions:
  - "Used CustomEvent dispatch for re-ask button (decoupled from ThinkingBoard wiring)"
  - "Separate source and target handles with distinct IDs (s-top/t-top) for flexible edge connectivity"
  - "Shimmer skeleton uses CSS custom property-based gradient for theme consistency"

patterns-established:
  - "Advisor node handle pattern: 8 handles (4 source + 4 target) with s-/t- prefixed IDs"
  - "Custom event pattern: window.dispatchEvent(new CustomEvent('advisor-reask', { detail })) for cross-component communication"
  - "Toast hook pattern: useToast() returns { showToast, toastElement } for inline rendering"

requirements-completed: [PERS-01, PERS-02, ADV-05]

duration: 2min
completed: 2026-03-14
---

# Phase 2 Plan 01: Static Advisor Components Summary

**Circular AdvisorNode with purple/indigo accent, dashed QuestionNode with teal accent, toolbar AdvisorDropdown with emoji mapping, and auto-dismiss Toast notification**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-14T20:36:59Z
- **Completed:** 2026-03-14T20:39:11Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- Created complete type system for advisor/question node data with React Flow index signatures
- Built AdvisorNode as theme-aware circular avatar with pulse animation, delete button, and re-ask support
- Built QuestionNode with dashed teal border, skeleton shimmer, and fade-in entrance animation
- Created AdvisorDropdown following ToolButton pattern with Esc/click-outside close behavior
- Created useToast hook with auto-dismiss and fade-out transition

## Task Commits

Each task was committed atomically:

1. **Task 1: Create type definitions and advisor emoji mapping** - `53f6a76` (feat)
2. **Task 2: Create AdvisorNode and QuestionNode components** - `c76a8a3` (feat)
3. **Task 3: Create AdvisorDropdown and Toast components** - `fbdcb6c` (feat)

## Files Created/Modified
- `src/types/advisor.ts` - Advisor, AdvisorNodeData, QuestionNodeData interfaces
- `src/lib/advisorEmojis.ts` - Emoji mapping for 4 default advisors with fallback
- `src/components/board/AdvisorNode.tsx` - Circular avatar node with 8 handles, re-ask button
- `src/components/board/QuestionNode.tsx` - Read-only question card with shimmer skeleton
- `src/components/board/AdvisorDropdown.tsx` - Toolbar dropdown for persona selection
- `src/components/board/Toast.tsx` - Toast component and useToast hook
- `src/index.css` - Advisor/question CSS custom properties and keyframe animations

## Decisions Made
- Used CustomEvent dispatch for re-ask button instead of prop drilling (decoupled from ThinkingBoard, Plan 02 will add the event listener)
- Separated source and target handles with distinct IDs (s-top/t-top pattern) to allow both inbound and outbound edges on all node sides
- Shimmer skeleton uses CSS custom property-based gradient so it automatically adapts to light/dark theme

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All 6 new files compile and build passes
- Components are importable but not wired into ThinkingBoard (Plan 02 handles registration in nodeTypes and toolbar integration)
- CSS animations are globally available for immediate use

---
*Phase: 02-personas-and-advisor-node*
*Completed: 2026-03-14*
