HASIB Phase 1 requirements

Product

HASIB (حاسب) means “Trust Allah. Strive. Reflect. Improve.” It is a multilingual workspace for intentional growth, reflection, and voluntary service. Phase 1 includes a dashboard, goals, milestones, tasks, habits, focus sessions, achievement-based rewards, voluntary sadaqah records, Tadhkirah/Hope Maker, Muhasaba journaling, and an admin queue foundation.

Guardrails

The product must never score faith or sincerity. It must not gate basic human needs behind rewards. Rewards are ledger entries tied to completed achievements and are idempotent. Donation records are non-custodial and may reference a receipt without handling money.

Localization

English, Amharic, and Arabic are first-class locales. Arabic automatically sets document direction to RTL. Missing keys fall back safely to English, then to the key itself. Locale preferences may be stored in the browser and later in the database.

Technical foundation

A pnpm monorepo contains an Express + TypeScript + Prisma REST API, a React + Vite + TypeScript frontend, a reserved Expo mobile folder, and a shared package for API types and localization keys. PostgreSQL is the intended database. Auth uses short-lived JWT bearer access tokens plus hashed refresh-token rotation. Authorization includes USER/ADMIN RBAC and ownership checks. Security includes bcrypt, Helmet, rate limiting, Zod validation, audit logs, database foreign keys, CHECK constraints, unique idempotency keys, migrations, and seed data.

Phase 1 acceptance

The repository must install, typecheck, test, and build. The MVP must render a branded dashboard with sample data, locale switching, RTL, goal/task progress, habits, focus time, rewards, and sadaqah activity. API tests cover auth, RBAC, idempotent rewards, and donation state transitions using Supertest/Vitest.

