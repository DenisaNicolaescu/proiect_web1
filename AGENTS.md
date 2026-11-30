# AGENTS.md — proiect_web1

<!-- graffino-agentic:begin v1 -->
## How we work here

**Before any work:** `git fetch --all --prune`, then `git pull --ff-only`. Stop on a
non-fast-forward or on uncommitted changes you did not make.

**Always load** (indexes; open the entry, or its topic file, before you rely on it):
`docs/agents/DECISIONS.md`, `docs/agents/PATTERNS.md`,
`docs/agents/CONTRACTS.md`, `docs/agents/OPEN-QUESTIONS.md`, `CONTEXT.md`.

**Load on demand:**

| When | Load |
|---|---|
| You rely on an entry | the entry, or its topic file under `docs/agents/<kind>/` |
| Structural work | `docs/agents/ARCHITECTURE.md` |
| Old code or a past decision needs explaining | `docs/agents/DECISIONS-SUPERSEDED.md`, `PATTERNS-SUPERSEDED.md` (never obeyed) |
| UI work | `docs/design/DESIGN.md`, `docs/design/registry.yaml` |
| Any feature, scope or requirement question | `docs/brief.md` (the project requirements) |
| You need what earlier sessions did or decided | `AI_LOG.md` (the work history) |
| Seed data, field reports or photos | `Field.md`, `docs/field_photos/` |
| User needs or the Primăria categories and SLAs | `Interview.md` |

**Flow:** a change to more than a few lines, or one with a design choice, starts with
`/plan`. The approved plan runs with `/build`. Small fixes go straight to build, with
tests first where tests exist.

### The gate
Ask yourself: **does this change something already approved?**
- **Do, then report:** add a `candidate` pattern; add or answer an open question
  (only with an answer the user gave); write a `Proposed answer` the evidence
  supports (the question stays `investigating` until the user confirms it); fix a
  typo, link or moved path; code that follows the approved entries.
- **Propose and wait:** change, supersede or delete an `approved` pattern or
  decision; promote `candidate → approved`; add a decision; code that contradicts an
  entry. Use this shape, then stop:

```text
PROPOSAL: <add-decision | change | supersede | promote | delete>
- Existing: <ID and what it says, or "none">
- Proposed: <the new rule>
- Why now: <what changed>
- Impact: <files that follow the old rule>
- If approved: <old ID> → superseded-by <new ID> (kept, not deleted)
```
Before you propose, check `docs/agents/REJECTED.md`: never re-propose a rejected item
without new evidence. A rejected proposal is added there with the reason.

### Hard rules
- Build only from `approved` entries. Unanswered means out of scope: record a Q-,
  never invent a value, a requirement or a behaviour.
- Add nothing nobody asked for. Note it as a suggestion instead.
- Build the smallest change that meets the approved criteria, reusing existing code.
  A new abstraction, dependency, configuration option, extension point or broad
  refactor needs a concrete reason today. Never at the cost of tests or error handling.
- Tests first where the repo has tests. Never change what an existing test asserts
  to make code pass; an assertion you think is wrong goes to the user.
- Never write a secret, token, password or personal data into a file, commit or log.
- Never push, tag, release, or deploy without the user's go for that action.
- When you cite past work, label the intent: **replicate** (only for an `approved`
  pattern) or **for awareness only**. History is not a template.
- The code wins over any document. When they disagree, say so and fix the document.
- Report honestly: a failed check is reported with its output; a skipped step is
  named with its reason.

### Ledger rules
- IDs are one sequence per kind in this repo: `D-`, `PATTERN-`, `C-`, `Q-`. Never renumber.
- A provided contract (C-) lives here only; consumers link to it. Changing one is a
  PROPOSAL, and the plan names the consumer files too.
- Superseded entries stay (`status: superseded-by <ID>`) so old code stays explainable.
  Their index lines live in `DECISIONS-SUPERSEDED.md` / `PATTERNS-SUPERSEDED.md`, not
  in the always-loaded indexes; the lint (`--fix`) moves them.
- After any ledger change: `python3 docs/agents/tools/ledger-lint.py --fix` (next free
  ID: `--next D`). It must pass.
- **Confirmed:** when the user confirms an entry in a plan, set `- **Confirmed:** <date>`
  on it. Any edit to an entry removes its Confirmed line.
