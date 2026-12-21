# HASIB

HASIB supports goals, habits, reflection and voluntary Sadaqah in English, Amharic and Arabic. Read [AGENTS.md](AGENTS.md) before making changes.

## Workspace

- `apps/api` contains the Express app, routes and mocked API tests.
- `apps/web` contains the React dashboard.
- `apps/mobile` contains the React Native shell for Expo.
- `packages/shared` exports Zod schemas and TypeScript contracts from source.
- `prisma` contains the PostgreSQL schema, standalone migration SQL and seed.

## Local setup

Use Node.js 22.14+ and the pnpm version in `package.json`. From the repository root, copy `.env.example` to `.env` if needed and replace the local database placeholders. Keep credentials out of Git.

```sh
pnpm install
pnpm exec prisma generate
pnpm typecheck
pnpm --filter @hasib/api test
```

This workspace is incomplete. Type checks and tests will report missing modules until shared localization, API support modules and web dependencies in the source tree are restored. The tests inject mocks and do not validate PostgreSQL. Client generation does not apply migrations or seed data.
