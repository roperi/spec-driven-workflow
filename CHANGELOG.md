# Changelog

All notable user-facing changes to Spec Driven Workflow are documented in this
file.

## [Unreleased]

- **FEAT**: An install or update with the `curl` command now records the public
  commit it came from in `.sdw/install.json`, so you can check your files against
  that commit. The command looks the commit up with `git ls-remote` on
  `github.com` and downloads every file from it. If the lookup fails, the run
  continues from the branch with a note and records an unknown revision (`null`),
  as do custom addresses that do not name a commit.

- **DOCS**: The reference now says which of SDW's rules its code can stop or
  report and which are only instructions to the agent, and how to check whether
  installed SDW files were changed, including what that check misses. Wording
  that made an instruction sound like a guarantee is corrected.

- **FIX**: A work item in a repository with no remote now has a defined end: a
  reviewed work branch with its records committed, claiming no push or pull
  request. You merge it, or grant the agent the merge; after merging, it may delete
  the branch with a safe delete. In a repository with no commits, the agent asks at plan
  approval to make an initial one. An issue is optional and a remote is not
  required. With `automated` or `human` review, which need a pull request, the
  work stops and says so; you can choose `none` or `self` for that work item.
  Repositories with a remote behave as before.

- **FIX**: A work item no longer stays `waiting` after its pull request merges.
  Delivery marks it `complete` on the work branch even when a merge, issue
  closure or publication is still to happen, and records what is owed and by
  whom. `check deliver` now fails a record that is neither `complete` nor
  `abandoned` (parked, interrupted and planning-only closures are unchanged).
  With several pull requests, an intermediate one leaves the item `ready`, and
  resume confirms the merge before starting work that builds on it. The optional
  coordinator skill (0.5.0) checks the records before every merge. Existing
  records are not rewritten. A pull request closed without merging leaves its
  record `complete`, so check the pull request itself.

- **FIX**: Installing or updating from a remote source no longer leaves a
  `sdw-installer-render-*` folder in your temporary directory, whether the run
  succeeds or fails. Folders left by earlier runs are not removed and can be
  deleted.

- **DOCS**: The quickstart's steps for renaming a work item now record the
  former work ID and branch name in `next.md`, without naming a `handoff.md`
  file that SDW does not create.

- **DOCS**: The README now opens with what SDW keeps and why, says where a first
  run stops for you, and shows review and delivery in its diagram.

- **DOCS**: The README's comparison with other tools is updated (December 2026).

- **FIX**: `resume` no longer reports a Git checkpoint inconsistency after you
  commit saved work. Saves now record the changed paths (up to 200), so resume
  still reports saved changes that disappeared without a commit and new
  uncommitted changes. Older saves are reported as not comparable once you have
  committed. The `.git-checkpoint.json` file is local state and should not be
  committed.

- **FIX**: A save now keeps the local `.git-checkpoint.json` file out of Git by
  itself: it adds the file to a `.gitignore` inside the work item, so you no
  longer need to add `.sdw/work/*/.git-checkpoint.json` to your repository's
  `.gitignore` as an earlier entry suggested. An existing item `.gitignore` is
  only appended to (keeping its permissions). If that `.gitignore` is a symlink
  or not a regular file, or your repository's own rules re-include the file, add
  the ignore rule yourself.

- **NEW**: `local-only` installs a clone-wide pre-push guard that refuses
  commits sending generated SDW paths to a remote. Hooks are not cloned, and
  `--no-verify` and renamed content are outside its protection. A foreign hook
  or `core.hooksPath` leaves pushes unguarded until the printed snippet is added
  at the top of the active hook.

- **FIX**: Resume reports `recover`, `ask` or `refuse` from local records and
  Git, including item-related stashes. Questions and unmet conditions stop
  continuation; the verdict cannot establish external state or record truth.

- **FIX**: `install.sh` and `update.sh` work without a local copy of SDW,
  including the `curl ... | bash` command in the README.

