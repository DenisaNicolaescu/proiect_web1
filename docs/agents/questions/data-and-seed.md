# Open questions · Data, seed and SLA values

> Index and rules: [OPEN-QUESTIONS.md](../OPEN-QUESTIONS.md).

## Q-002 · How should seed data from Field.md and docs/field_photos be ingested?
- **Status:** answered
- **Blocks:** database seeding and initial presentation of 20+ issues
- **Who answers:** project owner / brief
- **Proposed answer:** Automated database seed script
- **Answer:** An automated seed script (`npm run db:seed`) parses `Field.md`, converts the 24 `.heic` photos in `docs/field_photos/` to optimized web formats (JPEG/WebP) via `heic-convert` and `sharp` while stripping EXIF, and inserts the issues with their exact GPS coordinates into PostgreSQL/PostGIS along with default users and the 14 categories.
- **Date:** 2026-11-19
- **Confirmed:** 2026-11-30
- **Note (2026-11-26):** The seed contains only the 22 field reports inside aria cartierului (D-009). #06 and #24 stay in Field.md, marked as excluded, and are not seeded.
- **Note (2026-11-26):** The .heic originals are local only (D-010); the seed runs them through the upload image pipeline, or uses the committed EXIF-free JPEGs without them (D-011).
- **Note (2026-11-30):** The code differs from the answer: HEIC goes through heic-decode (D-002), the photos served are JPEG only (D-028), and the seed creates only the account "Denisa N."; the first Admin comes from `npm run admin:create` (D-027). Before the parse, Field.md took the titles, category names and streets of `docs/design/mocks/seed.js` (answers A1 and A2 of the Bucata 5 plan, D-036).

