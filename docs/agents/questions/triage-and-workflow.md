# Open questions · DS-004, DS-011, DS-012 triage: queue, status workflow, merge

> Index and rules: [OPEN-QUESTIONS.md](../OPEN-QUESTIONS.md).

## Q-023 · Which status changes are allowed from each status?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the steps DS-011 offers, the status workflow on the server
- **Who answers:** project owner
- **Context:** The brief gives only "nouă → confirmată → în lucru → rezolvată / respinsă". DS-002 (approved) already shows #10 going straight from nouă to respinsă. Nothing says whether a closed sesizare can be reopened.
- **Proposed answer:** Forward one step, and respinsă from any open status: nouă → confirmată or respinsă; confirmată → în lucru or respinsă; în lucru → rezolvată or respinsă. Rezolvată and respinsă are final.
- **Answer:** The proposed steps, plus reopening: a rezolvată or respinsă sesizare can go back to confirmată, with a required reason. Drawn in `docs/design/mocks/DS-011.html`.
- **Date:** 2026-11-27
- **Note (2026-11-27):** Recorded in D-015.

## Q-024 · Do followers get an email when a sesizare is merged or unmerged?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the email note on DS-012, the notification job, DS-014
- **Who answers:** project owner
- **Context:** The brief asks for a grouped email at a status change; a merge moves the secondary sesizare to fuzionată, and an unmerge moves it back, but nothing says whether that sends an email.
- **Answer:** Yes, like any status change: the followers of the secondary sesizare get "#15 a fost unită cu #14" at a merge and "#15 nu mai e unită cu #14" at an unmerge, in the same grouped email (DS-014). The followers of the primary sesizare get nothing: its status does not change.
- **Date:** 2026-11-27
- **Note (2026-11-27):** Recorded in D-015.

## Q-025 · What does the triage queue show by default, and how are ties ordered?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the default filter and the order of DS-004
- **Who answers:** project owner
- **Context:** The owner asked for the queue ordered by SLA: depășit first, then closest to the deadline. Many seed sesizări share the same SLA (five are 3 working days over), and closed sesizări (rezolvată, respinsă) have no SLA.
- **Proposed answer:** By default the queue shows the open statuses (nouă, confirmată, în lucru); the status filter adds rezolvată and respinsă, which come last, newest first. Fuzionată never appears in the queue. Order: SLA depășit by the most working days over, then the fewest working days left; on a tie, more people affected first, then the lower #id. Drawn this way in `docs/design/mocks/DS-004.html`.
- **Answer:** The proposed answer, confirmed by the owner: by default only the open sesizări; on the same SLA, more people affected first, then the lower #id.
- **Date:** 2026-11-27

## Q-031 · What does the unsubscribe link of the notification email do?
- **Status:** answered
- **Blocks:** the unsubscribe page of DS-010, the link in DS-014
- **Who answers:** project owner
- **Context:** The owner asked for a page, without signing in, that stops the notification emails with one click and can start them again. A page that stops emails as soon as it opens can be triggered by link scanners (antivirus, company filters).
- **Answer:** The link opens a page, without signing in, with one button, "Oprește emailurile"; after it, "Am oprit emailurile de notificare" and "Repornește emailurile". Opening the link alone changes nothing.
- **Date:** 2026-11-29
- **Recorded as:** D-019
- **Note (2026-11-29):** Drawn in `docs/design/mocks/DS-010.html` (states Dezabonare…) and linked from `DS-014.html`.

## Q-033 · How long is an unsubscribe link valid, and is it the same in every email?
- **Status:** answered
- **Blocks:** the "link invalid" state of DS-010, the token on the server
- **Who answers:** project owner
- **Context:** D-016 gives lifetimes for the confirmation (24 h) and reset (1 h) links, not for the unsubscribe link. DS-010 shows only "Linkul de dezabonare nu e valid" (for a link copied incompletely).
- **Answer:** The unsubscribe link does not expire: one token per user, the same in every email; the action still needs the button on the page (D-019). "Linkul nu e valid" is only for a token that does not exist (e.g. copied incompletely).
- **Date:** 2026-11-29
- **Recorded as:** D-019