- **FIX**: If `install.sh` or `update.sh` stops partway (a failed write, a full
  disk, a killed process), running the same command again now finishes the job.
  Until a run succeeds the installer keeps `.sdw/install.pending.json` and
  temporary `.sdw-staged-*` files beside the files being written; leave them in
  place. Modified files, and your own files where nothing had been written yet,
  are still refused. A repository already stuck from an earlier failure is not
  rescued. Known limits: a kill or failed write right after a temporary-name
  collision can let the rerun delete the colliding file; an empty
  `.sdw/project-context` folder you create before the rerun can receive the
  notice; an empty folder from the stopped run can remain if the newer version
  no longer ships anything in it.

- **NEW**: `install.sh` and `update.sh` accept `--skills coordinator` to install
  an optional skill that coordinates a work item across an implementing and a
  reviewing agent. It is never installed without the flag; `update.sh` keeps the
  choice and `--skills none` removes unmodified copies. If you copied this skill
  into a repository by hand, the installer stops and names the paths in the way.
  Move those folders or files aside and keep them until you have checked that
  nothing in them is needed; an old symlink to the copy can simply be removed.
  Then rerun. Claude Code was observed loading an
  installer-written copy and Codex a hand-placed one; OpenCode was not observed.

- **NEW**: Work records may opt into explicit implementer/reviewer harness,
  provider, and model identities with pre-approved role fallbacks and provider
  independence check. Resume reports owner-bound UTC availability windows;
  expiry does not authorize the blocked stage. Older records retain their
  existing behavior.

- **FIX**: `reads` and `resume` exclude conventional likely credential
  filenames from the authorized read inventory and report them separately,
  regardless of surrounding prose or path spelling.

- **FIX**: Resume resolves an exact work item across local worktrees and
  branches, compares copies before continuing, and stops on disagreements or
  branch-only records. Local reconciliation leaves squash/rebase/deletion
  ambiguity unknown. Valid saves capture generated Git checkpoints, and resume
  reports branch, non-descendant HEAD and Git status drift without granting
  authority or contacting a remote.

- **NEW**: `install.sh` and `update.sh` accept `--mode tracked|records-only|local-only`
  for repositories that must not carry SDW files. `records-only` excludes the
  helper, prompts, and generated tool files but keeps your work records
  trackable (for private repositories); `local-only` excludes everything,
  writes no `AGENTS.md` block, and warns that the records then live only on this
  machine and need your own backup. The exclusion goes in your clone's
  `.git/info/exclude`, so a fresh clone must reinstall, and it does not untrack
  files already in Git: the install lists them with the `git rm -r --cached`
  command and never runs it. The block is shared by every worktree of the clone
  and only widens there. The default behaves as before.

- **NEW**: Planning now has one rule for when you are present: the agent asks
  only the questions that matter, shows a short plain-language preview of the
  scope, approach, and tasks, and takes your reaction before writing the full
  planning package. A precise, already authorized request skips the preview, and
  plan approval stays the one gate. The quickstart also gains "Starting from an
  idea": the stages from a raw idea to the first issue (secrets ignored in Git
  before the first experiment, repository setup, project context, optional
  assess), each naming your decision, and the manual steps to move early work
  onto an issue once it exists. Work that starts from an issue gains no step.
  No helper check changes.

- Agents no longer reword, narrow, or widen your recorded `## Agreement` in
  `next.md`. New authority or a changed condition is added beside your words with
  its source, and unclear words come back to you. No helper check changes.

- **BREAKING**: Project context is now part of normal planning. The
  constitution worksheet proposes six written default engineering articles (Test
  First, Library First, Command-Line Interface, Simplicity, No Needless
  Abstraction, Verify Against Real Things) that you keep, adapt, or reject with a
  reason, plus at most three of your own; process rules that SDW already
  enforces are no longer articles, and the technical-context worksheet gains
  `Working agreements`. Agents now read both context files: `reads` and `resume`
  list them, `sdw.implement`, `sdw.validate`, and `sdw.review` read the
  constitution itself, and the `AGENTS.md` block says to read both before
  changing code (it does not start SDW). After you run `update`, a project
  missing either file, or holding a draft that still has a `TODO`, `TBD`, or
  `FIXME` line, fails `check <work> plan` for normal work until you approve both
  files or decline by having the agent record
  `Status: declined - YYYY-MM-DD - <reason>` in `.sdw/project-context/README.md`.
  Planning drafts both files with you and stops once for your approval before
  writing the scope. Compact work, closing work, handoffs, and completed items
  are not blocked; other checks, `start`, and `resume` only warn. A draft no
  longer requires a plan's Constitution Check; a finished constitution does.
  `install` and `update` print the next step while context is missing and never
  create or change your context files. Existing context files are not edited.

