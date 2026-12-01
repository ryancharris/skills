# where-were-we

Pick up an existing conversation with a recap of where you started, what you
decided, the current plan, and what is done or still open. The skill uses the
session context your agent can access. It has no runtime dependencies.

## Install

### Claude Code

```bash
claude plugin marketplace add ryancharris/skills
claude plugin install where-were-we@ryancharris-skills
```

### pi

```bash
pi install git:github.com/ryancharris/skills
```

This installs the skills declared in the repository's pi package.

### Codex, opencode, and other manual installs

Clone the repository and link the skill into your agent's skills directory.

```bash
git clone https://github.com/ryancharris/skills && cd skills
mkdir -p ~/.agents/skills
ln -s "$PWD/skills/where-were-we" ~/.agents/skills/where-were-we
```

To copy the skill, run `cp -r skills/where-were-we ~/.agents/skills/` in place of
the symlink command. For a manual Claude Code install, use `~/.claude/skills/`
in place of `~/.agents/skills/`. Run `git pull` in the clone to update a symlinked
install. For a copied install, update the clone and copy the skill again.

## Use

Ask “Where were we?” in the conversation you want to recap. For another
conversation, provide its transcript or summary if your agent cannot access it.
You can invoke it directly with `$where-were-we` in Codex,
`/where-were-we:where-were-we` with the Claude Code plugin, or
`/skill:where-were-we` in pi. Ask separately when you want to resume the work.
