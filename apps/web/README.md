# HASIB web

## Editorial entry

Sign in focuses the email field. Sample preview opens the sample dashboard.
The intention and focus cards sit below the actions and mirror their order
in Arabic. To enable the original emblem, place a valid PNG at
`apps/web/public/brand/hasib-logo-ar.png` and restart Vite or rebuild.
If the file is absent, empty or unreadable, the site uses the HASIB wordmark.
Reminders stay opt-in and the footer keeps registration and privacy available.

## Using the dashboard

Overview shows the server’s weighted completion percentage and the number of
completed tasks. These can differ when tasks have different weights or an
excused status. In Goals, create a goal and add a task beneath it. Changing a
task updates its row immediately. The server confirms progress and eligibility
for Undo. If a request fails, refresh the task state before trying again.

In Planner, choose a date, title and two times within that day. Adjacent periods
are allowed. Split overnight plans into separate days. You can restore the most
recent removal until you switch days or reload. The schedule is private to this
browser tab and account, including in sample mode. Closing the tab clears it.
Switching dates affects the schedule only. Reflections use a single synced draft.

## SolarMedia

Run `pnpm --filter solar-media dev --host 127.0.0.1 --port 5187 --strictPort`
separately. Local dashboards open this library in a new tab. For a hosted
build set `VITE_SOLAR_MEDIA_URL` to a separate HTTPS origin without credentials,
query parameters or fragments. The dashboard hides the link if the destination
is absent or unsafe. No HASIB sign-in or API connection is needed by the player.

## Local preview

Use Node 22.14 or later and the repository's pnpm version. From the root, install with
`pnpm install --frozen-lockfile` and generate Prisma Client with `pnpm exec prisma generate`.
The development launcher expects a local PostgreSQL database named `hasib` and permission
to create and drop an isolated test schema. Set a disposable `HASIB_DEVICE_PASSWORD`
of at least 14 characters in the ignored root environment file. Never reuse a real password.

Run `pnpm --filter @hasib/api preview:dashboard` and visit
[the preview](http://127.0.0.1:5174). Sign in as `device@example.invalid` or use
Create account in the footer. Stopping this launcher normally discards its test schema.
If port 5174 is occupied, set `HASIB_PREVIEW_PORT` to another local port before starting the launcher. Use a deployed API and managed database for records that need to survive server restarts.

For development with an existing API at 127.0.0.1 on port 3000, run
`pnpm --filter @hasib/web dev`. Production requires a same-origin /api reverse proxy.

## Control of personal records

- Sample preview does not create an account or send financial records.
- The refresh token, unsaved reflection recovery copy, countdown and reminders use
  tab storage. Language uses local storage. Wait for the saved indicator before
  closing the tab. Reminder delivery requires an open tab and may be delayed in the background.
- Sadaqah records document voluntary activity outside HASIB. Select a recipient,
  create a draft, record a pledge and submit an HTTPS receipt link. Refresh after
  an uncertain response before starting another entry. Only a separate authorized
  administrator can review it. Receipt links may grant access to sensitive documents.
- Sign out on shared devices. Clearing browser storage removes local recovery data,
  but saved reflections and receipt history remain on the server.

## Verification

Run `pnpm --filter @hasib/web test` for unit tests and
`pnpm --filter @hasib/web test:dashboard` for the production build and Chrome tests.
The latter requires Chrome and local PostgreSQL. It creates a temporary schema and
exercises all three languages without an external identity provider or payment service.
