# Spec Driven Workflow

Spec Driven Workflow (SDW) keeps an AI coding agent's work in your repository,
not in the agent's session. The agreed scope, plan, decisions, evidence, and next
action are plain Markdown files in one predictable place. If a session is cut off,
or you want a second opinion, open the same repository in another coding agent or
with another model and continue from those files.

Use it for work that outlasts one session, or that you want to be able to inspect
afterwards. [Go to the quick start.](#quick-start)

The lifecycle is one resumable flow:

```text
plan → implement → validate → review → deliver
```

`sdw.plan` writes the scope, specification, plan, and tasks in one stage and
stops for your approval of the plan, unless your request was already precise and
authorized the work. The first normal work item in a
project also drafts its project context (a constitution and technical context)
and stops once, before the scope, for your approval of those files, which you may
decline instead. When you are unsure whether the work
is worth doing, it can open with an optional assess step that ends in a go,
clarify, or stop decision for you.

## What you get

- **Continuity across sessions, models, and tools** — the records and `next.md`
  carry the agreement, progress, authority, and next action, so work resumes in a
  fresh session or a different harness without the old chat. A dependency-free
  helper checks record shape and resume; it never infers approval from prose.
- **A spec-driven lifecycle** — explicit stages and artifacts, with review kept
  as its own candidate-based responsibility.
- **Human authority and explicit stops** — planning-only handoffs and authorized
  delivery; the agent is instructed to get your say-so before publishing,
  merging, or deleting work, and a saved stop survives the handoff. See
  [which rules are enforced](docs/reference.md#which-rules-are-enforced).
- **Reality-based validation** — checks matched to the change, exact evidence,
  honest limitations, and bounded repair instead of weakened requirements.
- **Proportional rigor** — compact records for small work and an explicit
  hardened profile for safety-boundary work, with project context reused across
  work items.
- **One workflow, many tools** — canonical prompts projected natively into Codex,
  OpenCode, and Claude Code and readable as plain Markdown by any other tool.
- **Isolated parallel work** — separate worktrees and work IDs to compare
  alternatives or build pieces, with deliberate selection and integration.

## Quick start

Run this inside the Git repository you want SDW to work in:

```bash
cd your-project
curl -fsSL https://raw.githubusercontent.com/roperi/spec-driven-workflow/main/install.sh | bash -s -- --tools codex,opencode,claude
```

Then open your coding agent in that repository and give it the objective in plain
language. For example:

> Use SDW for work item fix-login-timeout: Fix the login timeout.

- **Codex** — start `codex` in the repository and paste the request.
- **OpenCode** — start `opencode` and paste the request.
- **Claude Code** — start `claude` and paste the request, or use
  `claude --agent sdw.workflow` to select the entrypoint explicitly.

`fix-login-timeout` is the work ID: a short name you choose for this piece of
work. The agent creates `.sdw/work/fix-login-timeout/` and writes its records
there. You do not run a helper command to start. An issue is optional and a
remote is not required: with no remote, the work ends on a reviewed branch that
you merge.

On a first run, expect the agent to stop and wait for you:

1. **Project context.** For normal work, it drafts a constitution (rules the
   project must keep) and a technical context, and asks you to approve them. You
   can decline instead.
2. **The plan.** It presents the scope, specification, plan, and tasks. Reply in
   the same chat with your changes, or approve it, for example: "I approve the
   plan."

Small work is recorded compactly and skips the project context step. A request
that is precise and already authorizes the work can skip the plan stop. Ask for
planning only and the agent stops after the plan, noting that in `next.md`.

SDW requires Node.js 18 or newer and an ordinary Git repository; the one-line
installer also needs `curl` or `wget`. The `--tools` list selects which native
projections to generate, so pass only the tools you use. Add
`--skills coordinator` to also install the optional coordinator skill; see the
[quick start](docs/quickstart.md). The installer writes the
helper and canonical prompts under `.sdw/`, the selected native files, the
managed `AGENTS.md` block, and Claude's `.claude/rules/sdw.md` discovery rule. It
never creates or modifies `.sdw/work/` or your files in `.sdw/project-context/`
(a fresh install adds only a `README.md` notice there), and it does not change
credentials, permissions, models, or global tool settings.

Prefer a terminal command instead? The [quick start](docs/quickstart.md) and
[integrations guide](docs/integrations.md) show the `codex`, `opencode run`, and
`claude` forms.

## How it works

```mermaid
flowchart LR
  A[You give an objective] --> B[Plan]
  B --> C[Implement]
  C --> D[Validate]
  D --> E[Review]
  E --> F[Deliver]
  N[(Records and next.md)]
  B & C & D & E & F -.save.-> N
  N -.resume in the same or another agent.-> R[Next step]
```

Each work item lives in `.sdw/work/<work-id>/`. Records are created as their
responsibility occurs, and `next.md` states the next responsibility, whether the
work is ready or waiting, and what remains. A new session reads `next.md` and the
relevant artifacts before continuing, so continuity comes from files rather than
chat history.

The agent is instructed to stop where you tell it to, and to publish, merge, or
delete work only with your explicit authority. These are instructions, not
locks. An upstream approval authorizes work rather than proving it correct.

## Supported tools

SDW is not tied to one coding agent. Native integration today covers Codex,
OpenCode, and Claude Code, rendered from the same canonical prompts, so work
started in one can be resumed in another. Other tools can read the canonical
Markdown prompts directly. See
[integrations](docs/integrations.md) for the projected files and route details.

## How SDW compares

Spec-driven development is an established space, and these tools share a common
premise: agree the intent in writing before implementing, and keep the artifacts
with the project. The differences are mostly in what you run, which agents it
plugs into, and where the work lives.

| Tool | What it is | Works with | Process | State and continuity |
| --- | --- | --- | --- | --- |
| **SDW** | Markdown records + dependency-free Node helper (MIT) | Codex, OpenCode, and Claude Code natively; any tool can read the canonical prompts | Full lifecycle `scope → … → deliver` with explicit stops; compact or hardened rigor | Repo files under `.sdw/work/`; resume across sessions, models, and supported tools through `next.md` |
| [Spec Kit](https://github.com/github/spec-kit) | Python CLI + agent skills (MIT) | Many agents through integration keys | `constitution → specify → plan → tasks → implement → converge`, plus bug-fix and idea-assessment extensions | Project artifacts under `.specify/`; specs evolve over time |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | CLI + agent skills (MIT) | 30+ agents | `explore → propose → apply → archive`; lighter, revisable artifacts | `openspec/` specs and per-change folders; optional shared Stores (beta) for cross-repo planning |
| [Superpowers](https://github.com/obra/superpowers) | Plugin and skill library (MIT) | Many agents and IDEs | Auto-triggered `brainstorm → plan → worktree → subagent or inline TDD execution → review → finish branch` | Design docs, plans, and git worktrees |
| [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) | Skills CLI, plugins, and modules (MIT) | Skills-capable tools | Right-sized `clarify → plan → build/verify → learn`, with specialized agent perspectives | Tickets, specs, and shared planning documents under `_bmad-output/` |
| [GSD Core](https://github.com/open-gsd/gsd-core) | Node installer + command and agent bundles (MIT) | Claude Code, Codex, OpenCode, Copilot, Cursor, Windsurf, and more | Per-phase `discuss → plan → execute → verify → ship` | `STATE.md` and `CONTEXT.md` under `.planning/` survive session boundaries; fresh-context subagents |
| [Kiro](https://kiro.dev) | Integrated IDE, CLI, web, and mobile product (proprietary, AWS) | Its own surfaces; ACP, `AGENTS.md`, and Skills | Specs `requirements → design → tasks`, with parallel task execution and, in the IDE, property-based checks | Project specs and cloud sessions; steering files sync across its surfaces |

*Summary of each project's public documentation as of December 2026; not a
ranking, and the details are changing. Each name links to its project.*

## Documentation

- [Quick start](docs/quickstart.md)
- [Command and stage reference](docs/reference.md)
- [Integrations](docs/integrations.md)
- [Customization](docs/customization.md)
- [Roadmap](docs/roadmap.md)
- [Product guide](docs/README.md)

## Contributing and license

Report bugs and propose features through the [contributing
guide](docs/contributing.md). SDW is released under the [LICENSE](LICENSE).
