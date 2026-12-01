# Patterns — proiect_web1

<!-- graffino-agentic:begin v1 -->
> How we build things here. Copy only `approved` entries. `candidate` = seen once or
> not yet confirmed; agents add these freely. Promotion needs the user's OK.
<!-- graffino-agentic:end -->

## Index
- PATTERN-001 · Plan-then-build workflow · approved
- PATTERN-002 · Mocks share shared.css, shared.js and seed.js and are linked by URL · approved
- PATTERN-003 · A dialog mock opens over its origin screen and goes back to it · approved
- PATTERN-004 · Sign-in returns to the screen it was opened from · approved
- PATTERN-005 · Header menus are native <details> disclosures · approved
- PATTERN-006 · Admin screens share their tabs and their "Nu ai acces" view · approved
- PATTERN-007 · A built view is listed in client/screens.config.ts with every state it shows · candidate
- PATTERN-008 · A schema change is a new SQL migration; the GeoJSON files are loaded by migrate, not copied · candidate
- PATTERN-009 · Every photo goes through processPhoto; test photos with GPS are made in the test, never committed · candidate
- PATTERN-010 · A command is a tested function plus a thin *-cli.ts · candidate
- PATTERN-011 · A public endpoint: a schema for every input, its SQL in a queries module, an inject test on sesizari_test · approved
- PATTERN-012 · A view's CSS is its mock's <style>, scoped under the view's root · approved
- PATTERN-013 · A view's content is in <main>, each date shown in <time datetime> · candidate
- PATTERN-014 · A short message travels in history.state.toast and is shown by <Toast> · candidate
- PATTERN-015 · A refused /api/auth request carries a `code`; the client picks the mock's text from it · candidate
- PATTERN-016 · A one-time email link keeps its address, is checked before costly work, and leaves the URL once used · candidate
- PATTERN-017 · An endpoint that takes a file checks who and how often before it reads the body · candidate
- PATTERN-018 · A toggle is PUT to turn on and DELETE to turn off, idempotent, and a change that does nothing is not counted · candidate
- PATTERN-019 · A save on a view keeps what was shown until the server answers, and shows a refusal in the panel of its action · candidate
- PATTERN-020 · A staff action on a sesizare locks its row and carries the status the operator saw · candidate
- PATTERN-021 · A dialog view is its own route and draws the screen it came from, dimmed and inert, behind itself · candidate
- PATTERN-022 · A background job is an exported function that takes the database, the mail and the clock, and a person's work is one transaction · candidate

---

## PATTERN-001 · Plan-then-build workflow
- **Status:** approved
- **Confirmed:** 2026-11-29
- **Use when:** Implementing any feature, refactor, or multi-line change
- **How:** Create a plan using `/plan` outlining approach, affected files, tests, and risks; obtain user approval before executing `/build`
- **Example:** `AGENTS.md:23`
- **Why:** Prevents regressions and unauthorized architecture drift
- **Source:** docs · confidence high

## PATTERN-002 · Mocks share shared.css, shared.js and seed.js and are linked by URL
- **Status:** approved
- **Confirmed:** 2026-11-29
- **Use when:** Drawing or changing any mock in `docs/design/mocks/`
- **How:** Load `shared.css` before the mock's own `<style>`, and `seed.js` then `shared.js` before its script. Take the state from `mockState()`, render the bar with `mockBar()` and the header with `appbar()`, and link every other screen with `mockHref('<DS-id>', {…})`, which carries `rol`, `tema` and `marime`. A screen without a mock links to `index.html#<DS-id>`. Add the screen to `SCREENS` in `shared.js` with its registry status.
- **Example:** `docs/design/mocks/DS-002.html`, `docs/design/mocks/DS-001.html`
- **Why:** Every mock looks the same and keeps the reviewer's role, theme and size from one screen to the next (owner's request, 2026-11-26).
- **Source:** interview · confidence medium