- **NEW**: A work item can now be delivered through several pull requests.
  When your plan splits the work, `sdw.plan` records the slices, their order, and
  which pull request is the last. Each earlier pull request is delivered without
  closing the item: it is checked with `check review` and `check handoff`, writes
  no retrospective, and leaves `next.md` open for the next slice. The last pull
  request closes the item as before, and an item is still only `complete` when
  every task is checked. `review.md` keeps one section per published pull
  request, and `sdw.resume` picks up the next slice after a merge.

- **FIX**: When `check deliver` stops on unfinished tasks, its message now lists
  them and points to the real options. It no longer suggests listing the
  unfinished tasks in `next.md` to be let through, which was never accepted.

- **BREAKING**: One planning stage, `sdw.plan`, replaces `sdw.scope`,
  `sdw.spec`, `sdw.plan`, and `sdw.task`, so SDW ships seven prompts instead of
  ten and the lifecycle is `plan → implement → validate → review → deliver`. It
  writes the scope, specification, plan, and tasks in one run and stops once,
  for your approval of the plan; it no longer stops separately to agree the
  scope or before breaking the plan into tasks, though you can still ask it to.
  The four records stay separate files. The old names are rejected with a hint
  and are not aliased: edit a saved `next_agent` to `sdw.plan` once, and use
  `check plan`, which now covers the whole planning package including
  `tasks.md`, in place of `check scope`, `check spec`, and `check task`.
  `update.sh` removes the retired files; a locally modified one stops the update
  with the usual ownership conflict.

- **NEW**: When you are unsure whether work is worth doing, `sdw.plan` can open
  with an optional assess step, recorded in a new optional `assess.md`. It fixes
  pass marks before looking at evidence, may do small throwaway evidence work
  that is never merged, and always stops for your go, clarify, or stop decision.
  A stop closes the work item honestly as `status: complete`,
  `closure: planning-only` with only `assess.md` and `next.md`; no scope, plan,
  or tasks are written. `check` validates the structure of `assess.md` only and
  never judges its evidence.

- **BREAKING**: One stage, `sdw.deliver`, replaces `sdw.publish`, `sdw.finalize`,
  `sdw.retrospect`, and `sdw.wrap`, so SDW ships ten prompts instead of thirteen.
  It publishes the accepted candidate, closes the records on the work branch after
  CI and before external review, and merges, syncs, and cleans only as authorized;
  nothing is written after the merge, so no second records-only pull request is
  needed. The old names are rejected with a hint and are not aliased: edit a saved
  `next_agent` to `sdw.deliver` once, and use `check deliver` in place of the four
  old checks. `update.sh` removes the retired files; a locally modified one stops
  the update with the usual ownership conflict. A project can now state how it
  delivers once, in a `## Delivery` section of
  `.sdw/project-context/technical-context.md` (review mode, CI handling, who
  merges, issue closure). Merge, issue closure, external publication, and deletion
  beyond sync and clean are never assumed without that grant. After plan approval
  the agent stops only for exceptions, not at every stage boundary.

- **NEW**: Project context is now visible and binding in the normal lifecycle. A
  fresh install seeds `.sdw/project-context/README.md` marked
  `Status: not configured`; it is a notice, never a placeholder constitution, and
  is not managed by `update`. Plan templates gain a `## Constitution Check`, and
  when a checkout has `.sdw/project-context/constitution.md`, `check` and
  `resume` require a meaningful `## Constitution Check` in `plan.md` (structure
  only; compliance is not judged). Existing normal plans in such a checkout need
  the section, and a plan that predates the constitution can say so honestly.
  Compact work and checkouts without a constitution are unaffected.

