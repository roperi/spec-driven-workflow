# Codex, OpenCode, and Claude Code integrations

Spec Driven Workflow keeps the full instructions in `.sdw/agents/`. The
renderer derives native files from those exact bodies. It does not select a
model, reasoning setting, permission mode, external service, or global
configuration. The repository instruction surfaces route an explicit SDW request
to `sdw.workflow`, the primary entrypoint that creates the work item and initial
artifacts from your objective: the managed `AGENTS.md` block for Codex and
OpenCode, and `.claude/rules/sdw.md` for Claude Code.

## Codex CLI

Codex project custom agents use `.codex/agents/<name>.toml` with `name`,
`description`, and `developer_instructions`. SDW omits model and reasoning
fields so the active user or harness configuration remains authoritative. The
official schema and project-scoped config rules are documented in the [Codex
configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)
and [custom agent documentation](https://learn.chatgpt.com/docs/agent-configuration/subagents).

The direct primary-session route is:

```sh
codex --cd . "Use SDW for work item fix-login-timeout: Fix the login timeout."
```

Codex also loads repository `AGENTS.md` guidance, so a plain-language SDW request
works from an ordinary session. Start the session from the repository root or pass
the directory explicitly; keep model and reasoning choices in the normal Codex
configuration. The generated `.codex/agents/` files are available to native Codex
delegation. Codex's primary CLI does not provide a project-agent selector, so its
route uses the repository bootstrap plus a goal-only prompt. The sdw.workflow
instructions perform the work-item initialization; sdw.resume continues an
existing work item.

## OpenCode

OpenCode project agents use `.opencode/agents/<name>.md` with YAML frontmatter
and a Markdown body. SDW emits `mode: primary` and leaves model and permission
fields unset, so the active OpenCode configuration remains authoritative. The
current V2 [agent format](https://opencode.ai/v2/docs/agents/) and
[instruction discovery](https://opencode.ai/v2/docs/instructions/) are the
source for this adapter.

The direct primary-session route is:

```sh
opencode run --dir . "Use SDW for work item fix-login-timeout: Fix the login timeout."
```

OpenCode combines project `AGENTS.md` instructions with the active agent, so a
plain-language SDW request is enough from an ordinary session. The generated
`.opencode/agents/` files provide a native primary-agent surface when you want to
pin the entrypoint explicitly:

```sh
opencode run --dir . --agent sdw.workflow "Use SDW for work item fix-login-timeout: Fix the login timeout."
```

The direct `opencode run` route does not spawn a child agent. The
[OpenCode CLI reference](https://opencode.ai/docs/cli/) documents `run`,
`--dir`, and `--agent`.

## Claude Code

Claude Code project agents use `.claude/agents/<name>.md` with YAML frontmatter
and a Markdown body. SDW emits only `name` and `description`; the body is the exact
canonical prompt, and model, tool, permission, and hook fields are left unset, so
the active Claude Code configuration remains authoritative. The
[subagent reference](https://code.claude.com/docs/en/sub-agents) documents the
agent format and the required `name` and `description` fields.

Claude Code also receives `.claude/rules/sdw.md`, a project rule containing the
same short activation guidance as the `AGENTS.md` block. Under the default
project setting source it loads at launch independently of whether Claude reads
`CLAUDE.md`, `AGENTS.md`, or both. SDW does not create or modify `CLAUDE.md`. The
rule routes an explicit SDW request to `.sdw/agents/sdw.workflow.md` or
`.sdw/agents/sdw.resume.md`, and tells the agent not to activate SDW for
unrelated requests. See the
[memory documentation](https://code.claude.com/docs/en/memory) for how project
rules and instruction files load.

The goal-only route is the recommended default:

```sh
claude -p "Use SDW for work item fix-login-timeout: Fix the login timeout."
```

The explicit primary-agent route mirrors the OpenCode selector:

```sh
claude --agent sdw.workflow -p "Fix the login timeout."
```

Claude Code replaces its default system prompt with a custom agent's body when
`--agent` is used, so the goal-only route keeps the normal Claude Code behavior
and the explicit route is for users who want the SDW prompt as the session
prompt. The [CLI reference](https://code.claude.com/docs/en/cli-reference)
documents `-p`, `--agent`, and the system-prompt flags. The generated
`.claude/agents/` files are also available to Claude Code's native delegation.

## Coordinator skill (opt-in)

SDW ships one optional skill, `sdw-coordinator`: a procedure for one agent that
plans with you and then delegates implementation and review to others. It is
installed only when you ask with `--skills coordinator`. SDW installs no other
skill and no slash command; the agent files above are the integration.

The installer writes real copies to the folder listed for each selected tool.
Whether a tool then discovers the skill is a separate claim. What was observed
(2026-12-01 with the skill placed in a repository by hand, unless dated
otherwise):

| Tool | Copy installed at | Skill discovery |
| --- | --- | --- |
| Codex | `.agents/skills/sdw-coordinator/` | Observed (Codex CLI 0.172.0), one session: listed and loaded as a project skill |
| Claude Code | `.claude/skills/sdw-coordinator/` | Observed (2.1.333), one session each: not listed with the skill only under `.agents/skills/`; listed and loaded through `.claude/skills/`, via a symlink. Observed (2.1.348, 2026-12-16), one session: the installer-written copy was listed and loaded |
| OpenCode | `.agents/skills/sdw-coordinator/` | Not observed: the run failed with a provider authorization error before the model answered |

With both groups of tools selected the same files appear in both folders. The
quick start covers keeping, removing, and migrating a copy made by hand.

## Evidence boundary

The native file format, the direct route, and a live model run are separate
claims. Format and route are checked from the generated files themselves; a
live harness run is verified separately with the harness binary and reported
with its versions and results.
