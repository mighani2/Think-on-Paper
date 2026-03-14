# Codebase Concerns

**Analysis Date:** 2026-03-14

## Tech Debt

**Large Component - ThinkingBoard**
- Issue: `src/components/board/ThinkingBoard.tsx` is 653 lines, handling nodes, edges, guides, connections, position tracking, snapping, and callbacks all in one component
- Files: `src/components/board/ThinkingBoard.tsx`
- Impact: High cognitive load, difficult to test, hard to modify without cascading changes, increased risk of state management bugs
- Fix approach: Extract snapping logic into custom hook, extract position conversion helpers into utils, extract node drag handlers into separate hook

**Large Component - CustomEdge**
- Issue: `src/components/board/CustomEdge.tsx` is 708 lines with complex bezier/step path generation, multiple theming systems, and label positioning logic intertwined
- Files: `src/components/board/CustomEdge.tsx`
- Impact: Difficult to debug edge rendering issues, hard to modify path generation without understanding entire file, complex interactions between theme and path logic
- Fix approach: Extract path generation (bezier/step) into separate utility module, extract theme styling into constants file, separate label positioning logic

**Large Component - GroupNode and ThoughtNode**
- Issue: `src/components/board/GroupNode.tsx` (378 lines) and `src/components/board/ThoughtNode.tsx` (456 lines) both contain node data handling, editing state, color picking, and deletion logic
- Files: `src/components/board/GroupNode.tsx`, `src/components/board/ThoughtNode.tsx`
- Impact: Duplicated patterns (editing, color picking, deletion), difficult to maintain consistency between node types
- Fix approach: Extract common node UI patterns into reusable hooks or base component (useNodeEditing, useNodeColors, useNodeDeletion)

**Large Component - EdgePanel**
- Issue: `src/components/board/EdgePanel.tsx` is 452 lines with handle selection UI, label suggestions, notes management, badge color selection all in one file
- Files: `src/components/board/EdgePanel.tsx`
- Impact: Multiple concerns mixed together, difficult to modify one aspect without affecting others
- Fix approach: Extract handle selector UI, label suggestions logic, badge color picker into separate components

## Fragile Areas

**Position Conversion Logic**
- Files: `src/components/board/ThinkingBoard.tsx` (lines 357-372), `src/components/board/GroupNode.tsx` (lines 99-127)
- Why fragile: Manual position tracking between absolute and relative coordinates. Multiple code paths convert between coordinate systems. Group deletion, node dragging, and locking all involve position conversion with potential for off-by-one or missed conversions
- Safe modification: When modifying position logic, trace all coordinate system conversions end-to-end. Add tests for: child node absolute position calculation, group deletion position restoration, reparenting during drag
- Test coverage: No unit tests for position conversion helpers. The `toAbsolute` helper function has no dedicated tests

**React Flow State Management**
- Files: `src/components/board/ThinkingBoard.tsx` (nodes/edges state), `src/components/board/GroupNode.tsx` (handleToggleLock), `src/components/board/ThoughtNode.tsx` (data updates)
- Why fragile: Nodes and edges are modified via `setNodes`/`setEdges` callbacks. Parent-child relationships require nodes to be in specific order. When modifying node structure, must maintain: group nodes before children, all children have correct parentId, relative positions are accurate
- Safe modification: Use TypeScript utility to validate node ordering before React Flow renders. Create helper function to validate node invariants (e.g., `validateNodeHierarchy`)
- Test coverage: No tests for node ordering invariants or parent-child relationship consistency

**Theme Switching**
- Files: `src/hooks/useBoardTheme.ts`, `src/components/board/ThinkingBoard.tsx`, `src/components/board/ThoughtNode.tsx` (multiple color definitions), `src/components/board/CustomEdge.tsx`
- Why fragile: Theme colors defined in multiple places (NEURON_COLORS, CLEAN_COLORS, GROUP_COLORS hardcoded in components). Theme context switching doesn't validate that all components respond correctly. Changing theme in middle of operations could cause UI inconsistency
- Safe modification: Centralize all colors in `src/constants/theme.ts`. Add theme validation on toggle. Ensure all animated elements (neuron pulse, glow) respect theme synchronously
- Test coverage: Theme switching tested only manually, no automated tests