- **FIX**: `reads` and `resume` no longer report an existing directory named in a
  work record, without a trailing slash, as "not found". The directory is not
  expanded or added to the authorized read set; missing files and directories are
  still reported, and symlinked or ambiguous locators keep their diagnostics.

- **FIX**: `update --dry-run` now reports `Unchanged .sdw/install.json` when the
  rendered manifest already matches, so a clean install can be distinguished
  from a modified one. A hand-edited recorded file with a rewritten manifest
  hash is still reported. A symlinked `.sdw/install.json` is rejected like every
  other managed destination before comparison, so it is never reported as
  unchanged.

- **FIX**: The durability check for a deleted work branch is stricter. When the
  recorded branch is absent, `check` and `resume` now accept the default branch
  only if it holds the work item's `next.md` with identical content; a branch
  deleted without merging no longer passes because an earlier copy of the record
  reached the default branch. A different version is reported and fails closed.

- **FIX**: A work branch deleted after the normal merge-and-clean cycle no longer
  makes durability fail. When the recorded branch is absent, `check` and `resume`
  resolve the work item's current path — including an archive path — in a locally
  resolved default branch and report a local-evidence-only note; they fail closed
  when no default contains it or no default resolves. `reconcile` remains
  remote-only, candidate pins stay exact, and no merge is claimed.

- **CHANGE**: A reviewed, published pull request is now the default endpoint for
  a normal work item. Finalize, retrospect, wrap, and any project archive move
  happen on the work branch before the merge; the pull request records the human
  merge, so a second records-only pull request is no longer needed. Closure
  records ride the final review-feedback push, `check wrap` is an agent
  self-check rather than a CI or merge gate, and small PR-ending work can use the
  compact path. An agreement that explicitly names a merge, issue closure, or
  publication as the endpoint still requires human confirmation, and post-merge
  bookkeeping rides the next change's branch or the project's documented route.
  Archived work is `status: complete` plus `next_agent: none`, archived on the
  work branch before merge. No new closure value, command, field, or stage is
  added.

- **NEW**: Substituting an agreed part of the work is now a decision for its
  owner. Replacing anything the agreement names — a provider or endpoint, a
  model, an external service, an account, a credential, or a data source — must
  be put to the owner plainly, with a recommendation, before the substitute is
  used, and is never reported afterwards as a completed fact. A simulated,
  fixture, or documentation result counts as the first useful demonstration only
  when the real dependency genuinely cannot be obtained within current authority
  — not because it has merely not been arranged yet — and the records then state
  why it is unavailable, who owns it, and what ends the exception; the first
  result is presented to its recipient with a way to see or run it, which is not
  an approval gate. Accepting a delegated or repair report includes checking it
  against the agreement's binding constraints and decisions, and review asks
  whether the recipient was shown the first checkpoint and treats an unexcepted
  simulated one as a finding. No new section, record field, command, or stage is
  added.

- **NEW**: Work items now define evidence retention. A work item tracks the
  canonical records and only the small supporting files a record cites or a test
  reads; raw or bulk output stays in a repository-ignored location (suggested
  `evidence/raw/`, ignored by a committed `.gitignore`) or an external archive,
  and records cite it by a path, ref, or tag plus a hash. Source and build trees
  are never copied, and tracked records remain enough to resume without the
  bulk. `sdw.implement`, `sdw.validate`, `sdw.finalize`, and `sdw.wrap` point at
  the rule. `check` and `resume` print a non-blocking evidence budget warning
  when one tracked evidence file exceeds 1 MiB, tracked evidence exceeds 20 MiB
  or 500 files, or a tracked evidence file is byte-identical to a tracked file
  outside the work directory; exit codes are unchanged.

- **BREAKING**: The lifecycle responsibility `execute` is renamed to
  `implement`. The agent `sdw.execute` becomes `sdw.implement`, the helper
  activity `execute` becomes `implement`, and the lifecycle is now
  `scope → spec → plan → task → implement → validate → review → publish →
  finalize → retrospect → wrap`. There is no alias: a saved
  `next_agent: sdw.execute` and `check ... execute` are rejected with an error
  that names `sdw.implement` / `implement`. `update.sh` removes the old managed
  `sdw.execute.*` files and installs `sdw.implement.*` for every selected tool,
  but it never edits your work records — change each in-flight
  `.sdw/work/*/next.md` `next_agent` line to `sdw.implement` yourself. A locally
  modified old managed file is still refused rather than deleted.

