---
status: testing
phase: 01-backend-ai-foundation
source: [01-01-SUMMARY.md, 01-02-SUMMARY.md, 01-03-SUMMARY.md]
started: 2026-03-14T19:35:00Z
updated: 2026-03-14T19:35:00Z
---

## Current Test
<!-- OVERWRITE each test - shows where we are -->

number: 1
name: Cold Start Smoke Test
expected: |
  Kill any running server. Run `cd server && npx prisma db push && npx prisma db seed && npm run dev`. Server boots without errors, seed completes showing 4 advisors created/updated, and server listens on its configured port.
awaiting: user response

## Tests

### 1. Cold Start Smoke Test
expected: Kill any running server. Run `cd server && npx prisma db push && npx prisma db seed && npm run dev`. Server boots without errors, seed completes showing 4 advisors created/updated, and server listens on its configured port.
result: [pending]

### 2. Advisor Seed Data
expected: With server running, query advisors via `curl http://localhost:3001/api/ai/advisors -H "Authorization: Bearer <your-jwt>"` (or use the token from login). Response returns JSON array with 4 advisors: Solution Architect, Devil's Advocate, McKinsey Consultant, SaaS GTM Engineer. Each has a name, slug, and systemPrompt.
result: [pending]

### 3. SSE Streaming AI Response
expected: With OPENROUTER_API_KEY set in server/.env, run the smoke test `cd server && bash tests/ai-smoke.sh` or curl POST to `/api/ai/ask` with a valid JWT, advisorId, and graph payload. Response streams back as SSE events (`data: ...` lines) containing a Socratic-style response (questions, not direct answers).
result: [pending]

### 4. Client Disconnect Abort
expected: Start a streaming request to `/api/ai/ask`, then cancel it mid-stream (Ctrl+C the curl). Server logs should show the request was aborted cleanly without errors or crashes. No orphaned connections.
result: [pending]

### 5. Vitest Tests Pass
expected: Run `cd server && npm test`. All tests pass (advisor model tests, graph serializer tests, prompt builder tests — ~19 tests total). No failures or warnings.
result: [pending]

## Summary

total: 5
passed: 0
issues: 0
pending: 5
skipped: 0

## Gaps

[none yet]
