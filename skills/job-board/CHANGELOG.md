# Changelog — job-board skill

## Unreleased

- Load the Claude Code plugin directly from `skills/job-board/`. The existing
  `job-board@ryancharris-skills` marketplace install continues to use the same name.

- For specific broad requests, agents can use web search to discover a bounded,
  sourced sample of companies before checking their ATS boards. The CLI still
  takes explicit names; discovery depends on the agent's web search tool and is
  distinct from the optional search-key fallback. Unreadable boards and uncertain
  remote eligibility remain explicit.

## 2.1.2 — 2026-11-19

No change to what the skill finds or says. This release fixes one thing the skill sends, ships its license, and cleans up the repository for outside readers.

**The User-Agent now reports the real version and this repository.** Every request to a job-board host carried `job-board/2.0 (+https://github.com/)`: a stale version and a link to GitHub's front page, which tells a board operator who sees it in their logs nothing about who is calling. It is now `job-board/<version> (+https://github.com/ryancharris/skills)`. `--version` and the User-Agent read the same constant, and a test checks that it matches the version in `SKILL.md`, both `package.json` files, the lockfile and both plugin manifests.

**The skill directory now carries a `LICENSE` file.** `SKILL.md` declares `license: MIT`, but a plain copy of `skills/job-board/` (the documented `cp -r`) and `npm pack` carried no license text. `skills/job-board/LICENSE` is a byte-identical copy of the root one, and a test fails if they differ.

**Test tooling updated to clear 15 security alerts.** `vitest` 2 to 4, which pulls `vite` 8. These are development dependencies only: the skill still has no runtime dependencies, and `npm audit` now reports none. Contributors need Node 20.19 or newer (or 22.12 or newer) to run the tests; the skill itself still runs on Node 20.

**Docs.** The READMEs now open with what the skill does, needs and cannot do, say what it sends over the network (the hosts, no telemetry, the cache), and fix the copy and symlink install steps (`~/.agents/skills` has to exist first). References to the earlier Python implementation are gone from comments and test text, with no change to behaviour (the compiled output, comments stripped, is identical).

## 2.1.1 — 2026-11-19

**Fixed: `SKILL.md` was not valid YAML in 2.1.0, so strict loaders skipped the skill.** The 2.1.0 description contains `site: queries`, written without quotes. A plain YAML value cannot contain `: `, so a spec-compliant parser rejects the whole frontmatter ("Nested mappings are not allowed in compact mappings"). pi uses one, and it did not load the skill at all; opencode and Claude Code are lenient and did, which is why the measurements for the new description did not catch it. The description is now single-quoted, with the same text. 2.0.0 was not affected.

To keep it from happening again:
- The test suite now parses the `SKILL.md` frontmatter with a real YAML library (`yaml`, a dev dependency only; the runtime still has no dependencies) and checks that the name, description and metadata are well formed.
- `scripts/validate-skill.mjs`, which CI runs without installing anything, now rejects a plain value that contains `: ` or ` #`, or starts with a YAML indicator character, and it counts description length without the quotes.
- The suite checks that the version is the same in `SKILL.md`, both `package.json` files, the lockfile, the plugin manifests and `--version`.

Found by running the pi install route in the evals harness against 2.1.0 (`evals/routes/install-check.sh pi`): pi's `get_commands` listed no `skill:job-board`.

## 2.1.0 — 2026-11-19

**An unreadable company no longer gets "No roles found".** In a role search where the skill found no board for a company and no search key was set, the md, detail and html output said "No roles found for **Amazon**. This company uses a careers site this skill cannot read directly." Some agents repeated "No roles found", which reads as a claim that the company has none, and "uses a careers site" stated a fact the skill does not know. It now says "No postings were read for **Amazon**: this skill found no board it can read for it. That is not the same as having no roles." The mixed-run warning, for a search where other companies were read, now ends "Its absence is not the same as having no roles." instead of quoting "no roles". The careers query, the optional search key text, the headline, the `--check` verdict, the "none matched" wording for a board that was read, JSON keys and `empty_reason` kinds are unchanged. `SKILL.md` tells agents to say that no postings were read. Covered by `tests-ts/unreadable-wording.test.ts`.

