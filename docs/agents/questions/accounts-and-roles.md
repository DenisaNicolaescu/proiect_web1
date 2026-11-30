# Open questions · Accounts, roles and anonymity

> Index and rules: [OPEN-QUESTIONS.md](../OPEN-QUESTIONS.md).

## Q-008 · Is email confirmation required at registration?
- **Status:** answered
- **Blocks:** registration flow (DS-007), account model
- **Who answers:** project owner
- **Answer:** Yes. Email confirmation is mandatory at registration (anti-spam, one vote per person). It is a state of DS-007, not a separate screen.
- **Date:** 2026-11-25
- **Recorded as:** D-007

## Q-009 · Can an Admin do everything an Operator does, or are the roles separate?
- **Status:** answered
- **Blocks:** role checks on the server, which screens each role sees (DS-004, DS-011, DS-012)
- **Who answers:** project owner
- **Answer:** Roles are hierarchical: an Admin can do everything an Operator does.
- **Date:** 2026-11-25
- **Recorded as:** D-008

## Q-018 · How is an anonymous author shown, and who sees the real one?
- **Status:** answered
- **Blocks:** the author line of DS-002, exports, the operator view
- **Who answers:** project owner
- **Context:** CONTEXT.md ("Raportare opțional anonimă") and D-006 render an anonymous author as "Cetățean anonim"; the DS-002 brief asks for "Raportată anonim". D-006 keeps the real author in the database but does not say whether an Operator or Admin sees it in the app.
- **Proposed answer:** On the detail, the author line reads "Raportată anonim"; "Cetățean anonim" stays the name in lists and exports. Nobody sees the real author in the app; it is kept only in the database for accountability. Not confirmed; DS-002 shows "Raportată anonim" to every role.
- **Answer:** The proposed answer, accepted by the owner: on the detail the author line reads "Raportată anonim"; lists and exports show "Cetățean anonim". Nobody sees the real author in the app; it is kept only in the database.
- **Date:** 2026-11-26
- **Confirmed:** 2026-11-30

## Q-027 · What are the password rule, the sign-in attempt limit and the link lifetimes?
- **Status:** answered
- **Confirmed:** 2026-11-30
- **Blocks:** DS-007, DS-008, the authentication endpoints
- **Who answers:** project owner
- **Context:** DS-007 needs the "parolă prea slabă" and "prea multe încercări" errors and DS-007 / DS-008 the expired-link states. D-006 limits reports, votes and comments, not sign-in; D-007 does not say how long a confirmation link is valid.
- **Answer:** Password: at least 8 characters and not one of the very common passwords ("12345678"); no uppercase or symbol rules (NIST guideline). After 5 wrong attempts in 10 minutes, per email or IP: "încearcă din nou peste 10 minute". The confirmation link is valid 24 hours, the reset link 1 hour; a new link cancels the old one. Resending an email: once a minute.
- **Date:** 2026-11-27
- **Recorded as:** D-016
- **Note (2026-11-27):** Drawn in `docs/design/mocks/DS-007.html` and `DS-008.html`.

## Q-028 · How long does the "Bine ai revenit" message stay after signing in?
- **Status:** answered
- **Confirmed:** 2026-11-30
- **Blocks:** the message after signing in (DS-007), and any other message that closes by itself
- **Who answers:** project owner
- **Context:** The owner asked (2026-11-27) that after signing in the person goes straight back where they were, with a short "Bine ai revenit, [prenume]!" that disappears by itself. DESIGN.md has no duration token.
- **Proposed answer:** It stays 5 seconds, the countdown pauses while the pointer is over it or it has focus, and × closes it at once; it is announced to screen readers (`role="status"`) and never carries the only way to do something. A duration token would be a DESIGN.md PROPOSAL.
- **Answer:** 5 seconds, paused while the pointer is over it or it has focus, plus × to close it at once. The duration is a DESIGN.md token, `--duration-message` (5 s).
- **Date:** 2026-11-27


## Q-029 · Can a confirmed account change its email address on DS-010?
- **Status:** answered
- **Blocks:** the Email section of DS-010
- **Who answers:** project owner
- **Context:** D-017 lets an unconfirmed account change its address from DS-007 and says that, once confirmed, the address does not change from DS-007. Nothing says whether the profile (DS-010) can change it.
- **Answer:** No. On DS-010 the address of a confirmed account is shown as text, with "Confirmată" and the note that it can no longer change (one address, one account). An unconfirmed account keeps "Schimbă adresa", which opens DS-007 (D-017).
- **Date:** 2026-11-29
- **Recorded as:** D-018
- **Note (2026-11-29):** Drawn in `docs/design/mocks/DS-010.html`.