- **FIX**: The installed Claude discovery rule (`.claude/rules/sdw.md`) now ends
  with a trailing newline. Repositories whose formatter enforces a final newline
  no longer rewrite the generated file, so Claude support installs and updates
  cleanly through pre-commit hooks. The rule content and all other behavior are
  unchanged.

- **NEW**: Claude Code is now a native integration. `install.sh --tools claude`
  projects all thirteen canonical prompts to `.claude/agents/sdw.*.md` with only
  `name` and `description` frontmatter, and installs `.claude/rules/sdw.md` as
  the Claude discovery and activation rule. The rule reuses the existing managed
  bootstrap text, so Claude can find `.sdw/agents/sdw.workflow.md` and
  `.sdw/agents/sdw.resume.md` independently of `CLAUDE.md`/`AGENTS.md`
  resolution. `update.sh` preserves the recorded selection and ownership
  behavior, and `codex,opencode,claude` can be selected together. Documented
  routes are the goal-only `claude -p "Use SDW ..."` form and the explicit
  `claude --agent sdw.workflow` form, with the caveat that a custom agent body
  replaces Claude Code's default system prompt. No model, permission,
  extension, hook, settings, `CLAUDE.md`, or skill files are managed, and the
  canonical workflow content is unchanged.

- **NEW**: Work-directory layout is now defined and drift is visible. The top
  level of `.sdw/work/<work-id>/` holds only the canonical artifacts in use plus
  an optional `README.md`; every supporting record — decision memos, findings,
  change tables, superseded handoffs, raw logs — lives under `evidence/` and is
  linked from the canonical records by that path. `evidence/decisions/`,
  `evidence/findings/`, and `evidence/history/` are a suggested, non-mandatory
  sub-layout. At wrap, durable knowledge a future unrelated task would need is
  promoted to project-owned documents and linked from `validation.md` or
  `retrospect.md`. `check` and `resume` print a non-blocking layout warning that
  names stray top-level files, capped at ten names plus a remainder count; exit
  codes, record schemas, and the authorized read set are unchanged.

- **CHANGE**: Early demonstrable value and understandable design trade-offs — the
  shared lifecycle instructions now make the earliest safe useful observable
  checkpoint explicit without weakening the whole-outcome contract. Every stop,
  handoff, and completion states a plain-language next action (or a clear
  no-action state, with a usable continuation invocation when another session is
  required), and a material decision is explained in plain language: outcome,
  exclusions, operational prerequisites and ongoing burden, simplest credible
  alternative, risks and effort uncertainty, and effect on time to first value.
  The delegation and repair handoff rule separates the whole intended outcome from
  the first useful demonstration, ties each prerequisite to evidence for that
  checkpoint, keeps a safety prerequisite from being waived for early delivery,
  and orders a small complete path before independent breadth. Continuing by
  evidence compares evidence with the next observable checkpoint and changes
  diagnosis, decomposition, or approach under the existing recurrence rules
  without an invented duration, retry count, or budget gate. Stopping and handoff
  owns plain-language continuation, and review context assesses demonstrated
  behavior, prerequisite necessity, and unresolved real boundaries while keeping
  simulations, automated checks, real acceptance, and human demonstrations
  distinct. The scope/spec/plan/task/execute/validate/review prompts carry narrow
  pointers, the artifact templates (including compact `work.md` and `next.md`)
  carry the information in their existing sections, and the constitution worksheet
  gains a checkable Early Vertical Delivery article plus proportional-complexity,
  reality-based-feedback, and informed-decision guidance. Reference and
  customization docs describe the behavior and the deliberate, authorized route
  for a project-specific constitutional amendment and for re-assessing an existing
  plan. No runtime, renderer, installer, record-schema, required-field, stage, or
  model-policy change is introduced.

