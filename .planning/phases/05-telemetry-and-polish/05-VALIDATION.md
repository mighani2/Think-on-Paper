---
phase: 5
slug: telemetry-and-polish
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-15
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest ^4.1.0 (server only) |
| **Config file** | server/vitest.config.ts |
| **Quick run command** | `cd server && npx vitest run` |
| **Full suite command** | `cd server && npx vitest run && cd .. && npx tsc --noEmit && npm run lint` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd server && npx vitest run`
- **After every plan wave:** Run `cd server && npx vitest run && cd .. && npx tsc --noEmit && npm run lint`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 05-01-01 | 01 | 1 | TEL-01 | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "ghost_edge_generated"` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | TEL-02 | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "ghost_edge_resolved"` | ❌ W0 | ⬜ pending |
| 05-01-03 | 01 | 1 | TEL-03 | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "advisor_node_dropped"` | ❌ W0 | ⬜ pending |
| 05-01-04 | 01 | 1 | TEL-04 | unit | `cd server && npx vitest run src/__tests__/telemetry.test.ts -t "provocation_answered"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `server/src/__tests__/telemetry.test.ts` — stubs for TEL-01 through TEL-04 endpoint tests
- [ ] `server/src/lib/__tests__/graphDistance.test.ts` — covers BFS distance computation

*Existing infrastructure covers server test runner — only test files need creation.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Fire-and-forget telemetry doesn't block UI | TEL-02, TEL-03, TEL-04 | UX timing perception | 1. Trigger ghost edge accept 2. Verify no visible delay 3. Check Network tab shows async POST |
| Provocation timer accuracy | TEL-04 | Requires real user interaction timing | 1. Drop advisor 2. Wait for provocation 3. Type response 4. Query DB for time_to_answer_seconds 5. Verify within ~1s of actual |
| Legacy component removal doesn't break app | Polish | Visual regression | 1. Navigate all pages 2. Verify no missing component errors in console |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
