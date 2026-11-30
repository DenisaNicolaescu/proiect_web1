# Decisions — proiect_web1

<!-- graffino-agentic:begin v1 -->
> Constraints the code must obey. Status: `approved` (obey) · `proposed` (do not
> build on it) · `superseded-by <ID>` (kept to explain old code).
> Adding or changing an entry needs the user's OK (AGENTS.md → The gate).
<!-- graffino-agentic:end -->

## Index
### [Accounts and roles](decisions/accounts-and-roles.md)
- D-006 · Mandatory authentication with public anonymity and anti-spam rate limiting
- D-017 · Email confirmation is mandatory, and an unconfirmed account can change its address
- D-018 · The email of a confirmed account does not change, and accounts are not deleted in this project
- D-022 · Account roles are hierarchical; only a Cetățean reports, votes and follows
- D-026 · Account emails are plain text, without a mock
- D-029 · Changing or resetting the password signs the account out on its other devices
- D-035 · Passwords are hashed with scrypt, and an email is unique whatever its case
- D-041 · The common-password list, the session lifetime, the honeypot and the limits on registration and reset
- D-043 · A staff comment is marked by a flag, and no account takes the name "Operator" or "Cetățean anonim"

### [Data and seed](decisions/data-and-seed.md)
- D-009 · Neighbourhood area is the owner-drawn polygon, without buffer
- D-010 · The .heic originals stay out of the public repo
- D-011 · The seed uses the same image pipeline as an upload
- D-025 · The CSV and GeoJSON export holds every sesizare, without its author
- D-027 · The seed: 22 sesizări nouă by the owner's Cetățean account, and the first Admin from a command
- D-036 · The seed keeps the Field.md numbers, and how it reads Field.md
- D-040 · The formats inside the export

### [Reporting](decisions/reporting.md)
- D-014 · The street is a text field with suggestions, checked against the area's streets
- D-028 · Length limits of the text fields and the photo accepted
- D-042 · How an upload and a report are checked

### [Stack and tooling](decisions/stack-and-tooling.md)
- D-001 · Primary git branch is main
- D-002 · Full-stack technology stack (Node.js, React, PostgreSQL/PostGIS)
- D-023 · Server tests run on a real PostGIS, with a measured 50 m query at 10,000 sesizări
- D-031 · The concrete stack: Fastify, npm workspaces, SQL migrations, Vitest, CSS variables, sessions in Postgres
- D-033 · A photo is uploaded first, then the sesizare refers to it
- D-034 · The photos are stored in PostgreSQL
- D-038 · The public API is read-only under /api, and photos are served only through their sesizare
- D-039 · A server error reaches the visitor only as a generic 500; the server logs errors only

### [Statistics and security](decisions/statistics-and-security.md)
- D-016 · Public statistics definitions and account security values

### [Triage and workflow](decisions/triage-and-workflow.md)
- D-004 · 14 Primăria categories and Romanian statutory working-day SLA engine
- D-005 · Spatial duplicate detection and reversible merge architecture
- D-015 · Status workflow steps, reopening, and emails at a merge
- D-019 · The unsubscribe link opens a page with one button, without signing in
- D-020 · The notification email goes out 5 minutes after the first change
- D-021 · Admin rules for categories, SLAs and roles
- D-024 · How working days are counted
- D-030 · Which sesizări are duplicates, which pairs merge, and the followers of a merged pair
- D-032 · The notification job runs every minute from a table of pending changes
- D-037 · The termen shown counts today

