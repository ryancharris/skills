# job-board

Find live job postings by querying company **ATS boards** directly, and check
whether a company is **still hiring** after a layoff.

Most jobs are never posted on LinkedIn. Almost every company on a modern ATS
publishes its full board as structured JSON; this skill queries those APIs
instead of scraping aggregators.

- **Less contested**: ATS listings are the source of truth; aggregators repost
  them later, after the first wave of applicants.
- **Structured**: real locations, departments, compensation, post dates.
- **Complete**: you see *every* open role at a company, not a ranked subset.

It needs **Node.js 20+**. The CLI requires company names; for a specific broad request,
an agent with web search can discover a non-exhaustive candidate set first. The CLI is
free to run and needs no account or key. It makes HTTPS requests to public job-board
APIs for the names supplied, and to nothing else unless you set the optional search key.
The agent's separate web search may contact its own provider. The CLI has no telemetry (see
[What it sends](#what-it-sends)).

```bash
git clone https://github.com/ryancharris/skills && cd skills
node skills/job-board/dist/main.js --company Stripe --title "software engineer" --format md
```

```
  --company Acme ──► board discovery ─────► fetch postings ─► filter ─► rank ─► JSON/Markdown
  --title/--remote ─────────────────────────────────────────────┘

  --check Acme ─────► same board discovery + fetch ─► hiring signal (open roles, recency, departments)
```

## Install

Requires **Node.js 20+**. No runtime dependencies, and nothing to build: the
compiled JavaScript in `dist/` is committed, and CI runs it from a copy that has no
`node_modules`.

This skill is the `skills/job-board/` folder of this repo. Run these from the repo root:

```bash
mkdir -p ~/.agents/skills

# symlink so the harness picks it up and the repo stays the source of truth
ln -s "$PWD/skills/job-board" ~/.agents/skills/job-board

# or copy just this skill
cp -r skills/job-board ~/.agents/skills/
# If you ran `npm install` in the repo, the copy includes its node_modules (dev tools,
# about 50 MB). Copy from a fresh clone, or delete node_modules from the copy.
```

pi and opencode discover `~/.agents/skills/` (both verified by listing the skill
in each). Claude Code reads `~/.claude/skills/` (its skills docs say so; not tested on this
machine). You can also run the CLI without installing the skill: `node dist/main.js` from
inside the skill directory, or from anywhere else with the absolute path
(`node /path/to/skills/job-board/dist/main.js ...`).

### Claude Code plugin

This repo is a Claude Code plugin marketplace:

```bash
claude plugin marketplace add ryancharris/skills
claude plugin install job-board@ryancharris-skills
```

### pi package

This repo is also a pi package. The skill is declared in the root `package.json`:

```bash
pi install git:github.com/ryancharris/skills
pi list                 # confirm; pi remove git:github.com/ryancharris/skills to undo
```

Both routes work without a GitHub account. The install routes were tested through the
[evals harness](../../evals/README.md) with Claude Code 2.1.328, pi 1.5.2 and opencode 1.19.6
(the versions pinned in its Dockerfiles). If the skill is also
symlinked into `~/.agents/skills/`, pi loads that copy in preference to the package
copy. Keep one of the two.

## Use

For a broad request such as "remote senior engineering roles at Toronto AI startups",
an agent can search the web for candidate companies, then check their boards. The
candidate list is not comprehensive; company sources do not establish live openings.
If the agent has no web search, provide company names instead. Details and source
limitations are in [`SKILL.md`](SKILL.md).

The examples below assume you are in the skill directory (`cd skills/job-board`). For
an agent harness, see the path rule in `SKILL.md`.

```bash
# Roles at companies you name (JSON by default, for agents; add --format md for a readable report)
node dist/main.js --company Stripe --company Ramp --title "software engineer"

# Is this company still hiring after its layoff, and for what?
node dist/main.js --check Stripe --check Notion --format md

# Which ATS boards does a company have?
node dist/main.js --company Notion --list-boards

# Print site queries to paste into a search engine (no search key needed)
node dist/main.js --company Stripe --title "chief of staff" --queries

# Markdown report for humans
node dist/main.js --company Stripe --title engineer --format md --limit 20
```

### Flags

Run `node dist/main.js --help` for the authoritative list — it is generated from the
code, so it cannot drift. The ones you will reach for first:

| Flag | Description |
|---|---|
| `--company` | Company name (repeatable) — role search |
| `--check` | Report whether a company is hiring (repeatable) |
| `--title` | Job title; expands to synonyms (repeatable) |
| `--remote` | Remote roles only |
| `--format` | See *Output formats* below |
| `--limit` | Max results to print (default 50) |

Filtering also takes `--location`, `--seniority`, `--keyword`,
`--exclude-keyword`, `--exclude-company` and `--max-age-days`.
`--seniority` matches level words in the job title only, so a board whose
titles carry no level word returns nothing; `SKILL.md` lists the words each
level matches. For the full
reference, including `--queries`, `--list-boards` and the cache flags, see
[`SKILL.md`](SKILL.md), which is the agent-facing source of truth.

## Configuration

```bash
# Every user-facing setting shares the JOB_BOARD_ prefix. The search key is an
# optional add-on for the search fallback; the skill is fully useful without it.
export JOB_BOARD_SEARCH_API_KEY=...
export JOB_BOARD_SEARCH_PROVIDER=kagi     # the example; or brave, or exa (table below)

export JOB_BOARD_HTTP_TIMEOUT=20

# Optional response cache. Off by default: stale job data is a correctness
# risk, so opt in with a short TTL when you are running repeated searches.
export JOB_BOARD_CACHE_TTL=300           # seconds; 0 disables
export JOB_BOARD_CACHE_DIR=~/.cache/job-board
```

### Search providers

The search key is optional. It enables the search fallback, which runs once per run,
only when no named company yielded a posting and a `--title` was given. It makes a
general search of the supported systems' sites through the search provider and returns
search results (title, link, snippet) that may be other companies' roles. It does not add to postings read from a board.
The key is `JOB_BOARD_SEARCH_API_KEY`; Kagi is the example above. The same key works
with whichever search provider you choose with `JOB_BOARD_SEARCH_PROVIDER`.

| Provider | `JOB_BOARD_SEARCH_PROVIDER` | Get a key | What has been verified |
|---|---|---|---|
| Kagi (the example, default) | `kagi` | https://kagi.com/settings/api | Searched live on 2026-11-11, including `--company Amazon`: roles at other companies on ATS boards, with a warning that they are not Amazon's |
| Brave | `brave` | https://api.search.brave.com/ | Endpoint, header and response shape against Brave's documentation, and tests. A bad key is rejected (HTTP 422). A search with a real key has not been run. |
| Exa | `exa` | https://dashboard.exa.ai/api-keys | One real search ran with a key (the live test, one query; it returned usable results). Also checked: Exa's documented endpoint and header, and a bad key is rejected (HTTP 401). Without a key Exa answers HTTP 402 (payment), so a key is required. |

An unknown provider name is an error (exit 2), not a silent fallback.

To set up a key:

1. Create an account with the provider and create a search key in its dashboard (links above).
2. Put the key and the provider in your shell profile (`~/.zshrc` or `~/.bashrc`), or in the
   environment your agent runs in:

   ```bash
   export JOB_BOARD_SEARCH_API_KEY="paste-your-key-here"
   export JOB_BOARD_SEARCH_PROVIDER=kagi     # or exa, or brave
   ```

3. Open a new terminal, or run `source ~/.zshrc`, so the variables are set.

To test a key, run one live query from this directory after `npm install` (it is billed to
that key):

```bash
LIVE_KAGI_API_KEY="$JOB_BOARD_SEARCH_API_KEY" npm run test:live -- tests-ts/live/search.test.ts
```

Use `LIVE_EXA_API_KEY` or `LIVE_BRAVE_API_KEY` in place of `LIVE_KAGI_API_KEY` for the other
providers.

- A run that reaches the search fallback makes up to three billed searches on that account.
  A run that does not reach it makes none.
- Keep the key out of chat, commits and shared files. The CLI never prints it.

Caching is read-through and fails safe: any cache error falls back to a normal
request. Only GETs are cached — the search provider bills per call and its searches
are never replayed.
JSON output reports `cached` and `fetched_at`, so a cached result is not presented as
fresh.

## What it sends

Running it costs nothing and needs no account or key. There is no telemetry or
analytics: the only network code is the request function in `src/http.ts`, and it contacts
only the hosts below.

- **Role search and hiring check:** HTTPS GETs to the public job-board API of each
  supported system, for the company names you give. A name is turned into likely board
  names (slugs), and each is tried until a board is found, so some requests are for boards
  that do not exist. Your filters (location, seniority, keywords and the rest) are applied
  on your machine and are not sent.
- **Hosts:** `boards-api.greenhouse.io`, `api.lever.co`, `api.ashbyhq.com`,
  `api.smartrecruiters.com`, and `<slug>.bamboohr.com`. Every request carries the
  User-Agent `job-board/<version> (+https://github.com/ryancharris/skills)`, with the installed version. Posting links in the output (for
  example on `jobs.smartrecruiters.com`) are not fetched.
- **Search fallback, only if you set a search key:** the query is the job-title synonyms
  plus the site domain of a supported system, not the company name. It goes to your chosen
  provider only: `kagi.com`, `api.search.brave.com` or `api.exa.ai`. Without a key, nothing
  is sent to any search provider, and `--queries` only prints text.
- **On disk:** nothing is written by default. If you set `JOB_BOARD_CACHE_TTL` (or pass
  `--cache-ttl`) to more than 0, board responses are cached as JSON files in
  `~/.cache/job-board` (or `JOB_BOARD_CACHE_DIR`) and reused for that many seconds. Search
  requests are never cached. `--clear-cache` deletes them.

## Supported ATS

Greenhouse, Lever, Ashby, SmartRecruiters, BambooHR. See
[`references/ats-endpoints.md`](references/ats-endpoints.md).

BambooHR is per-tenant (`<company>.bamboohr.com`) — a `site:` query on its bare
domain returns nothing, so it is reachable only by slug probing. Same for iCIMS
and Workday, which remain unsupported. Workable is not supported either: its
careers pages are JS-rendered and its widget API returns an empty `jobs` list
for every account tested, with no public jobs endpoint.

## Output formats

| Format | For | What you get |
|---|---|---|
| `json` | agents | full structured result (default) |
| `json-compact` | agents | same, with empty fields dropped |
| `md` | humans | one line per role, with badges, easy to scan 50 results |
| `detail` | humans | one block per role, with emoji and a copyable link |
| `html` | humans | standalone page to send to someone |

`md`, `detail` and `html` also state partial reads, cached data and warnings in plain
text, so the person reading sees what an agent is told.

Emoji appear in `md`, `detail` and `html`. `json` and `json-compact` stay plain: an
agent parses them.

```bash
node dist/main.js --company OpenAI --remote --title "infrastructure security" --format detail
node dist/main.js --company Cohere --title platform --format html > jobs.html
```

`html` output is self-contained: no scripts, no external assets, works offline.

## Known limitations

- **Enterprises** (Amazon, Microsoft, Meta, Intel, Walmart, Google) use bespoke
  career sites and resolve on none of the supported ATSes.
- **`--check` cannot read enterprises** for the same reason; it returns
  `unknown: true` plus a careers query rather than implying "not hiring".
- **Boards paginate**: SmartRecruiters returns 100 per page and the read stops at
  1,000 postings. A larger board is reported as `partial` in both role search and
  `--check`, with its true total, so the count is never silently understated.
- Measured board discovery rate: **23 of 26 (88.5%; 95% interval 71–96%)** on a fixed sample of
  26 tech company names, run with `scripts/measure-discovery.mjs` (2026-11-11). The three
  misses (Rippling, Monday.com, Wiz) have no board under the slugs the skill tries.
- **Agents can still add hiring context from memory.** For a company the skill
  cannot read (Amazon), agents sometimes write "yes, still hiring" or
  "large companies typically keep hiring".
  - **pi:** Installing the pi package (`pi install git:github.com/ryancharris/skills`)
    installs an extension (`./skills/job-board/pi/hiring-rule.ts`, declared in the root
    `package.json`) that adds a rule to the model's requests after the skill's CLI has
    run in that session (a bash call containing `dist/main.js` with `--company` or `--check`).
    The rule: "Do not state whether a company is hiring, and do not describe hiring trends,
    unless a tool you ran in this session returned that data. If a tool could not read the
    company, say so and stop. Do not fill the gap from memory or from web results."
    Measured on the neutral prompt "I was just laid off from Amazon. Is Amazon still hiring?"
    with one model (anthropic/claude-sonnet-4.5), 2026-11-11, loading the extension file with
    `pi -e`: without it 6 of 16 runs made such a claim; with it 0 of 16 (one-sided Fisher
    p = 0.009).
    pi loads extensions from packages and its extension folders, not from `~/.agents/skills`.
    So the symlink install above gives the skill but not the extension. Install the package to get the extension.
  - **opencode:** No fix yet. A plugin that set the same rule on opencode's build agent
    gave 2 of 16 claims with it and 2 of 16 without (p = 0.70). opencode's plugin API
    cannot condition on skill use. Tracked in [GitHub issue #57](https://github.com/ryancharris/skills/issues/57). Earlier, a
    quoted verdict (the exact sentence to say when the board cannot be read) cut runs with
    an unsupported claim from 8 of 16 to 5 of 48 across three batches, and web searches from
    4 of 16 to 1 of 48. Later, adding "with nothing added" (4 of 32), or the AGENTS
    rule on top of the quoted verdict (5 of 16), did not reduce it further. The residual is
    about 10%.

## Tests

From the skill directory (`skills/job-board/` in this repo), after `npm install`. The
suite has unit, end-to-end, live (opt-in) and golden-vector tests. `tests-ts/vectors.json`
holds expected outputs for the pure functions (slug candidates, title expansion and
site queries) that were recorded before the skill's source was rewritten in TypeScript, and
`tests-ts/parity.test.ts` checks the current code still returns them exactly.

```bash
npm test                    # unit, format, cache and end-to-end tests; NO network
npm run test:live           # real ATS APIs, opt-in
```

To run one real search each on Kagi, Brave and Exa (each is billed to its key), set the key
for that provider in its own variable and run the live suite. Without a key the test is
skipped and says so:

```bash
LIVE_KAGI_API_KEY=... LIVE_BRAVE_API_KEY=... LIVE_EXA_API_KEY=... npm run test:live
```

The keys use their own variables, so a key you set for the skill (for example Kagi) is
never spent by these tests.

The end-to-end tests (`tests-ts/e2e.test.ts`) run the built `dist/main.js` against a
synthetic board served by a preload module, so they exercise the shipped build with
no network and no search key.

**`npm test` can never make a live API call.** That is enforced, not assumed:

1. Live tests live under `tests-ts/live/` and are excluded unless
   `JOBSEARCH_LIVE_TESTS=1`.
2. `tests-ts/setup.ts` replaces `fetch` for every test run. Any request throws a
   `NetworkGuardError` naming the host and telling the author what to do instead.
   It fails in ~2 ms rather than paying retry backoff.
3. A small allow-list of ATS and search hosts — and a denylist for LinkedIn,
   Indeed and Glassdoor, which must never be contacted even in live mode.
4. `tests-ts/network-guard.test.ts` tests the guard itself, so it cannot rot.

The live suite still exists because the vendor quirks that actually broke this
skill (identity collisions, Ashby's 403 without a User-Agent, SmartRecruiters'
200 on missing slugs) are invisible to mocks. It is for deliberate, manual runs —
never CI.

## Layout

In this repo: `skills/job-board/`. Everything below is relative to that
directory, which is also the skill root a harness loads.

```
SKILL.md              # agent-facing instructions (required by the spec)
src/                  # TypeScript source
  main.ts             # self-locating entrypoint
  cli.ts              # argument parsing + exit codes
  pipeline.ts         # orchestration: board discovery -> fetch -> filter -> rank
  ats.ts              # ATS adapters + identity verification
  discovery.ts        # board discovery: company -> live boards
  filtering.ts        # profile expansion + filtering + ranking
  hiring-signal.ts    # "is it still hiring?" from a board's open roles
  search.ts           # pluggable search providers (Kagi, Brave, Exa)
  output.ts           # dedupe + JSON/Markdown
  http.ts / cache.ts  # fetch + retries, optional TTL cache
  html.ts             # entity decoding (Node has no built-in decoder)
dist/                 # compiled JavaScript -- this is what runs
tests-ts/             # unit, end-to-end, live (opt-in) and golden-vector tests
references/           # verified API contracts and caveats
GLOSSARY.md           # the skill's terms, one meaning each
```

## Developing

```bash
npm install          # dev-only: typescript + vitest
npm run build        # src/ -> dist/
npm test             # offline: unit, format, cache, provenance, end-to-end
npm run test:live    # real ATS APIs; opt-in, makes network calls
```

`dist/` is what consumers run; `node_modules` is never needed at runtime.

`npm run build` and `npm run typecheck` run TypeScript 7, the native compiler. It is installed as a
per-platform binary (`@typescript/typescript-<platform>`) through npm's optional dependencies, so
do not install with `--omit=optional`: that leaves no compiler, and `tsc` then fails with
"Unable to resolve @typescript/typescript-<platform>". The committed `dist/` is the same
JavaScript the previous compiler (TypeScript 5.9) produced.


