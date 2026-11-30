# Decisions · Accounts, roles and anonymity

> Index and rules: [DECISIONS.md](../DECISIONS.md).

## D-006 · Mandatory authentication with public anonymity and anti-spam rate limiting
- **Status:** approved
- **Date:** 2026-11-19
- **Confirmed:** 2026-11-30
- **Rule:** All mutating actions (reporting, voting, commenting, following) require an authenticated user account (user_id). Citizens can opt to submit a report anonymously ("Raportează anonim"), which conceals their identity from public views and exports (rendered as "Cetățean anonim") while retaining accountability in the database. Rate limits are strictly enforced: max 5 reports, 30 votes, 10 comments per 10 minutes per user/IP, with hidden honeypot fields on forms.
- **Why:** Protects neighbor privacy (Neighbor #2 V.D.), enforces "one vote per user", and prevents automated spam and vandalism without requiring intrusive CAPTCHAs.
- **Rejected:** Unauthenticated guest submissions, completely untracked anonymous database records, third-party CAPTCHA challenges.
- **Evidence:** User approval of D-006 proposal; [Interview.md](file:///home/deny/proiect_web1/Interview.md#L15-L18); [brief.md](file:///home/deny/proiect_web1/docs/brief.md#L12-L24).
- **Source:** interview · confidence high

## D-012 · Account roles are hierarchical, and only a Cetățean votes and follows
- **Status:** superseded-by D-022
- **Date:** 2026-11-26
- **Rule:** Account roles go Cetățean < Operator < Admin, and each role can do everything the role below it can, with one exception: Operators and Admins do not vote ("Mă afectează și pe mine") and do not follow sesizări; they track sesizări from the triage queue (DS-004). An Operator reports and comments like a Cetățean, and also changes status, merges and unmerges sesizări. An Admin can do everything an Operator does, plus manage categories, SLAs, users and roles. Where a Cetățean sees the vote button, an Operator or Admin sees only the number of people affected, and no "Urmărește"; the server refuses a vote or a follow from an Operator or Admin. A sesizare reported by an Operator or Admin does not count as its author's vote (Q-016 applies to a Cetățean author only). Votes an account cast as a Cetățean do not count while the account is Operator or Admin; they are not deleted and count again if the role goes back to Cetățean (votes are counted as COUNT(DISTINCT user_id) over Cetățean accounts, D-005). In the same way, follows an account made as a Cetățean stay but send no email while the account is Operator or Admin, and work again if the role goes back to Cetățean. A sesizare an Operator or Admin reports is not followed automatically, with no exception for their own reports. On DS-009 the "Urmărite" tab is hidden for Operators and Admins. An Operator or Admin who lives in the neighbourhood votes and follows with a separate Cetățean account under another email address (D-007: one account per email). An account has exactly one role. The Vizitator (unauthenticated) is not an account role. Supersedes D-008.
- **Why:** Whoever triages must not affect a sesizare's priority by voting; the triage queue is where Operators and Admins track sesizări, so a follow and its emails would repeat it. One permission level per account stays simple to check on the server, and an Admin can still triage when no Operator is available.
- **Rejected:** Operators and Admins voting or following like a Cetățean (D-008); deleting the votes or follows of an account promoted to Operator or Admin; Operators following only the sesizări they reported; separate, non-overlapping roles.
- **Evidence:** User approval of the D-012 proposal and of points 1–4 (2026-11-26); user approval of the follow amendment and its points 1–3 (2026-11-26); Q-009; Q-016.
- **Source:** interview · confidence high

## D-017 · Email confirmation is mandatory, and an unconfirmed account can change its address
- **Status:** approved
- **Date:** 2026-11-27
- **Confirmed:** 2026-11-27
- **Rule:** A new account must confirm its email address through the link sent at registration. Until it is confirmed, the account can sign in but cannot report, vote, comment or follow. One email address can hold only one account. Confirmation is a state of DS-007 ("Verifică-ți emailul", resend link, expired link), not a separate screen. While an account is not confirmed, its owner can change the email address from DS-007 ("Schimbă adresa"): a new confirmation link goes to the new address, the old link stops working, and the old address is freed for another account. The new address must not belong to another account. Once the account is confirmed, the address does not change from DS-007. Extends D-006. Supersedes D-007.
- **Why:** Anti-spam and "one vote per person" (D-007); a typo in the address should not force a second account, and a freed address keeps "one address, one account" true.
- **Rejected:** Registration without email confirmation; a separate confirmation screen; "creează contul din nou cu adresa bună" to fix a wrong address.
- **Evidence:** User approval of the D-007 change as D-017 (2026-11-27); D-007; Q-008.
- **Source:** interview · confidence high

## D-018 · The email of a confirmed account does not change, and accounts are not deleted in this project
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** Once an account is confirmed, its email address does not change from any screen: DS-010 shows it as text, with "Confirmată" and the note that it can no longer change. An unconfirmed account keeps "Schimbă adresa", which opens DS-007 (D-017). There is no account deletion in this project; DS-010 has no "Șterge contul" (Q-030 stays open). Extends D-017.
- **Why:** "One address, one account" (D-017) stays true without a new confirmation flow for a second address; deletion needs rules for sesizări, votes and comments that the brief does not ask for.
- **Rejected:** Changing the address of a confirmed account with a new confirmation link; changing it without confirmation; deletion with anonymisation or on request, for now.
- **Evidence:** Q-029 and Q-030 answers (2026-11-29); user approval of the D-018 proposal (2026-11-29); `docs/design/mocks/DS-010.html`.
- **Source:** interview · confidence high

## D-022 · Account roles are hierarchical; only a Cetățean reports, votes and follows
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** Account roles go Cetățean < Operator < Admin; an account has exactly one role, and the Vizitator (unauthenticated) is not an account role. An Operator triages (changes status, merges and unmerges sesizări) and comments; an Admin does everything an Operator does, plus manage categories, SLAs, users and roles. Operators and Admins do not report sesizări, do not vote ("Mă afectează și pe mine") and do not follow: work accounts only triage and administer, and they track sesizări from the triage queue (DS-004). To report, vote or follow, an Operator or Admin uses a separate Cetățean account under another email address (D-017: one account per email). The server refuses a report, a vote or a follow from an Operator or Admin. For these roles: (1) the header (desktop and the phone menu) has neither "Raportează o problemă" nor "Sesizările mele"; (2) DS-003 shows "Ca să raportezi, folosește contul tău de cetățean." with a link to the map (DS-001), instead of the form; (3) no other screen links to DS-003 for them (DS-001: the report button of the phone map and of the empty list; DS-005: the empty state); (4) DS-009, opened by URL, shows "Ca să-ți vezi sesizările, folosește contul tău de cetățean." with a link to the map; (5) DS-002 shows them the number of people affected, without vote or "Urmărește". The sesizări an account reported before it was promoted stay public and unchanged. Votes an account cast as a Cetățean do not count while the account is Operator or Admin; they are not deleted and count again if the role goes back to Cetățean (votes are COUNT(DISTINCT user_id) over Cetățean accounts, D-005). In the same way, follows made as a Cetățean stay but send no email while the account is Operator or Admin, and work again if the role goes back. Supersedes D-012.
- **Why:** Work accounts are kept apart from the neighbour's account (owner, 2026-11-29): whoever triages does not report, vote or follow from the account that triages, so the queue and the priorities stay neutral, and one rule covers reporting, voting and following.
- **Rejected:** Only the Admin not reporting while the Operator still reports (variant A, 2026-11-29); Operators and Admins reporting like a Cetățean (D-012); deleting the votes or follows of a promoted account.
- **Evidence:** User approval of the D-022 proposal, variant B, and of its points 3 and 4 including DS-005 (2026-11-29); D-012; `docs/design/mocks/shared.js` (`appbar`, `citizenOnlyView`), `DS-003.html`, `DS-009.html`.
- **Source:** interview · confidence high

## D-026 · Account emails are plain text, without a mock
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** The confirmation email (D-017) and the password reset email (D-016) are short plain-text emails in the friendly „tu” tone, with the link and its lifetime (24 hours, 1 hour). They have no DS- ID and no mock, and they are sent at once, not by the notification job (D-032).
- **Why:** They carry one link each; a designed email adds nothing the brief asks for.
- **Rejected:** A DS-015 mock for the account emails.
- **Evidence:** User answer to point 5 (2026-11-29); D-016; D-017.
- **Source:** interview · confidence high

## D-029 · Changing or resetting the password signs the account out on its other devices
- **Status:** approved
- **Date:** 2026-11-29
- **Confirmed:** 2026-11-29
- **Rule:** A password change on DS-010 ends every other session of the account and keeps the current one; a password reset on DS-008 ends every session. The success states of both screens say "Te-am deconectat de pe celelalte dispozitive." Extends D-016.
- **Why:** Someone who changes a password because it leaked expects the other devices to lose access.
- **Rejected:** Keeping the other sessions.
- **Evidence:** Q-043 answer (2026-11-29); D-016; `docs/design/mocks/DS-008.html`, `DS-010.html`.
- **Source:** interview · confidence high

## D-035 · Passwords are hashed with scrypt, and an email is unique whatever its case
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Rule:** A password is stored only as its scrypt hash from `node:crypto`, with a random 16-byte salt per password, compared with `timingSafeEqual` (`server/src/accounts/password.ts`); no extra dependency. An email address is stored in lower case and is unique in that form (D-017: one address, one account).
- **Why:** scrypt is built into Node.js and is a memory-hard password hash; lower case keeps "Ana@x.ro" and "ana@x.ro" from making two accounts.
- **Rejected:** An argon2 or bcrypt package; emails compared with their case.
- **Evidence:** Answer A5 of the Bucata 5 plan and the confirmed assumptions (2026-11-30); D-016; D-017.
- **Source:** interview · confidence high

## D-041 · The common-password list, the session lifetime, the honeypot and the limits on registration and reset
- **Status:** approved
- **Date:** 2026-11-30
- **Confirmed:** 2026-11-30
- **Rule:** (1) A password is refused when it is one of the entries of at least 8 characters of SecLists `10k-most-common` (MIT), compared without case; the list is a text file on the server (`server/src/accounts/common-passwords.txt`), which alone checks it; the client checks only the 8-character minimum (D-016). Registration, reset, `npm run admin:create` and the seed use the same rule. (2) A session lasts 30 days from sign-in, not extended by use; signing out deletes it; sessions and email-link tokens are stored only as SHA-256 hashes. (3) A filled honeypot field (D-006) gets a 400 with the generic error: no account, no email, nothing logged. (4) `POST /api/auth/register` and `POST /api/auth/reset/request` are limited per IP to 5 in one hour, kept in server memory like the sign-in limit (D-031 (7)), on top of the 60-second resend of D-016. (5) Sign-in with an email that has no account still runs scrypt on a dummy hash, so the answer time does not tell whether the address has an account. (6) The address change of an unconfirmed account (`POST /api/auth/email`, D-017) has the limits of registration: at least 60 seconds since the last confirmation link of the account, and at most 5 changes in one hour per IP, in server memory; a refused change leaves the address and the old link as they were. (7) `POST /api/auth/reset` checks the link before scrypt hashes the new password, and wrong links are limited per IP like sign-in (D-016): after 5 unknown, used or expired links in 10 minutes from one IP, the reset waits 10 minutes for that IP, even with a good link; a weak password does not count. Extends D-006, D-016, D-031.
- **Why:** The owner's answers to the Bucata 8 plan: a public list instead of an external call; a simple fixed session; without (4) the form could send mass email to strangers' addresses and use up the SMTP quota of the deploy (Q-044); (5) keeps the single error message of DS-007 from leaking through timing; (7) the review of PR #8 found that any well-formed token made the server run scrypt, without a limit.
- **Rejected:** An address change without a limit (Q-056); a hand-written list; the HIBP API; sending the list to the browser; a session extended on every use, or one that ends when the browser closes; a fake success for the honeypot; no limit on registration and reset requests.
- **Evidence:** User approval of the Bucata 8 plan, answers A1, A3, A4 and the two security additions (2026-11-30); Q-056 answer (2026-11-30); owner's choice for (7) after the review of PR #8 (2026-11-30); Q-048; D-016.
- **Source:** interview · confidence high

## D-043 · A staff comment is marked by a flag, and no account takes the name "Operator" or "Cetățean anonim"
- **Status:** approved
- **Date:** 2026-12-01
- **Confirmed:** 2026-12-01
- **Rule:** (a) A comment in the API (`Comment`, `shared/src/sesizare.ts`) carries `byOperator: boolean`, from `comments.by_operator` (stored when the comment is written, Q-064). It is the only sign that an Operator or Admin wrote it: the client picks the triage icon from it, never from the `author` string. (b) An account name is refused when, without case, diacritics (comma or cedilla) and whitespace, it is "Operator" or "Cetățean anonim": code `name`, message „Numele acesta e rezervat. Alege alt nume.”. The check is `nameReserved` in `shared/src/auth.ts`, used by `createAccount` (registration, `npm run admin:create`, the seed) and by the client before sending. Names that only contain these words ("Operatorul Ion") are allowed. Extends Q-063, Q-064, D-028.
- **Why:** The security review of PR #12 found that a Cetățean named "Operator" showed in comments exactly like staff, with the triage icon, and one named "Cetățean anonim" like the anonymous author of a sesizare.
- **Rejected:** Only (a) or only (b): (a) alone still shows the label "Operator" as text; (b) alone leaves the icon keyed on a display string.
- **Evidence:** Owner's approval of both variants after the review of PR #12 (2026-12-01).
- **Source:** interview · confidence high

