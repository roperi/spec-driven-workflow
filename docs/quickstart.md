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

## Starting from an idea

If you begin with an idea rather than an objective in a repository, follow
these stages in order. Each stage ends at a decision that is yours, so you can
always tell where the work is and what comes next. Work that already starts from
an issue in an existing repository gains no extra step: skip this section.

1. **Idea.** Say what you want in plain words. SDW does not need a repository
   for this stage. You decide: pursue it, park it, or reshape it.
2. **Protect secrets.** Before any experiment, make sure Git ignores secrets.
   With no repository yet, create the project folder and run `git init` first.
   Add `.env`, `.env.*`, and key or credential files to `.gitignore`, then
   confirm with `git check-ignore -v .env`. You decide: which files hold
   secrets.
3. **Experiments.** Run throwaway tries in a scratch folder or branch to answer
   one question each, using only ignored secret files. Keep the notes; do not
   treat the experiment code as the product. You decide: what each experiment
   must answer and when it has answered it.
4. **Repository setup.** Settle the private and public repository names, make
   the checkout folder match, and apply your project scaffolding, if you use
   one. Install SDW with `install.sh` once the repository is right. You decide:
   the names and visibility.
5. **Project context.** The first normal work item drafts a constitution and
   technical context with you and stops once for your approval (see above).
   You decide: keep, adapt, or reject each default article, or decline.
6. **Assess.** Optional. Ask whether the work is worth doing; the agent stops
   for your go, clarify, or stop. You decide: go, clarify, or stop.
7. **First issue.** Publish the issue on your issue template, then point SDW at
   it. You decide: the issue's outcome and acceptance bar.

Early work that happened before the issue (notes, an early SDW work item, a
branch with an informal name) moves onto the issue by hand. There is no rename
command, and `check` requires `work_id` in `next.md` to match the directory
name, so:

```bash
git mv .sdw/work/<early-id> .sdw/work/<issue-id>
git branch -m <early-branch> <issue-branch>
```

Then set `work_id: <issue-id>` in `next.md`, and record the former work ID and
former branch name in `handoff.md` (in `next.md`'s Work context when the work
item keeps no `handoff.md`). Run `node .sdw/sdw.mjs check .sdw/work/<issue-id> <activity>`
with the activity for the item's current stage (for example `plan` while
planning is unfinished); the helper needs both arguments. A leftover
`work_id` mismatch is reported there until it is fixed.