- **CHANGE**: Continuous SDW delivery — the shared lifecycle instructions now
  route a cause within the authorized lifecycle and let one accountable owner
  resolve implementation, planning, and verification responsibilities without a
  forced restart, delegate, or re-ask; a role name alone is not a handoff, and a
  cause classification changes what the owner does next rather than creating a
  session. Protected verification seeding becomes an explicit, justified choice
  instead of an automatic hardened/cross-context trigger, while the existing
  protected-seed protocol and SHA-256 protection stay binding when chosen.
  Ordinary local defects, fixture contradictions, and repair/reruns stay in the
  same authorized session; a repeated failure changes the diagnosis or approach
  rather than opening a new verification project. Routine command, retry,
  model-call, and execution allowances and budget-extension gates are removed,
  while explicit user limits, actual resource limits, protected artifacts,
  requested independence, and independent-review commitments remain binding.
  Review is bounded — ordinary findings return to the accountable implementer for
  targeted repair and revalidation without a mandatory full planning/review
  cycle, and a material change requires only the affected review scoped to the
  changed boundary. One current handoff is updated in place, and user-chosen
  stage stops plus harness/model changes remain first-class continuations
  recovered from durable records: a session boundary preserves authority the
  agreement already granted to the incoming session but cannot authorize a stage
  the agreement has not granted. The rule is owned once by the shared workflow
  instructions with bounded pointers from the affected stage prompts and matching
  reference guidance; no new stage, agent, record field, parser, ledger, runtime
  mechanism, profile, or model policy is added, and compact/standard/default
  workflows are unaffected.

- **CHANGE**: Fresh-resume guidance now directs agents to discover direct work
  items and recover context for their saved responsibility. The read-only helper
  reports current records and named locators, resolves them against the work
  directory and actual checkout, and diagnoses ambiguity, missing paths and
  symlink components. Explicit necessary pointers remain available without an
  unconditional approval gate. These instructions and inventories do not enforce
  a read sandbox: native observations still showed extra identity probing,
  framework inspection and recursive work/evidence enumeration. This limitation
  is accepted; reliable bounded model reading and efficiency improvements have
  not been demonstrated.

- **CHANGE**: Delegation readiness and cause-aware repair handoffs — the shared
  lifecycle instructions now own one delegation and repair handoff rule. Before
  handing delegated implementation to another session or model, the planning or
  task owner assesses the material decisions and coupled reasoning still left to
  the executor and resolves them with the decision owner, bounds a smaller
  coherent vertical unit with its own observable check, or records why ordinary
  implementation discretion is enough. A task ID, cohesion group, or long list of
  assurance references does not by itself mean a unit fits its executor. A
  blocking finding or failed validation states the original obligation, the
  reproduced failure, the expected result, and the finite evidence that would
  complete it; cause then routes the next responsibility — an ordinary concrete
  defect returns to execution, a missing design or delegation decision returns to
  the planning or task owner, a contradictory, stale, or infeasible check returns
  to the verification author or planning owner, and a genuinely new requirement
  returns to scope and specification. An invalid call, a missing capability, or
  an unrelated error never establishes intended rejection or positive success.
  Recurring failure of the same underlying obligation triggers a lifecycle-owner
  reassessment and a changed handoff rather than an unchanged larger patch list,
  while a genuinely new bounded defect may still return directly to execution;
  there is no universal round count or model-selection rule. Existing records
  carry the requirement, rationale, prior attempts and evidence, unresolved
  decisions with owners, authority, and the exact next action so a fresh model or
  harness can continue, and the handoff stays a pointer rather than a duplicate.
  The rule is proportional and adds no required field, schema, ledger, stage,
  automatic reviewer, or subagent.

- **CHANGE**: Record durability enforcement — a `durability:` prose reason no
  longer lets untracked work records pass `handoff`, `finalize`, or `wrap`.
  Intentional untracking requires a repository `.gitignore` file committed at
  HEAD and unchanged in the working tree. Local/global excludes and uncommitted
  ignore rules do not qualify. A qualifying directory is reported as
  "intentionally untracked"; resolving continuity references and tracked records
  still pass. Records are committed with the work item's branch and pull request
  by default. The helper remains read-only and never stages, commits, or pushes.

