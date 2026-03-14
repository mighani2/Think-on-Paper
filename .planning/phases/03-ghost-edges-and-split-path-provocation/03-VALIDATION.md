---
phase: 3
slug: ghost-edges-and-split-path-provocation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-14
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None configured (per CLAUDE.md) |
| **Config file** | none |
| **Quick run command** | `npm run build` |
| **Full suite command** | `npm run build && npm run lint` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run build`
- **After every plan wave:** Run `npm run build && npm run lint`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | GHOST-03 | build | `npm run build` | N/A | ⬜ pending |
| 03-01-02 | 01 | 1 | GHOST-04, GHOST-05 | build | `npm run build` | N/A | ⬜ pending |
| 03-01-03 | 01 | 1 | GHOST-06 | build | `npm run build` | N/A | ⬜ pending |
| 03-02-01 | 02 | 1 | GHOST-01, GHOST-02 | build | `npm run build` | N/A | ⬜ pending |
| 03-02-02 | 02 | 1 | SPLIT-01 | build | `npm run build` | N/A | ⬜ pending |
| 03-02-03 | 02 | 1 | SPLIT-02, SPLIT-03, SPLIT-04 | build | `npm run build` | N/A | ⬜ pending |
| 03-03-01 | 03 | 2 | GHOST-01 thru GHOST-06 | manual | Manual: scan + accept/reject | N/A | ⬜ pending |
| 03-03-02 | 03 | 2 | SPLIT-01 thru SPLIT-04 | manual | Manual: right-click + provoke | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No test framework setup needed — consistent with Phases 1 and 2.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Ghost edges render as pulsating amber dashed lines | GHOST-03 | Visual/animation verification | Click "Scan Graph", verify edges are amber, dashed, and pulse |
| Hover shows tooltip with AI rationale | GHOST-05 | UI interaction | Hover over ghost edge label, verify tooltip appears with rationale text |
| Accept converts to permanent edge | GHOST-06 | State transition + animation | Hover ghost edge, click checkmark, verify solid edge with label preserved |
| Reject fades and removes edge | GHOST-06 | Animation + state removal | Hover ghost edge, click X, verify fade-out animation and removal |
| Right-click context menu appears at cursor | SPLIT-01 | UI interaction | Right-click any node, verify "Provoke → [Persona]" menu at cursor position |
| Provocation creates edge + empty node | SPLIT-03 | Canvas state change | Use Provoke, verify skeleton appears then fills with question text |
| Empty node has glowing amber border | SPLIT-04 | Visual styling | Verify provocation node has amber glow and placeholder text |
| Placeholder reverts on user input | SPLIT-04 | Style transition | Type in provocation node, verify it becomes a normal thought node |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