**The search key is documented and worded as an optional add-on, and two empty-result messages that gave wrong advice are fixed.** The skill is fully useful without `JOB_BOARD_SEARCH_API_KEY`. What the key does is now stated exactly, in `SKILL.md`, both READMEs and `references/providers.md`: the search fallback runs once per run (not per company, and not "up to three searches per unreadable company"), only when no named company yielded a posting and a `--title` was given. It runs site queries for the first three supported systems, which do not name the company, and returns search results (title, link, snippet, a guessed company) that may be other companies' roles. It never adds to postings read from a board.

- **Text change, `no_key`:** the paragraph is now "Optional: set `JOB_BOARD_SEARCH_API_KEY` to also get search results from other ATS boards. They may be other companies' roles, not X's. Setup: <link to `references/providers.md`>". It no longer says "search indexed job boards instead" or names the search provider. The `Search fallback skipped` warning now only says "no search key is set", so the variable and the link appear once. In `html` the link is a real, escaped link.
- **Text change, `no_board`:** it no longer advises the search key. With no `--title` the search fallback cannot run, so the key could never help; the text now says to add a `--title` and run `--queries`. When a key was set and the search found nothing, or failed, it says so.
- **JSON change (additive):** `empty_reason` of kind `no_board` has a new `search` field: `"no_title"`, `"no_results"` or `"failed"`. `kind` and the other keys are unchanged.
- **`--queries`** prints "Site queries to paste into a search engine:" instead of "Boolean site: queries (export JOB_BOARD_SEARCH_API_KEY to execute):". Nothing executed those queries, so the header sent readers to a key that did nothing.
- **`SKILL.md`:** an agent must never mention the search key after a hiring check (`--check` never reads it) or when there is no `--title`. For a role search of an unreadable company with a title and no key, it offers the key once, last, after the site queries and the careers URL option.
- **Text change, careers query first:** the md, detail and html output for an unreadable company in a role search printed the search key as the only next step, because the careers query and site queries were never printed in those formats. It now prints the careers query for each unreadable company (labelled "Next step for the user: find the careers page", as `--check` does), then says that site queries come from running the same command with `--queries` (when a `--title` was given), then offers the key last, for `no_key` only.
- **Removed:** `references/layoff-data.md` and the "which companies just laid people off?" route in `SKILL.md`. The decision not to seed from layoff filings stays in `SCOPE.md`. The README's "Layoff-aware" bullet is gone; the "still hiring after a layoff?" use is unchanged.

Covered by `tests-ts/optional-key.test.ts`, `tests-ts/headline.test.ts`, `tests-ts/units.test.ts` and `tests-ts/formats.test.ts`.

**The skill description now also routes "write me site: queries" and "give me an HTML page of roles".** Agents often skipped the skill for these two requests and answered from memory: for "write me boolean site: queries for chief of staff roles at Stripe", 26 of 40 runs did not run `--queries` and wrote the queries by hand or from a web fetch. The description (195 characters) now names both uses. Measured on 4 models (Sonnet 5.5, DeepSeek V4.1 Flash, DeepSeek V4 Flash Latest, Qwen3 Coder), 10 runs per model and story, with the S5, S6, S7, S9 and S10 answers judged by reading each one without knowing which description it came from (S1 and S3 were scored by the automatic grader only): the site-queries story went from 13 of 40 correct to 39 of 40; the HTML-page story stayed at 31 of 40 for both; three regression stories (one named company, a hiring check, an unreadable company) stayed at 10 of 12, 12 of 12 and 12 of 12 against 10 of 12, 12 of 12 and 11 of 12 (3 runs per model, so one run apart is noise); a story with no company named went from 10 of 12 to 9 of 12. The automatic grader scored the unreadable-company story 10 of 12 against 5 of 12, but reading those answers showed it was failing correct answers that suggested site queries, so that number is not used. Qwen3 Coder still ignores the skill for the HTML page about half the time.