## Q-034 · What happens to the changes after the tenth in the same 5 minutes?
- **Status:** answered
- **Blocks:** the grouping job of DS-014
- **Who answers:** project owner
- **Context:** The brief asks for one notification for 10 changes in 5 minutes; Q-003 names a 5-minute / 10-change batching job. Nothing says whether an eleventh change starts a second email at once or waits for the next one, or when the 5 minutes start (first change or a fixed clock).
- **Answer:** The email goes out 5 minutes after the first change and holds every change of that interval. Over 10, it shows the first 10 and "și încă N schimbări", with a link to DS-009.
- **Date:** 2026-11-29
- **Recorded as:** D-020
- **Note (2026-11-29):** Drawn in `docs/design/mocks/DS-014.html` (state „Peste 10 schimbări”).

## Q-037 · When an Admin changes a category's SLA, which sesizări take the new value?
- **Status:** answered
- **Blocks:** the SLA change on DS-006, the server's termen of open sesizări
- **Who answers:** project owner
- **Context:** D-004 lets an Admin change a category's SLA but does not say whether the open sesizări (nouă, confirmată, în lucru) of that category are recomputed. D-015 restarts the SLA at a reopening.
- **Answer:** Only sesizări reported from then on. The open ones keep the termen they had; a reopened sesizare takes the SLA in force on the day it is reopened.
- **Date:** 2026-11-29
- **Recorded as:** D-021
- **Note (2026-11-29):** Drawn in `docs/design/mocks/DS-006.html` (states "Schimbă SLA", "Succes: SLA salvat").

## Q-038 · What happens instead of deleting a category or subcategory that has sesizări?
- **Status:** answered
- **Blocks:** the category actions on DS-006, the category list of DS-003
- **Who answers:** project owner
- **Context:** The owner asked (2026-11-29) that a category with sesizări is not deleted, and asked what happens instead.
- **Answer:** It is hidden from reporting: it no longer appears on DS-003; its sesizări keep it, and the filters and statistics still show it; it can be shown again. A category or subcategory without sesizări can be deleted.
- **Date:** 2026-11-29
- **Recorded as:** D-021
- **Note (2026-11-29):** Drawn in `docs/design/mocks/DS-006.html` (states "Succes: scoasă din formular", "Șterge (confirmare)"). Labels (owner, 2026-11-29): the button "Scoate din formularul de raportare", the tag "Nu apare la raportare", the way back "Arată din nou la raportare". The mock also keeps the only subcategory of a category from being deleted, as every sesizare has a subcategory (D-014).

## Q-049 · What does the termen show on its last day, and on a weekend right after it?
- **Status:** answered
- **Blocks:** the termen text on DS-001 and DS-002 (Bucata 6), and later on DS-004, DS-009, DS-014
- **Who answers:** project owner
- **Context:** D-024 counts the working days after a day. On the due day 0 working days are left after today, and on a Saturday after a Friday due day the sesizare is late by 0 working days; the mocks never show either case. Asked in the Bucata 6 plan (A3).
- **Answer:** Today counts while it is a working day, so the due day shows "Mai este 1 zi lucrătoare"; from the day after the termen, "Termen depășit cu N zile lucrătoare" with N at least 1 (owner, 2026-11-30). Recorded as D-037.
- **Date:** 2026-11-30

