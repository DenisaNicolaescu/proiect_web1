# Open questions — proiect_web1

<!-- graffino-agentic:begin v1 -->
> Unknowns. Work that depends on an open question is out of scope until it is
> answered. Only the user answers; an agent never answers by guessing. An agent may
> write a `Proposed answer` the evidence supports; the question stays
> `investigating` until the user confirms it.
> Answered entries stay, with the answer and date, and usually become a D- or PATTERN-.
<!-- graffino-agentic:end -->

## Index
### [Accounts and roles](questions/accounts-and-roles.md)
- Q-008 · Is email confirmation required at registration? · _answered_
- Q-009 · Can an Admin do everything an Operator does, or are the roles separate? · _answered_
- Q-018 · How is an anonymous author shown, and who sees the real one? · _answered_
- Q-027 · What are the password rule, the sign-in attempt limit and the link lifetimes? · _answered_
- Q-028 · How long does the "Bine ai revenit" message stay after signing in? · _answered_
- Q-029 · Can a confirmed account change its email address on DS-010? · _answered_
- Q-030 · Can an account be deleted?
- Q-035 · Does a wrong current password on DS-010 count toward the sign-in attempt limit? · _answered_
- Q-036 · Where does "Ieși din cont" lead, and does it ask for confirmation? · _answered_
- Q-039 · Can an Admin change their own role? · _answered_
- Q-040 · Can an Admin block an account (e.g. spam)?
- Q-041 · Can an unconfirmed account be made Operator or Admin? · _answered_
- Q-042 · In what order is the user list of DS-013, and what does it show by default? · _answered_
- Q-043 · Does changing or resetting the password sign the account out on its other devices? · _answered_
- Q-048 · Which list of very common passwords does the password rule use? · _answered_
- Q-056 · How often can an unconfirmed account change its address? · _answered_
- Q-057 · What does a confirmation or reset link show when the page is reloaded after it worked? · _answered_
- Q-058 · Are the account pages indexed by search engines? · _answered_
- Q-059 · How do the "Arată" password button and the "Intră în cont" / "Creează cont" switch read for assistive technology and crawlers? · _answered_

### [Data and seed](questions/data-and-seed.md)
- Q-002 · How should seed data from Field.md and docs/field_photos be ingested? · _answered_
- Q-007 · Are the per-category SLA values validated by Primăria Sibiu or the neighbourhood association?
- Q-014 · The neighbourhood polygon leaves 4 field reports outside: change the polygon or D-003? · _answered_
- Q-019 · Sesizarea #20: the photo's GPS points to #11, 204 m away · _answered_
- Q-026 · How are the public statistics on DS-005 defined? · _answered_
- Q-047 · The original of sesizarea #23 is over the 10 MB photo limit: how does the seed take it? · _answered_
- Q-055 · What formats does the export use inside its columns? · _answered_
- Q-070 · What does `data_rezolvarii` hold for a sesizare resolved, reopened or resolved twice? · _answered_
- Q-078 · Are the choices of Bucata 16 (the public statistics of DS-005) right? · _investigating_

### [Map and list](questions/map-and-list.md)
- Q-010 · What does each role see differently on DS-001 (Map & List)? · _answered_
- Q-011 · Which intervals does the age filter ("vârstă") on DS-001 offer? · _answered_
- Q-012 · Which statuses does DS-001 show by default, and in what order is the list? · _answered_
- Q-013 · How does a map pin carry its status name, as DESIGN.md requires? · _answered_
- Q-015 · In what order is the list on DS-001? · _answered_
- Q-032 · In what order are the lists of DS-009 (Sesizările mele)? · _answered_
- Q-046 · In what order are the categories with the same SLA, and the subcategories? · _answered_
- Q-053 · What does DS-001 show when the area has no sesizare at all? · _answered_
- Q-054 · What does the app show at a path no view has?