## Q-030 · Can an account be deleted?
- **Status:** open
- **Blocks:** an account deletion action on DS-010, the server's handling of the sesizări, votes, comments and follows of a deleted account
- **Who answers:** project owner
- **Context:** No decision covers it; D-006 keeps the real author of a sesizare in the database. The brief does not ask for it.
- **Proposed answer:** _none yet_. The owner's answer (2026-11-29): not in this project for now; the question stays open for later. DS-010 has no "Șterge contul".
- **Note (2026-11-29):** Tied to the right to erasure in the GDPR (art. 17). The option for later is deletion with anonymisation: the account is removed, its sesizări and comments stay as "Cetățean anonim", its votes are kept and its address is freed (owner, 2026-11-29). Recorded by D-018.

## Q-035 · Does a wrong current password on DS-010 count toward the sign-in attempt limit?
- **Status:** answered
- **Blocks:** the password change on DS-010, the server's attempt limit (D-016)
- **Who answers:** project owner
- **Context:** D-016 stops sign-in for 10 minutes after 5 wrong attempts in 10 minutes. Changing the password on DS-010 asks for the current one; nothing says whether wrong answers there count, or have their own limit.
- **Answer:** Yes. A wrong current password on DS-010 counts toward the same limit as sign-in: 5 wrong attempts in 10 minutes → wait 10 minutes (D-016).
- **Date:** 2026-11-29
- **Recorded as:** D-016
- **Note (2026-11-29):** Drawn in `docs/design/mocks/DS-010.html` (state „Prea multe încercări”).

## Q-036 · Where does "Ieși din cont" lead, and does it ask for confirmation?
- **Status:** answered
- **Confirmed:** 2026-11-30
- **Blocks:** "Ieși din cont" on DS-010 and in the header's account menu, the end of the session on the server
- **Who answers:** project owner
- **Context:** The owner asked (2026-11-29) for "Ieși din cont" on DS-010 and in the header's account menu (desktop and phone), for every signed-in role. Nothing says where the person lands.
- **Proposed answer:** It ends the session at once, without a confirmation (nothing is lost and signing in again is easy), and opens the map (DS-001) as vizitator.
- **Answer:** It opens the map (DS-001) as vizitator, with the short message "Ai ieșit din cont.", which closes by itself after 5 seconds like "Bine ai revenit" (`--duration-message`, Q-028); no confirmation.
- **Date:** 2026-11-29
- **Note (2026-11-29):** Drawn in `docs/design/mocks/DS-001.html` (`signOutToast()` in `shared.js`), linked from the header menu and `DS-010.html`.

## Q-039 · Can an Admin change their own role?
- **Status:** answered
- **Blocks:** the role change on DS-013, the server's role check
- **Who answers:** project owner
- **Context:** The owner asked (2026-11-29) that the last Admin cannot be demoted, and asked whether an Admin can change their own role.
- **Answer:** No. Only another Admin changes an Admin's role. DS-013 shows "Nu îți poți schimba propriul rol" on the Admin's own row.
- **Date:** 2026-11-29
- **Recorded as:** D-021

## Q-040 · Can an Admin block an account (e.g. spam)?
- **Status:** open
- **Blocks:** a block action on DS-013, the sign-in of a blocked account
- **Who answers:** project owner
- **Context:** The brief does not ask for it; D-006 limits spam with rate limits and a honeypot.
- **Proposed answer:** _none yet_. The owner's answer (2026-11-29): not in this project; the question stays for later. DS-013 has no "Blochează".

## Q-041 · Can an unconfirmed account be made Operator or Admin?
- **Status:** answered
- **Blocks:** the role change on DS-013
- **Who answers:** project owner
- **Context:** D-017: an unconfirmed account cannot report, vote, comment or follow.
- **Answer:** No. Only a confirmed account changes role; on an unconfirmed one "Schimbă rolul" is disabled with "Contul trebuie să-și confirme întâi emailul."
- **Date:** 2026-11-29
- **Recorded as:** D-021

## Q-042 · In what order is the user list of DS-013, and what does it show by default?
- **Status:** answered
- **Blocks:** the list on DS-013
- **Who answers:** project owner
- **Answer:** Every account, newest registration first (as Q-032 on DS-009), with a role filter: Toate, Cetățeni, Operatori, Admini.
- **Date:** 2026-11-29
- **Recorded as:** D-021

