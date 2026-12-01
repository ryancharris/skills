# skills

[![CI](https://github.com/ryancharris/skills/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ryancharris/skills/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A collection of [Agent Skills](https://agentskills.io): self-contained folders that a coding agent loads when a request matches. Maintained by Ryan Harris. Each skill can be copied on its own and used without `npm install`.

## Skills

| Skill | What it does | Needs | Docs |
|---|---|---|---|
| `job-board` | Lists open roles on public ATS boards and checks whether a company is still hiring. An agent with web search can also discover candidate companies for a specific broad search. | Node.js 20+ | [skills/job-board/README.md](skills/job-board/README.md) |
| `where-were-we` | Recaps a session's starting point, decisions, plan, and remaining work. | Session context | [skills/where-were-we/README.md](skills/where-were-we/README.md) |

## Install a skill

Pick the route for your agent and replace `<skill>` with a name from the table. Each skill's README has its requirements and anything specific to it.

<details>
<summary><strong>Claude Code</strong></summary>

```bash
claude plugin marketplace add ryancharris/skills
claude plugin install <skill>@ryancharris-skills
```

Installs for your user. Works without a GitHub account or SSH key.
To load a plugin directly from a clone, run this from the repository root.

```bash
claude --plugin-dir="$PWD/skills/<skill>"
```

</details>

<details>
<summary><strong>pi</strong></summary>

```bash
pi install git:github.com/ryancharris/skills
```

Installs every skill declared in this repo, and any pi extension a skill ships. Works without a
GitHub account or SSH key. Remove with `pi remove git:github.com/ryancharris/skills`.

</details>

<details>
<summary><strong>Any other agent, or editable files</strong> (manual updates)</summary>

```bash
git clone https://github.com/ryancharris/skills
cd skills
mkdir -p ~/.agents/skills
ln -s "$PWD/skills/<skill>" ~/.agents/skills/<skill>   # or: cp -r skills/<skill> ~/.agents/skills/
```

Codex, pi, and opencode read `~/.agents/skills/`. Use `~/.claude/skills/` for
a manual Claude Code install. Run `git pull` in the clone to update a symlinked
skill. For a copied skill, update the clone and copy the skill again. Use the pi
package to load any extensions that a skill ships. See [Codex skill locations](https://learn.chatgpt.com/docs/build-skills#where-codex-loads-local-skills).

</details>

Use the skills directly after installation. Any compiled code they need ships with the skill.

## Support

This is maintained by one person on a best-effort basis, with no response-time promise.

- Bug reports, feature requests and questions: [GitHub Issues](https://github.com/ryancharris/skills/issues/new/choose), using the issue forms. GitHub Discussions are off.
- Security reports: use GitHub's private vulnerability reporting, not a public issue. See [SECURITY.md](SECURITY.md).

## For contributors

### Layout

```
<repo root>
├── skills/
│   ├── job-board/         # one skill per directory; self-contained
│   │   ├── SKILL.md           # required: frontmatter + instructions
│   │   ├── .claude-plugin/plugin.json
│   │   ├── dist/              # compiled JS -- what actually runs
│   │   ├── src/               # TypeScript source
│   │   ├── tests-ts/          # unit, end-to-end, live (opt-in), golden-vector
│   │   ├── references/        # detailed docs loaded on demand
│   │   ├── package.json       # dev-only deps; zero runtime deps
│   │   ├── tsconfig.json
│   │   └── README.md
│   └── where-were-we/     # instructions-only session recap
│       ├── SKILL.md
│       ├── .claude-plugin/plugin.json
│       └── README.md
├── evals/                 # job-board test harness (see below)
├── .github/               # CI workflow, repo automation
├── .claude-plugin/        # Claude Code marketplace manifest
├── package.json           # pi package manifest; declares the skills (no dependencies)
├── README.md              # this file
├── LICENSE                # MIT, covers the whole repo
├── SCOPE.md               # the bar a change must clear; ideas already rejected
├── CONTRIBUTING.md        # how to file issues and pull requests
├── SECURITY.md            # how to report a vulnerability
├── AGENTS.md              # instructions for coding agents working in this repo
├── CLAUDE.md              # symlink to AGENTS.md
├── GLOSSARY-MAP.md        # index of each skill glossary
├── .gitleaks.toml         # secret-scanning config
└── .gitignore             # repo-wide; ignores every skill's toolchain dirs
```

`evals/` is a clean-room harness that runs `job-board` through real agents in Docker. It is
run by hand, costs money and calls live boards, and is not needed to use the skill. See
[evals/README.md](evals/README.md).

### Conventions for new skills

Four rules keep skills independent. They exist because the alternative was
measured to break: a shared package name lets one skill shadow another's
imports, and same-named test files collide in a runner's flat namespace.

1. **Name a skill's package after its directory when it has a package manifest.**
   The `job-board` skill uses `job-board-skill`. Keep imports within the skill.
2. **Keep `description` under 200 characters.** It is paid on every model turn
   that considers loading the skill, so it must be tight: what it does, plus
   the trigger. Do not put caveats there; put them in the body.
3. **Make test file names unique across the repo** (`cli.test.ts`, not
   `test.ts`). Test runners collect everything into one namespace when run from
   the root.
4. **Ship zero runtime dependencies.** Dev tooling (typescript, vitest)
   is fine and stays in the repo's ignore list. But a skill that needs a
   third-party package at *runtime* stops being copyable on its own. `job-board`
   compiles to dependency-free JavaScript for exactly this reason.

Verify that a harness can load the skill from a copy, a symlink, and its own
directory. For skills that ship an executable, also run it from a clean copy
with just the shipped files.

### Runtimes

Skills are independent, so each may choose its own runtime:

| Skill | Runtime | Test |
|---|---|---|
| `job-board` | Node.js 20+ (TypeScript source, compiled) | `npm test` |
| `where-were-we` | Agent Skills-compatible harness | Frontmatter validation |

There is no shared language requirement — only the rules above. Dev
dependencies are installed per skill inside its own directory, so one skill's
toolchain cannot affect another's.

### Continuous integration

CI runs on every push and pull request. See [the workflow](.github/workflows/ci.yml).

| Job | What it proves |
|---|---|
| `test (node 20)`, `test (node 22)`, `test (node 24)` | The `job-board` typecheck and offline suite pass on the minimum and newer Node versions |
| `dist matches src` | The committed `job-board` JavaScript matches a rebuild from its source |
| `runs standalone (no node_modules)` | The `job-board` CLI runs from a clean copy without installed dependencies |
| `SKILL.md is valid` | Both skills have valid frontmatter for discovery |
| `eval grader (offline)` | The `job-board` evaluation harness passes its offline tests |

**CI never touches a live API.** The `job-board` live tests are under
`skills/job-board/tests-ts/live/` and run only when `JOBSEARCH_LIVE_TESTS=1` is set (the flag keeps its former name; see [`AGENTS.md`](AGENTS.md)).
The search tests also need their own `LIVE_<PROVIDER>_API_KEY` variable, and none of
these is set in CI. `tests-ts/setup.ts` blocks outbound requests in every non-live run.
Live tests are for deliberate manual runs.

The `dist matches src` job matters because `dist/` is committed: the compiled
JavaScript is what users run, so a stale build would ship code nobody reviewed.

### Testing

Run the `job-board` tests from its skill directory.

```bash
cd skills/job-board && npm test       # offline; never touches the network
cd skills/job-board && npm run test:live   # real ATS APIs; opt-in
```

Run the `where-were-we` frontmatter check from the repository root.

```bash
node skills/job-board/scripts/validate-skill.mjs skills/where-were-we
```

### Contributing

Read [SCOPE.md](SCOPE.md) for the bar a change must clear, and
[CONTRIBUTING.md](CONTRIBUTING.md) for how to file issues and pull requests.

### Adding a skill

Create a directory whose name matches the skill's `name` frontmatter field, then
add a `SKILL.md`:

```markdown
---
name: my-skill
description: What it does, and when to use it. This drives model routing, so
  state both the capability and the trigger conditions.
---

# My skill

Instructions the agent follows once the skill is loaded.
```

Keep `description` specific enough to distinguish the skill from its neighbours —
that string is all the model sees before deciding to load it.

Add the skill to the catalog above, [the glossary map](GLOSSARY-MAP.md),
the Claude Code marketplace in `.claude-plugin/marketplace.json`, the pi
package in `package.json`, and CI frontmatter validation. Put install and use
instructions in the skill's README, and include its license and changelog.