**JSON change: a role search names the companies it could not read.** `--company A --company B --title T`, where A has a board and B has none, printed nothing about B: no warning, no `empty_reason`, nothing on stderr, and B was missing from the markdown. B's careers query sat in `queries` and was easy to miss, so a reader took B's absence for "no roles". The search fallback, which carried the old warning, is skipped as soon as any posting is read. Role-search JSON and `json-compact` now have a top-level `unreadable_companies` array next to `empty_reason`. It is always present, `[]` when every named company has a board, and lists each unreadable company in the order named. When at least one company was read and at least one was not, `warnings` also gets one line naming them, saying their postings are not included and that their absence is not "no roles". That line is in every format and is printed as a `warning:` line on stderr. When no company could be read, the existing no-key, search fallback and no-board text is unchanged and carries the same information. `--check` is unchanged. Covered by `tests-ts/unreadable-companies.test.ts` and `tests-ts/e2e.test.ts`.

**The skill has a glossary.** `GLOSSARY.md` fixes one name for each concept that the docs and the output used several words for: board, posting, unreadable company, role search, hiring check, board discovery, careers query, site query, company discovery, search fallback, search key, search provider and search result. It changes no behaviour; later changes to the docs and printed text use these terms. The repo root has a `GLOSSARY-MAP.md` that lists one glossary per skill.

**`--seniority senior` no longer matches "Chief of Staff".** The `senior` level matches the word "staff", so a Chief of Staff role came back from `--seniority senior`, which is a different thing from a staff-level engineer. The phrase "chief of staff" is now ignored when matching `senior`. Titles with another level word still match ("Senior Chief of Staff", "Chief of Staff, Staff Engineering"), "Staff Engineer" still matches, `--seniority director` still matches "Chief of Staff" (via "chief"), and a literal `--seniority staff` is unchanged. Covered by `tests-ts/units.test.ts`.

**`--queries` now names the company when you pass `--company`.** `--company Stripe --title "chief of staff" --queries` printed the same role-wide `site:` queries as without `--company`, so nothing in them mentioned Stripe, and agents then wrote Stripe queries from memory. Each `--company` now adds its quoted name after the `site:` domain, one block of queries per company. With no `--company` (for example `--check Stripe --queries`, or just `--title`) the output is unchanged. Found by running the skill's user stories on six models: three of them skipped the CLI on "write me queries at Stripe" and made the queries up. Covered by `tests-ts/cli.test.ts` and `tests-ts/units.test.ts`.

**`--seniority` is now documented as title-only, with the words each level matches.** A search for senior backend roles at Stripe returned nothing because Stripe titles such as "Software Engineer, Backend" carry no level word, and neither `--help`, the `SKILL.md` flag table nor the README said so. `--help` and `SKILL.md` now say the filter matches words in the job title only, list the words behind each level, say that other values match literally as a title word, and say there is no "or above" matching and no III, IV or L-level mapping. `SKILL.md` also tells the agent what to do after an empty result: say the board does not encode level in titles and offer to retry without `--seniority`. This does not change matching. Covered by `tests-ts/units.test.ts` and `tests-ts/cli.test.ts`.

## 2.0.0 — 2026-11-18

First public release. Everything below, from the rewrite to the latest fixes, ships in it.

**Piped output is no longer cut off at 64 KiB.** The CLI called `process.exit()` while writes to a pipe were still queued, so an agent reading a large result (for example `--company Stripe --title engineer --limit 500`, about 70 KB) got truncated, invalid JSON. It now sets the exit code and lets the output drain. Exit codes are unchanged, and a reader that closes early (`| head`) still ends quietly. Covered by `tests-ts/e2e.test.ts`.

**JSON change: `jobs[].company` on a Lever, Ashby or BambooHR board is now the name you searched for, not the board's slug.** `--company Cohere` returned `boards[0].company` as `"Cohere"` but `jobs[0].company` as `"cohere"`, because those three vendors send no company name and the adapter used the slug. The job now carries the same name as its board, so a parser can join the two. Greenhouse and SmartRecruiters still use the name the vendor sends. If you matched on the old lowercase slug, match case-insensitively or on `source` and the job URL. `--exclude-company` is a case-insensitive substring match on that name, so it works with the spelling you searched. Markdown, detail and HTML output are unchanged, because they already capitalised the name. Covered by `tests-ts/board-company.test.ts` and `tests-ts/e2e.test.ts`.