## Q-043 · Does changing or resetting the password sign the account out on its other devices?
- **Status:** answered
- **Blocks:** the "Succes: parolă schimbată" state of DS-010 and the success state of DS-008, the server's sessions
- **Who answers:** project owner
- **Context:** The owner asked (2026-11-29) to add "Te-am deconectat de pe celelalte dispozitive." to DS-010, "as in DS-008"; DS-008 does not have it, and no decision says that a password change ends the other sessions. DS-010 and DS-008 are unchanged until this is answered.
- **Answer:** Yes. A password change (DS-010) ends the other sessions and keeps the current one; a reset (DS-008) ends all of them. Both success states say "Te-am deconectat de pe celelalte dispozitive."
- **Date:** 2026-11-29
- **Recorded as:** D-029

## Q-048 · Which list of very common passwords does the password rule use?
- **Status:** answered
- **Blocks:** the "not one of the very common passwords" part of D-016 at registration, reset and password change (Bucata 8), and in `npm run admin:create` and the seed account; not the 8-character minimum
- **Who answers:** project owner, before Bucata 8
- **Context:** D-016 asks that a password is not one of the very common passwords, and Q-027 gives "12345678" as an example, but no list is chosen (its source, its size, whether it is shared by client and server). Bucata 5 checks only the 8-character minimum (answer A5 of the Bucata 5 plan, 2026-11-30).
- **Answer:** The entries of at least 8 characters of SecLists `10k-most-common` (MIT), compared without case, in a text file that only the server checks; the client checks the 8-character minimum (answer A1 of the Bucata 8 plan).
- **Date:** 2026-11-30
- **Recorded as:** D-041

## Q-056 · How often can an unconfirmed account change its address?
- **Status:** answered
- **Confirmed:** 2026-11-30
- **Blocks:** a limit on `POST /api/auth/email` (DS-007 "Schimbă adresa")
- **Who answers:** project owner
- **Context:** Bucata 8. Each change sends a confirmation email to the new address (D-017). D-016 limits a resend to once every 60 seconds, and D-041 (4) limits registrations and reset requests per IP, but no rule limits the address change, so a signed-in, unconfirmed account can send one email per request to any address. Applying the 60-second resend would block someone who fixes a typo right after registering, and the mock has no state for it.
- **Answer:** The limits of registration: at least 60 seconds between the links of the account and at most 5 changes in one hour per IP (owner, 2026-11-30).
- **Date:** 2026-11-30
- **Recorded as:** D-041

## Q-057 · What does a confirmation or reset link show when the page is reloaded after it worked?
- **Status:** answered
- **Confirmed:** 2026-11-30
- **Blocks:** DS-007 "Emailul tău e confirmat" and DS-008 "Parola ta e schimbată" after Reload or Back
- **Who answers:** project owner
- **Context:** Review of PR #8. A link works once (D-016), but its token stayed in the address after it was used, so Reload or Back sent it again and showed "Linkul a expirat" to someone who had just succeeded.
- **Answer:** After a confirmation or a reset that worked, the token is taken out of the address with `replaceState` (the rest of the address, such as `?din`, stays), so Reload does not show "expirat" (owner, 2026-11-30).
- **Date:** 2026-11-30

## Q-058 · Are the account pages indexed by search engines?
- **Status:** answered
- **Confirmed:** 2026-11-30
- **Blocks:** DS-007 and DS-008 (`/auth/*`), DS-003 (`/report`)
- **Who answers:** project owner
- **Context:** Review of PR #8. The sign-in links carry `?din=DS-002&id=N`, so every sesizare gave its own indexable sign-in address, and the reset page shows an account's address.
- **Answer:** Every page under `/auth/*` has `<meta name="robots" content="noindex">`, through `useTitle(title, true)` (owner, 2026-11-30).
- **Extended:** Review of PR #10: a crawler, which has no session, sees on `/report` only the sign-in prompt. `/report` (DS-003, every state) also has `noindex`, through `useTitle(title, true)` (owner, 2026-11-30).
- **Date:** 2026-11-30

## Q-059 · How do the "Arată" password button and the "Intră în cont" / "Creează cont" switch read for assistive technology and crawlers?
- **Status:** answered
- **Confirmed:** 2026-11-30
- **Blocks:** `AuthField` (DS-007, DS-008) and the switch at the top of DS-007
- **Who answers:** project owner
- **Context:** Review of PR #8. The password button kept `aria-label="Arată parola"` while its text said "Ascunde" (the DS-007 and DS-008 mocks do the same; DS-010 changes it). The switch was two buttons with tab roles, so `/auth/register` had no link anyone could open or find.
- **Answer:** The button's `aria-label` follows what it does: "Arată parola" or "Ascunde parola". "Intră în cont" and "Creează cont" are `<a href>` links to `/auth/login` and `/auth/register` (keeping `?din`), the current one marked `aria-current="page"`, with the look of the mock (owner, 2026-11-30).
- **Date:** 2026-11-30
