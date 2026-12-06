# Quick start

From a checked-out consumer repository, run the public launcher and select the
native projections you use:

```bash
bash install.sh --tools codex,opencode,claude
```

The launcher installs the shared helper and canonical prompts under `.sdw/`,
then renders the selected native files. It does not change global harness
configuration. Keep `AGENTS.md` project instructions; the installer adds one
marker-delimited workflow block. For Claude Code it also adds the
`.claude/rules/sdw.md` discovery rule and does not create or modify `CLAUDE.md`.

Start a work item by asking your agent to do the work using SDW, with the
objective in plain language. The session creates `.sdw/work/<work-id>/` and its
initial artifacts; you do not need to initialize the helper separately.

A fresh install seeds `.sdw/project-context/README.md` with
`Status: not configured` so the gap is visible; it is a notice, not project law.
Install and update also print the next step while it is missing. For normal
work, the first session checks for project context there — a constitution of
durable, checkable articles and a technical context. If either is missing it
drafts both with you, proposes each default article for you to keep, adapt, or
reject, and stops once for your approval before writing the scope. You may
decline instead, and the agent then records
`Status: declined - YYYY-MM-DD - <reason>` in that README on your word. Until you approve
or decline, `check <work> plan` fails. Once a finished constitution exists, each
normal plan must carry a `## Constitution Check` naming the applicable articles.
Compact work does not need this.

For a terminal command instead:

```bash
codex --cd . "Use SDW for work item fix-login-timeout: Fix the login timeout."
```

```bash
opencode run --dir . "Use SDW for work item fix-login-timeout: Fix the login timeout."
```

```bash
claude -p "Use SDW for work item fix-login-timeout: Fix the login timeout."
```

For Claude Code, the goal-only form is the recommended default. You can also pin
the entrypoint explicitly with `claude --agent sdw.workflow -p "<objective>"`;
Claude replaces its default system prompt with the selected agent body in that
form. See [integrations.md](integrations.md).

The generated native agents (`.codex/agents/`, `.opencode/agents/`, and
`.claude/agents/`) are still available if you prefer to pin the `sdw.workflow`
entrypoint explicitly; see [integrations.md](integrations.md).

The primary lifecycle session plans in one stage, `sdw.plan`: it writes the
scope, specification, plan, and tasks together and stops once for your approval
of the plan. If you are unsure whether the work is worth doing, ask it to assess
first; it then stops for your go, clarify, or stop decision before writing any
scope. It must preserve an explicit planning-only stop in `next.md`. For genuinely small work it records the compact
`work.md` shape instead of the normal seven-file set. To inspect a saved handoff
without changing it, run:

```bash
node .sdw/sdw.mjs resume .sdw/work/fix-login-timeout
```

For a small documentation task, the session can create a scope, plan, and
tasks document, stop after planning, and leave `next.md` naming that stop. A
later session reads the handoff, runs the relevant `check` activity, then
continues only after resolving any reported inconsistency.

Ordinary normal work stays standard: the only added planning step is recording
`Assurance profile: standard` in `plan.md`. Hardened work is opt-in for
safety-boundary changes and adds traceability, readiness, and evidence fields;
see [reference.md](reference.md) for the profiles and gates.

Update installed prompts after reviewing the dry run:

```bash
bash update.sh --dry-run
bash update.sh
```

Updates preserve the selected tools from `.sdw/install.json` and refuse locally
modified owned files. Read [reference.md](reference.md) for artifact commands.
