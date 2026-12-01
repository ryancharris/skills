# Scope

This repo is a set of Agent Skills: self-contained directories that coding agents
(pi, Claude Code, opencode, and other harnesses that read the Agent Skills format)
load on demand. Each skill must be useful on its own. The repo holds the skills and
changes that meet the bar below.

## Repo-wide constraints

Every skill in this repo must:

1. **Be self-contained.** One directory with a `SKILL.md`, as described in the
   [Agent Skills specification](https://agentskills.io/specification), plus the
   scripts, references and assets it needs.
2. **Run with zero runtime dependencies.** Dev tooling is fine. Anything needed at
   runtime ships inside the skill, so the skill can be copied anywhere.
3. **Load three ways:** from a copy in a skills directory, a symlink in one, or
   the skill's own directory. A packaged executable must also run standalone.
4. **Follow the conventions in the root README.** Keep descriptions under 200
   characters, use unique test file names, and name any package after its skill directory.

## The bar for a change

An issue or pull request is accepted when it clears both parts:

1. **Observed failure.** It describes something that went wrong in a real session:
   what was run, what the skill did, and what was expected. A hypothetical
   improvement ("it would be better if...") does not clear this part.
2. **Fits the constraints.** It does not repeat an idea listed under
   "Already decided" below, it is not a configuration option or a
   branch for one harness, and it is not a tweak to suit one person's workflow. Those
   belong in the user's own `AGENTS.md` or `CLAUDE.md`, or in a fork.

Size does not matter. A one-word fix faces the same bar as a rewrite.

## New skills

New skills are welcome and face the same bar. A proposal must name the observed need
in a real session, say why an existing skill cannot meet it, and meet the constraints
above.

## Company discovery

A real session asking for remote engineering roles at Toronto AI startups stalled
because the user had no company names, even though a web search could identify
candidates. An agent may use web search to find a bounded, non-exhaustive candidate
set and pass those names to the existing CLI. The CLI itself still requires names
and does not ship a curated company list.

Candidates are not a ranking or endorsement, sources may be stale or biased,
and unsupported boards must be reported as unreadable rather than excluded
silently. Company sources are not evidence of live postings; ATS board output is.
Do not scrape job aggregators for postings.

## Already decided

Each entry below records one rejected idea and why. A proposal that repeats one needs
new evidence, not a restatement.

### Reading JavaScript-rendered boards with a headless browser

**Rejected.** The skill does not drive a browser to read a board. Workable is the
known case, along with JS-rendered custom career sites.

- **It breaks the zero-dependency rule.** A headless browser is a third-party runtime
  dependency. Rule 4 in the root README says a skill that needs one at runtime stops
  being copyable on its own, which is why `skills/job-board/dist/` exists.
- **Workable has no usable endpoint.** Its careers pages are JS-rendered, and the
  widget API returned an empty job list for every account tested, with no public jobs
  endpoint. The accounts are listed in
  [`skills/job-board/references/ats-endpoints.md`](skills/job-board/references/ats-endpoints.md).

The skill reports the company as unreadable, names the platform, and hands over a
careers query. It never reports "not hiring" from a board it could not read.

### Seeding searches from layoff filings

**Rejected.** `job-board` does not build its company list from WARN Act filings or a
layoff tracker.

An earlier version seeded searches from `kadoa-org/layoffs-tracker` (about 30,430
companies). It was removed after measurement:

1. **WARN cannot express "tech".** The fields are company, workers, states and dates,
   with no industry or occupation. The seed returned Boeing, Walmart, Sodexo, Tyson
   Foods and a school-bus operator.
2. **The seed and the searchable pool are anti-correlated.** The largest filers
   (Amazon, Meta, Google, Intel, Microsoft) resolve on none of the supported ATSes, so
   the most interesting companies were the least searchable.
3. **Low yield.** 8 of 60 recent filers resolved to any board, several of them
   look-alikes that identity verification later rejected.

`--check` starts from a company the user cares about and asks whether it is still
hiring, and for what. The skill does not use the filing data as a name generator
either: the largest filers are the companies it cannot read.

The removed behaviour is described in the history of `skills/job-board/CHANGELOG.md`.

### Scraping LinkedIn or job aggregators

**Rejected.** `job-board` reads ATS job boards directly. It does not scrape LinkedIn,
Indeed, or other aggregators.

- **The ATS is the source of truth.** Aggregators repost listings later, after the
  first wave of applicants. A board shows the role when it opens.
- **ATS data is structured.** Locations, departments, compensation and post dates come
  from the vendor's API. Aggregator pages need HTML scraping that breaks when the site
  changes.
- **Complete.** A board lists every open role at a company, not a ranked subset.

These are product reasons. Any legal or terms-of-service question about scraping those
sites has not been assessed, and this section does not claim it has been.
