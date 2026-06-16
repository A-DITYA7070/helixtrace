# HelixTrace — Backend

SCA / SBOM / vulnerability management platform. TypeScript + Express + Prisma + Pino, PostgreSQL.

## Prerequisites

- Node.js 22+
- Docker (for local PostgreSQL)

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Copy env and start PostgreSQL
cp .env.example .env
docker compose up -d            # postgres on :5432 (user/pass/db = helixtrace)

# 3. Generate the Prisma client and apply the schema
npm run prisma:generate
npm run migrate:deploy          # applies prisma/migrations/0001_initial_schema
npm run db:seed                 # seeds default org + 18 SPDX licenses

# 4. Run
npm run dev                     # http://localhost:4000  (tsx watch)
```

## Endpoints

| Route               | Description                                   |
| ------------------- | --------------------------------------------- |
| `GET /`             | Service metadata                              |
| `GET /api/v1/health`| Liveness + database connectivity probe        |
| `GET /docs`         | Swagger UI                                    |
| `GET /docs.json`    | Raw OpenAPI 3.0 document                       |

## Scripts

| Script                  | Purpose                                            |
| ----------------------- | -------------------------------------------------- |
| `npm run dev`           | Start with hot reload (tsx watch)                  |
| `npm run build`         | Compile TypeScript to `dist/`                      |
| `npm start`             | Run the compiled build                             |
| `npm run typecheck`     | Type-check without emitting                        |
| `npm test`              | Run the Mocha/Chai unit tests                      |
| `npm run migrate:deploy`| Apply committed migrations                         |
| `npm run db:seed`       | Seed reference data                                |
| `npm run docker:up/down`| Start / stop local PostgreSQL                      |

## Notes

- **ORM is Prisma** (per `skills/general/tech-spec.md`), which supersedes the
  Sequelize references in the older bootstrap specs.
- The initial migration is **hand-authored raw SQL** (`prisma/migrations/0001_initial_schema/migration.sql`)
  because it contains partial unique indexes, the `fn_triage_audit_logger` trigger,
  and the `mv_scan_risk_summary` materialized view — none of which Prisma's schema
  language can express. Avoid `prisma migrate dev` (which would try to regenerate it);
  use `migrate:deploy`.
- Seed data lives in `prisma/seed.ts`, not in the migration.
- Sentry is optional — it activates only when `SENTRY_DSN` is set.
- Logs are written to `logs/application.log`, `logs/audit.log`, `logs/error.log`
  and (in dev) pretty-printed to the console.