## Q-067 · How does a merge keep out a vote, comment or follow that arrives while it runs?
- **Status:** answered
- **Blocks:** the merge of DS-011 (Bucata 12), `server/src/engagement/routes.ts`
- **Who answers:** project owner
- **Context:** Raised by the security review of PR #11 (2026-12-01). The engagement routes check that a sesizare is not fuzionată (`open()`), then write in a separate statement, without a lock. No code merges sesizări yet, so it cannot happen today. Once Bucata 12 merges (D-005), a vote, comment or follow written between the check and the write could land on the secondary sesizare after its votes and comments were moved to the primary.
- **Answer:** The merge locks the secondary sesizare's row (`SELECT … FOR UPDATE`) in its transaction, and each engagement write re-checks the status under the same lock in its own transaction; a write that finds it fuzionată gets the 409 `merged` it gets today (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-071 · Does DS-004 or DS-002 show possible duplicates before merging exists?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** "Posibil duplicat" on DS-004, "Posibile duplicate" in the Triaj panel of DS-002
- **Who answers:** project owner
- **Context:** Both open DS-012 (merge), which comes with Bucata 12; Q-050 hides a link to a view not built yet. Asked in the Bucata 11 plan (A4).
- **Answer:** Neither is built in Bucata 11; both come with Bucata 12, with DS-012 (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-072 · What does DS-011 do when the status changed after the dialog opened?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** `POST /api/sesizari/:id/status`, a state of DS-011
- **Who answers:** project owner
- **Context:** Two operators can open DS-011 on the same sesizare; the second save would apply a step chosen from a status that is no longer current. The mock has no state for it. Asked in the Bucata 11 plan (A5).
- **Answer:** The request carries the status the operator saw (`from`); the server refuses with 409 `stale_status` when it differs, and changes nothing. DS-011 gets a drawn state "Statusul sesizării s-a schimbat între timp", with the new status and "Reîncarcă", drawn in the mock and confirmed before Bucata 11b builds it (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-073 · Where does DS-011 live in the app, and how are the staff named in the timeline?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the route of DS-011 (Bucata 11b), the `history` of `GET /api/sesizari/:id`
- **Who answers:** project owner
- **Context:** Assumptions 1, 3 and 4 of the Bucata 11 plan: the registry gives DS-011 no route; the DS-002 mock writes "de Operator" in the timeline; a sesizare can be resolved more than once.
- **Answer:** (1) DS-011 is the view `/issues/:id/status`, with `?din=DS-004` when it is opened from the queue; it draws the dimmed origin behind itself as the mock does (PATTERN-003), so the page keeps one `<h1>`. (2) Every step by an Operator or Admin shows "Operator", without a name, as comments do (Q-064). (3) The gallery of DS-002 shows the photo of the last resolution as "La rezolvare"; each resolution in the timeline keeps its own photo (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-074 · How does the search of DS-004 work?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the search field of DS-004 (Bucata 11b), `GET /api/triage`
- **Who answers:** project owner
- **Context:** Assumption 2 of the Bucata 11 plan. A search without diacritics on the server needs the `unaccent` extension.
- **Answer:** The server filters by status, category and street (fixed values); the search runs in the client on the loaded list, as the mock does: `#14` or `14` finds the id, any other text the title, without diacritics and case (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-075 · Are the new states of DS-011 drawn in Bucata 11b right?
- **Status:** investigating
- **Blocks:** confirming the DS-011 mock and the client's texts (Bucata 11b)
- **Who answers:** project owner
- **Context:** The owner asked Bucata 11b to go on without stopping for mock confirmations (2026-12-01). Four states were drawn in `docs/design/mocks/DS-011.html` and built: the reason under 5 and over 500 characters (D-028), a photo the server refused, and the status changed meanwhile (Q-072). For the last one the server now sends the current status with the 409 (`status`), so the dialog shows it without a second request. A refusal with no text in the mock (the session ended, the role changed) shows "Nu am putut salva statusul" and asks the sesizare and the session again, as Q-069 on DS-002. The "photo uploading" state is built but not in the screenshots: the fixtures cannot hold the upload while the sesizare loads.
- **Proposed answer:** Keep the drawn states: "Motivul are cel puțin 5 caractere." and "Motivul are peste 500 de caractere." under the field, the text kept; the server's message under the photo (as DS-003, Q-062); "Statusul sesizării s-a schimbat între timp" as a note (not red) with the new status, "Pasul ales de tine nu s-a salvat și nu s-a trimis niciun email." and the buttons "Renunță" and "Reîncarcă", which loads the sesizare and starts the form again from the new status.

## Q-076 · Is the reopened sesizare on DS-002 drawn right?
- **Status:** investigating
- **Blocks:** confirming the "Redeschisă" state of the DS-002 mock (Bucata 11b)
- **Who answers:** project owner
- **Context:** Drawn in `docs/design/mocks/DS-002.html` (state "Redeschisă", #18) and built without stopping, as the owner asked (2026-12-01). The mock had no reopened sesizare. Q-073 (3) keeps each resolution's photo in the timeline; the mock draws only one resolution.
- **Proposed answer:** The timeline keeps "Rezolvată" with its photo and adds "Redeschisă" (the undo icon in the confirmată color), "de Operator", "Revine la „Confirmată”. Termenul pornește din nou de la această dată." ("SLA-ul" for an Operator or Admin) and "Motivul redeschiderii:" in a box bordered in the confirmată color, never red. The gallery keeps the photo of the last resolution as "La rezolvare". In the timeline, "Vezi poza de la rezolvare" of the last resolution shows it in the gallery; of an earlier resolution it opens the large photo in a new tab.

## Q-077 · Are the choices of Bucata 12 (merge and unmerge of DS-012) right?
- **Status:** investigating
- **Blocks:** nothing built; confirms the assumptions below
- **Who answers:** project owner
- **Context:** The owner asked Bucata 12 to go on without blocking questions (2026-12-01). Chosen, to confirm: (1) A merge moves and deletes nothing (D-005): `sesizari.merged_into_id` and status fuzionată on the secondary; a primary counts its own votes and those merged into it with `COUNT(DISTINCT user_id)`, shows their comments ("din #N") and photos ("Din #N"), and its Cetățean followers' count and emails include the followers of the pair, once each (D-030 (4)). (2) An unmerge clears the link and puts back the status of the merge step (`from_status`); the merge and the unmerge are steps of the secondary's history (`status_changes.other_id` is the primary), shown on both timelines. (3) A pair is valid when both are open, in the same category, strictly under 50 m and both reported in the last 30 × 24 hours (D-030 (2)); the secondary has nothing merged into it and the primary is not fuzionată (D-030 (3)). (4) Endpoints: `GET /api/sesizari/:id/duplicates`, `GET …/merge-preview?cu=N`, `GET …/unmerge-preview`, `POST …/merge` (`:id` the secondary, body `into`), `POST …/unmerge`; a merged-meanwhile secondary is 409 `already_merged` with `mergedInto`. (5) Q-067: the merge locks both rows `FOR UPDATE`, lowest id first; a vote, follow or comment is written in its own transaction under `FOR SHARE` on the sesizare after reading its status again. (6) DS-012 is `/issues/:id/merge?cu=N[&din=DS-004]` and `/issues/:id/unmerge` (`:id` the secondary); states drawn in no mock (the merge failed with "Nu am putut uni sesizările", the unmerge conflict "nu mai e unită") use the words of DS-011. (7) "Posibil duplicat" on DS-004 shows the closest candidate of each open sesizare; `GET /api/triage` adds `duplicates` (id → closest id). (8) The export's `unita_cu` is the primary of a fuzionată sesizare.
- **Proposed answer:** All eight as chosen.

## Q-079 · Are the choices of Bucata 15 (the Admin screens DS-006 and DS-013) right?
- **Status:** investigating
- **Blocks:** nothing built; confirms the assumptions below
- **Who answers:** project owner
- **Context:** The owner asked Bucata 15 to go on without blocking questions (2026-12-01). Chosen, to confirm: (1) The Admin API is `/api/admin/*`, only for a signed-in, confirmed Admin (401 `not_signed_in`, 403 `not_confirmed` or `not_admin`), each refusal with a `code`; the client shows "Nu ai acces la această pagină" to every other role (D-022). (2) "Nu apare la raportare" is a `hidden` column on `categories` and `subcategories` (migration `1765144800000_admin`); `GET /api/categories?raportare=1` and `/api/subcategories?raportare=1` leave the hidden ones out for DS-003 (a subcategory of a hidden category too), the same paths without it keep them for the filters and the statistics, and a report in a hidden subcategory is refused as `subcategory_invalid`. Without the parameter the two answers are unchanged. (3) A category or subcategory with a sesizare, a fuzionată included, is not deleted (409 `has_sesizari`); the only subcategory of a category is not deleted (409 `only_subcategory`); deleting a category deletes its subcategories. (4) A new SLA changes only `categories.sla_days`: `due_on` is stored, so open sesizări keep their termen, and a reopening already reads the SLA of that day (D-021 (2), tested). (5) Names: no decision gave a length, so a name is at most 100 characters after trimming (`ITEM_NAME_MAX`, as the street), and two names are the same when they differ only by case, diacritics or spaces (the mock's rule); a name already used answers 409 `name_taken` with the name it clashes with. (6) `GET /api/admin/users` answers every account, newest first, without a page limit, with its votes and follows; the role filter and the search by name or email (without diacritics) run in the client (Q-042). (7) `PUT /api/admin/users/:id/role`: your own role 403 `own_role`; an unconfirmed account 409 `account_unconfirmed` (Q-041); the last Admin 409 `last_admin`, checked under a lock on the Admin rows, so two Admins demoting each other leave one (the second may also get 403 `not_admin` if its session already says Operator); the same role again is a 200 that changes nothing. Votes and follows are not touched: the counts already read the role (D-022). (8) The role dialog is in DS-013, over the dimmed list, as the mock draws it (not its own route). (9) "Administrare" is in the header of an Admin only, on desktop and in the phone bar, marked on both screens (PATTERN-006); the mock's "Conturi de exemplu" note and its "exemplu" tags are mock artifacts and are not built.
- **Proposed answer:** All nine as chosen.

## Q-080 · Are the choices of Bucata 13 (the notification job, DS-014 and the unsubscribe link) right?
- **Status:** investigating
- **Blocks:** nothing built; confirms the assumptions below
- **Who answers:** project owner
- **Context:** The owner asked Bucata 13 to go on without blocking questions (2026-12-01). Chosen, to confirm: (1) The job is `runNotificationJob` (`server/src/notifications/job.ts`), started by `src/index.ts` every minute with `setInterval`; a person's unsent rows are taken in one transaction with `FOR UPDATE SKIP LOCKED`, so two runs never send twice, and a failed send leaves the rows unsent for the next minute (at-least-once). (2) The switch of D-019 is the column `users.notify` (default on), which Bucata 14 shows on DS-010; the two writers of rows (status step, merge and unmerge) skip a follower whose emails are off, and a row of someone who switched off, or whose account is no longer a confirmed Cetățean, after the change is closed without an email, so switching on again does not send old changes. (3) The unsubscribe token (D-019: one per person, the same in every email) is `users.unsubscribe_token`, random, 43 characters, made when the first email goes out and kept as it is: the email must carry it again, so unlike the sessions and links (D-041 (2)) it is not stored as a hash; it can only switch that person's notification emails. (4) The link opens `/unsubscribe?t=<token>` (the route of DS-010 in `registry.yaml`, built in Bucata 14); the server side is `GET /api/unsubscribe/:token` (`{ notify }`, changes nothing) and `POST /api/unsubscribe` (`{ token, notify }`), 404 with `code: invalid_link` for a token that does not exist, no session needed. (5) The email (`email.ts`) follows the DS-014 mock: the same texts, subject, 10 changes at most and "și încă N schimbări" with the link to `/me/reports`, plain-text and HTML versions in one message (`MailMessage.html`), the HTML with the colors of `tokens.css`, light and dark; the termen is counted on the day of sending (D-037) and left out after a resolution, rejection or merge; every text of a person is escaped. (6) The same run deletes the expired sessions and expired confirmation and reset links (review of PR #8). (7) DS-014 is an email, not a view of the client, so there are no screenshots; its mock stays the design.
- **Proposed answer:** All seven as chosen. Point (3) changes how the repo stores a token (D-041 (2) says hashed), so it may need a decision entry when confirmed.

## Q-081 · Are the choices of Bucata 14 (the profile and the unsubscribe page of DS-010) right?
- **Status:** investigating
- **Blocks:** nothing built; confirms the assumptions below
- **Who answers:** project owner
- **Context:** The owner asked Bucata 14 to go on without blocking questions (2026-12-01), named "Setări notificări și pagina de dezabonare DS-010". Chosen, to confirm: (1) Only DS-010 is built; DS-009 ("Sesizările mele", the other half of the row in BUILD-PLAN) stays for a later part, so "Sesizările mele" stays hidden in the header (Q-050). (2) All of DS-010 is built, not just the switch: name, email, password, switch, sign-out, and the unsubscribe page, as the confirmed mock draws them. (3) Four endpoints under `/api/auth`: `GET /profile` (the switch), `POST /profile` (the name, with the checks of registration, `checkName` of `accounts.ts`), `POST /notify` (confirmed Cetățean only: 401, 403 `not_confirmed`, 403 `not_citizen`), `POST /password`; `SessionUser` does not change. (4) A wrong current password uses the sign-in limiter's keys (email and IP), so 5 in 10 minutes also block sign-in (Q-035); a right one does not reset the count. The other sessions end and this one stays (D-029). (5) The unsubscribe page (`/unsubscribe?t=<token>`) asks `GET /api/unsubscribe/:token` on load, so a missing token shows "Linkul nu e valid" at once, and a person whose emails are already off sees "Repornește emailurile"; opening it changes nothing. A link with no `t` or a malformed one is "not valid" without a request. (6) "Schimbă adresa" for an unconfirmed account goes to `/auth/login?din=DS-010` (the verify card of DS-007 has the change form); `?din=DS-010` returns to `/me/profile`. (7) "Contul meu" is added to both header menus for every signed-in role. (8) The loading skeleton of the mock is built but not captured: the screenshot fixtures cannot delay `/api/auth/me`.
- **Proposed answer:** All eight as chosen.

## Q-082 · Are the choices of Bucata 17 (the server serves the client, /health, the proxy, compression, the limits) right?
- **Status:** investigating
- **Blocks:** nothing built; confirms the assumptions below
- **Who answers:** project owner
- **Context:** The owner asked Bucata 17 to go on without blocking questions (2026-12-01). Chosen, to confirm: (1) The server serves `client/dist` when it exists (`server/src/web.ts`), the files of the build with a long cache for `/assets/`, and the shell (`index.html`) at each view of the client; the list of views is repeated in `web.ts` (and listed in `server/test/web.test.ts`), so a new view of `App.tsx` must be added to both. (2) A path no view has, `/issues/N` with no sesizare, `/issues/abc` and a malformed escape answer HTTP 404 with the same shell and `X-Robots-Tag: noindex`; the client still replaces an unknown path with the map (Q-054's redirect stays, only the status is real). An unknown `/api/...` stays a JSON 404. (3) `GET /health` answers `{"status":"ok"}` after `SELECT 1`, 503 without details when the database fails. (4) `TRUST_PROXY` is the address, range or keyword (e.g. `uniquelocal`) of the proxy; a hop count such as `1` does nothing in Fastify 5 (it trusts nobody), so the plan's "`trustProxy: 1`" is replaced by this; empty means no proxy. `HOST` sets the listen address (default 127.0.0.1). (5) Compression is a small `onSend` hook (brotli, else gzip) for text, JSON and SVG of 1 KB or more, with no new dependency. (6) The in-memory limits sweep expired keys at most once a minute and hold at most 10,000 keys, dropping the oldest-inserted: a flood of fresh keys can make the server forget an old limit, but never grows memory or sweeps on every request. (7) Meta description, Open Graph and JSON-LD are static in `client/index.html` (no `og:url`/`og:image`: the address and an image are not known before the deploy). (8) Only DS-003 and the staff, admin, statistics and profile views load lazily; DS-001, DS-002 and the sign-in stay in the main bundle (630 kB → 494 kB, no warning). (9) The live deploy itself, and "a week of triage", need the owner's accounts and time (Q-044) and are not done.
- **Proposed answer:** All nine as chosen. Point (4) settles a constraint (a proxy address, not a hop count), so it may need a decision entry when confirmed.


## Q-083 · Are the choices of Bucata 14 (DS-009, Sesizările mele) right?
- **Status:** investigating
- **Blocks:** nothing built; confirms the assumptions below
- **Who answers:** project owner
- **Context:** The owner asked for DS-009 (2026-12-01), the half of Bucata 14 that Q-081 left. Chosen, to confirm: (1) One endpoint, `GET /api/me/sesizari`, answers both tabs (`reported`, `following`), each newest first by report date, id descending on a tie (Q-032); a list item plus `mine`, `anonymous` and `mergedInto`. (2) Only a signed-in, confirmed Cetățean may ask: 401 `not_signed_in`, 403 `not_confirmed`, 403 `not_citizen` (D-017, D-022); the answer is `private, no-store`. (3) `anonymous` is sent in this endpoint only, and only for what the account reported (`mine`; false on a followed sesizare of another account, Q-018); no other account data leaves with an item. (4) "Urmărite" holds what the account reported too (Q-016, D-027 (1)), tagged "Raportată de tine" only when `mine`. (5) A fuzionată sesizare stays in its author's lists with "Unită cu #N" to its primary (D-005). (6) The tab is in the URL (`/me/reports?fila=urmarite`), as the mock. (7) An unconfirmed account makes no request: empty lists, "Verifică-ți emailul ca să poți raporta", "Retrimite emailul" (60 s, D-016) and "Schimbă adresa" to `/auth/login?din=DS-009`, which returns to `/me/reports`. (8) A Vizitator sees the mock's card with a button to DS-007 (as DS-003 does), not an automatic redirect. (9) "Sesizările mele" is now in both header menus for a Cetățean, also unconfirmed, never for an Operator or Admin (D-022); the Operator or Admin who opens the URL gets the mock's text, through `CitizenOnly`, which DS-003 now shares. (10) The state "o sesizare" of the mock is not captured (the fixtures hold the 22 field sesizări); its row is the same markup.
- **Proposed answer:** All ten as chosen.