- **CHANGE**: SDW now has a default change flow. An agent must never push a
  project's default branch directly — an unconditional rule. Unless the project
  declares a different change flow, project changes (its tracked product,
  content, tooling, or shipped surfaces) land on a feature branch and stop at a
  pull request for you to merge. The workflow's own bookkeeping records are not
  project changes and do not have to go through that feature-branch and
  pull-request route, but they still may never be pushed directly to the default
  branch; how they land follows your project's own bookkeeping or change-flow
  policy. The default branch is found by resolving `origin/HEAD`, falling back to
  a local `main` or `master`, and is never guessed when it cannot be determined. A
  brand-new remote with no default branch follows your documented bootstrap path
  only when that path avoids a direct default-branch push; otherwise the agent
  stops and asks you to initialize the repository. A documented project
  change-flow policy — in project context, your contribution guidance, or an
  equivalent project-owned document — may replace the default landing route, but
  it can never authorize a direct push to the default branch. The rule binds every
  stage that commits, pushes, or opens a pull request.

- **CHANGE**: The two kinds of review are now clearly separate. `sdw.review` is
  the review that happens **before** publication: it records whether it was your
  own context, a fresh one, or a truly independent one, and its `review.md` is
  frozen once the work item is published. Review that happens **after** the pull
  request is published is a separate activity that you drive: the pull request
  itself is its record, and the workflow no longer copies every external comment
  into `review.md`. A deferred, declined, or escalated finding is recorded once in
  the work item's handoff (`next.md`) with an owner and a trigger, and is never
  turned into a per-finding tracker issue automatically. Project context (a
  `constitution.md` and `technical-context.md`) is now requested on the first
  non-trivial work item, and installing or updating never creates or modifies it.

- **CHANGE**: Retrospective scope — a retrospective is now a process
  retrospective only. It records the outcome, what worked, friction, and a few
  bounded improvements that each name an owner and a trigger. Deferred product or
  technical work no longer belongs in the retrospective; it routes to your issue
  tracker and the work item's `next.md` handoff, which closure now names as its
  destination. The shipped retrospective template and the `sdw.retrospect` and
  `sdw.wrap` prompts are consistent with that scope, and older records that still
  use a `## Follow-up` section remain readable: the helper accepts either
  `## Follow-up` or `## Improvements` and still requires one of them.

- **NEW**: Durable continuity records — a work item's handoff no longer depends
  silently on an untracked directory, an unmerged branch, or a dangling commit.
  `next.md` gains three optional fields — `branch`, `candidate`, and
  `durability` — that record where the work item is durable, and `resume` plus
  the `handoff`, `finalize`, and `wrap` checks run a read-only durability
  assessment against the repository. It reports an untracked or gitignored work
  directory, a recorded candidate that is unreachable from every branch and
  remote or absent, a recorded branch that this checkout cannot see, and a
  recorded branch that does not contain the work item, naming the condition, the
  evidence source, the owner, and the next responsibility. An untracked work
  directory must now carry an explicit `durability` reason or a resolving
  reference, so the default is not silently permissive; a work directory outside
  Git control is reported as unknown and does not fail. The assessment is
  read-only and grants no commit, merge, closure, or publication authority, and
  existing records remain readable.

- **NEW**: Consistent completion — a normal work item can no longer report that
  it is complete while its review or retrospective record is missing. A normal
  `full` completion now requires `review.md` and `retrospect.md`, and a record
  that advanced past those responsibilities without the artifact is reported
  with a message that names the missing responsibility. A new optional `closure`
  field in `next.md` (`full` by default, plus the recorded exceptions
  `planning-only`, `parked`, `interrupted`, `superseded`, and `abandoned`)
  declares the completion path; a declared exception bounds the required records
  to what its endpoint produces, so planning-only and genuinely abandoned or
  superseded work stay representable without inventing artifacts. Compact work
  keeps its smaller `work.md` plus `next.md` contract, and existing records
  remain readable.

