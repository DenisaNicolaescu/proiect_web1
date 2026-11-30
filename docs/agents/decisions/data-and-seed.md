# Decisions · Data, seed and the neighbourhood area

> Index and rules: [DECISIONS.md](../DECISIONS.md).

## D-009 · Neighbourhood area is the owner-drawn polygon, without buffer
- **Status:** approved
- **Date:** 2026-11-26
- **Confirmed:** 2026-11-26
- **Rule:** Aria cartierului is exactly the polygon in `docs/design/cartier.geojson` (drawn by the project owner on geojson.io), with no buffer. That file is the only source of the polygon for the client, the server and the seed. A sesizare outside it cannot be reported: the pin is blocked on client and server with the message "Locația selectată este în afara ariei Cartierului Tineretului". The polygon is outlined on the map. Field reports outside it stay in Field.md, marked "în afara ariei proiectului – exclusă din seed" with their distance to the polygon, and are not seeded. Supersedes D-003.
- **Why:** The owner drew the real neighbourhood boundary; one exact polygon is simple to check and the same everywhere. It keeps 22 of the 24 field reports, above the brief's minimum of 20.
- **Rejected:** A 50–100 m buffer around the surveyed streets (D-003); deleting the excluded reports from Field.md.
- **Evidence:** User approval of the D-009 proposal (2026-11-26); Q-014; `docs/design/cartier.geojson`; [Field.md](file:///home/deny/proiect_web1/Field.md) (#06 0.1 m and #24 7.0 m outside).
- **Source:** interview · confidence high

## D-010 · The .heic originals stay out of the public repo
- **Status:** approved
- **Date:** 2026-11-26
- **Confirmed:** 2026-11-26
- **Rule:** The .heic originals of the field photos (with EXIF and GPS) live only on the owner's machine, in `docs/field_photos/`, with a private backup. `.gitignore` holds `docs/field_photos/*.heic`; they were taken out of the index with `git rm --cached`. Only EXIF-free images are committed. The git history is not rewritten: the originals stay readable in commit 59242c1.
- **Why:** The brief asks for EXIF, including GPS, to be removed before photos are shown publicly, and the GitHub repo is public.
- **Rejected:** Rewriting the history (`git filter-repo` and a force-push) for now: the GPS in the originals repeats the coordinates already published in Field.md (all within 0.7 m, checked 2026-11-26).
- **Evidence:** User approval of the D-010 proposal (2026-11-26); `git ls-files docs/field_photos` and `origin/main` held the 24 .heic files; repo visibility PUBLIC.
- **Source:** interview · confidence high

## D-011 · The seed uses the same image pipeline as an upload
- **Status:** approved
- **Date:** 2026-11-26
- **Confirmed:** 2026-11-26
- **Rule:** The seed calls the same server image module as a user upload: read GPS from EXIF → resize (1280 px on the long side, plus a 320 × 240 thumbnail) → strip all EXIF → save. For the seed, the pin comes from Field.md; the GPS read from EXIF is only a check, and a difference above 10 m stops the seed with a message naming the sesizare. Without the originals (a fresh clone, D-010), the seed uses the EXIF-free JPEGs committed to the repo (`docs/design/mocks/photos/large/`) with the Field.md coordinates, and skips only the GPS step.
- **Why:** One module means one place where EXIF is stripped and tested; the check catches data mistakes in Field.md (it caught the wrong photo of #20, Q-019); the fallback lets an evaluator run the seed from a clone.
- **Rejected:** A separate seed-only conversion; a seed that stops when the originals are missing.
- **Evidence:** User approval of the D-011 proposal with option (b) (2026-11-26); [brief.md](file:///home/deny/proiect_web1/docs/brief.md); Q-002; Q-019.
- **Source:** interview · confidence high

## D-025 · The CSV and GeoJSON export holds every sesizare, without its author
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** The export of DS-001 (CSV and GeoJSON, regardless of the filters) holds every sesizare of every status, fuzionate included. Fields, in this order: `id`, `titlu`, `categorie`, `subcategorie`, `strada`, `reper`, `lat`, `lon`, `status`, `data_raportarii`, `termen`, `data_rezolvarii`, `persoane_afectate`, `unita_cu` (the primary's id for a fuzionată, empty otherwise). No author field at all, neither the name nor "Cetățean anonim". The CSV is UTF-8 with a BOM, so Excel shows the diacritics. In GeoJSON each sesizare is a Point feature with the other fields as properties.
- **Why:** The brief asks for all public sesizări; leaving the author out keeps anonymity simple (Q-018) and the export useful for an association.
- **Rejected:** An author column; only the open sesizări; CSV without a BOM.
- **Evidence:** User approval of point 4, with `data_rezolvarii` added (2026-11-29); [brief.md](../../brief.md); Q-018; DS-001.
- **Source:** interview · confidence high

## D-027 · The seed: 22 sesizări nouă by the owner's Cetățean account, and the first Admin from a command
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** (1) The seed (D-011) gives each of the 22 field sesizări the status nouă and the date and time of Field.md; the author is the owner's Cetățean account "Denisa N.", which counts as its vote (Q-016) and follows it automatically. (2) That account is created by the seed, confirmed, with the email and password read from environment variables at run time; nothing is written in the repo. (3) The first Admin is created by `npm run admin:create`, which reads the email from an environment variable and asks for the password when it runs. It is a separate account from "Denisa N.", as an Admin does not report, vote or follow (D-022). Extends D-011.
- **Why:** Registration always creates a Cetățean and only an Admin appoints another (D-021), so the first Admin needs a way in; the field reports are the owner's, so her account is their author.
- **Rejected:** Seed sesizări without an author or vote; seeded statuses, votes or dates from the mocks (DESIGN.md); credentials in the repo.
- **Evidence:** User approval of points 6 and 7 (2026-11-29); Field.md; D-011; D-021; D-022.
- **Source:** interview · confidence high

## D-036 · The seed keeps the Field.md numbers, and how it reads Field.md
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Rule:** Extends D-027. (1) A seed sesizare keeps its Field.md number as its id (#01–#23, without #06); the first sesizare reported in the app is #25, so #24 (in Field.md, excluded) is never used. (2) The dates and times of Field.md are Europe/Bucharest time. (3) The titles, category and subcategory names, streets and descriptions of Field.md are the ones of `docs/design/mocks/seed.js` (Primăria's names with their diacritics, D-004). The street of a seed sesizare is exactly one of the 16 streets of the area (`strazi.geojson`, `in_area: true`), the one nearest its pin, as the app deduces it (D-014 (6)); at an intersection the other street goes in the reper, "intersecția cu <stradă>" (D-014 (8)), on an optional "Reper:" line of Field.md: #9 is "Strada Lisabona", reper "intersecția cu Strada Orhideelor"; #12 is "Strada Klagenfurt", reper "intersecția cu Strada Oslo". The seed reads Field.md strictly and stops, naming the sesizare, on a category, a pin or a street it does not find, before any photo is processed. (4) A sesizare stores its termen as a date (`due_on`), computed when it is reported (or reopened) from the SLA in force then (D-021 (2), D-024).
- **Why:** The ids, the photo files and the mocks then name the same sesizare; one strict source avoids guessing typos; a stored termen does not move when an Admin changes an SLA.
- **Rejected:** New ids from 1; a lenient parser of the uncorrected Field.md; a data file copied from `seed.js`; the street text "Intesrectia Strada Orhideelor cu Strada Lisabona"; a combined street "Strada Orhideelor / Strada Lisabona", which is not a real street for a filter or a structured-data address (SEO & GEO review of PR #5); the first street of the pair instead of the nearest one.
- **Evidence:** Answers A1, A2 and A4 of the Bucata 5 plan and the confirmed assumptions (2026-11-30); user approval of the change of (3) with the nearest street (2026-11-30): #9 Lisabona 6.3 m / Orhideelor 6.5 m, #12 Klagenfurt 2.9 m / Oslo 3.6 m; Field.md; `docs/design/mocks/seed.js`; `server/test/field.test.ts`.
- **Source:** interview · confidence high

## D-040 · The formats inside the export
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Rule:** Extends D-025. (1) The export is `GET /api/export.csv` and `GET /api/export.geojson`, downloaded as `sesizari-<YYYY-MM-DD>.csv` / `.geojson` (today's Bucharest day). (2) Rows in id order. (3) `termen` is the due date (`due_on`, YYYY-MM-DD). (4) `data_raportarii` and `data_rezolvarii` are ISO 8601 with the Europe/Bucharest offset (`2026-11-15T12:32:00+02:00`, `+03:00` in summer). (5) `status` is the Romanian name of D-015 ("Nouă", "În lucru", "Fuzionată"). (6) `lat` and `lon` as stored, with a decimal point. (7) The CSV follows RFC 4180: separator `,`, CRLF line ends, a field quoted when it holds `,`, `"`, a CR or an LF (inner `"` doubled); a field that starts with `=`, `+`, `-`, `@`, a tab or a CR gets a leading apostrophe, so Excel never runs it as a formula. (8) An empty value is empty in the CSV and `null` in the GeoJSON; `data_rezolvarii` and `unita_cu` stay empty until the status history (Bucata 11) and the merges (Bucata 12) exist.
- **Why:** A due date does not go stale the day after the download; the separator Excel expects depends on each person's Windows settings (`,` in English, `;` in Romanian), so the export uses the standard, which QGIS, Python and Google Sheets read, and Romanian Excel opens with Data → From Text/CSV; the offset keeps local time unambiguous; the apostrophe follows OWASP's advice on CSV injection, as titles are typed by citizens.
- **Rejected:** `termen` as days left or as the text people see; separator `;` (first chosen; on an English Windows, Excel put every row in one column and cut the categories with a comma, 2026-11-30); dates in UTC or without a zone; status codes; exact values for fields starting with a formula character.
- **Evidence:** User answers in the Bucata 7 plan and approval of D-040 with assumptions A1–A4 and G1 (2026-11-30); the owner's test in Excel on an English Windows and the change to `,` (2026-11-30); the PR #7 security review and the owner's approval of tab and CR in the formula check, as OWASP lists them (2026-11-30); Q-055; [brief.md](../../brief.md).
- **Source:** interview · confidence high
