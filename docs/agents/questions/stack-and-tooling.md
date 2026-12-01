# Open questions · Stack and tooling

> Index and rules: [OPEN-QUESTIONS.md](../OPEN-QUESTIONS.md).

## Q-001 · What technology stack and web frameworks are required for this project?
- **Status:** answered
- **Blocks:** project scaffolding, dependencies, and build configuration
- **Who answers:** project owner
- **Proposed answer:** Node.js / TypeScript or standard HTML/CSS/JavaScript with a lightweight backend
- **Answer:** Node.js with TypeScript for the backend server, React with TypeScript (Vite) + Leaflet.js for the client, PostgreSQL with PostGIS for geospatial persistence, and sharp + exifr + heic-convert for the server-side image pipeline.
- **Date:** 2026-11-19
- **Recorded as:** D-002

## Q-003 · What email transport should be used for status notifications in dev vs prod?
- **Status:** answered
- **Blocks:** notification service implementation
- **Who answers:** project owner
- **Proposed answer:** Local preview/log for dev, SMTP for prod
- **Answer:** Local development uses an emulated transport (Mailpit / in-memory DB notification log / Nodemailer stream) to inspect the 5-minute / 10-change batching job without external dependencies; production uses standard SMTP configured via `.env`.
- **Date:** 2026-11-19
- **Note (2026-11-29):** Of the local options, Mailpit is the one used (D-031). The production SMTP provider is chosen with the hosting (Q-044).

## Q-005 · Which map tile provider should be used for Leaflet to ensure quota-free evaluation?
- **Status:** answered
- **Blocks:** client map layer configuration
- **Who answers:** project owner
- **Proposed answer:** Standard OpenStreetMap tile server (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) with standard attribution, avoiding external API key requirements during academic demo evaluation.
- **Answer:** OpenStreetMap tiles, with the attribution visible on the map. The mock uses the current URL without subdomains, `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, and "© OpenStreetMap contributors".
- **Date:** 2026-11-25

## Q-006 · How do we take screenshots of the app for the design check?
- **Status:** answered
- **Blocks:** the screenshot step of `/build` and DESIGN.md (AGENTS.md section 2 has no command)
- **Who answers:** project owner, once the client is scaffolded
- **Proposed answer:** A Playwright script against the Vite dev server, light and dark, saved to `docs/design/screens/<DS-id>.<light|dark>.png`. Not confirmed; no client exists yet.
- **Answer:** The proposed answer, confirmed by the owner: Playwright against the Vite dev server, light and dark, at the smallest and largest size, saved to `docs/design/screens/<DS-id>.<light|dark>.png`. Set up in the first build part (the scaffold); the command goes in AGENTS.md section 2. The same Playwright run checks that every view has exactly one `<h1>` in every state (owner, 2026-11-29: the 84 "h1 count" warnings of the mock check came from a Node script that is not in the repo).
- **Date:** 2026-11-29
- **Note (2026-11-29):** Two sizes do not fit one name per theme: the file name is `docs/design/screens/<DS-id>.<light|dark>.<telefon|desktop>.png`, with the words of the mocks' `marime` parameter; telefon is 320 px wide (the smallest Mobile width), desktop 1280 px (the mocks' desktop frame) (owner, scaffold plan).

## Q-044 · Where does the app run live, and which free accounts does the owner need?
- **Status:** open
- **Confirmed:** 2026-11-30
- **Blocks:** the deploy part (the last build part) and the Definition of Done item "pe hartă live"; not the parts before it
- **Who answers:** project owner, before the deploy part
- **Context:** No account exists yet (owner, 2026-11-29). The app needs a Node.js server, a PostgreSQL database with PostGIS, a place for the photos that survives a redeploy, and SMTP for the emails (D-031, D-032).
- **Proposed answer:** The simplest free set, not confirmed: **Render** (one web service for server and built client; its free instance sleeps after idle time and wakes in about a minute), **Neon** (free PostgreSQL with PostGIS), **Cloudflare R2** (free S3-compatible storage for the photos, as the free Render disk is wiped at each deploy) and **Brevo** (free SMTP, about 300 emails a day). Accounts to create: GitHub (exists), Render, Neon, Cloudflare and Brevo. The free plans and their limits are checked again on the day of the decision.
- **Note (2026-11-29):** A `/health` endpoint is left for the deploy part (owner, scaffold plan).
- **Note (2026-11-29):** The deploy runs `npm run db:migrate` before the server starts, and the server needs `docs/design/cartier.geojson` and `docs/design/strazi.geojson`: `loadGeo` (`server/src/db/geo.ts`) reads them from the repo (Bucata 3).
- **Note (2026-12-01):** Bucata 17 prepares the app for the deploy (`npm run build`, `npm run db:migrate`, `npm start`; `/health`; `HOST`, `TRUST_PROXY`, an https `APP_URL`) but does not deploy: the accounts and the choice of host stay with the owner (Q-082).
- **Note (2026-11-30):** The photos are stored in PostgreSQL (D-034), so Cloudflare R2 is no longer needed; the database holds them (8.4 MB for the 22 of the seed, measured).

## Q-045 · How does the app choose between the light and the dark theme?
- **Status:** answered
- **Blocks:** the theme of the client and the dark screenshots (Q-006)
- **Who answers:** project owner
- **Context:** No approved screen has a theme control; the tokens are declared on `[data-theme]` (`docs/design/mocks/shared.css`), so the map can keep the light values in both themes.
- **Answer:** The app follows the system setting (`prefers-color-scheme`), without a button: a script sets `data-theme` on `<html>` from it and follows its changes. The screenshots emulate the theme.
- **Date:** 2026-11-29

## Q-050 · What does a link to a view that is not built yet do?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the header and the panels of the views built before sign-in, statistics, reporting and export (Bucata 6 onward)
- **Who answers:** project owner
- **Context:** The approved mocks link to every screen ("Intră în cont…", "Statistici", the export buttons), but the build parts arrive one at a time (BUILD-PLAN.md). Asked in the Bucata 6 plan (A1).
- **Answer:** Such a link is hidden until the build part of its view; that part adds it. No placeholder page is invented (owner, 2026-11-30).
- **Date:** 2026-11-30
