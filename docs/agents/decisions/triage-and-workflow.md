# Decisions · Categories, SLA, duplicates and workflow

> Index and rules: [DECISIONS.md](../DECISIONS.md).

## D-004 · 14 Primăria categories and Romanian statutory working-day SLA engine
- **Status:** approved
- **Date:** 2026-11-25
- **Confirmed:** 2026-11-29
- **Rule:** The system implements all 14 official categories and their subcategories from Primăria Municipiului Sibiu response no. 93006/16.11.2026; Construcții and Diverse are separate categories. The names are Primăria's, with one spelling corrected: "Pistă blocată" (Bicicliști; Primăria wrote "Pista blocată", next to "Pistă deteriorată"); Interview.md keeps the reply unchanged. SLAs in working days are the project owner's own estimates, derived from the range Primăria gave ("de la 1–3 zile lucrătoare la 6 luni – 1 an"); Primăria did not communicate them and they are not yet validated (Q-007). Default values: Animale pe domeniu public 3 · Salubritate 3 · Utilități 5 · Trafic auto, semne de circulație și parcări 5 · Fumat în spații interzise 5 · Transport în comun 10 · Angajați în serviciul public 10 · Vandalism 15 · Parcuri și spații verzi 15 · Bicicliști 15 · Protecția Mediului 15 · Străzi și iluminat 30 · Construcții 30 · Diverse 30. The SLA is set on the main category and inherited by its subcategories. An Admin can change a category's SLA from the admin panel; an Operator cannot change an SLA or override a computed deadline. Deadlines and overdue status are computed excluding weekends and Romanian statutory non-working holidays (including Orthodox Easter, by the Meeus Julian algorithm converted to the Gregorian calendar (+13 days, valid 1900–2099), and Pentecost = Easter + 49 days).
- **Why:** Follows Primăria Sibiu's official taxonomy, keeps SLA calculation objective and testable, and states honestly that the SLA values are estimates.
- **Rejected:** Operator deadline overrides, calendar-day SLAs without holiday awareness, presenting the estimated SLAs as communicated by Primăria.
- **Evidence:** User approval of the D-004 change (2026-11-25); the owner's correction of "Pista blocată" (2026-11-29, review of PR #3); user approval of the Easter algorithm correction (2026-11-29: Meeus/Jones/Butcher gives the Western Easter); `orthodoxEaster()` in `docs/design/mocks/shared.js`; [Interview.md](file:///home/deny/proiect_web1/Interview.md) (Primăria reply, points 1 and 2); [brief.md](file:///home/deny/proiect_web1/docs/brief.md); Q-007.
- **Source:** interview · confidence high

