# HASIB write and recovery contracts

## Rollout

Build the API with a regenerated Prisma client. Apply the checked-in migrations with
`pnpm exec prisma migrate deploy` before starting the new API. Coordinate the
client rollout because older clients without request keys cannot claim rewards.
The task and queue timestamp constraints use PostgreSQL `NOT VALID` to enforce
new writes without rewriting historical records. Reconcile old inconsistencies
before validating those constraints against the entire database.

Existing refresh rows start in separate families because historical lineage
was never stored. Newly issued sessions share a family across rotations.
Serialize refresh requests per session. Reuse invalidates all descendants
and family-bound access tokens. Independent logins stay active.

## Writes

Send a fresh opaque `Idempotency-Key` for each logical completion, undo or
admin decision. Keep it for retries, including the retry after a token refresh.
Use 1–160 ASCII letters, digits, periods, underscores, colons or hyphens.
Keys are stored per actor. Never use account details, credentials or receipt links.

- POST `/api/rewards/ledger` or `/api/rewards/undo` with only `{ "taskId": "…" }`.
  Undo restores the prior open status and removes the grant from the active balance.
  A new completion reactivates the same ledger entry at its original value.
- POST `/api/donations/:id/transition` with status `VERIFIED` or `REJECTED`
  as a different authorized admin. Both require `RECEIPT_SUBMITTED`.
  Verification requires the latest receipt to have a valid HTTPS link.
- GET `/api/reflection` for the signed-in user's draft. POST the current
  `revision` and new `content` to save. Revision zero creates the first draft.
  On a conflict, copy pending edits before loading the latest revision.
  Pending edits use per-account session storage in this tab. Wait for saved
  confirmation before closing the tab or signing out.

Invalid input returns 400. Key conflicts and invalid transitions return 409.
Errors include `code`, `message` and `requestId`. The same ID appears in
`X-Request-Id`. Use it when reporting issues without sharing private content.

## Local verification

Use the development-only settings in the environment template and run
`pnpm seed` against a disposable local hasib database. This resets demo
passwords from the environment. Never enable seeding in deployment.

From `apps/api`, set `HASIB_PG_TEST=1` for the test process and run
`node --env-file=../../.env node_modules/vitest/vitest.mjs run tests/postgres.test.ts`.
The suite migrates a disposable schema, exercises the guards and seeds it
twice, then drops that schema. Run `pnpm test:https` separately for the
local TLS mobile flow.
