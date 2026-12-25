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
modified owned files. To see whether installed files were changed, follow
[Checking installed files](reference.md#checking-installed-files). Read
[reference.md](reference.md) for artifact commands.

If `install.sh` or `update.sh` stops partway (a failed write, a full disk, a
killed process), fix the cause and run the same command again. While it writes,
the installer keeps `.sdw/install.pending.json` and prepares each new file beside
its destination as `.sdw-staged-<32 hex characters>`, then renames it into
place, so the rerun can tell what was really written. A stopped run can leave the
record and these temporary files (Git may show them) until a rerun succeeds. Do
not edit, move or delete them in between, including with `git clean`. Without the
record the rerun treats the files already written as yours and stops; with
prepared files deleted it treats a file with exactly the planned content as
written by SDW.

The rerun still refuses modified files, and your own files at a destination the
installer had not yet written, even if their content matches. Known exceptions:

- if a temporary name (128 random bits) collides with an existing file and the
  run is killed, or cannot update its record, right after that failure, the
  rerun can delete that file;
- if you create an empty `.sdw/project-context` folder between a stopped fresh
  install and its rerun, it can receive the project-context notice;
- an empty folder made by a stopped run can remain if the version you rerun with
  no longer ships anything in it.

A file named like a temporary file directly in `.sdw/` is treated as the
installer's own and removed. This recovery does not cover a repository already
stuck from a failure before the record existed, power loss, or two installers
running at once; a rerun with different options is not promised to finish.

## Coordinator skill

`install.sh` and `update.sh` accept `--skills coordinator`, which installs the
optional `sdw-coordinator` skill for the selected tools. Without it, no skill
file is written. See [integrations.md](integrations.md) for where each tool's
copy is written and what has been observed about discovery.

```bash
bash update.sh --skills coordinator
```

The selection is recorded in `.sdw/install.json`. `update.sh` keeps it, and so
does a repeated `install.sh` without `--skills`. `bash update.sh --skills none`
removes it, and dropping a tool removes that tool's copy. Only unmodified files
the installer owns are replaced or removed; an edited one stops the run.

### Moving from a copy made by hand

If you copied the skill into the repository yourself, asking for it stops with
`OWNERSHIP_CONFLICT` and writes nothing, because the installer does not own
those files.

The message names the paths that block your request. Move what is there aside
rather than deleting it: the installer cannot tell what it holds.

1. Check what each path holds:

   ```bash
   ls -ld .agents/skills/sdw-coordinator .claude/skills/sdw-coordinator
   ```

2. If `.claude/skills/sdw-coordinator` is a symlink to the `.agents` folder,
   remove the link (no trailing slash; only the link goes):

   ```bash
   rm .claude/skills/sdw-coordinator
   ```

3. Move every other blocking folder or file out of the skills folders. The
   first command makes a new, empty folder next to the repository each time, so
   nothing kept earlier is overwritten. Run these in one shell, and skip a `mv`
   whose path the message does not name and that is not part of your old copy:

   ```bash
   kept=$(mktemp -d ../sdw-coordinator-kept.XXXXXX) && echo "$kept"
   mv .agents/skills/sdw-coordinator "${kept:?}/agents"
   mv .claude/skills/sdw-coordinator "${kept:?}/claude"
   ```

4. Run `bash update.sh --skills coordinator` (or `install.sh` with `--tools` and
   `--skills coordinator` if SDW is not installed yet), then commit the result.
5. Delete what you moved only after checking that it is your old hand copy with
   nothing to keep.

## Install modes

In `local-only` mode SDW installs a clone-wide `pre-push` guard. It refuses
pushes that send commits adding or changing generated SDW paths, including when
a later commit deletes the path; remove those paths from the commits before
pushing. It allows pushes that only delete an SDW path. The guard does not
protect a fresh clone (hooks are not cloned), `git push --no-verify`, or SDW
content renamed or copied to other paths. If a foreign `pre-push` hook exists or
`core.hooksPath` is set, pushes remain unguarded until you add the printed
snippet at the top of the active hook.

`install.sh` and `update.sh` accept `--mode tracked|records-only|local-only`.
The default, `tracked`, changes nothing about how SDW installs today. The other
two keep SDW files out of Git by writing one marked block into the clone's
`.git/info/exclude`; they do not edit `.gitignore`.

- `tracked`: every SDW file is an ordinary project file.
- `records-only`: the helper, prompts, templates, docs, and generated tool files
  are excluded; `.sdw/work/`, `.sdw/project-context/`, `.sdw/install.json`, and
  the `AGENTS.md` block stay trackable. Use it for private repositories only:
  `install.json` records the source path, so a public repository uses
  `local-only`.
- `local-only`: all of `.sdw/`, the generated tool files, and the coordinator
  skill folders (present only when installed with `--skills`) are excluded, and
  no `AGENTS.md` block is written. The install
  warns that the records now live only on this machine.

Limits to know before you choose:

- The exclusion is local to this clone, and
  a fresh clone has neither the exclusion nor, in `local-only`, any SDW. A
  `local-only` clone has no manifest, so reinstall with
  `bash update.sh --tools <tools> --mode local-only`. Omitting
  `--mode` installs `tracked`, which writes the `AGENTS.md` block and leaves
  every SDW file stageable. A `records-only` clone recovers with plain
  `update.sh`, because its manifest is tracked.
- There is one exclude block shared by every worktree of the clone, while each
  checkout records its own mode. With more than one worktree the block only
  widens, so the widest mode wins; removing it with `--mode tracked` is refused,
  and you narrow it by editing `.git/info/exclude` by hand.
- In `local-only` the records exist only on this machine: you must back them up
  yourself.
- An exclusion does not untrack. If SDW paths are already tracked, the install
  lists them with the exact `git rm -r --cached -- <paths>` command and does not
  run it, stage, or commit.
- `update.sh` keeps the recorded mode; `update.sh --mode <mode>` switches it, and
  `--mode tracked` removes the block. Switching to `local-only` leaves an
  existing `AGENTS.md` block in place and tells you so; remove it by hand if you
  want.

## Starting from an idea

If you begin with an idea rather than an objective in a repository, follow
these stages in order. Each stage ends at a decision that is yours, so you can
always tell where the work is and what comes next. Work that already starts from
an issue in an existing repository gains no extra step: skip this section.
An issue tracker is optional, and a remote is not required. With no remote, work
ends on a reviewed branch that you merge (see the
[reference](reference.md)).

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
7. **First issue.** Optional. If you track work in issues, publish one on your
   issue template and point SDW at it; otherwise give SDW the objective and a
   work ID. You decide: the outcome and acceptance bar.

If you do open an issue, early work that happened before it (notes, an early SDW work item, a
branch with an informal name) moves onto it by hand. There is no rename
command, and `check` requires `work_id` in `next.md` to match the directory
name, so:

```bash
git mv .sdw/work/<early-id> .sdw/work/<issue-id>
git branch -m <early-branch> <issue-branch>
```

Then set `work_id: <issue-id>` in `next.md`, and record the former work ID and
former branch name in `next.md`'s Work context. Run
`node .sdw/sdw.mjs check .sdw/work/<issue-id> <activity>`
with the activity for the item's current stage (for example `plan` while
planning is unfinished); the helper needs both arguments. A leftover
`work_id` mismatch is reported there until it is fixed.