## D-005 · Spatial duplicate detection and reversible merge architecture
- **Status:** approved
- **Date:** 2026-11-25
- **Confirmed:** 2026-11-25
- **Rule:** Duplicate suggestions trigger at <50m and <30 days in the same category during reporting, presenting a suggestion card while allowing explicit submission. Duplicate thresholds are fixed: same main category, under 50 m, within the last 30 calendar days. They are set in the server configuration, not from the user interface; no role, including Admin, can change them from the app. Operators can merge duplicate issues into a primary issue: the merged issue takes status fuzionată with merged_into_id, its pin is hidden from the main map, and comments/photos/followers are aggregated with source badges. Vote records remain untouched, with active votes calculated as COUNT(DISTINCT user_id). Unmerging is fully supported, restoring original vote tallies, comments, followers, and previous status.
- **Why:** Avoids duplicate clutter on the map, prevents vote destruction, and allows non-destructive rollback of accidental operator merges.
- **Rejected:** Destructive vote merging (deleting duplicate vote rows), permanent irreversible merging.
- **Evidence:** User approval of the D-005 change (2026-11-25); User approval of D-005 proposal; [brief.md](file:///home/deny/proiect_web1/docs/brief.md#L16-L28).
- **Source:** interview · confidence high

## D-015 · Status workflow steps, reopening, and emails at a merge
- **Status:** approved
- **Date:** 2026-11-27
- **Confirmed:** 2026-11-27
- **Rule:** Only an Operator or Admin changes a status, one allowed step at a time: nouă → confirmată or respinsă; confirmată → în lucru or respinsă; în lucru → rezolvată or respinsă; rezolvată or respinsă → confirmată (reopening). A reason is required to reject and to reopen, and is shown in the sesizare's timeline; a photo is required to resolve (resized and stripped of EXIF, D-011). A fuzionată sesizare has no steps of its own. At a reopening, the SLA starts again from the date of the reopening. The average resolution time in the public statistics (DS-005) runs from the report to the last resolution. Every status change emails the Cetățeni who follow the sesizare, grouped (one email for up to 10 changes in 5 minutes, DS-014). A merge and an unmerge count as a status change of the secondary sesizare: its followers get "#N a fost unită cu #M" / "#N nu mai e unită cu #M" in the same grouped email; the followers of the primary sesizare get nothing, as its status does not change.
- **Why:** The brief gives only the forward chain; DS-002 already shows nouă → respinsă; a neighbour can say a problem is back, and an operator can close a sesizare by mistake. Restarting the SLA keeps the queue honest after a reopening, and measuring to the last resolution keeps the statistics honest.
- **Rejected:** Respinsă only from în lucru; final closed statuses without reopening; no email at a merge; emailing the primary's followers at a merge; keeping the original SLA after a reopening.
- **Evidence:** Q-023 and Q-024 answers (2026-11-27); user approval of the D-015 proposal with its two additions (2026-11-27); [brief.md](file:///home/deny/proiect_web1/docs/brief.md); `docs/design/mocks/DS-011.html`, `DS-012.html`.
- **Source:** interview · confidence high

## D-019 · The unsubscribe link opens a page with one button, without signing in
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** The unsubscribe link of the notification email (DS-014) opens a page of DS-010 that needs no sign-in, with one button, "Oprește emailurile"; opening the link alone changes nothing. After the button: "Am oprit emailurile de notificare" and "Repornește emailurile". It stops only the notification emails, the same as the switch on DS-010; the follows stay, and account emails (confirmation, password reset) still go out. The link does not expire: one token per user, the same in every email; "Linkul nu e valid" appears only for a token that does not exist (e.g. copied incompletely).
- **Why:** The owner asked for one click without signing in; a page that stopped emails as soon as it opened could be triggered by link scanners (antivirus, company filters).
- **Rejected:** Stopping the emails when the link is opened; asking to sign in first.
- **Evidence:** Q-031 and Q-033 answers (2026-11-29); user approval of the D-019 proposal and of its change for Q-033 (2026-11-29); `docs/design/mocks/DS-010.html`, `DS-014.html`.
- **Source:** interview · confidence high

## D-020 · The notification email goes out 5 minutes after the first change
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** The grouping job sends a follower's notification email (DS-014) 5 minutes after the first change it holds, with every change of followed sesizări from that interval. Over 10 changes, the email shows the first 10 and "și încă N schimbări", with a link to "Urmărite" on DS-009; the subject counts all of them. Extends D-015.
- **Why:** The brief asks for one notification for many changes (10 changes in 5 minutes); a window that starts at the first change keeps the delay at most 5 minutes, and a cap of 10 keeps the email short.
- **Rejected:** A second email for the changes after the tenth; a fixed clock window.
- **Evidence:** Q-034 answer (2026-11-29); user approval of the D-020 proposal (2026-11-29); [brief.md](file:///home/deny/proiect_web1/docs/brief.md); `docs/design/mocks/DS-014.html`.
- **Source:** interview · confidence high

## D-021 · Admin rules for categories, SLAs and roles
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** (1) A category's SLA is a whole number of working days from 1 to 260 (about one year, the top of the range Primăria gave: "de la 1–3 zile lucrătoare la 6 luni – 1 an"); a value outside it is refused with a message that names the limits. (2) A new SLA applies only to sesizări reported from then on; open ones keep their termen; a reopened one takes the SLA in force on the day it is reopened. (3) A category or subcategory with sesizări is not deleted: "Scoate din formularul de raportare" removes it from DS-003 only, it is labelled "Nu apare la raportare", its sesizări, the filters and the statistics keep it, and "Arată din nou la raportare" brings it back; one without sesizări is deleted after a confirmation; the only subcategory of a category is not deleted. (4) An Admin cannot change their own role; the last Admin cannot be demoted (the server refuses); only a confirmed account changes role. (5) DS-013 lists every account, newest registration first, with a role filter. Extends D-004 and D-022.
- **Why:** Recomputing open sesizări would make them overdue or in time without anyone acting; deleting a used category would leave sesizări without one (D-014); an Admin demoting themselves or the last Admin would lock the app out of its admin screens; an Operator needs a verified address.
- **Rejected:** Recomputing the open sesizări with the new SLA; moving the sesizări to another category before deleting; an SLA without an upper limit; an Admin changing their own role; promoting an unconfirmed account; blocking accounts (Q-040, for now).
- **Evidence:** Q-037, Q-038, Q-039, Q-041 and Q-042 answers (2026-11-29); user approval of the D-021 proposal with the 260-day limit and the new labels (2026-11-29); `docs/design/mocks/DS-006.html`, `DS-013.html`.
- **Source:** interview · confidence high

## D-024 · How working days are counted
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** Extends D-004. (1) The non-working days are Saturdays, Sundays and the statutory holidays of the Codul muncii, art. 139: 1 and 2 January, 6 January (Boboteaza), 7 January (Sfântul Ioan), 24 January, Vinerea Mare, Orthodox Easter Sunday and Monday, 1 May, 1 June, Rusaliile Sunday and Monday (Easter + 49 and + 50 days), 15 August, 30 November, 1 December, 25 and 26 December. (2) A holiday that falls on a weekend is not moved to another day. (3) The day of the report (or of the reopening, D-015) is not counted: a termen of N working days ends at the end of the N-th working day after it, so a sesizare reported on a Saturday counts from Monday. (4) Days are calendar days in the `Europe/Bucharest` time zone. (5) One function, "add N working days" with its inverse "working days between", lives in `shared/` (D-031) and is tested around Orthodox Easter and around 30 November – 1 December. The list and the counting are those of `workingDays()` and `holidayList()` in `docs/design/mocks/shared.js`.
- **Why:** D-004 says which days are excluded but not how they are counted; the mocks already follow this convention, and the brief asks for a tested function correct around Easter and 1 December.
- **Rejected:** Counting the report day; moving a holiday from a weekend; the server's time zone.
- **Evidence:** User approval of point 3 (2026-11-29); D-004; `docs/design/mocks/shared.js`; `docs/design/mocks/tests/workdays.test.js`.
- **Source:** interview · confidence high

## D-030 · Which sesizări are duplicates, which pairs merge, and the followers of a merged pair
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** Extends D-005. (1) Duplicate means strictly under 50 m: the query uses `ST_DWithin(…, 50)` for the GIST index and `ST_Distance < 50` to exclude exactly 50 m. (2) Only open sesizări (nouă, confirmată, în lucru) are duplicate candidates; fuzionate never. "The last 30 days" is 30 × 24 hours back from the moment of the check, against the report time. (3) An Operator merges only a pair that meets D-005 and these rules, both open; no chains: the secondary has no sesizări merged into it, and the primary is not itself fuzionată. (4) While B is merged into A, the followers of B get the status changes of A; a person who follows both gets each change once, in one line of the grouped email (D-020).
- **Why:** The brief says "sub 50 m"; a closed or merged sesizare is not something to vote for; chains would make an unmerge restore more than the operator sees.
- **Rejected:** Including exactly 50 m; matching closed sesizări; merging any pair by hand; merge chains; two lines for one change.
- **Evidence:** User approval of points 14, 21, 22 and 24 (2026-11-29); [brief.md](../../brief.md); D-005; D-015; DS-012.
- **Source:** interview · confidence high

## D-032 · The notification job runs every minute from a table of pending changes
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** Each status change, merge and unmerge (D-015) writes one row per Cetățean follower into a `notification_events` table in the same transaction as the change. A job inside the server runs every minute and sends one email (DS-014) to each person whose oldest unsent row is at least 5 minutes old, with every unsent row of that person (D-020); the rows are then marked sent. No Redis or external queue. A follower whose notification emails are off (D-019) or whose account is Operator or Admin (D-022) gets no row. Account emails (D-026) do not go through the job.
- **Why:** D-020 sends 5 minutes after the first change, which a job on a fixed 5-minute clock cannot do (up to 10 minutes late); writing the rows in the change's transaction loses no change if the server stops.
- **Rejected:** A job on a fixed 5-minute clock; a queue that needs Redis.
- **Evidence:** User approval of point 20 (2026-11-29); D-015; D-020.
- **Source:** interview · confidence high

## D-037 · The termen shown counts today
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Rule:** Extends D-024 for the text a person sees. "Mai sunt N zile lucrătoare" (N = 1: "Mai este 1 zi lucrătoare") counts the working days from today to the termen, today included when it is a working day, so the due day shows 1. From the day after the termen, "Termen depășit cu N zile lucrătoare" with N = the working days after the termen up to today, at least 1 (a weekend right after the termen counts as 1). Today is the calendar day in `Europe/Bucharest` (D-024 (4)). Rezolvată, respinsă and fuzionată sesizări show no termen. Operators and Admins see the same numbers as "SLA" (CONTEXT.md). One function in `shared/` (D-031) computes it.
- **Why:** D-024 counts the days after a day, which gives 0 on the due day and 0 on a weekend right after it; neither reads well to a neighbour.
- **Rejected:** A separate text "azi e ultima zi"; showing the raw 0.
- **Evidence:** Q-049 answer and user approval of D-037 (2026-11-30); D-024; `docs/design/mocks/shared.js` (`slaBadge`).
- **Source:** interview · confidence high