## Q-007 · Are the per-category SLA values validated by Primăria Sibiu or the neighbourhood association?
- **Status:** open
- **Blocks:** final SLA values in the seed and the claim of validated SLAs (the brief's "ideal, validate de cineva de la primărie / asociație"); the SLA engine itself is not blocked
- **Who answers:** project owner, after contacting Primăria Sibiu or the asociația de proprietari
- **Context:** The SLA values (3 to 30 working days) are the project owner's own estimates, derived from Primăria's reply no. 93006/16.11.2026, which gives only a range ("de la 1–3 zile lucrătoare la 6 luni – 1 an"). Primăria did not provide per-category deadlines.

## Q-014 · The neighbourhood polygon leaves 4 field reports outside: change the polygon or D-003?
- **Status:** answered
- **Blocks:** the seed of the 24 field reports (Q-002) and the polygon check of D-003, in the client and on the server
- **Who answers:** project owner
- **Context:** The polygon in `docs/design/cartier.geojson` (drawn by the project owner on geojson.io, 2026-11-25) leaves sesizările #14 (31 m), #15 (44 m), #16 (58 m) and #17 (21 m) from Field.md outside it, on Strada Picasso and Strada Klagenfurt. D-003 asks for a polygon around the surveyed streets with a 50–100 m buffer and blocks every pin outside it, so the app would reject these four. Several reports inside are also closer than 50 m to the edge (#06 at 0.9 m, #24 at 7.3 m, #07 at 5.3 m, #10 at 8.7 m).
- **Proposed answer:** Extend the polygon to enclose Strada Picasso and Strada Klagenfurt with at least 50 m beyond the outermost report, as D-003 states.
- **Answer:** Neither: the owner redrew the polygon (it now contains #14–#17) and dropped the buffer. Aria cartierului is exactly the polygon in `docs/design/cartier.geojson`. #06 (0.1 m) and #24 (7.0 m) fall outside it: they stay in Field.md, marked as excluded, and are not seeded; 22 field reports remain.
- **Date:** 2026-11-26
- **Recorded as:** D-009

## Q-019 · Sesizarea #20: the photo's GPS points to #11, 204 m away
- **Status:** answered
- **Blocks:** the seed of #20 (location, photo, time) and the DS-001 / DS-002 data for #20 and #11
- **Who answers:** project owner
- **Context:** The EXIF of `docs/field_photos/sesizare_20.heic` gives 45.814792, 24.132058 at 12:47, exactly the GPS and time of #11 (Strada Oslo), while Field.md places #20 on Strada Rembrandt (45,81658° N, 24,13263° E) at 13:00, 203.7 m away. The photo shows the same van as `sesizare_11.heic`, from another angle. Field.md calls #20 "Sesizare din unghi suplimentar". Every other photo is within 0.7 m of its Field.md coordinates (checked 2026-11-26).
- **Proposed answer:** Not proposed: either #20 is a second report of #11 (then the coordinates and time in Field.md are wrong, and #11 + #20 are a real duplicate under D-005: same category, 0 m, same day), or the wrong photo was attached to #20 (then the right photo is missing).
- **Answer:** #20 is a separate problem on Strada Rembrandt; the photo of #11 had been attached to it by mistake. The owner replaced `docs/field_photos/sesizare_20.heic` with the right photo: its EXIF GPS is now 0.2 m from Field.md, at 13:00 (checked 2026-11-26). Field.md stays as it is; 22 sesizări are seeded.
- **Date:** 2026-11-26

## Q-026 · How are the public statistics on DS-005 defined?
- **Status:** answered
- **Blocks:** the figures of DS-005 and the statistics query on the server
- **Who answers:** project owner
- **Context:** The brief asks for the average resolution time and the % resolved, per category; the registry adds sesizări over the termen. Nothing said what the % is taken over (respinse, fuzionate) or whether "termen depășit" means open sesizări now or also those resolved late. D-015 already sets the resolution time: working days from the report to the last resolution.
- **Answer:** % rezolvate = rezolvate / all sesizări except fuzionate (respinse count in the total); a fuzionată counts once, through its primary. "Termen depășit" = open sesizări (nouă, confirmată, în lucru) whose termen is over now. Plus a separate figure: "Rezolvate în termen: X din Y rezolvate" (resolved within the category's SLA, in working days). All of them per category too, computed from the data (in the mocks, from `seed.js`).
- **Date:** 2026-11-27
- **Recorded as:** D-016
- **Note (2026-11-27):** Drawn in `docs/design/mocks/DS-005.html`; a category with 0–2 sesizări shows "Prea puține date" (owner's request in the DS-005 brief).


## Q-047 · The original of sesizarea #23 is over the 10 MB photo limit: how does the seed take it?
- **Status:** answered
- **Blocks:** the seed of #23 (Bucata 5); not the image module
- **Who answers:** project owner, before Bucata 5
- **Context:** D-011 makes the seed call the same image module as an upload, and D-028 accepts a photo of at most 10 MB (10 × 1024 × 1024 bytes, answer A4 of the Bucata 4 plan). `docs/field_photos/sesizare_23.heic` has 13,013,325 bytes, so `processPhoto` refuses it with `too_large`; the other 23 originals are under the limit (the largest, #24, 10,122,422 bytes), checked 2026-11-30. Options: (a) the size limit is checked at the upload, before the module, so the seed skips only that check; (b) the owner exports #23 again under 10 MB (the GPS must stay, for the 10 m check of D-011); (c) for #23 the seed uses the EXIF-free JPEG of the repo, as without the originals.
- **Answer:** (a). The seed, which imports the owner's originals, does not apply the 10 MB limit; every other check stays (the type by its first bytes, a readable photo, the GPS within 10 m of Field.md, D-011). The limit applies to uploads (D-028).
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Note (2026-11-30):** `processPhoto` checks the limit itself today, so Bucata 5 separates that check for the seed.
- **Note (2026-11-30):** Done in Bucata 5: the seed calls `processPhoto(buffer, { sizeLimit: false })`; without the option the 10 MB limit applies.

## Q-055 · What formats does the export use inside its columns?
- **Status:** answered
- **Blocks:** the CSV and GeoJSON export of DS-001 (Bucata 7)
- **Who answers:** project owner
- **Context:** D-025 sets the columns, the BOM and the GeoJSON shape, but not what `termen` holds, the CSV separator (Romanian Excel uses the comma as decimal mark and expects `;`), how dates are written, or whether `status` is a code or a name. Asked in the Bucata 7 plan.
- **Answer:** `termen` is the due date (`due_on`, YYYY-MM-DD); the CSV separator is `;`; dates are ISO 8601 with the Europe/Bucharest offset (`2026-11-15T12:32:00+02:00`); `status` is the Romanian name ("Nouă", "În lucru"). A CSV field that starts with `=`, `+`, `-` or `@` gets a leading apostrophe (answer G1 of the plan).
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Recorded as:** D-040
- **Note (2026-11-30):** The separator is now `,` (RFC 4180), not `;`: on the owner's English Windows, Excel put every row in one column. The separator depends on each person's Windows settings, so the export uses the standard (D-040 (7)).

## Q-070 · What does `data_rezolvarii` hold for a sesizare resolved, reopened or resolved twice?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the `data_rezolvarii` column of the export (D-040 (8)), Bucata 11
- **Who answers:** project owner
- **Context:** D-040 (8) fills `data_rezolvarii` from the status history (Bucata 11), but a sesizare can be resolved, reopened and resolved again (D-015). Asked in the Bucata 11 plan (A3).
- **Answer:** The time of the last change to rezolvată, ISO 8601 with the Bucharest offset (D-040 (4)), filled only while the status is rezolvată; empty for every other status, including after a reopening (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-078 · Are the choices of Bucata 16 (the public statistics of DS-005) right?
- **Status:** investigating
- **Blocks:** nothing built; confirms the assumptions below
- **Who answers:** project owner
- **Context:** The owner asked Bucata 16 to go on without blocking questions (2026-12-01). Chosen, to confirm: (1) The figures of D-016 are computed in `shared/` (`statistics`, one function for the server and the screenshots' fixtures) from one light row per sesizare but the fuzionate; the server answers `GET /api/statistics`, public, no input, and the client shows it at `/statistics` (the route of the registry). (2) The last resolution is the latest step to rezolvată in `status_changes`, taken only while the sesizare is rezolvată; "în termen" compares its Bucharest day with `due_on`, which a reopening already restarts (D-015), so no second termen is stored. (3) A rezolvată without a resolution step (it cannot happen through the app) counts as rezolvată but not in the average nor in "în termen"; the mock's "Date incomplete în seed.js" message is a mock artifact and is not built. (4) Every category is listed: those with sesizări by their number, the others grouped, as the mock; "Prea puține date" under 3 sesizări (`MIN_STAT_N`). (5) "Pe status" shows the five statuses of the mock, without fuzionată. (6) The answer is not cached (the page is read rarely); "Statistici" is now in the header for everyone, as in the mocks.
- **Proposed answer:** All six as chosen.