**JSON change: `boards[].company` is the vendor's own name when the board has one.** It was the name you typed, so `--company stripe` gave `"stripe"` and `--company "Stripe Inc"` gave `"Stripe Inc"`. For a Greenhouse or SmartRecruiters board it is now the name the board reports, such as `"Stripe"` or `"GitLab"`; the `--list-boards` and `Boards read:` lines show it too. Lever, Ashby and BambooHR give no name, so they still show what you typed. Which boards are found, and the check that rejects look-alike boards, are unchanged. `signals[].company` stays as you typed it, so you can match a signal to the name you asked about. Two typed names that reach the same board (`--company stripe --company "Stripe Inc"`) are now read as one board, so `meta` counts its postings once instead of twice. Covered by `tests-ts/board-display-name.test.ts`.

**The skill description now also covers "is X hiring?" and "open roles at X", and names BambooHR.** It opened with "After a layoff", which may not match a request that never mentions one. The no-company-named clause and the layoff routing are kept as they were. This change is not measured. `SKILL.md` also lost its design-history section (the layoff-filings decision stays in `SCOPE.md` and `references/layoff-data.md`) and lists every CLI flag. The search-fallback setup detail moved to `references/providers.md`, and the "Why this beats searching LinkedIn" pitch moved to the skill `README.md`; `SKILL.md` keeps the decision-time rules.

**`--company` with no readable board: the output now says the results are not that company's postings.** The search fallback's query does not name the company, so `--company Amazon` returned roles at other companies on ATS boards with no warning. Those results are unchanged, and each one is now preceded by a warning naming the company and saying the roles may be at other companies. Covered by `tests-ts/fallback-peers.test.ts`.

**pi: the package now ships an extension that keeps the model from claiming a company is hiring when the skill could not read it.** After the skill's CLI runs in a pi session, the extension adds the rule to the model's later requests in that session. Measured on "I was just laid off from Amazon. Is Amazon still hiring?" (one model, 16 runs per arm, round 21): runs with a hiring claim fell from 6 of 16 to 0 of 16 (one-sided Fisher p = 0.009). Install with `pi install git:github.com/ryancharris/skills`; the symlink install gives the skill only. opencode is unchanged: a plugin for it measured 2 of 16 with and without the rule, so it was not shipped. See issue #57.

**Exa is a search provider.** Set `JOB_BOARD_SEARCH_PROVIDER=exa`. Kagi stays the default and the example in the docs. The provider table in the README lists Brave and Exa, and says what has and has not been verified for each.

**For a company the skill cannot read, the output now gives the sentence to quote about hiring.** The line used to guess why a board is missing ("most likely a large company") and to suggest a search. It now states what was checked, and quotes the answer: "I could not check <company> with this skill, so I cannot say whether it is hiring." On opencode, the runs that added an unsupported hiring claim fell from 8 of 16 to 5 of 48. pi did not change.

**Docs: measured limit on agent hiring claims.** The README now records how often agents add unsupported hiring statements about a company the skill cannot read, and the rule that stopped it in pi. Opencode is unchanged by any rule tested.

**The skill description now says what to do with no company named.** Before, a generic 'find companies hiring' request sometimes ran a web search before the skill loaded (1 in 8, then 6 in 32 runs with the old wording). The description now says to ask the user for names and not to web-search. Measured with 32 runs per version on opencode (0 of 32 failures, against 6 of 32 before) and 6 on pi; layoff routing held (opencode: 11 of 11 runs used the CLI, 10 of 11 with `--check ServiceNow`; pi: 8 of 8 with `--check ServiceNow`).

