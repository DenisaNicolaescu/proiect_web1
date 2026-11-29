# Architecture — proiect_web1

<!-- graffino-agentic:begin v1 -->
> How this repo is built, generated from the code at backfill and kept current by
> whoever changes the structure. The code wins: when this page is wrong, fix it.
<!-- graffino-agentic:end -->

## Overview
Civic issue map (P08), built in the parts of [BUILD-PLAN.md](BUILD-PLAN.md). One repo with npm workspaces (D-031): a React client, a Fastify server and a
shared package, on PostgreSQL + PostGIS. Scaffold only so far: no endpoints and no views yet.

```text
[Browser: client/ (React + Vite)] <--HTTP--> [server/ (Fastify)] <--SQL--> [PostgreSQL + PostGIS]
                \______________ shared/ (types and functions) ______________/        [Mailpit, dev email]
```

## Parts
| Part | Path | Responsibility | Talks to |
|---|---|---|---|
| Shared | `shared/` (`@proiect/shared`) | Code both sides use: working days in `src/workdays.ts` (D-024: `addWorkingDays`, `workingDaysBetween`, `holidayList`, `orthodoxEaster`, `bucharestDay`); types and street normalisation (D-014) come later | — |
| Server | `server/` | `buildServer()` in `src/app.ts` (tests use `inject`), `src/index.ts` listens on `PORT` | Client, Database, SMTP |
| Client | `client/` | React views built from the approved mocks; tokens and base styles in `src/styles/`; theme in `src/theme.ts` | Server |
| Screenshots | `scripts/screens.ts`, `scripts/h1.ts` | Playwright on the Vite dev server for the views of `client/screens.config.ts` (Q-006) | Client |
| Local services | `docker-compose.yml`, `docker/initdb/` | PostGIS (`sesizari`, `sesizari_test`) and Mailpit | Server |

## Data flow
1. A view in the client sends an HTTP request to an Endpoint of the server.
2. The server validates it with its Fastify schema and runs SQL on PostGIS.
3. The server answers in JSON; the client renders it.

## State and storage
| What | Where | Owner | Notes |
|---|---|---|---|
| View state | Client memory | Client | Component state |
| Theme | `data-theme` on `<html>` | Client | Follows `prefers-color-scheme` (Q-045) |
| Persistence | PostgreSQL + PostGIS, volume `db-data` | Server | Schema comes with the migrations part (`node-pg-migrate`, D-031) |
| Tests' data | Database `sesizari_test`, same instance | Server tests | D-023 |

## Configuration
| Name | Where set | Used by | Notes |
|---|---|---|---|
| `PORT` | `.env` | Server | Required; the server stops without it |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DB_PORT` | `.env` | docker compose | Compose stops when user or password is unset |
| `DATABASE_URL`, `TEST_DATABASE_URL` | `.env` | Server, server tests | `server/vitest.config.ts` loads `.env` |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_UI_PORT` | `.env` | Server (later), docker compose | Mailpit (Q-003) |

## Build, deploy, runtime
Local only: `npm run db:up`, `npm run dev:server`, `npm run dev:client` (AGENTS.md section 2). `npm run build`
builds the client; how the server runs in production is decided with the deploy part (Q-044).

## Boundaries
- Client/Server: HTTP over the network.
- Server/Database: SQL through `pg`, no ORM (D-031).
- Client tokens/mock tokens: `client/src/styles/tokens.css` must equal the token section of
  `docs/design/mocks/shared.css` (`client/test/tokens.test.ts`, PATTERN-007).