- **NEW**: Terminal-state reconciliation — a work item whose external action
  (PR merge, issue closure, publication) completed after its record was written
  can no longer stay silently marked as waiting. `next.md` status is now a closed
  set (`ready`, `waiting`, `reconcile`, `complete`, `abandoned`) that separates an
  external wait from an external action observed complete but not yet reconciled,
  and from the terminal `complete` and `abandoned`/superseded states. A new
  read-only `node .sdw/sdw.mjs reconcile <work-id>` command, also included in
  `resume`, reports the observed condition, the evidence source, and the next
  responsibility using visible local Git state without fetching or mutating
  anything. Local Git ancestry is local evidence only and does not prove a remote
  merge or issue closure; unknown or inaccessible remote state stays explicitly
  unknown, and reconciliation never grants merge, closure, or publication
  authority. Existing normal and compact records remain readable.

- **DOCS**: Constitution guardrail — the constitution guidance now states that a
  constitution governs how specifications become code (development law), not
  operational procedure or product policy. Operational detail such as commands,
  stack, boundaries, and data handling is directed to `technical-context.md`,
  product direction to the roadmap or product docs, and project-defined articles
  must be principles a reviewer can check rather than procedures.

- **DOCS**: Refreshed the project README — a clearer value proposition covering
  continuity across sessions, models, and tools, a quick start that reflects
  normal use inside your coding agent, prerequisites and install footprint, a
  "What you get" feature list, and a dated comparison table of SDW against other
  spec-driven development tools. The quick start, integrations, and product guide
  were aligned with the README, and a plain-language SDW request is now the
  documented path for both supported harnesses.

- **NEW**: Plain-language-first reporting — every SDW stage now explains what
  happened to the user in a short, plain-language summary before any technical
  detail. The summary states the outcome, what the user must decide next, each
  material decision with the alternative that was rejected, and any known risks
  or open questions, and it defines an unavoidable technical term on first use.
  The technical detail stays complete for readers who need it; the plain summary
  never replaces the record or hides a decision, risk, or failure.

- **NEW**: Self-guided project-context templates — the shipped
  `.sdw/templates/constitution.md` and `.sdw/templates/technical-context.md` now
  explain what each document is, what it is not, and how to build one from
  scratch. The constitution template follows a preamble plus numbered,
  checkable articles with enforcement and amendments; the technical-context
  template covers project and stack, repository map, authoritative commands,
  environment, and hard boundaries, with a greenfield note. Both require
  replacing every guidance comment and placeholder with project-specific
  content.

- **NEW**: Project context for new projects — on the first non-trivial work
  item, SDW checks for existing project guidance and, when none is present, asks
  a few plain-language questions and records a concise constitution and
  technical context under `.sdw/project-context/`. Trivial bounded edits in a
  repository whose conventions are already visible do not need this. Project
  context remains user-owned and is never created or overwritten by install or
  update.
- **NEW**: External review consumption — when a published candidate receives
  review findings from a human or automated reviewer, SDW records exactly one
  disposition per finding in the cumulative `review.md` (`applied`, `declined`,
  `deferred`, `duplicate`, or `escalated`) with rationale and evidence. Material
  findings are repaired and re-verified while immaterial ones are batched;
  re-raises are recognized as duplicates unless they bring new evidence; a
  factual decline needs reproduced evidence and a semantic decline about the
  implementer's own judge is never self-closed; a convergence condition with a
  recorded pass budget ends re-invocation and escalates open material findings;
  and a protected seed's claimed complete/universal oracle must be demonstrated
  by an executable probe rather than accepted declaratively. No new stage,
  artifact, required section, or runtime change.
- **NEW**: Canonical Markdown prompts for the full lifecycle — scope, spec,
  plan, task, execute, validate, review, publish, finalize, retrospect, and
  wrap — installed under `.sdw/agents/` and operating on work artifacts under
  `.sdw/work/<work-id>/`, with `sdw.workflow` as the primary entrypoint and
  `sdw.resume` for continuation.
- **NEW**: `node .sdw/sdw.mjs` helper with `init`/`start`, `save`, `check`, and a
  read-only `resume`, plus structural record checks that never infer approval
  from prose.
- **NEW**: Native Codex and OpenCode projections rendered from the same
  canonical prompt bodies, with `install.sh --tools codex,opencode` and
  `update.sh` preserving the selected tools.