**Brave: a rejected key is reported as a rejected key.** Brave answers a bad token with HTTP 422 and code `SUBSCRIPTION_TOKEN_INVALID`, not 401. Before, the message was 'Brave search failed: HTTP 422'. The contract (endpoint, header, response shape) is now tested against Brave's documentation. A successful search with a real Brave key has not been run.

**JSON change: a company that was never read has `null` counts.** For `--check` with `unknown: true`, `open_roles`, `recent_roles` and `hiring_recently` were `0` and `false`. Both read as an answer: zero roles, not hiring. They are now `null`. `board_count` is still `0`, which is a real count. The HTML legend uses the same day thresholds as the other formats.

**Docs: the test commands and the example directory are fixed.** The root README and the skill README still said `cd job-board` after the move. The skill README now notes that a copy includes `node_modules` if you ran `npm install`, and that the first example prints JSON.

**A filtered-empty result says its advice once.** Markdown, detail and HTML printed "N open roles were found, but none matched" twice, once from the warnings block and once in the body. The warning is kept; the body copy is gone. The empty line that followed it is gone too.

**Docs: the cache example now uses `~/.cache/job-board`** (it still said `~/.cache/jobsearch`). Source comments that pointed at the removed Python files now say so.

**Docs: the root README now has install commands and lists BambooHR.** It also says that the skill needs company names, and that the Claude Code path is documented but not tested on the maintainer's machine. The Claude Code version is the one tested.

**The skill moved to `skills/job-board/`.** The repo root is now the Claude Code plugin root and the pi package root, and each manifest lists the skill by path. If you symlinked the skill into `~/.agents/skills/job-board`, repoint it to the new folder. Nothing else changes for users.

**Installable from Claude Code and pi.** The repo root is now a Claude Code plugin marketplace and a pi package. `claude plugin marketplace add ryancharris/skills`, then `claude plugin install job-board@ryancharris-skills`; or `pi install git:github.com/ryancharris/skills`. The plugin root is the repo root, so no npm install runs on install.

**Less repetition when a key is missing, and tidier locations.** The missing-key advice was said
three times in the unreadable-company output. It is now said once: the warning names the variable and
the signup link, and the remedy line says what to set. Locations with an empty part, such as
"Hyderabad, , India" from SmartRecruiters, now read "Hyderabad, India".

**The agent no longer gives a hiring verdict for a company it could not read.** When a board
could not be read (no key, no supported board, or `unknown: true` in `--check`), the skill guidance
now has the agent say it could not check that company, and stop there. It must not web-search or
fetch the careers site, and must not say "yes, still hiring" from memory. The "find the careers
page" text in `--check` output is now addressed to the user, not to the agent. The guidance also
stops telling the agent to run the `site:` queries itself; the user runs them.

**The headline no longer says "0 roles" for a company whose board was not read.** An unreadable
company (no key, or no supported board) showed "# 0 roles" in markdown and "0 roles" in the
other human formats. That reads as "Amazon has no roles", which is not known. The headline now
says the board could not be read. A filtered result keeps "0 roles", since roles existed.

**Environment variables now use the `JOB_BOARD_` prefix.** Every setting moved:
`JOB_BOARD_SEARCH_API_KEY`, `JOB_BOARD_SEARCH_PROVIDER`, `JOB_BOARD_HTTP_TIMEOUT`,
`JOB_BOARD_CACHE_TTL`, `JOB_BOARD_CACHE_DIR`. The former names still work and print a
deprecation warning: `LAID_OFF_*`, `JOBSEARCH_*` and `SEARCH_API_KEY`. This supersedes
the earlier note that `LAID_OFF_*` would stay.

**Conflicting names are an error that never prints a value.** If two names for one
setting are set to different values, the run stops (exit 2) and names the variables.
The old error printed both values, which for the API key meant printing the secret.
The API key previously had no conflict check; it now has one.

**SmartRecruiters links.** Job links stay on `jobs.smartrecruiters.com`. Only the board root
moved to `careers.`; a `careers.` job link redirects back to the board. The reference said
otherwise and is corrected.

