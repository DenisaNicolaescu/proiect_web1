# Architecture — proiect_web1

<!-- graffino-agentic:begin v1 -->
> How this repo is built, generated from the code at backfill and kept current by
> whoever changes the structure. The code wins: when this page is wrong, fix it.
<!-- graffino-agentic:end -->

## Overview
Civic issue map (P08), built in the parts of [BUILD-PLAN.md](BUILD-PLAN.md). One repo with npm workspaces (D-031): a React client, a Fastify server and a
shared package, on PostgreSQL + PostGIS. So far: the reference tables of the database (Bucata 3), the image module (Bucata 4), the accounts, photos and sesizări tables with the seed of the 22 field sesizări and `npm run admin:create` (Bucata 5); the read-only public API and the views DS-001 and DS-002 as a Vizitator (Bucata 6); later parts add their own, among them the Admin API `server/src/admin/` and the views DS-006 and DS-013 (Bucata 15), the notification job and the unsubscribe endpoints `server/src/notifications/` (Bucata 13), the profile endpoints of `server/src/accounts/routes.ts` and the views DS-010 (`Profile.tsx`, `Unsubscribe.tsx`, Bucata 14), and `server/src/web.ts`, which serves `client/dist` with real 404s and `/health` (Bucata 17).

```text
[Browser: client/ (React + Vite)] <--HTTP--> [server/ (Fastify)] <--SQL--> [PostgreSQL + PostGIS]
                \______________ shared/ (types and functions) ______________/        [Mailpit, dev email]
```

## Parts
| Part | Path | Responsibility | Talks to |
|---|---|---|---|
| Shared | `shared/` (`@proiect/shared`) | Code both sides use: working days in `src/workdays.ts` (D-024: `addWorkingDays`, `workingDaysBetween`, `holidayList`, `orthodoxEaster`, `bucharestDay`); the photo limits in `src/photo.ts` (D-028: `PHOTO_MAX_BYTES`, `PHOTO_TYPES`); the sesizare shapes of the API, the statuses, the termen a person sees (`termen`, D-037) and the Romanian texts in `src/sesizare.ts`; street normalisation (D-014) comes later | — |
| Server | `server/` | `buildServer({ db, now })` in `src/app.ts` (tests use `inject` with a fixed clock), `src/index.ts` listens on `PORT` with a `pg.Pool` on `DATABASE_URL`; `src/sesizari/` is the read-only public API (D-038): `GET /api/sesizari` (filters `categorie`, `status`, `raportata`), `/api/sesizari/:id`, `/api/sesizari/:id/photo/thumb|large` (cached one day), `/api/categories` (PATTERN-011); `src/db/migrate.ts` runs the SQL migrations of `migrations/` and `src/db/geo.ts` loads the GeoJSON files (PATTERN-008); `src/photos/photo.ts` is the image module (`processPhoto`, D-011, D-033: GPS from EXIF, HEIC, 1280 px and 320 × 240 JPEGs without EXIF; it saves nothing; `{ sizeLimit: false }` only for the seed, Q-047); `src/accounts/` creates accounts (`createAccount`, `createAdmin`) and hashes passwords (`password.ts`, scrypt, D-035); `src/seed/` parses Field.md (`field.ts`) and seeds the 22 sesizări (`seed.ts`, D-027, D-036); each command is a tested function plus a thin `*-cli.ts` | Client, Database, SMTP |
| Client | `client/` | React views built from the approved mocks (PATTERN-012): `src/views/MapList.tsx` (DS-001, `/`) and `SesizareDetail.tsx` (DS-002, `/issues/:id`); a small router (`src/router.tsx`), `src/api.ts` (fetch), the filters in the URL (`src/filters.ts`), Leaflet with marker clusters (`src/components/map.ts`); tokens, base and component styles in `src/styles/`; the mocks' icons in `src/icons.ts`; theme in `src/theme.ts`. The Vite dev server sends `/api` to `PORT` | Server |
| Screenshots | `scripts/screens.ts`, `scripts/h1.ts`, `scripts/fixtures.ts` | Playwright on the Vite dev server for the views of `client/screens.config.ts` (Q-006); `/api/**` answered from Field.md fixtures, the clock at 25 Nov 2026 (PATTERN-007) | Client |
| Local services | `docker-compose.yml`, `docker/initdb/` | PostGIS (`sesizari`, `sesizari_test`) and Mailpit | Server |

## Data flow
1. A view in the client sends an HTTP request to an Endpoint of the server.
2. The server validates it with its Fastify schema and runs SQL on PostGIS.
3. The server answers in JSON; the client renders it.

## State and storage
| What | Where | Owner | Notes |
|---|---|---|---|
| View state | Client memory, URL | Client | Component state; the DS-001 filters in the URL query, so "Înapoi la hartă" keeps them |
| Theme | `data-theme` on `<html>` | Client | Follows `prefers-color-scheme` (Q-045) |
| Persistence | PostgreSQL + PostGIS, volume `db-data` | Server | `node-pg-migrate` (D-031), table `pgmigrations`. Tables: `neighbourhood_area` (one polygon, D-009), `streets` (22, D-014), `categories` (14, SLA 1–260, D-004, D-021), `subcategories` (53); their order is Q-046. `users` (email in lower case, D-035; role, D-022), `photos` (the two JPEGs as bytea, D-034), `sesizari` (ids from 25; #01–#23 from the seed, D-036; `location` with a GIST index; `due_on` = the termen), `votes`, `follows`. Each build part adds its own migration |
| Area and streets | `docs/design/cartier.geojson`, `docs/design/strazi.geojson` | Repo | The only source (D-009, D-014); `npm run db:migrate` reloads their rows. `streets.id` is not stable: every reload gives new ids, so no table refers to `streets.id`; a sesizare keeps its street as text (D-014) |
| Tests' data | Database `sesizari_test`, same instance | Server tests | D-023; `server/test/global-setup.ts` undoes and reruns every migration at each run |

## Configuration
| Name | Where set | Used by | Notes |
|---|---|---|---|
| `PORT` | `.env` | Server | Required; the server stops without it |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `DB_PORT` | `.env` | docker compose | Compose stops when user or password is unset |
| `DATABASE_URL`, `TEST_DATABASE_URL` | `.env` | Server, server tests | `server/vitest.config.ts` loads `.env` |
| `SMTP_HOST`, `SMTP_PORT`, `MAIL_UI_PORT` | `.env` | Server (later), docker compose | Mailpit (Q-003) |
| `SEED_EMAIL`, `SEED_PASSWORD` | `.env` | `npm run db:seed` | The account "Denisa N." (D-027 (2)); never in the repo |
| `ADMIN_EMAIL` | `.env` | `npm run admin:create` | The name and the password (twice) are asked when it runs (D-027 (3)) |

## Build, deploy, runtime
Local only: `npm run db:up`, `npm run db:migrate`, `npm run db:seed`, `npm run admin:create`, `npm run dev:server`, `npm run dev:client` (AGENTS.md section 2). `npm run build`
builds the client; how the server runs in production is decided with the deploy part (Q-044).

## Boundaries
- Client/Server: HTTP over the network.
- Server/Database: SQL through `pg`, no ORM (D-031).
- Client tokens/mock tokens: `client/src/styles/tokens.css` must equal the token section of
  `docs/design/mocks/shared.css` (`client/test/tokens.test.ts`, PATTERN-007).
