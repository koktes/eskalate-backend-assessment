# Eskalate Backend Assessment

Production-minded REST API for Authors and Readers, implemented with NestJS + TypeScript + PostgreSQL + Prisma + BullMQ.

## Tech choices

- NestJS (modular architecture, guards, interceptors, filters)
- PostgreSQL + Prisma (strong typing, migrations, SQL-first requirement)
- JWT auth + RBAC (author/reader role access)
- BullMQ + Redis (non-blocking read tracking + queued analytics aggregation)
- Class-validator + global ValidationPipe (centralized request validation)

## Repository structure

- `/backend` → source code, Prisma schema/migrations, tests
- `/.env.example` → required environment variables
- `/bruno` → request collection for endpoint testing

## Prerequisites

- Node.js 20+
- PostgreSQL running and reachable
- Redis running and reachable

## Environment variables

Copy `.env.example` to `.env` at repository root and set values:

- `DATABASE_URL`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `PORT`
- `REDIS_HOST`
- `REDIS_PORT`
- `REDIS_PASSWORD` (optional)
- `READ_DEDUPE_TTL_SECONDS`

## Setup

```bash
# from repo root
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
```

## Run

```bash
# from /backend
npm run start:dev
```

Default local URL: `http://localhost:3000`

## Test

```bash
# from /backend
npm run build
npm test -- --runInBand
npm run test:e2e -- --runInBand
```

### Test strategy

- Unit tests are mock-based (controllers and services).
- Database-facing behavior is tested with mocked dependencies (no real PostgreSQL writes during unit tests).
- E2E smoke test verifies app bootstrap and health endpoint behavior.

## Implemented requirements summary

- Secure signup/login with strong password policy and JWT (`sub`, `role`)
- Author-only article lifecycle (create/list mine/update/soft-delete)
- Public feed with filters (`category`, `author`, `q`) and pagination
- Article detail read tracking (guest + authenticated) via non-blocking queue enqueue
- Daily analytics aggregation from `ReadLog` to `DailyAnalytics` in GMT/UTC
- Author dashboard with paginated article metrics (`Title`, `CreatedAt`, `TotalViews`)
- Standardized response/error envelope via global interceptor/filter

## API testing with Bruno

Import `/bruno` as a collection and use `/bruno/environments/local.bru`.

Suggested flow:
1. Login (stores `accessToken`)
2. Create article
3. Read article detail (guest and authenticated)
4. Trigger aggregation (`POST /analytics/aggregate`)
5. Fetch author dashboard (`GET /author/dashboard`)

## Notes

- Read dedupe bonus strategy is implemented with Redis TTL + fingerprinting.
- Source code for challenge implementation is under `/backend` as requested.