**Reference docs match the TypeScript CLI.** `references/` still named the removed Python
modules and a `./jobsearch.py` command. Those now point to `src/` and `dist/main.js`. The
SmartRecruiters read limit is documented there too.

**Renamed from `laid-off` to `job-board`.** The directory, skill name, CLI name
(`job-board --version`), package name, User-Agent, and default cache directory
(`~/.cache/job-board`) all changed. The `LAID_OFF_*` environment variables did not:
existing setups keep working. Entries below this one use the former name.

**Fixed.** `--help` said `usage: jobsearch`, an older name. It now says `job-board`.

**Routing after the rename.** The new name reads like a job-listing site, and in opencode
that pulled generic "find me any tech company hiring" prompts toward the skill (4 of 4
improvised a company list, against 0 of 6 for the old name). The description now opens
with the layoff trigger and says it does not search or find companies. Measured after
the change: layoff checks routed 3 of 3 in pi and 3 of 3 in opencode; no-company prompts
improvised in 2 of 6 opencode runs (0 of 6 under the old name), and 0 of 4 in pi.

**Agents no longer pick companies when none were named.** Measured in opencode over
10 runs of "find me any tech company hiring engineers": 6 runs chose companies themselves
(from memory, a web search, or a placeholder) and ran the CLI on them. The "no
companies" section now forbids that and tells the agent to ask in plain text, not with
a question tool (which returns nothing in a non-interactive run). After: 3 of 10. The
remaining 3 web-searched before the skill loaded; that is the harness, not the skill.
pi: 4 of 4 correct before and after.

**Human formats state what JSON states.** `md`, `detail` and `html` now show partial
reads, cached data (with the fetch time), and every warning, for both role search and
`--check`. Before, only JSON carried them. Each partial board is stated once.

**Real-board check.** Ran the built CLI against a live SmartRecruiters board of 756
postings (ServiceNow): read in full, not flagged partial, and the cache path reports
its fetch time. No public board above 1,000 was found, so the 1,000-posting cap is
validated only against a synthetic board.

**Untrusted text is cleaned on ingestion.** Titles, companies, locations and snippets
collapse to one line. Titles are capped at 200 characters and snippets at 300. Only
`http(s)` URLs are kept, so a `javascript:` URL can no longer reach an `href`. Markdown
link text and destinations are escaped, so a title cannot inject a heading or break a
link. Each claim was checked against the code before the fix.

**Markdown uses badges.** `md` now shows the same emoji badges as `detail`
(remote, pay listed, new, possibly stale; hiring and unreadable for `--check`), with
a legend line. The JSON formats stay emoji-free.

**Cache provenance.** JSON output now says whether the ATS data came from the
`--cache-ttl` cache: `cached` (any response from the cache) and `fetched_at` (the
oldest fetch time among the responses used). A cache entry written earlier in the
same run counts as a fresh fetch, not a cached one. Human formats do not show this
yet.

**Partial results are flagged.** A SmartRecruiters board larger than the
1,000-posting read limit was silently cut short in role search (only `--check`
noticed). Role search now reports `partial: true` and `partial_boards` in JSON,
with a "Partial:" line in every human format. The total comes from the same
requests as the postings, so a change between two calls cannot cause a false flag.

**Format audit.** Six issues found by systematically checking every format
against every mode, and fixed:

- `--check --format detail` silently fell back to Markdown — the same bug just
  fixed for `html`. `--check` now dispatches per format.
- `--queries` and `--list-boards` silently ignored `--format`; they now say so.
- `--limit -1` returned **all but the last** result (`slice(0, -1)`). Negative
  and non-integer values are now rejected, exit 2.
- `--max-companies -1` silently behaved like `1`. Now rejected.
- `friendlyDepartment` missed `Go To Market` — the exact string OpenAI uses.
- `md` omitted Team and Type, so switching format silently changed which facts
  existed.

`--limit 0` is documented as "no results".

Checked and cleared during the same audit: HTML escaping (a deliberate breakout
attempt with a quote and `<script>` in the url is neutralised), HTML
well-formedness (strict parser, no mismatched tags), empty states across all
formats, and `--check` warning about ignored role filters.


