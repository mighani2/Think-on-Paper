---
status: testing
phase: 04-subscription-billing
source: [04-00-SUMMARY.md, 04-01-SUMMARY.md, 04-02-SUMMARY.md]
started: 2026-03-15T16:00:00Z
updated: 2026-03-15T16:00:00Z
---

## Current Test

number: 1
name: Cold Start Smoke Test
expected: |
  Kill any running server. Start the backend with `cd server && npm run dev`. Server boots without errors. Start the frontend with `npm run dev`. App loads in browser at localhost:5173 without console errors.
awaiting: user response

## Tests

### 1. Cold Start Smoke Test
expected: Kill any running server. Start backend (`cd server && npm run dev`) and frontend (`npm run dev`). Both boot without errors. App loads in browser at localhost:5173.
result: [pending]

### 2. Usage Counter Visible in Toolbar
expected: Open a board (workspace view). The toolbar shows a usage counter badge displaying "X / 50" (e.g. "0 / 50" for a fresh free-tier user). The counter sits in the toolbar area.
result: [pending]

### 3. Usage Counter Color Thresholds
expected: As usage approaches the limit, the counter changes color — amber/yellow at 80% of limit (40/50), red at 95% (48/50). If you can't reach these thresholds naturally, visually inspect the UsageCounter component code for threshold logic.
result: [pending]

### 4. AI Call Increments Usage
expected: Trigger any AI feature (Advisor AI, Ghost Scan, or Provocation). After the AI response completes, the usage counter refreshes and shows an incremented count (e.g. "0 / 50" becomes "1 / 50").
result: [pending]

### 5. Upgrade Modal on Limit Hit
expected: When a free-tier user has exhausted their AI calls and tries any AI feature, instead of an error toast, a centered upgrade modal appears offering to upgrade to Pro. The modal has a button to start the Stripe checkout flow.
result: [pending]

### 6. Stripe Checkout Redirect
expected: Clicking the upgrade button in the modal calls the checkout endpoint and redirects to Stripe's hosted checkout page (or shows an error if Stripe keys aren't configured — that's expected without real Stripe setup).
result: [pending]

### 7. Post-Checkout Success Toast
expected: After returning from Stripe checkout with `?checkout=success` in the URL, a "Welcome to Pro!" toast appears and the URL is cleaned up (query param removed).
result: [pending]

### 8. Manage Subscription Link (Pro Users)
expected: For a Pro-tier user, the session list page header shows a "Manage Subscription" link/button with a credit card icon. Free-tier users do NOT see this link.
result: [pending]

## Summary

total: 8
passed: 0
issues: 0
pending: 8
skipped: 0

## Gaps

[none yet]
