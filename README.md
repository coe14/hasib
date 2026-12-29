# HASIB

HASIB supports goals, habits, reflection and voluntary Sadaqah in English, Amharic and Arabic. Read [AGENTS.md](AGENTS.md) before making changes.

## Why HASIB exists

HASIB gives you a quiet moment to gather your thoughts before deciding what needs your attention. Choose a task, set a gentle reminder and leave room for rest. When you plan ahead, consider who your work serves and how you hope to find barakah (blessing) in it.

The foundation is Muhasabah, an honest and compassionate review of your own actions. At the end of the day, name something that helped you and one change you want to try tomorrow. There is no streak to protect, no comparison with others and no score for faith.

## Workspace

- `apps/api` contains the Express app, routes, unit tests and PostgreSQL integration tests.
- `apps/web` contains the [React website and preview instructions](apps/web/README.md).
- `apps/solar-media` is a [standalone media website](apps/solar-media/README.md) on a separate origin.
- `packages/shared` exports Zod schemas and TypeScript contracts from source.
- `prisma` contains the PostgreSQL schema, versioned migrations and seed.

## Local setup

Use Node.js 22.14+ and the pnpm version in `package.json`. From the repository root, copy `.env.example` to `.env` if needed and replace the local database placeholders. Keep credentials out of Git.

```sh
pnpm install
pnpm exec prisma generate

pnpm typecheck
pnpm --filter @hasib/api test
```

Set JWT_SECRET to a private random value of at least 32 bytes before starting the API. Access tokens last 15 minutes. POST /api/auth/refresh rotates the opaque refresh token. The website offers sign-in and a separate sample dashboard. The session refresh token stays in tab storage.

POST /api/rewards/ledger accepts only a taskId in the body and requires an Idempotency-Key header. It completes an owned pending task and grants the configured task-completion achievement once per task. Client points and achievement IDs are rejected. Provision that achievement before enabling rewards. The development seed sets it to 25 points.

The seed requires local PostgreSQL, NODE_ENV=development, ALLOW_DEV_SEED=true and distinct SEED_USER_PASSWORD and SEED_ADMIN_PASSWORD values of at least 14 characters (maximum 72 bytes). It resets the demo account passwords. Leave SEED_REFLECTION_URL empty unless a reviewer has approved the video. Skipping video creation leaves previously seeded content unchanged.

Run the API tests with HASIB_PG_TEST=1 against a disposable local PostgreSQL database named hasib to include migration, concurrency, access control and audit checks. The suite creates an isolated schema. Client generation does not apply migrations or seed data.