**New output formats.** `--format` is now a registry rather than three hardcoded
branches:

| Format | For | |
|---|---|---|
| `json` / `json-compact` | agents | unchanged |
| `md` | humans | unchanged; one line per role |
| `detail` | humans | **new** — one block per role, emoji, copyable link |
| `html` | humans | **new** — standalone page, no scripts or external assets |

Emoji appear only in `detail` and `html`. The JSON key set is unchanged and
covered by a regression test; a second test asserts no emoji can reach it.

`--check --format html` now emits HTML; it previously fell back to Markdown.

Fixed: `displayCompany` title-cased brand names into "Openai" and
"Andurilindustries". Now consults a brand map and handles slug separators.


**All user-facing variables now share the `LAID_OFF_` prefix.** The remaining
three were the last under `JOBSEARCH_`:

| Old | New |
|---|---|
| `JOBSEARCH_HTTP_TIMEOUT` | `LAID_OFF_HTTP_TIMEOUT` |
| `JOBSEARCH_CACHE_TTL` | `LAID_OFF_CACHE_TTL` |
| `JOBSEARCH_CACHE_DIR` | `LAID_OFF_CACHE_DIR` |

Each former name still works and warns. `JOBSEARCH_LIVE_TESTS` is unchanged —
it is a test-harness flag, not user configuration.

**Invalid numeric settings are now rejected** (exit 2) instead of silently
becoming `NaN` and failing later inside a request. `LAID_OFF_HTTP_TIMEOUT` must
be positive; `LAID_OFF_CACHE_TTL` may be 0 (disabled) or positive.


**Search provider variable renamed to `LAID_OFF_SEARCH_PROVIDER`.** It was
`JOBSEARCH_SEARCH_PROVIDER` while the API key was already `LAID_OFF_*`, so the
two halves of one feature sat under different prefixes. They now match. The
former name still works and warns. An unknown provider is now a hard error
(exit 2) rather than a silent fallback to kagi — searching with the wrong engine
bills the wrong account.


**Clearer result when `LAID_OFF_SEARCH_API_KEY` is unset.** Previously an
enterprise search with no key printed `# 0 roles` with *"No postings matched.
Try widening titles/locations"* — advice that cannot help, because nothing was
ever read. The empty state now names the cause and the remedy, and the JSON
carries a machine-readable `empty_reason` (`no_key` / `no_board` / `filtered`).


**Search API key renamed to `LAID_OFF_SEARCH_API_KEY`.** The old
`SEARCH_API_KEY` is still read but emits a deprecation warning on stderr; when
both are set the new name wins. This is deliberately not a hard cut — an
unannounced rename is indistinguishable from "no key configured" for anyone who
already exported the old variable.

```bash
# before
export SEARCH_API_KEY=...
# after (same key value)
export LAID_OFF_SEARCH_API_KEY=...
```

**Renamed `job-search` to `laid-off`.** The skill answers "I was laid off — who is
still hiring?", so the name now states the situation rather than the mechanism.

- Directory: `job-search/` → `laid-off/`; `SKILL.md` `name:` updated to match.
- npm package: `jobsearch-skill` → `laid-off-skill`; bin `jobsearch` → `laid-off`.
- `--version` now prints `laid-off 2.0.0`.
- **Search key renamed** to `LAID_OFF_SEARCH_API_KEY`. The previous
  `SEARCH_API_KEY` still works but prints a deprecation warning; it will be
  removed in a future release. Other variables (`JOBSEARCH_*`) are unchanged.


### The TypeScript rewrite

**Rewritten in TypeScript.** Same behaviour, same output, same flags — verified
by parity tests against the previous Python implementation on live data.

- Source moves to `src/*.ts`, compiled to `dist/*.js`. The shipped JavaScript has
  **zero runtime dependencies**, so the skill still runs by copying it anywhere
  Node is available — no `npm install` at use time. `typescript` and `vitest` are
  dev-only.