### [Reporting](questions/reporting.md)
- Q-020 · Does a sesizare have a title, and who writes it? · _answered_
- Q-021 · Where does the street of a new sesizare come from? · _answered_
- Q-022 · What are the length limits of the text fields, and which photos does the upload accept? · _answered_
- Q-060 · What does DS-003 show for a title or a description shorter than D-028 allows? · _answered_
- Q-061 · What does DS-003 show when "Folosește locația mea" gets no location? · _answered_
- Q-062 · How does DS-003 show a refusal of the server that the mock has no text for? · _answered_

### [Sesizare detail](questions/sesizare-detail.md)
- Q-004 · Should citizen comments support image attachments or remain text-only? · _answered_
- Q-016 · Can a vote be withdrawn, and can the author vote on their own sesizare? · _answered_
- Q-017 · Which actions stay on a rezolvată, respinsă or fuzionată sesizare? · _answered_
- Q-051 · Which sections does DS-002 show before comments and the status history exist? · _answered_
- Q-052 · What does DS-002 show for an id with no sesizare? · _answered_
- Q-063 · How are the author's comments shown on an anonymous sesizare? · _answered_
- Q-064 · How are Operators and Admins named in comments? · _answered_
- Q-065 · What does DS-002 show for a refusal or a failure the mock has no text for? · _answered_
- Q-066 · How are comments listed, and what does a repeated vote or a comment form need? · _answered_
- Q-068 · Are links in comments clickable, and with which rel? · _answered_
- Q-069 · What does DS-002 show when the server refuses a vote, follow or comment for a reason the mock has no text for? · _answered_

### [Stack and tooling](questions/stack-and-tooling.md)
- Q-001 · What technology stack and web frameworks are required for this project? · _answered_
- Q-003 · What email transport should be used for status notifications in dev vs prod? · _answered_
- Q-005 · Which map tile provider should be used for Leaflet to ensure quota-free evaluation? · _answered_
- Q-006 · How do we take screenshots of the app for the design check? · _answered_
- Q-044 · Where does the app run live, and which free accounts does the owner need?
- Q-045 · How does the app choose between the light and the dark theme? · _answered_
- Q-050 · What does a link to a view that is not built yet do? · _answered_

### [Triage and workflow](questions/triage-and-workflow.md)
- Q-023 · Which status changes are allowed from each status? · _answered_
- Q-024 · Do followers get an email when a sesizare is merged or unmerged? · _answered_
- Q-025 · What does the triage queue show by default, and how are ties ordered? · _answered_
- Q-031 · What does the unsubscribe link of the notification email do? · _answered_
- Q-033 · How long is an unsubscribe link valid, and is it the same in every email? · _answered_
- Q-034 · What happens to the changes after the tenth in the same 5 minutes? · _answered_
- Q-037 · When an Admin changes a category's SLA, which sesizări take the new value? · _answered_
- Q-038 · What happens instead of deleting a category or subcategory that has sesizări? · _answered_
- Q-049 · What does the termen show on its last day, and on a weekend right after it? · _answered_
- Q-067 · How does a merge keep out a vote, comment or follow that arrives while it runs? · _answered_
- Q-071 · Does DS-004 or DS-002 show possible duplicates before merging exists? · _answered_
- Q-072 · What does DS-011 do when the status changed after the dialog opened? · _answered_
- Q-073 · Where does DS-011 live in the app, and how are the staff named in the timeline? · _answered_
- Q-074 · How does the search of DS-004 work? · _answered_
- Q-075 · Are the new states of DS-011 drawn in Bucata 11b right? · _investigating_
- Q-076 · Is the reopened sesizare on DS-002 drawn right? · _investigating_
- Q-077 · Are the choices of Bucata 12 (merge and unmerge of DS-012) right? · _investigating_
- Q-079 · Are the choices of Bucata 15 (the Admin screens DS-006 and DS-013) right? · _investigating_
- Q-080 · Are the choices of Bucata 13 (the notification job, DS-014 and the unsubscribe link) right? · _investigating_
- Q-081 · Are the choices of Bucata 14 (the profile and the unsubscribe page of DS-010) right? · _investigating_
- Q-082 · Are the choices of Bucata 17 (the server serves the client, /health, the proxy, compression, the limits) right? · _investigating_
- Q-083 · Are the choices of Bucata 14 (DS-009, Sesizările mele) right? · _investigating_
