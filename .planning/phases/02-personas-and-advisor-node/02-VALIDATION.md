---
phase: 2
slug: personas-and-advisor-node
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-14
---

# Phase 2 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None configured (manual + build checks) |
| **Config file** | none — no test framework per project convention |
| **Quick run command** | `npm run build` |
| **Full suite command** | `npm run build && npm run lint` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npm run build`
- **After every plan wave:** Run `npm run build && npm run lint`
- **Before `/gsd:verify-work`:** Full suite must be green + manual walkthrough of success criteria 1-5
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | PERS-01 | manual | Visual inspection in browser | N/A | ⬜ pending |
| 02-01-02 | 01 | 1 | PERS-02 | smoke | `curl -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/advisors` | Partial | ⬜ pending |
| 02-02-01 | 02 | 1 | ADV-01 | manual | Visual inspection in browser | N/A | ⬜ pending |
| 02-02-02 | 02 | 1 | ADV-02 | smoke | `server/tests/smoke-ai.sh` (backend) + manual (frontend trigger) | Partial | ⬜ pending |
| 02-02-03 | 02 | 2 | ADV-03 | build | `npm run build` (type-check covers function signature) | ✅ | ⬜ pending |
| 02-03-01 | 03 | 2 | ADV-04 | manual | Full flow requires running backend + frontend | N/A | ⬜ pending |
| 02-03-02 | 03 | 2 | ADV-05 | manual | Visual inspection in browser | N/A | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. No test framework installation needed per project convention — validation is build-check + manual walkthrough.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Advisor dropdown shows in toolbar | PERS-01 | UI interaction — no test framework | Open workspace, verify dropdown appears in toolbar with 4+ advisors |
| Click-to-place creates AdvisorNode | ADV-01 | Canvas interaction — no test framework | Select advisor, click canvas, verify circular node appears |
| Edge draw triggers AI call | ADV-02 | Cross-system (frontend→backend→LLM) | Draw edge from advisor to thought, verify SSE stream starts in Network tab |
| QuestionNodes appear with distinct style | ADV-04, ADV-05 | Visual verification | After AI response, verify 1-3 nodes with dashed border + teal accent appear |
| Full end-to-end flow | SC-5 | Integration of all components | Select persona → place → connect → wait → see questions |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
