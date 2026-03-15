# Smoke Test Checklist

Manual verification steps for the Think on Paper application.

## Authentication
- [ ] Register a new user account
- [ ] Login with the new account
- [ ] Logout
- [ ] Login again with the same credentials

## Sessions
- [ ] Create a new session
- [ ] Rename the session title (click title in header)
- [ ] Verify session appears in session list
- [ ] Delete a session
- [ ] Verify session list updates

## Canvas - Nodes
- [ ] Double-click canvas to create a thought node
- [ ] Double-click node to edit text, type, press Enter to save
- [ ] Delete a node (hover, click X button)
- [ ] Create a group (toolbar "Add Group" button)
- [ ] Drag a thought node into a locked group

## Canvas - Edges
- [ ] Connect two nodes by dragging from handle to handle
- [ ] Select an edge, verify edge panel appears
- [ ] Change edge direction (forward/reverse/both/none)
- [ ] Change edge thickness
- [ ] Add edge label
- [ ] Delete an edge

## Theme
- [ ] Toggle between neuron and clean theme (toolbar button)
- [ ] Verify node shapes change (blob vs rectangular)
- [ ] Verify edge styles change (bezier vs step)

## AI Advisor
- [ ] Select a persona from the advisor dropdown
- [ ] Click canvas to place advisor node
- [ ] Connect advisor node to a thought node
- [ ] Verify question nodes appear with streaming text
- [ ] Click "Re-ask" on a question node

## Ghost Scan
- [ ] Create 3+ thought nodes with text content
- [ ] Click "Scan Graph" in toolbar
- [ ] Verify ghost edges appear (dashed, with rationale)
- [ ] Accept a ghost edge (click checkmark)
- [ ] Reject a ghost edge (click X)

## Provocation
- [ ] Right-click a thought node
- [ ] Select "Provoke" from context menu
- [ ] Verify provocation edge and node appear
- [ ] Verify streaming question text appears
- [ ] Type an answer in the provocation node

## Billing
- [ ] Check usage counter in toolbar (shows X/Y calls)
- [ ] Click "Upgrade" button (if on free tier)
- [ ] Verify Stripe checkout redirect
- [ ] After upgrade, verify usage limit increases

## Telemetry Verification (via database)
After performing the above actions, verify the `telemetry_events` table contains entries for:
- [ ] `ghost_edge_generated` -- created during ghost scan (TEL-01)
- [ ] `ghost_edge_resolved` with `action_taken: accepted` -- from accepting a ghost edge (TEL-02)
- [ ] `ghost_edge_resolved` with `action_taken: rejected` -- from rejecting a ghost edge (TEL-02)
- [ ] `advisor_node_dropped` with `persona_used` metadata -- from placing advisor on canvas (TEL-03)
- [ ] `provocation_answered` with `time_to_answer_seconds` metadata -- from typing in provocation node (TEL-04)

## Autosave
- [ ] Make canvas changes, verify "Saving..." indicator appears
- [ ] Navigate away and back, verify canvas state is preserved
