# Prompts – 07 Scaffold

Branch: `chore/scaffold` · Output: npm workspaces, `apps/api` (strict TypeScript, ESLint, Prettier, Vitest), config loader, logger, local PostgreSQL setup
Selected prompts; key decisions only.

### 1. Plan the build and when tests are written
**Prompt (excerpt):** "can you show me the complete plan from here on?" … "when you will write the test cases?"

**Outcome:** a branch-by-branch build plan, from the scaffold through the API, the web app, end-to-end tests, deployment and submission. Tests are written with each feature, not at the end: a `test: … (red)` commit before the `feat: … (green)` commit for every rule.

**My decision:** start with `chore/scaffold`. The config loader and the logger are built test-first, as red and green commits.

### 2. TypeScript 7 or 6
**Prompt:** answered the AI's question after `npm install` picked TypeScript 7.0.2, which typescript-eslint cannot load yet (TypeScript 7 has no compiler API). Options: pin TypeScript 6.0; run 6 and 7 side by side; or keep 7 and drop type-aware lint rules.

**Outcome:** `typescript` pinned to `~6.0` in `apps/api`, with the reason in the commit message.

**My decision:** pin TypeScript 6.0: one compiler, and typescript-eslint's strict type-checked rules work.

### 3. Local PostgreSQL instead of Docker
**Prompt (excerpt):** "use local postgres, why we need to use via docker compose?" … "lets move with 2" … "check 5433"

**Outcome:** the Docker Compose file was dropped before it was committed. `scripts/create-databases.sql` creates the `acme` role and the `acme` and `acme_test` databases, and is safe to run again. The README gained local setup steps, including how to use a port other than 5432.

**My decision:** local PostgreSQL 16 only. My server runs on port 5433, so my own `.env` uses 5433; `.env.example` keeps the default 5432 for anyone else.

### 4. No CI pipeline
**Prompt (excerpt):** "no we do not need ci pipeline" … "remove those"

**Outcome:** the GitHub Actions workflow was dropped before it was committed. Four lines in `docs/architecture/` that mentioned CI or Docker were reworded; nothing else in those documents changed.

**My decision:** no CI. Format, lint, typecheck and tests are run locally before each commit.
