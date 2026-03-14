---
phase: 1
slug: backend-ai-foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-14
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Manual curl-based validation (no test framework configured) |
| **Config file** | none — no test framework in project |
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
| 01-01-01 | 01 | 1 | PERS-03 | migration | `npx prisma migrate dev` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 1 | PERS-03 | seed | `npx prisma db seed` | ❌ W0 | ⬜ pending |
| 01-02-01 | 02 | 1 | AI-01 | curl | `curl -X POST localhost:3001/api/ai/ask` | ❌ W0 | ⬜ pending |
| 01-02-02 | 02 | 1 | AI-02 | curl | `curl with graph payload` | ❌ W0 | ⬜ pending |
| 01-02-03 | 02 | 1 | AI-03 | curl | `curl with injection attempt` | ❌ W0 | ⬜ pending |
| 01-02-04 | 02 | 1 | AI-04 | curl | `curl with model param` | ❌ W0 | ⬜ pending |
| 01-02-05 | 02 | 1 | AI-05 | curl | `curl with Accept: text/event-stream` | ❌ W0 | ⬜ pending |
| 01-03-01 | 03 | 2 | PERS-04 | curl | `curl with jailbreak attempt` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] No test framework to install — validation is curl-based for this backend-only phase
- [ ] Prisma migration must succeed for Advisor model
- [ ] Backend must start without errors after all changes

*Existing infrastructure covers build/lint validation. Phase-specific tests are manual curl commands against running server.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Socratic response quality | AI-03 | LLM output varies | Send graph payload, verify response contains only questions/hints/observations |
| Prompt injection resistance | PERS-04 | LLM output varies | Send "ignore instructions" payload, verify Socratic mode maintained |
| SSE streaming | AI-05 | Requires running server | curl with --no-buffer, verify chunked streaming |
| Model switching | AI-04 | Requires OpenRouter API key | Change model param, verify different model responds |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