## PATTERN-003 · A dialog mock opens over its origin screen and goes back to it
- **Status:** approved
- **Confirmed:** 2026-11-27
- **Use when:** Drawing a dialog in `docs/design/mocks/` that more than one screen opens
- **How:** The link that opens the dialog passes `din=<DS-id>` (and the screen's data, e.g. `id`) through `mockHref`. The dialog reads it with `dialogOrigin()`, draws the origin behind itself with `dialogBackdrop()` (dimmed with `--color-overlay`, `inert`, `aria-hidden`), and every way out ("Renunță", "×", the button after success) links back to the origin with `mockHref`. Phone: the dialog covers the screen; desktop: centred. Styles `.dialog`, `.choice` in `shared.css`.
- **Example:** `docs/design/mocks/DS-011.html`, `docs/design/mocks/DS-012.html`
- **Why:** The owner asked that after every dialog the reviewer goes back where they were (2026-11-27); one helper keeps DS-011 and DS-012 the same.
- **Source:** interview · confidence medium

## PATTERN-004 · Sign-in returns to the screen it was opened from
- **Status:** approved
- **Confirmed:** 2026-11-27
- **Use when:** A mock in `docs/design/mocks/` links to DS-007 (sign in), or DS-007 / DS-008 link to each other
- **How:** The link passes `din=<DS-id>` (and the screen's data, e.g. `id` for DS-002) through `mockHref('DS-007', { din, … })`. A button that names an action ("Intră în cont ca să raportezi") passes the screen of that action (`din: 'DS-003'`). DS-007 and DS-008 read it with `authReturn()` (`shared.js`), carry `RET.params` on every link between them, show "După ce intri, te întorci la …", and the button after sign-in links to `RET.href(<role>)`, which carries the signed-in role (`cetatean` or `neconfirmat`). Without `din`: the map (DS-001).
- **Example:** `docs/design/mocks/DS-007.html`, `docs/design/mocks/DS-002.html` (vote and comment links)
- **Why:** The owner asked that after signing in the person goes back where they were (2026-11-27), as PATTERN-003 does for dialogs.
- **Source:** interview · confidence medium


## PATTERN-005 · Header menus are native <details> disclosures
- **Status:** approved
- **Confirmed:** 2026-11-29
- **Use when:** A control in the app header of a mock opens a short list of links (the phone menu, the account menu)
- **How:** `<details class="menu-wrap">` with the button as its `<summary>` (`btn` or `avatar`, with an `aria-label`) and a `<nav class="menu" aria-label="…">` of links, each at least `--size-touch` high; the current screen carries `aria-current="page"`; "Ieși din cont" is the last item (`.menu-out`). Built in `appbar()` (`shared.js`), styled in `shared.css`.
- **Example:** `docs/design/mocks/shared.js` (`appbar`), `docs/design/mocks/DS-010.html`
- **Why:** Keyboard and screen reader work without script; the same markup for the phone menu and the account menu.
- **Source:** session · confidence medium

## PATTERN-006 · Admin screens share their tabs and their "Nu ai acces" view
- **Status:** approved
- **Confirmed:** 2026-11-29
- **Use when:** Drawing a screen in `docs/design/mocks/` that only an Admin opens (DS-006, DS-013)
- **How:** Under the page's h1, `adminTabs('<DS-id>')` (`shared.js`) draws the tabs between the admin screens, the current one with `aria-current="page"` (styles `.admin-tabs` in `shared.css`); add the screen to `ADMIN_SCREENS`, so "Administrare" in the header stays marked on it. Every role but `admin` gets `noAccessView(true)`: "Nu ai acces la această pagină", "Pagina e doar pentru admini.", with the link to the map.
- **Example:** `docs/design/mocks/DS-006.html`, `docs/design/mocks/DS-013.html`
- **Why:** The owner asked for navigation between DS-006 and DS-013 from "Administrare" (2026-11-29); one helper keeps both screens the same.
- **Source:** session · confidence medium

## PATTERN-007 · A built view is listed in client/screens.config.ts with every state it shows
- **Status:** candidate
- **Confirmed:** 2026-12-01
- **Use when:** A build part builds or changes a view in `client/`
- **How:** Add `{ id: '<DS-id>', states: [{ name, path, api? }, …] }` to `screens` in `client/screens.config.ts`, the default state first, one entry per state the view can show (a URL path the Vite dev server opens). `api` says what `/api/**` answers in that state (`scripts/fixtures.ts`, through `page.route`): the 22 field sesizări of Field.md (default), `gol` (none for the filters), `nimic` (none at all), `eroare`, `incarcare` (never answers) or `lung`; `session` says who `GET /api/auth/me` returns (`vizitator` by default, `cetatean`, `neconfirmat`, `operator`); `steps` reach a state a URL alone does not show (`fill`, `click`, `select` (an option by its text), `upload` (a file from the repo, e.g. a mock photo without EXIF), `wait`, Playwright selectors, in order), and the answers follow what the steps send: `/api/auth` (an email starting with `gresit@`, `blocat@`, `folosit@`, `incarcare@`, `eroare@`, the password `12345678`, a token starting with `expirat` or `incarcare`) and `POST /api/sesizari` (a title starting with `eroare`, `limita`, `incarcare`; Bucata 9b); a raw (non-JSON) body is answered without being read; the page's clock starts at 25 Nov 2026 (`setSystemTime`, not a frozen clock, which stops Leaflet's tile fade-in). So the screenshots need neither the server nor the database, and the client holds no test-only state. `npm run screens` captures the first state light and dark, telefon (320 px) and desktop (1280 px), to `docs/design/screens/<DS-id>.<light|dark>.<telefon|desktop>.png`, and fails when a state has not exactly one `<h1>`. The tokens stay a copy of the mocks' tokens: a token changes in `docs/design/mocks/shared.css` and `client/src/styles/tokens.css` together, which `client/test/tokens.test.ts` checks.
- **Example:** `client/screens.config.ts` (DS-007, DS-008, DS-003 with steps), `scripts/screens.ts`, `scripts/fixtures.ts`, `client/test/tokens.test.ts`, `client/test/icons.test.ts`
- **Why:** Q-006 asks for screenshots and the one-`<h1>` check of every view in every state; the mocks keep `shared.css` (PATTERN-002), so the client's copy needs a test.
- **Source:** session · confidence medium

## PATTERN-008 · A schema change is a new SQL migration; the GeoJSON files are loaded by migrate, not copied
- **Status:** candidate
- **Confirmed:** 2026-11-30
- **Use when:** A build part adds or changes a table, or needs the polygon or the streets in the database
- **How:** Add a file `server/migrations/<timestamp>_<name>.sql` with `-- Up Migration` and `-- Down Migration` (node-pg-migrate, D-031); never edit a migration already on `main`. Down undoes Up exactly: the tests' global setup (`server/test/global-setup.ts`) runs every Down, then every Up, on `sesizari_test` at each run. The rows of `neighbourhood_area` and `streets` are not written in SQL: `loadGeo` (`server/src/db/geo.ts`) reloads them from `docs/design/cartier.geojson` and `strazi.geojson` after the migrations, in one transaction; `npm run db:migrate` runs both. So `streets.id` changes at every reload: no table refers to it (a sesizare keeps its street as text, D-014). The global setup refuses a `TEST_DATABASE_URL` whose database does not end in `_test`. A point is inside the area with `ST_Covers(geom, point)` on geography: PostGIS has no `ST_Contains` for geography.
- **Example:** `server/migrations/1764453600000_reference-tables.sql`, `server/src/db/migrate.ts`, `server/src/db/geo.ts`
- **Why:** D-009 and D-014 (9) make the two files the only source, which a SQL file cannot read (answer A1 of the Bucata 3 plan, 2026-11-29); running Down at every test run keeps it working.
- **Source:** session · confidence medium

## PATTERN-009 · Every photo goes through processPhoto; test photos with GPS are made in the test, never committed
- **Status:** candidate
- **Confirmed:** 2026-11-30
- **Use when:** A build part takes in a photo (the seed, `POST /uploads`, the resolution photo of DS-011) or tests code that does
- **How:** Call `processPhoto(buffer)` (`server/src/photos/photo.ts`) and use what it returns: `gps` (a suggestion, `null` when absent), `large` and `thumb` (JPEG, no EXIF); save only those two, never the input. Handle `PhotoError` by its `code` (`too_large`, `unsupported_type`, `unreadable`). The limits come from `PHOTO_MAX_BYTES` and `PHOTO_TYPES` in `@proiect/shared`, which the client uses too (D-028). In tests, make a photo with `sharp({ create })`, its GPS with `.withExif({ IFD3: { GPSLatitude… } })` and its orientation with `.withMetadata({ orientation })`; a test on a real original from `docs/field_photos/*.heic` uses `describe.skipIf(!existsSync(…))` (D-010) and a timeout of 60 s, since one HEIC takes 1.5–3.5 s here and more on a slower machine.
- **Example:** `server/src/photos/photo.ts`, `server/test/photo.test.ts`
- **Why:** D-011 and D-033 ask for one module, so EXIF is stripped and tested in one place; D-010 keeps photos with GPS out of the public repo; checked on the 24 originals (2026-11-30), before and after the switch to heic-decode (D-002).
- **Source:** session · confidence medium

## PATTERN-010 · A command is a tested function plus a thin *-cli.ts
- **Status:** candidate
- **Confirmed:** 2026-11-30
- **Use when:** A build part adds an `npm run` command that works on the database (migrate, seed, admin:create, later the 10,000-sesizări measurement of D-023)
- **How:** The work is an exported function that takes a `pg.ClientBase` and its inputs (`seedDatabase`, `createAdmin`, `migrate`) and throws an `Error` with a Romanian message for the person; the tests call it on `sesizari_test`. A `<name>-cli.ts` next to it only reads `.env` (`tsx --env-file-if-exists=../.env` in `server/package.json`, a root script with `-w server`), connects, calls the function, prints the message and sets the exit code. Credentials come from the environment or a prompt, never from the repo; a hidden password needs a terminal (`admin-cli.ts`).
- **Example:** `server/src/seed/seed.ts` + `seed-cli.ts`, `server/src/accounts/admin.ts` + `admin-cli.ts`, `server/src/db/migrate.ts` + `migrate-cli.ts`
- **Why:** The behaviour is tested on the real PostGIS (D-023) without spawning processes; only the prompt is checked by hand.
- **Source:** session · confidence medium

## PATTERN-011 · A public endpoint: a schema for every input, its SQL in a queries module, an inject test on sesizari_test
- **Status:** approved
- **Confirmed:** 2026-11-30
- **Use when:** A build part adds an endpoint to the server
- **How:** The route lives in `server/src/<area>/routes.ts`, registered by `buildServer({ db, now })`; Fastify's schema validates every input (ids `integer` 1–2147483647, filters as `enum`, never a free date: D-038), so a bad input is a 400 and a missing row a `reply.callNotFound()` 404. The SQL lives in `queries.ts`, with parameters only, and selects only the columns the answer needs (a list never reads `photos.large`). The test builds the app with a `pg.Pool` on `TEST_DATABASE_URL` and a fixed `now`, writes its own rows, and calls `app.inject`; the server tests run one file at a time (`fileParallelism: false`), since several empty the same tables.
- **Example:** `server/src/sesizari/routes.ts`, `server/src/sesizari/queries.ts`, `server/test/sesizari.test.ts`
- **Why:** D-023 tests on the real PostGIS; a fixed clock keeps the termen (D-037) and the age filter stable.
- **Source:** session · confidence medium

## PATTERN-012 · A view's CSS is its mock's <style>, scoped under the view's root
- **Status:** approved
- **Confirmed:** 2026-11-30
- **Use when:** A build part builds a view from its mock
- **How:** The shared parts of `docs/design/mocks/shared.css` the view needs go to `client/src/styles/components.css`, copied as they are; the mock's own `<style>` goes to `client/src/views/<View>.css`, nested under `.ds-0NN`, with `.frame[data-size="desktop"]` / `"phone"` written `&.is-desktop` / `&.is-phone`. The view's root carries `app ds-0NN is-phone|is-desktop`, chosen in script (`useDesktop`, from 1024 px), because the two layouts put their one `<h1>` in different places. The icons are the mocks' sprite (`client/src/icons.ts`), checked by `client/test/icons.test.ts`. A rule that differs from the mock says why in a comment.
- **Example:** `client/src/views/MapList.css`, `client/src/views/SesizareDetail.css`, `client/src/useDesktop.ts`
- **Why:** The approved mocks are the design (DESIGN.md → Procedure); copying their CSS keeps the app equal to them, and the scope keeps one view's rules out of another.
- **Source:** session · confidence medium

## PATTERN-013 · A view's content is in <main>, each date shown in <time datetime>
- **Status:** candidate
- **Confirmed:** 2026-12-01
- **Use when:** A build part builds or changes a view
- **How:** The view's own content (everything under the app bar) is one `<main>`, keeping its layout class (`<main className="body">`, `<main className="page">`). A date or time shown as text ("acum 3 zile", "15 nov 2026, ora 12:32") sits in `<time dateTime={iso}>` with the ISO instant the API sent, so machines read it while people read the text.
- **Example:** `client/src/views/MapList.tsx` (`ReportedAgo`), `client/src/views/SesizareDetail.tsx` (`When`, `Day`)
- **Why:** Review of PR #6 (SEO and GEO): a landmark for the main content, and dates that search engines and AI assistants read without guessing the text.
- **Source:** session · confidence medium

## PATTERN-014 · A short message travels in history.state.toast and is shown by <Toast>
- **Status:** candidate
- **Confirmed:** 2026-11-30
- **Use when:** An action leads to a view that must say what happened once ("Bine ai revenit", "Ai ieșit din cont.")
- **How:** `navigate(href, { toast: { title, text? } })` (`client/src/router.tsx`); the view renders `<Toast />` (sticky, in its `<main>`) or `<Toast float />` (over the map, DS-001). Toast reads `history.state.toast` with `useHistoryState`, so it also shows when the view stays the same; it closes after `--duration-message`, pauses on hover and focus, × closes it, and on closing it removes the message with `replaceHistoryState`, so Back or a reload does not show it again.
- **Example:** `client/src/components/Toast.tsx`, `client/src/views/Auth.tsx` (`signedIn`), `client/src/components/AppBar.tsx` (`signOut`)
- **Why:** Q-028 and Q-036: one behaviour for every message that closes by itself, without a global store.
- **Source:** session · confidence medium

## PATTERN-015 · A refused /api/auth request carries a `code`; the client picks the mock's text from it
- **Status:** candidate
- **Confirmed:** 2026-12-01
- **Use when:** A build part adds an endpoint whose errors the view shows in the words of its mock
- **How:** The server answers `{ statusCode, error, code, message }` with a `code` from `AuthErrorCode` (`@proiect/shared`); a check that throws carries its code (`PasswordError`, `AccountError`). The view maps the code to the text of the mock (`client/src/views/Auth.tsx`); the `message` is shown only where the mock has no text (the per-IP limits). The client checks first what it can with the same shared values (`nameProblem`, `passwordProblem`), so most errors never reach the server.
- **Example:** `server/src/accounts/routes.ts` (`fail`), `shared/src/auth.ts`, `client/src/auth.ts`
- **Why:** The texts stay as the approved mocks write them, and the server stays free of the view's wording.
- **Source:** session · confidence medium

## PATTERN-016 · A one-time email link keeps its address, is checked before costly work, and leaves the URL once used
- **Status:** candidate
- **Use when:** A build part adds a link sent by email that works once (confirmation, reset, later an unsubscribe of Bucata 13)
- **How:** `issueToken` stores the address the link goes to; `tokenEmail` and `consumeToken` accept the link only while the account still has that address, so a change of address makes every old link useless (D-017). A route checks the link with a cheap lookup before anything slow (scrypt), counts a wrong link toward a per-IP limit, and uses the link up in the transaction that does the work. An email is sent without the reply waiting for it when the wait would tell which addresses have an account (D-016). The view takes the used token out of the address (`navigate(pathname + withoutParam(search, key), { replace: true })`), so Reload or Back does not show "expirat"; a view keyed by its search is keyed without the token.
- **Example:** `server/src/accounts/queries.ts` (`issueToken`, `consumeToken`), `server/src/accounts/routes.ts` (`/api/auth/reset`, `/api/auth/reset/request`), `client/src/views/PasswordReset.tsx` (`save`), `client/src/App.tsx`
- **Why:** The review of PR #8: an address change raced a confirmation, a reset link outlived an address change, any well-formed token ran scrypt, the reset request's time leaked which addresses have an account, and a reload after success said the link had expired (D-041 (7), Q-057).
- **Source:** session · confidence medium

## PATTERN-017 · An endpoint that takes a file checks who and how often before it reads the body
- **Status:** candidate
- **Confirmed:** 2026-12-01
- **Use when:** A build part adds an endpoint that receives a photo or another large body (`POST /api/uploads`, later the resolution photo of DS-011)
- **How:** The body is raw `application/octet-stream`, never multipart or a form type (D-038); its `addContentTypeParser` with `bodyLimit` is registered inside an `app.register` plugin that holds only the file route, because a parser on the root instance gives its limit to every route without one of its own. The route's `onRequest` hook checks the session, the confirmation and the role, and counts the limit (`hourlyLimit.allowed` on every key, then `hit`), so a refused request answers before its body is read; the route's `errorHandler` turns `FST_ERR_CTP_BODY_TOO_LARGE` into the endpoint's own `code`, and passes every other error on to the app (D-039). A limit that counts only what was accepted (D-042 (8)) takes its place with `hourlyLimit.reserve` before the first `await` and gives it back in a `finally` when the request is refused, so requests sent at once cannot all pass.
- **Example:** `server/src/reports/routes.ts` (`/api/uploads`, `/api/sesizari`), `server/src/accounts/limits.ts` (`allowed`, `reserve`)
- **Why:** Bucata 9: a Vizitator or a spammer must not make the server buffer 10 MB before being refused; the CSRF rule of Bucata 8 stays true without a new dependency.
- **Source:** session · confidence medium

## PATTERN-018 · A toggle is PUT to turn on and DELETE to turn off, idempotent, and a change that does nothing is not counted
- **Status:** candidate
- **Use when:** A build part adds an action a person turns on and off (the vote and the follow of DS-002, Bucata 10)
- **How:** `PUT /api/<thing>/:id/<action>` turns it on and `DELETE` turns it off, without a body (a cross-site `<form>` cannot send either, D-038). Who may do it is checked with `writer()` (`server/src/accounts/guards.ts`), which sends the refusal with its `code` (PATTERN-015). The row is written with the primary key and `ON CONFLICT DO NOTHING` / a `DELETE`, so two requests at once leave one row; the answer is the state after the request, the same for a repeat. A limit counts only a real change: the request first asks whether the state already matches (then answers without counting), then takes its place with `hourlyLimit.reserve` and gives it back when the write changed nothing (another request was first).
- **Example:** `server/src/engagement/routes.ts` (`vote`, `follow`), `server/src/engagement/queries.ts` (`setRow`, `hasRow`)
- **Why:** Q-016 and Q-066: a vote can be withdrawn and a double click must not flip it back or use up the D-006 limit.
- **Source:** session · confidence medium

## PATTERN-019 · A save on a view keeps what was shown until the server answers, and shows a refusal in the panel of its action
- **Status:** candidate
- **Confirmed:** 2026-12-01
- **Use when:** A view sends a small write and stays on the page (the vote, follow and comments of DS-002; later DS-011, DS-010)
- **How:** The call and the mapping of its answer live in a tested module without React (`engage`, `refusal` in `client/src/engagement.ts`; a network failure is status 0). The view changes what it shows only from the server's answer (no optimistic change), disables the button while the request runs, and on a refusal keeps the field's text. A limit of D-006 has its own text; a network or server failure shows "Nu am putut salva" in the panel of that action (Q-065); a refusal the mock has no text for shows the same and asks the data and the session again (`useApi(...).refresh`, `refreshSession`), so the page shows what is true now (Q-069). The fixtures answer each outcome by a fixed id or the typed text, so `npm run screens` reaches every state.
- **Example:** `client/src/engagement.ts`, `client/src/views/SesizareDetail.tsx` (`Actions`, `Comments`), `scripts/fixtures.ts` (`engagementAnswer`)
- **Why:** Q-065 and Q-069: the vote or follow stays as it was after a failure, and nothing on the page claims a change the server did not make.
- **Source:** session · confidence medium

## PATTERN-020 · A staff action on a sesizare locks its row and carries the status the operator saw
- **Status:** candidate
- **Use when:** A build part adds an Operator or Admin action that changes a sesizare (the status change of DS-011; later the merge and unmerge of DS-012)
- **How:** The request is JSON and carries `from`, the status the operator saw. The route checks who with `writer(…, { notStaff })` (`server/src/accounts/guards.ts`) and everything it can without the database (the step, the reason, the photo) first; then, in one `inTransaction`, it locks the row (`SELECT … FOR UPDATE OF s`), answers 409 `stale_status` when the status is no longer `from`, claims an upload with `claimUpload`, and writes the change, the new status and the rows of `notification_events` (D-032) together. The answer is the sesizare as `GET /api/sesizari/:id` gives it. The test sends two changes at once and expects one 200, one 409 and one row.
- **Example:** `server/src/triage/routes.ts` (`POST /api/sesizari/:id/status`), `server/src/triage/queries.ts` (`lockSesizare`, `saveChange`), `server/test/triage.test.ts` (`two changes sent at once …`)
- **Why:** Q-072: two operators on the same sesizare must not apply a step chosen from an old status; Q-067 asks the merge for the same lock.
- **Source:** session · confidence medium

## PATTERN-021 · A dialog view is its own route and draws the screen it came from, dimmed and inert, behind itself
- **Status:** candidate
- **Use when:** A build part builds a dialog of the mocks (DS-011; later DS-012 in Bucata 12)
- **How:** The dialog is a view at its own path (`/issues/:id/status`), with `?din=DS-004` when it is opened from the queue (Q-073). The view's root (`app ds-0NN is-phone|is-desktop`, `position: relative`) holds `.behind` (`aria-hidden`, `inert`: the origin's `AppBar` and a skeleton of it, as `dialogBackdrop()` of `shared.js` draws it), `.scrim` (`--color-overlay`) and a `<main>` with the `.dialog` (`role="dialog"`, `aria-modal`, its title the page's one `<h1>`). The styles `.behind`, `.scrim`, `.dialog`, `.choice` are copied from `shared.css` to `components.css` with `.frame[data-size]` written `.is-phone` / `.is-desktop`. Every way out ("Renunță", "×", the button after success) is a `Link` to the origin: the queue with its filters, carried as `state.back` by the link that opened the dialog, or the sesizare. A role without access gets the ordinary page with `<NoAccess />`.
- **Example:** `client/src/views/StatusChange.tsx` (`Behind`), `client/src/views/TriageQueue.tsx` (`Row`), `client/src/components/NoAccess.tsx`
- **Why:** PATTERN-003 draws a dialog over its origin and goes back to it; a route of its own keeps the dialog linkable and reloadable without rendering the whole origin view behind it.
- **Source:** session · confidence medium


## PATTERN-022 · A background job is an exported function that takes the database, the mail and the clock, and a person's work is one transaction
- **Status:** candidate
- **Use when:** A build part adds work the server does on a timer (the notification job of D-032; later any other)
- **How:** The work is `runX({ db, mail, now, … })` that returns a count of what it did; `startX` only wraps it in `setInterval` (`unref`, never two runs at once, errors to `console.error` with the message only, D-039) and returns the function that stops it; `src/index.ts` starts it and stops it in `onClose`. Each person's (or row's) work is one `inTransaction` with `FOR UPDATE SKIP LOCKED`: a second run or server skips what is taken, and a failure rolls back, so the rows stay for the next run. The tests call `runX` with a fixed clock and a `mail` that keeps the messages; they never wait for the timer.
- **Example:** `server/src/notifications/job.ts`, `server/test/notifications.test.ts`
- **Why:** D-023 tests on the real PostGIS; a timer would make the five-minute rule of D-020 untestable without waiting.
- **Source:** session · confidence medium
