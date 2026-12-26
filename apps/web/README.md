# HASIB web

## Editorial entry

Sign in focuses the email field. Sample preview opens the sample dashboard.
The two illustrated notes use localized intention and focus prompts. At widths
below 960px they move below the actions. Arabic mirrors their positions.
Reminders stay opt-in and the footer keeps registration and privacy available.

The header and library card share the same SolarMedia destination check.
Both disappear when the production URL is missing or invalid. Both open a
separate origin in a new tab without passing the account URL or opener.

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

## SolarMedia

Start the independent library in another terminal with
`pnpm --filter solar-media dev --host 127.0.0.1 --port 5187 --strictPort`.
For a hosted build set the public build variable `VITE_SOLAR_MEDIA_URL` to the separate
HTTPS library origin. The media link stays hidden on hosted sites until a separate origin is configured. No access token, account identifier or private URL parameter belongs
in this value. SolarMedia manages its own preferences and media library.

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
