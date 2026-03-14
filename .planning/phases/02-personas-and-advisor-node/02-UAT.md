---
status: complete
phase: 02-personas-and-advisor-node
source: [02-01-SUMMARY.md, 02-02 commits (6199895, 656cb5a)]
started: 2026-03-14T21:00:00Z
updated: 2026-03-14T21:10:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Advisor Dropdown in Toolbar
expected: In the workspace, the toolbar shows an advisor/persona dropdown. Clicking it reveals a list of advisors with emoji icons. Clicking outside or pressing Esc closes it.
result: pass

### 2. Place AdvisorNode on Canvas
expected: After selecting an advisor from the dropdown, clicking on the canvas places a circular AdvisorNode showing the advisor's emoji/avatar. The node has a purple/indigo accent and is visually distinct from regular thought nodes.
result: pass

### 3. Connect Advisor to Thought
expected: Drawing an edge from the AdvisorNode to an existing thought node triggers an AI call. During streaming, the AdvisorNode pulses and skeleton question nodes appear with a shimmer animation.
result: pass

### 4. Question Nodes Appear After AI Response
expected: After the AI responds, 1-3 QuestionNodes appear in a fan layout connected to the AdvisorNode. They have dashed teal borders and show the AI-generated questions as read-only text.
result: pass

### 5. Error Handling
expected: If the AI call fails (e.g., backend not running), a toast notification appears briefly and any skeleton nodes are removed. The board remains usable.
result: pass

### 6. Re-Ask Button
expected: The AdvisorNode has a re-ask button. Clicking it triggers a new AI call for the same connection, generating fresh questions.
result: pass

### 7. Delete AdvisorNode
expected: An AdvisorNode can be deleted via its delete button. Deleting it removes the node and its connected question nodes/edges from the canvas.
result: pass

## Summary

total: 7
passed: 7
issues: 0
pending: 0
skipped: 0

## Gaps

[none yet]