- A new reusable practice becomes a `candidate` pattern in the same session.
- A settled constraint becomes a decision PROPOSAL in the same session.
<!-- graffino-agentic:end -->

## 1. What this repo is
University Web project (Anul 3), P08: a civic issue map with workflow for Cartierul Tineretului,
Sibiu. Citizens report issues with photo and location, vote and follow status; an operator
triages them against SLA deadlines. Requirements: `docs/brief.md`.

## 2. Stack and commands
Node.js + TypeScript server (Fastify), React + TypeScript (Vite) + Leaflet client,
PostgreSQL/PostGIS (D-002, D-031). npm workspaces: `shared/`, `server/`, `client/`.

```bash
# Once: install, the Chromium of the screenshots, and .env (fill in POSTGRES_PASSWORD and <parola>)
npm install
npx playwright install chromium   # on WSL/Linux also: sudo npx playwright install-deps chromium
cp .env.example .env
# PostGIS (dev "sesizari" + test "sesizari_test") and Mailpit (inbox: http://127.0.0.1:8025)
npm run db:up                      # npm run db:down to stop
# Schema: the SQL migrations of server/migrations, then the polygon and streets from docs/design/*.geojson (DATABASE_URL)
npm run db:migrate
# Seed (D-027, D-036): the 22 field sesizări on a database without sesizări (SEED_EMAIL, SEED_PASSWORD in .env; about
# 1 min with the .heic originals, which are local only); the first Admin (ADMIN_EMAIL in .env; asks the name and the password twice)
npm run db:seed
npm run admin:create
# Run: server on PORT, client on the Vite dev server (two terminals)
npm run dev:server
npm run dev:client
# Test: Vitest in every workspace and scripts/ (the server tests need npm run db:up, D-023)
npm test
# Typecheck and build
npm run typecheck
npm run build
# Screenshot (Q-006): the views of client/screens.config.ts, light and dark, telefon and desktop,
# to docs/design/screens/<DS-id>.<light|dark>.<telefon|desktop>.png; fails on a view without exactly one <h1>
npm run screens
# Measure (D-023): the 50 m query at 10,000 sesizări with and without the GIST index, and the weight of GET /api/sesizari,
# on sesizari_test in a rolled-back transaction, to docs/masuratori.md
npm run measure
# Lint the ledger (on Windows: py instead of python3)
python3 docs/agents/tools/ledger-lint.py
# Test the mocks' working-days function and the DS-005 figures (mock only, not the app)
node --test docs/design/mocks/tests/
```

## 3. Layout
- `shared/` — code for client and server (D-031); `server/` — Fastify server (SQL migrations in `server/migrations/`, run by `server/src/db/migrate.ts`); `client/` — React client
  (tokens in `client/src/styles/tokens.css`, a tested copy of the mocks' tokens; views to capture in `client/screens.config.ts`)
- `scripts/` — the screenshot script and its `<h1>` check; `docker-compose.yml`, `docker/initdb/` — PostGIS and Mailpit
- `docs/sustinere.md` — short answers for the project defence, with files and test commands
- `docs/brief.md` — project requirements; `docs/field_photos/` — 24 field photos (.heic originals local only, D-010)
- `Field.md` — 24 field reports; `Interview.md` — neighbour interviews and the Primăria reply
- `AI_LOG.md` — AI session log (academic transparency); `README.md` — project overview
- `docs/agents/` — Knowledge ledger (decisions, patterns, contracts, questions) and lint tooling
- `docs/design/` — Design guardrails, token registry, screens and mocks
- `.claude/` — Agent skills (/plan, /build) and agent role definitions
- `.agents/` — Antigravity agent configuration and skills

## 4. Rules for this repo
- Always run `python3 docs/agents/tools/ledger-lint.py` after editing ledger files.
- Keep components modular with clear separation of structure, style, and behavior.

## 5. Release
- Default branch: `main`. Local commits on feature/chore branches, merged to main with `--no-ff`.

## 6. Definition of done
- `npm test` and `npm run typecheck` pass (with `npm run db:up` for the server tests).
- UI changes: `npm run screens` passes and its screenshots were looked at.
- `python3 docs/agents/tools/ledger-lint.py` passes cleanly.
- Visual elements adhere to design tokens in `docs/design/DESIGN.md`.
- New practices recorded as candidate patterns; open points recorded as Q- entries.
