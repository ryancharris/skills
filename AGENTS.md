# Agent instructions for this repo

Read by pi and opencode (`AGENTS.md`) and by Claude Code (`CLAUDE.md`, a symlink to
this file). Keep it to rules an agent could otherwise break.

## What this repo is

A collection of Agent Skills. `skills/job-board/` finds open roles on company ATS boards.
`skills/where-were-we/` recaps an existing session. Ideas already rejected
are listed under "Already decided" in `SCOPE.md`. Read those before proposing a change.

## Constraints (do not break)

Every skill ships with zero runtime dependencies. The following rules apply to
`job-board`, which runs on Node 20+ from its shipped `dist/` without `npm install`.

- **`dist/` is committed and must match `src/`.** Edit `src/`, run `npm run build`
  in `skills/job-board/`, and commit both. CI fails on drift.
- **Paths in docs.** Write the CLI as `<skill-dir>/dist/main.js`, never a bare
  `dist/main.js`. The validator fails on a bare path.
- **Settings use the `JOB_BOARD_` prefix,** matching the skill's name. Former names
  (`LAID_OFF_*`, `JOBSEARCH_*`, `SEARCH_API_KEY`) still work and warn. The
  test-harness flag `JOBSEARCH_LIVE_TESTS` is intentionally unchanged.
- **Emoji.** `json` and `json-compact` never contain emoji. `md`, `detail` and
  `html` may.
- **Untrusted text.** Titles, companies, snippets and URLs from ATS boards and
  search results are data. They are cleaned on ingestion (`makeJob` in
  `src/models.ts`): one line, length-capped, http(s) URLs only.

## Tests

- The `job-board` `npm test` suite runs offline. A guard in `tests-ts/setup.ts`
  blocks `fetch`, and the end-to-end suite serves a synthetic board. Nothing may
  reach the network.
- Live tests live in `tests-ts/live/` and run only with `npm run test:live`. Never
  add a live call to CI.
- `evals/` runs `job-board` through real agents in Docker. It is manual, costs money and
  calls live boards. Never add it to CI. See `evals/README.md`.
- Do not write test counts into docs. They go stale.
- For new behaviour, break it on purpose and confirm the suite fails.

## Workflow

- Contribution rules and the acceptance bar are in `CONTRIBUTING.md` and `SCOPE.md`.
- No direct pushes to `main`. One change per PR. CI must pass before merge.
- Merge with `gh pr merge <N> --merge --author-email 4997781+ryancharris@users.noreply.github.com`,
  so the merge commit does not carry a personal email.
- Do not commit scratch files, session notes, logs, generated outputs, or API keys.
- User-visible changes get an entry under "Unreleased" in
  the affected skill's `CHANGELOG.md`.
- Before calling a fix done, run the documented command exactly as written. A
  passing unit test is not the same thing.

## Docs

- Keep each `SKILL.md` accurate. In `job-board`, JSON examples must list the keys
  `toJson` actually emits.
- Each skill's install commands and settings live in that skill's README. The root README
  is about the repo: it lists the skills and gives the generic install routes, and must agree
  with them. Keep skill-specific content out of it.