- Requires **Node.js 20+** instead of Python 3.10+.
- Output is unchanged: JSON keys, key order, `count`/`total`/`truncated`,
  `json-compact`, and both Markdown renderings are byte-identical to 1.1.0
  (verified by `diff` on live results, and by golden-vector tests).
- `--version` added.

#### Notes for maintainers
The port preserved Python semantics that are *not* 1:1, and each is deliberate:

- `discovery.ts` uses `normalize("NFKD")` + a `\p{M}` strip, because JS
  `toLowerCase()`/normalisation differ from Python on accented input. "Société
  Générale" must still fold to slug `societegenerale`.
- `html.ts` exists because Node has no HTML entity decoder. It decodes one level
  only and leaves unknown entities intact, matching `html.unescape`.
- `filtering.ts` builds a lookbehind regex per call: word-boundary matching is
  load-bearing (`PM` must not match "Develo**pm**ent").
- `output.ts` formats `generated_at` by hand to match Python's microsecond
  `+00:00` form rather than `toISOString()`'s milliseconds and `Z`.
- `rankJobs` carries an explicit index tie-break so ordering is deterministic
  without relying on sort stability.
- `dist/` is committed: the compiled JavaScript is what users run, so it must
  not be gitignored.

#### Migration notes
- `./jobsearch.py` → `node dist/main.js`
- `python -m pytest` → `npm test` (or `npm run test:live`)
- Env vars are unchanged (`SEARCH_API_KEY`, `JOBSEARCH_*`).

## 1.1.0

Board-reading for five ATSes (Greenhouse, Lever, Ashby, SmartRecruiters,
BambooHR) plus an optional search-engine fallback, and a `--check` mode that
reports whether a company is hiring and in which departments.

**Verification:** 137 tests offline, 161 with `JOBSEARCH_LIVE_TESTS=1`.
`pyflakes` clean. Loads via the Agent Skills loader with zero diagnostics.

### Behaviour worth knowing

- **`--check` never overstates.** If a board only partially read (API page
  limit), the verdict says *"at least N open roles (M total; first page read)"*
  rather than quoting a truncated number. If no board resolves at all, it
  reports `unknown: true` — never `0 open roles`.
- **Transient failures are surfaced, not swallowed.** A network error while
  probing a board produces a warning (*"results may be incomplete"*), because a
  silent failure is indistinguishable from "this company has no openings".
- **Board identity is verified.** A slug that matches an unrelated company's
  board is rejected: probing `general motors` does not accept a board named
  "General Interest".
- **Salaries come from structured data.** Ashby publishes pay per geography; the
  one-line summary quotes the USD tier even for Canada-eligible roles, so the
  CAD tier is read from `compensationTiers[].components[]` instead.

### Fixed

- Search provider was implemented against a legacy payload shape and returned
  nothing against the live API. The current contract is captured from the real
  service and guarded by a live test.
- Greenhouse `/jobs` carries no department, so every role was reported as
  unspecified; departments are now resolved in one `/departments` request.
- Short synonyms matched as substrings (`PM` inside *Development*, `go` inside
  *MongoDB*); matching is now word-boundary aware.
- Pagination ignored: a 603-role board reported 100.
- Two boards for the same company could overwrite each other, losing postings.
- A non-JSON response (per-tenant host returning HTML) crashed the run.

## Known limitations

- **No open-ended discovery.** The skill needs company names. It is a job
  *inspector*, not a finder — this is stated in `SKILL.md` before any command.
- **`--check` cannot read enterprises.** There is no whole board to read for
  companies on custom career sites, so it returns `unknown: true`. A targeted
  `--company`/`--title` search at the same employer works via the search
  fallback when `SEARCH_API_KEY` is set.
- **Seniority is title-only.** Some employers (e.g. Ramp) encode no seniority in
  titles, so `--seniority` correctly returns nothing for them.
- **Workable is unsupported.** Its careers pages are JS-rendered and its widget
  API returns an empty job list; supporting it would require a headless browser,
  which breaks the stdlib-only rule.
- **Brave provider is code-complete but unexercised** against a real Brave key
  (only a Kagi key was available). It shares `SEARCH_API_KEY` and the same error
  mapping.