**Group Locking Logic**
- Files: `src/components/board/GroupNode.tsx` (lines 129-232, handleToggleLock is 103 lines)
- Why fragile: Complex multi-step process: toggle lock state, check if thoughts are inside group bounds, convert coordinates, reorder nodes. If center calculation is wrong or bounds checking is off, thoughts won't snap correctly or will snap to wrong group
- Safe modification: When modifying bounds checking or coordinate conversion, validate with console logs. Create unit test for intersection detection logic. Test edge cases: very small groups, overlapping groups, thoughts partially overlapping boundary
- Test coverage: No tests for group locking. The node intersection logic `getIntersectingNodes` uses React Flow's internal API

**Autosave Debouncing**
- Files: `src/hooks/useAutosave.ts`, `src/pages/WorkspacePage.tsx`
- Why fragile: Timer-based debouncing with race conditions possible if autosave completes before next scheduled save, or if save fails silently. `pendingData` ref could hold stale data if schedule is cancelled
- Safe modification: Add error recovery (retry on 5xx), ensure pending data is cleared on error, test cancel/remount scenarios. Consider using AbortController for cleanup
- Test coverage: No tests for autosave behavior, timing guarantees, or error handling

## Known Bugs

**Unreliable Edge Label Positioning**
- Symptoms: Edge labels jitter when moving nodes, labels sometimes appear offset from edge midpoint, especially with curved bezier paths
- Files: `src/components/board/CustomEdge.tsx` (lines 39-79, label positioning calculation)
- Trigger: Drag a node with multiple connected edges; watch label position as node moves; particularly visible with neuron theme edges that use bendable bezier
- Workaround: Labels become stable once drag operation completes and React renders update

**Missing Error Boundaries**
- Symptoms: If any board component crashes (e.g., invalid node data), entire workspace becomes unusable with blank/error state
- Files: `src/pages/WorkspacePage.tsx`, `src/components/board/ThinkingBoard.tsx`
- Trigger: Corrupt session data from backend, or malformed node data in localStorage
- Workaround: Manually clear session data or refresh browser

## Security Considerations

**Plaintext JWT Tokens in localStorage**
- Risk: JWT tokens stored in localStorage are vulnerable to XSS attacks and can be accessed by browser DevTools
- Files: `src/lib/api.ts` (line 4, `localStorage.getItem('token')`), `src/contexts/AuthContext.tsx` (lines 32, 38, 43)
- Current mitigation: Token is only readable by same-origin scripts
- Recommendations: (1) Use HttpOnly cookies instead of localStorage for token storage, (2) Implement CSRF protection if using cookies, (3) Add Content Security Policy headers, (4) Implement token refresh with expiry to limit damage if token is exposed

**No Input Validation on Node/Edge Data**
- Risk: User-supplied node labels, edge labels, and notes are rendered without HTML escaping. Malicious input could be crafted to execute scripts or break UI
- Files: `src/components/board/ThoughtNode.tsx` (line 338, renders `nodeData.label`), `src/components/board/CustomEdge.tsx` (renders edge labels), `src/components/board/GroupNode.tsx` (renders group labels)
- Current mitigation: React's JSX auto-escapes text content, but no validation of input length or content type
- Recommendations: (1) Add max length validation on labels (e.g., 500 chars), (2) Sanitize notes field if any rich text formatting is supported, (3) Add server-side validation of data before storage, (4) Implement rate limiting on API endpoints to prevent data exfiltration

**No Authentication Validation on Session Access**
- Risk: User could potentially access another user's session if they guess the session ID (predictable UUID or sequential IDs)
- Files: `src/lib/api.ts` (lines 93-95, getSession just sends ID), `src/pages/WorkspacePage.tsx` (line 36, loads session by ID without validation)
- Current mitigation: Backend likely validates user ownership (not visible in frontend code)
- Recommendations: (1) Verify backend enforces user ownership checks, (2) Use non-guessable session identifiers if not already, (3) Add frontend check to confirm loaded session belongs to current user before rendering

## Performance Bottlenecks

**Excessive Re-renders in ThinkingBoard**
- Problem: Any state change (node positions, edges, theme) triggers re-render of entire board with all nodes, edges, guides. During drag operations, this can cause jank
- Files: `src/components/board/ThinkingBoard.tsx` (lines 546, onCanvasChange callback triggers parent update)
- Cause: Autosave callback updates parent component, which may cause full re-render of board context
- Improvement path: (1) Debounce autosave callback with useMemo to prevent unnecessary parent updates, (2) Memoize node/edge rendering with React.memo, (3) Consider moving autosave state outside of component tree to prevent cascading updates

**Alignment Guide Recalculation on Every Drag**
- Problem: `getAlignmentGuides` is called on every drag event (could be 10s per second during fast drag), generating guide lines for all visible nodes
- Files: `src/components/board/ThinkingBoard.tsx` (lines 401-406), `src/components/board/AlignmentGuides.tsx`
- Cause: No throttling on drag handler, guides regenerated at full event frequency
- Improvement path: Throttle drag handler to 60fps max, memoize guide calculation, or use requestAnimationFrame batching

