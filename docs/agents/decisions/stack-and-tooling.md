# Decisions · Stack and tooling

> Index and rules: [DECISIONS.md](../DECISIONS.md).

## D-001 · Primary git branch is main
- **Status:** approved
- **Date:** 2026-11-05
- **Confirmed:** 2026-11-30
- **Rule:** The primary development branch is `main`. All features and fixes integrate into `main`.
- **Why:** Standard repository convention for GitHub projects and coursework submissions.
- **Rejected:** Using master or develop without release branching.
- **Evidence:** `git branch --show-current`
- **Source:** git · confidence high

## D-002 · Full-stack technology stack (Node.js, React, PostgreSQL/PostGIS)
- **Status:** approved
- **Date:** 2026-11-19
- **Confirmed:** 2026-11-30
- **Rule:** The system is built with Node.js and TypeScript (Express or Fastify) for the server, React with TypeScript (Vite) and Leaflet.js with OpenStreetMap for the client, PostgreSQL with PostGIS (geography type, GIST spatial index) for persistence, and sharp + exifr + heic-decode for server-side image processing: heic-decode gives the RGBA pixels of a HEIC (its rotation already applied) straight to sharp, without an intermediate JPEG. On geography, a point is inside Aria cartierului when `ST_Covers(area, point)`: PostGIS has no `ST_Contains` for geography (checked on postgis/postgis:17-3.5, 2026-11-29).
- **Why:** Delivers fast geospatial queries (ST_DWithin for the 50 m duplicates, ST_Covers for the area polygon) at scale, robust EXIF metadata stripping, responsive map clustering, and typed contracts between client and server.
- **Rejected:** SQLite without spatial extensions, client-side only mock data, native mobile apps.
- **Evidence:** User approval of D-002 proposal; user approval of the ST_Covers correction (2026-11-29; `server/test/schema.test.ts`); [brief.md](file:///home/deny/proiect_web1/docs/brief.md#L22); [Interview.md](file:///home/deny/proiect_web1/Interview.md); user approval of heic-decode instead of heic-convert (2026-11-30), measured on the 23 originals under 10 MB: 6.1 → 2.8 s and 936 → 647 MB peak RSS per photo on average, identical dimensions and GPS (review of PR #4).
- **Source:** interview · confidence high

## D-023 · Server tests run on a real PostGIS, with a measured 50 m query at 10,000 sesizări
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** Server tests that touch the database run against a real PostgreSQL + PostGIS started with `docker compose`, never against mocks or a fake database. The 50 m duplicate query has a test on known points at 0 m, 49.9 m, 50 m and 50.1 m from a sesizare (only 0 and 49.9 m are duplicates, D-030). A script generates 10,000 sesizări inside the polygon of `docs/design/cartier.geojson` and saves the `EXPLAIN ANALYZE` of the duplicate query with and without the GIST index to a file in `docs/`, so the cost asked at the defence is a measured number.
- **Why:** The brief asks for a test on known points and the defence asks what the query costs at 10,000 sesizări; only a real PostGIS answers both honestly.
- **Rejected:** Testing the query on an in-memory or mocked database; quoting the cost without measuring it.
- **Evidence:** User approval of point 2 (2026-11-29); [brief.md](../../brief.md) ("test pe un set de puncte cunoscute", "La susținere te întrebăm").
- **Source:** interview · confidence high

## D-031 · The concrete stack: Fastify, npm workspaces, SQL migrations, Vitest, CSS variables, sessions in Postgres
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-30
- **Rule:** Extends D-002. (1) Server: Fastify with its schema validation. (2) One repo with npm workspaces: `server/`, `client/`, `shared/` (`shared/` holds the types, the working-days function of D-024 and the street normalisation of D-014, used by client and server). (3) Database: plain SQL migrations with `node-pg-migrate`; no ORM, so the PostGIS queries are written and read as SQL. (4) Tests: Vitest in every workspace, plus the PostGIS of D-023. (5) Client: React with TypeScript on Vite and Leaflet (D-002); styles are the CSS variables of `docs/design/mocks/shared.css` (the DESIGN.md tokens) moved into the client; no Tailwind. (6) Sessions: an `httpOnly` cookie with a session table in Postgres (needed by D-029). (7) Rate limits (D-006, D-016) are kept in server memory, which holds while the app runs as one instance; a limit applies per account and per IP at the same time, and either one stops the action. (8) Local email: Mailpit (Q-003).
- **Why:** Fastify validates input from a schema without extra code; one repo lets client and server share the working-days and street code; SQL keeps the PostGIS queries visible for the defence; the tokens already exist as CSS variables.
- **Rejected:** Express; an ORM; Tailwind; tokens rewritten for a CSS framework; JWTs in local storage; Redis for rate limits.
- **Evidence:** User approval of point 18 (2026-11-29); D-002; Q-003; `docker version` on the owner's machine (server 29.9.2, Compose v5.6.1, 2026-11-29).
- **Source:** interview · confidence high

## D-033 · A photo is uploaded first, then the sesizare refers to it
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-30
- **Rule:** Reporting sends the photo in two steps. `POST /uploads` receives the photo (D-028 limits), reads its EXIF GPS, converts it (HEIC included) and runs the image module of D-011 (resize, strip all EXIF); it returns an upload id, a preview URL and the GPS it found, if any (the suggestion of DS-003). The report then sends the upload id. The original file is never kept. An upload that no sesizare uses is deleted after 24 hours. The resolution photo of DS-011 goes through the same endpoint.
- **Why:** The brief asks for the EXIF GPS to be read on the server before the report as a location suggestion, and browsers do not show HEIC, so the preview must come from the converted photo.
- **Rejected:** Reading the GPS in the browser; sending the photo only with the finished report; keeping the original file.
- **Evidence:** User approval of point 23 (2026-11-29); [brief.md](../../brief.md); D-011; DS-003.
- **Source:** interview · confidence high

## D-034 · The photos are stored in PostgreSQL
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Rule:** The two JPEGs `processPhoto` returns for a photo (the large one and the 320 × 240 thumbnail, D-011, D-028) are stored as `bytea` in one row of the table `photos`; a sesizare refers to its row. The original file is never stored (D-033). The seed (Bucata 5), `POST /uploads` (Bucata 9) and the resolution photo of DS-011 use the same table. No file system and no object storage hold photos.
- **Why:** A redeploy wipes the disk of a free host (Q-044); the database survives it, so no extra service (Cloudflare R2) is needed. The 22 seed photos take 8.4 MB (measured, 2026-11-30).
- **Rejected:** A git-ignored folder on the server's disk; waiting for Q-044 and an object storage (R2).
- **Evidence:** Answer A3 (a) of the Bucata 5 plan (2026-11-30); Q-044; D-033.
- **Source:** interview · confidence high

## D-038 · The public API is read-only under /api, and photos are served only through their sesizare
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-12-01
- **Rule:** The server's endpoints live under `/api`. A photo is served only through its sesizare (`/api/sesizari/:id/photo/thumb` and `/large`), never by the id of its `photos` row, so a photo uploaded before its sesizare exists (D-033) cannot be fetched. Photos are sent with `Cache-Control: public, max-age=86400` (one day, not immutable: a photo that must be taken down, e.g. for faces or number plates, leaves the caches within a day). No endpoint takes a free date from the client: the age filter is one of the intervals of Q-011, so the working-days functions see only dates from the database (review of PR #2). Lists never read `photos.large` (review of PR #5). "Read-only" covers the public API of the sesizări; the account endpoints under `/api/auth` (Bucata 8, D-041) are separate and write. `POST /api/uploads` and `POST /api/sesizari` (Bucata 9, D-042) write too, only for a signed-in, confirmed Cetățean (D-017, D-022); `PUT`/`DELETE /api/sesizari/:id/vote` and `/follow` (a signed-in, confirmed Cetățean; not the author for the vote, Q-016) and `POST /api/sesizari/:id/comments` (JSON; a signed-in, confirmed Cetățean, Operator or Admin) write too (Bucata 10, D-006, D-022); the vote and the follow have no body, and a cross-site `<form>` cannot send `PUT` or `DELETE`. `POST /api/sesizari/:id/status` (JSON; a signed-in, confirmed Operator or Admin, D-015, Bucata 11) changes the status, and `GET /api/triage` (the queue of DS-004, the same accounts only) reads; the resolution photo of a status change is served through its sesizare, `/api/sesizari/:id/status/:changeId/photo/thumb` and `/large`, with the same `Cache-Control`. Everything else under `/api/sesizari` stays read-only. A body that writes is JSON or `application/octet-stream`, never a form type, which a cross-site `<form>` could send without a CORS check (CSRF).
- **Why:** The first endpoints (Bucata 6); D-033 creates photos that no sesizare refers to yet; `orthodoxEaster` throws outside 1900–2099.
- **Rejected:** Serving photos by photo id; caching photos for a year as immutable.
- **Evidence:** User approval of D-038 and of the one-day cache (2026-11-30); user approval of the extension in the Bucata 9 plan (2026-11-30); user approval of the extension in the Bucata 10 plan (2026-12-01); user approval of the extension in the Bucata 11 plan (2026-12-01); D-033; D-034; Q-011.
- **Source:** interview · confidence high

## D-039 · A server error reaches the visitor only as a generic 500; the server logs errors only
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Rule:** A server error (5xx) reaches the visitor only as a generic 500: `{"statusCode":500,"error":"Internal Server Error","message":"A apărut o eroare pe server."}`. The real error goes to the server log. Client errors (4xx, validation) keep Fastify's answer. The server logs errors only (level `error`), never the request lines, which carry the visitors' IP addresses.
- **Why:** Review of PR #6: with the logger off and no error handler, a database failure sent the raw pg message (e.g. `connect ECONNREFUSED 127.0.0.1:5432`) to any visitor and logged nothing.
- **Rejected:** Fastify's default error answer, which carries the error's message; logging every request line.
- **Evidence:** User approval of the D-039 proposal, including the error-only log without the visitors' IPs (2026-11-30); `server/src/app.ts`, `server/src/index.ts`, `server/test/app.test.ts`.
- **Source:** interview · confidence high
