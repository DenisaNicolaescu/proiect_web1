# Open questions · DS-002 sesizare detail: comments, votes, actions

> Index and rules: [OPEN-QUESTIONS.md](../OPEN-QUESTIONS.md).

## Q-004 · Should citizen comments support image attachments or remain text-only?
- **Status:** answered
- **Blocks:** comment data model & UI
- **Who answers:** project owner / UI design
- **Proposed answer:** Text-only to prevent unmoderated media spam and storage abuse; citizen photos are uploaded at report creation, while resolution evidence photos are uploaded exclusively by operators.
- **Answer:** Comments are text only (the owner's DS-002 brief: "comentarii doar text").
- **Date:** 2026-11-26
- **Confirmed:** 2026-11-30

## Q-016 · Can a vote be withdrawn, and can the author vote on their own sesizare?
- **Status:** answered
- **Blocks:** the vote button on DS-002 after "Ai votat", the vote model on the server
- **Who answers:** project owner
- **Context:** The brief and D-006 say one vote per user ("Mă afectează și pe mine"); nothing says whether a vote can be taken back, or whether the author counts as affected. The DS-002 mock draws "Ai votat" with no way to withdraw, and lets every confirmed account vote.
- **Proposed answer:** A vote can be withdrawn ("Ai votat" → "Retrage votul"); the D-006 rate limit (30 votes in 10 minutes) also counts withdrawals. Reporting a sesizare counts as its author's vote, so the author has no vote button on their own sesizare and the count includes them; after a merge, COUNT(DISTINCT user_id) (D-005) still counts the author once.
- **Answer:** The proposed answer, accepted by the owner: a vote can be withdrawn ("Retrage votul"), and withdrawals count toward the D-006 vote rate limit. Reporting counts as the author's vote: the author has no vote button on their own sesizare and is included in the count.
- **Date:** 2026-11-26
- **Confirmed:** 2026-11-30
- **Note (2026-11-26):** Applies to a Cetățean author only: Operators and Admins do not vote, and their reports do not count as a vote (D-012).
- **Note (2026-11-29):** Changed by D-022: Operators and Admins no longer report at all, so a Cetățean is the only possible author.

## Q-017 · Which actions stay on a rezolvată, respinsă or fuzionată sesizare?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the actions panel and comments of DS-002 for closed and merged sesizări
- **Who answers:** project owner
- **Context:** D-005 moves votes, comments and followers of a merged sesizare to the primary one; nothing says whether people can still vote, comment or follow a rezolvată or respinsă one.
- **Proposed answer:** Rezolvată and respinsă keep vote, comment and follow (a neighbour can say the problem is back). A fuzionată sesizare has no actions of its own and sends people to the primary one, as D-005 aggregates them there. Drawn this way in `docs/design/mocks/DS-002.html`.
- **Answer:** The proposed answer, accepted by the owner: rezolvată and respinsă keep vote, comment and follow; a fuzionată sesizare has no actions of its own and sends people to the primary one.
- **Date:** 2026-11-26

## Q-051 · Which sections does DS-002 show before comments and the status history exist?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** DS-002 in Bucata 6
- **Who answers:** project owner
- **Context:** Comments come with Bucata 10, the status history with Bucata 11; every seed sesizare is nouă and has no comments. Asked in the Bucata 6 plan (A2).
- **Answer:** The timeline shows only "Sesizare trimisă" (from the report time); the comments section is left out until Bucata 10 (owner, 2026-11-30).
- **Date:** 2026-11-30

## Q-052 · What does DS-002 show for an id with no sesizare?
- **Status:** answered
- **Blocks:** DS-002 for /issues/6, /issues/999, /issues/abc
- **Who answers:** project owner
- **Context:** The approved DS-002 mock has loading and error states, but none for a sesizare that does not exist. Asked in the Bucata 6 plan (A4).
- **Answer:** A "Negăsită" state is drawn in `docs/design/mocks/DS-002.html` first, confirmed, then built: h1 "Sesizarea #N", "Nu am găsit sesizarea #N", "Înapoi la hartă". The view sets the title "Sesizare negăsită" and `<meta name="robots" content="noindex">`; the real HTTP 404 comes when the server serves the client (Bucata 17) (owner, 2026-11-30).
- **Date:** 2026-11-30

## Q-063 · How are the author's comments shown on an anonymous sesizare?
- **Status:** answered
- **Blocks:** the comment author on DS-002, `GET /api/sesizari/:id`
- **Who answers:** project owner
- **Context:** Q-018: nobody sees the real author of an anonymous sesizare in the app; a comment under the author's name would show it. Asked in the Bucata 10 plan (A1).
- **Answer:** On an anonymous sesizare, the comments of its author show "Cetățean anonim"; every other commenter shows their name (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-064 · How are Operators and Admins named in comments?
- **Status:** answered
- **Blocks:** the comment author on DS-002, the `comments` table
- **Who answers:** project owner
- **Context:** The DS-002 mock writes "Operator", without a name; a later change of role could rename old comments. Asked in the Bucata 10 plan (A2).
- **Answer:** Both appear as "Operator". The label is stored when the comment is written, so the comments a Cetățean wrote before a promotion keep their name, and the other way round (owner, 2026-12-01). A Cetățean cannot take the label as their name, and the API marks a staff comment with `byOperator` (D-043).
- **Date:** 2026-12-01

## Q-065 · What does DS-002 show for a refusal or a failure the mock has no text for?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the comment form and the actions panel of DS-002 (Bucata 10b)
- **Who answers:** project owner
- **Context:** The mock draws the empty comment and the vote limit only. Asked in the Bucata 10 plan (A3).
- **Answer:** Drawn in `docs/design/mocks/DS-002.html` first and confirmed, then built: under the comment field „Comentariul are peste 1.000 de caractere.” and „Poți trimite cel mult 10 comentarii în 10 minute. Încearcă din nou peste câteva minute.”; a network or server failure, in the panel concerned: „Nu am putut salva. Verifică-ți conexiunea la internet și încearcă din nou.”, and the vote or follow stays as it was (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-066 · How are comments listed, and what does a repeated vote or a comment form need?
- **Status:** answered
- **Blocks:** `GET /api/sesizari/:id`, the vote limit, the comment form
- **Who answers:** project owner
- **Context:** Assumptions 1–3 of the Bucata 10 plan.
- **Answer:** (1) Every comment, oldest first, without pagination; its day shown as in the mock ("16 nov 2026"), in `<time>`. (2) A vote that changes nothing (voting again, withdrawing again) answers 200 and does not count toward the 30 votes of D-006. (3) The comment form has the `website` honeypot of D-006, like the report form (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-068 · Are links in comments clickable, and with which rel?
- **Status:** answered
- **Blocks:** the comment list of DS-002 (Bucata 10b)
- **Who answers:** project owner
- **Context:** Raised by the SEO review of PR #11 (2026-12-01). Comments are plain text in the JSON of `GET /api/sesizari/:id` (Q-066); nothing renders them yet. If the client turns a URL in a comment into a link, search engines read it as a link the site vouches for unless it carries `rel="ugc"`.
- **Answer:** A URL in a comment stays plain text, as in the DS-002 mock. If links are wanted, they get `rel="ugc nofollow noopener"` and open only `http:`/`https:` addresses (owner, 2026-12-01).
- **Date:** 2026-12-01

## Q-069 · What does DS-002 show when the server refuses a vote, follow or comment for a reason the mock has no text for?
- **Status:** answered
- **Confirmed:** 2026-12-01
- **Blocks:** the actions panel and the comment form of DS-002 (Bucata 10b)
- **Who answers:** project owner
- **Context:** Besides the texts of Q-065, the server can refuse with `merged` (the sesizare was merged while the page was open), `not_signed_in` (the session expired), `not_confirmed`, `not_citizen` or `own_sesizare` (the role or the account changed in another tab). The mock draws none of these. Asked after the Q-065 mock states (2026-12-01).
- **Answer:** The panel concerned shows „Nu am putut salva. Verifică-ți conexiunea la internet și încearcă din nou.” (Q-065), and the detail of the sesizare is loaded again, so the page shows its current state (owner, 2026-12-01).
- **Date:** 2026-12-01