**Large Session Data Serialization**
- Problem: Every state change serializes entire node/edge array for autosave, even if only one node changed
- Files: `src/lib/canvasSerializer.ts`, `src/hooks/useAutosave.ts` (line 30, full data sent on every save)
- Cause: Simple serialization approach, no delta/patch support
- Improvement path: (1) Implement delta encoding (only send changed nodes/edges), (2) Use patch format to reduce payload size, (3) Compress large session data before transmission

**No Virtualization for Large Boards**
- Problem: As board size grows (100+ nodes), rendering performance degrades because all nodes are in DOM
- Files: React Flow configuration in `src/components/board/ThinkingBoard.tsx` (lines 588-630)
- Cause: React Flow renders all nodes regardless of viewport, no viewport-based culling configured
- Improvement path: Configure React Flow viewport detection, implement canvas-based rendering for large boards, or limit max nodes per session

## Scaling Limits

**Session Data Size Cap**
- Current capacity: Nodes/edges array serialized to JSON, stored in database. No explicit size limit observed
- Limit: Browser localStorage has ~5-10MB limit. Database may have different limits. Network payload grows linearly with content size
- Scaling path: (1) Implement server-side pagination for large sessions, (2) Archive old nodes/edges separately, (3) Implement streaming export/import

**Concurrent Edit Conflict**
- Current capacity: Single user per session (no real-time collaboration)
- Limit: If multiple users access same session, last write wins (no conflict resolution)
- Scaling path: (1) Implement Operational Transformation (OT) or CRDT for multi-user support, (2) Add conflict detection/resolution UI, (3) Implement session locking for exclusive access

**Real-time Update Frequency**
- Current capacity: Autosave debounces to 3 seconds
- Limit: Changes not persisted to server in real-time. If browser crashes, up to 3s of work could be lost. No offline support
- Scaling path: (1) Add service workers for offline queue, (2) Implement sync on reconnect, (3) Consider shorter debounce interval with partial saves

## Dependencies at Risk

**@xyflow/react v12.3.0 - Potential Deprecation Risk**
- Risk: React Flow (previously react-flow-library) may have breaking API changes in v13. The custom edge and node rendering relies on internal APIs
- Impact: If upgraded, custom bezier path logic and position tracking could break
- Migration plan: (1) Monitor xyflow releases for deprecation notices, (2) Test v13 with custom components before upgrading, (3) Document which React Flow internals are critical (nodeLookup, measured dimensions)

**No Test Framework**
- Risk: Codebase has no unit tests. Changes to complex logic (position conversion, state management) could introduce bugs without detection
- Impact: Reduces confidence in refactoring, increases risk of regressions
- Migration plan: (1) Add Vitest + React Testing Library, (2) Start with critical paths (ThinkingBoard, position logic), (3) Aim for 60%+ coverage of core logic

## Test Coverage Gaps

**No Unit Tests for Position Conversion**
- What's not tested: `toAbsolute` helper, coordinate system conversions during drag/drop, parent-child relative position calculations
- Files: `src/components/board/ThinkingBoard.tsx` (lines 357-372), `src/components/board/GroupNode.tsx` (multiple position updates)
- Risk: Coordinate bugs could silently corrupt node positions, making boards difficult to use
- Priority: High

**No Tests for State Management Edge Cases**
- What's not tested: Group deletion with multiple children, reparenting during drag, theme toggle effects, edge reconnection scenarios
- Files: `src/components/board/ThinkingBoard.tsx`, `src/components/board/GroupNode.tsx`, `src/components/board/ThoughtNode.tsx`
- Risk: Edge cases could cause data corruption or UI inconsistency
- Priority: High

**No API Error Handling Tests**
- What's not tested: Network failures, session loading errors, autosave failures, auth token expiry
- Files: `src/lib/api.ts`, `src/contexts/AuthContext.tsx`, `src/hooks/useAutosave.ts`
- Risk: Network issues could leave app in broken state without user feedback
- Priority: Medium

**No Integration Tests for Session Workflow**
- What's not tested: Create → Edit → Save → Load workflow, session deletion, concurrent operations
- Files: `src/pages/WorkspacePage.tsx`, `src/pages/SessionListPage.tsx`
- Risk: Workflow bugs could cause data loss or user frustration
- Priority: Medium

---

*Concerns audit: 2026-03-14*
