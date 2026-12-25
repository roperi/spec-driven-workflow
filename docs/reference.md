# Command and stage reference

Where this page says the agent must, must never or only may do something, it
describes SDW's instructions. See
[Which rules are enforced](#which-rules-are-enforced) for what SDW's code checks.

The installed helper accepts these commands:

```text
node .sdw/sdw.mjs init WORK_DIR [--format normal|compact]
node .sdw/sdw.mjs start WORK_DIR OBJECTIVE [--format normal|compact]
node .sdw/sdw.mjs save WORK_DIR ARTIFACT < CONTENT
node .sdw/sdw.mjs check WORK_DIR ACTIVITY
node .sdw/sdw.mjs resume WORK_DIR
node .sdw/sdw.mjs reconcile WORK_DIR
```

`start` is the initialization primitive used by `sdw.workflow`: it creates a
new work directory and meaningful initial records from the user's objective,
preserving existing bytes. `init` remains the low-level template initializer
for callers that want to write the first artifacts themselves. The default
record shape is normal; `--format compact` creates `work.md` plus `next.md`
for genuinely small work, and a work item cannot silently change its record
shape on a repeated call — expansion is an explicit superseding decision.

`save` accepts the named Markdown artifacts `scope.md`, `spec.md`, `plan.md`,
`tasks.md`, `validation.md`, `retrospect.md`, `next.md`, `review.md`, and
`work.md`. It rejects traversal, absolute paths, symlinks, empty required
sections, and sections that still contain only template placeholders (a
literal TODO quoted in real prose is accepted). Writes use a sibling temporary
file and atomic replacement per file; multi-file saves are not transactional,
so save substantive artifacts before `next.md`.

Every valid explicit save, including unchanged content, also refreshes generated
`.git-checkpoint.json` inside the item with the branch (or detached HEAD), full
HEAD, SHA-256 of NUL-delimited Git porcelain status, and the sorted changed
paths (`statusPaths`, a rename counting as its new path; omitted when more than
200 paths changed, leaving the digest alone) after the artifact write.
The sidecar excludes itself from status and has no timestamp; identical context
preserves its bytes. It is local resume state, outside authored artifacts and
authorized reads; do not commit it. A save also ensures the item's own
`.gitignore` lists `.git-checkpoint.json`: it creates the file, or appends the
line to a regular file that lacks it, and never rewrites a file that has it. A
symlink or other non-regular `.gitignore` is left untouched and the save still
succeeds, and so does a repository rule that re-includes the file: in either
case add the ignore rule yourself. An existing file keeps its permission bits; a
new one takes the umask default. That `.gitignore` is an ordinary changed path in
the status comparison.
Resume asks about a non-descendant or unavailable saved HEAD (a note for
complete work) and reports branch differences as inconsistencies. When the
status differs, it compares paths: a saved path that is no longer changed and
was not committed since the saved HEAD is reported as gone, and a changed path
that was not saved is reported as new, so committing saved work is not an
inconsistency. A sidecar without paths (older, or over 200) is reported as a
status-digest difference at the same HEAD, and as "status not comparable" once
HEAD has advanced. Missing, invalid or unusable evidence is
unknown, and unavailable Git never prevents saving. Invalid sidecar destinations
are rejected before changing the artifact. Artifact and sidecar replacements are
separate: a later checkpoint failure reports the saved artifact explicitly, so
inspect both before retrying. This observes Git status, so it is not a full
change detector: edits that leave the same status entries, and a saved path that
is committed and then edited again, are not detected. At the same HEAD with the
same changed paths but a different digest (for example a file staged after the
save), resume still reports "status digest differs". If Git cannot list the
committed paths, resume still reports new changed paths, cannot judge saved
paths as gone, and says the committed-path evidence was unavailable.

The canonical stages and their helper checks:

| Stage (`sdw.*`) | Main files | Stop/check |
| --- | --- | --- |
| Start (`sdw.workflow`) | initial records + `next.md` | choose a work item and boundary |
| Plan (`sdw.plan`) | optional `assess.md`; `scope.md`, `spec.md`, `plan.md`, `tasks.md`, `next.md` | `check WORK_DIR plan`; one stop at plan approval (plus the assess decision when assess runs) |
| Implement (`sdw.implement`) | planning files, `next.md` | one authorized unit, then checkpoint evidence |
| Validate (`sdw.validate`) | planning files, `validation.md`, `next.md` | `check WORK_DIR validate` |
| Review (`sdw.review`) | `review.md` plus evidence | pre-publication review; records context `self`/`fresh`/`independent` |
| Deliver (`sdw.deliver`) | validation + review evidence, tasks, `retrospect.md`, `next.md` | `check WORK_DIR deliver`; applicable authority required; `next_agent: none` + `status: complete` for the authorized endpoint |

SDW follows a **default change flow**: an agent must never push the default branch
directly — an unconditional prohibition that no project policy overrides. Unless
the project declares a different change flow, a **project change** (a change to
the project's tracked product, content, tooling, or shipped surfaces) lands on a
feature branch and stops at a pull request for the human to merge. The session's
own SDW **bookkeeping records** are not project changes and are exempt from that
required route; the project's bookkeeping/change-flow policy governs how they
land, and they still may never be pushed directly to the default branch. The
default branch is resolved from `origin/HEAD`, falling back to a local `main` or
`master`; if it cannot be determined the session does not guess and acts
conservatively. A brand-new remote with no default branch yet is the initial-seed
case: the agent follows a documented bootstrap path only when it does not require
a direct default-branch push, and otherwise stops and requests the project- or
human-owned initialization before resolving the established default branch and
continuing. No bootstrap path authorizes a direct push to the default branch. A
documented project change-flow policy — in project context
(`.sdw/project-context/`), the repository's contribution guidance, or an
equivalent project-owned document the session reads before acting — may replace
the default landing route, but it cannot authorize a direct push to the default
branch. The rule binds every responsibility that commits, pushes, or opens a pull
request. Merge and publication remain explicit, separately authorized human
actions. The exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md).

This is an instruction to the agent: SDW does not stop a push to the default
branch. To stop one, protect that branch on your Git host.

Neither an issue tracker nor a remote is required. When `git remote` lists
nothing, work ends on a reviewed work branch with its records committed, and you
merge it, or grant the agent the merge. The records say it was not pushed and no
pull request was opened. In a repository with no commits, the agent asks at plan
approval to make one initial commit first. A delivery setting that needs a
remote stops the work instead of being skipped. That includes `automated` and
`human` review, which work through a pull request; `none` and `self` review
proceed, and you can choose one of them for a single work item.

`sdw.review` is the **pre-publication** review: it records the review context
(`self`, `fresh`, or `independent`) and a ready/not-ready conclusion, and each
candidate's `review.md` section is frozen once that candidate is published (a
later pull request adds a new section), so later external findings never append
to it. External review of a published candidate is a separate, later
activity: the pull request is its system of record, the primary lifecycle session
owns requesting and addressing it under the user's direction, and a deferred,
declined, or escalated finding is recorded at item level (owner and trigger) and
is never auto-filed as a per-finding tracker issue. The exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md).

Work items may explicitly opt in to structural role checks with `Role identity:
role-aware` in a `## Role agreement` section. The plan records harness,
provider, and model separately for the implementer and reviewer, plus a
pre-approved fallback for each role or `none` and any provider independence
rule. The implementation records its actual identity in `tasks.md`; review
records one `Validation context: <one value>` line and the actual reviewer in
the current `Candidate` section; earlier published candidate sections remain
frozen history. Compact work records implementation identity and reviewer
context in `work.md`. The helper compares only those recorded
declarations. It cannot verify what actually ran or infer approval. Older
records without the marker keep their prior checks. When a role is unavailable,
use only its recorded fallback or stop with its owner. A `next.md` waiting window
uses `Availability owner` and a UTC `Availability until` timestamp. An active
window yields `refuse` with the deadline and owner; an expired window yields
`ask`. Malformed availability yields `refuse` with a diagnostic. Expiry never
authorizes the blocked stage.
The exact grammar is in the [shared workflow instructions](../agents/shared/workflow.md).

The retrospective is a **process retrospective**: `Outcome`, `What Worked`,
`Friction`, and a few bounded `Improvements` (each owned, with an explicit
trigger). Deferred product or technical work is out of it: route those items to
the issue tracker and/or `next.md`, which closure names as their destination.
Older records that still carry `## Follow-up` remain readable; the helper accepts
either `## Follow-up` or `## Improvements` and still requires one of them.

`next.md` records four required fixed fields (`work_id`, `record_format`,
`next_agent`, `status`) plus readable Agreement / Next action / Waiting on /
Work context sections. `next_agent` is one of the five bounded
responsibilities or `none`; `status` is one of `ready`, `waiting`, `reconcile`,
`complete`, or `abandoned`. `ready` means a local next responsibility is pending;
`waiting` records an external condition and its owner; `reconcile` records an
external action observable as complete that the record has not been reconciled
against, with its observed condition and evidence source; `complete` and
`abandoned` are terminal with `next_agent: none`, and `abandoned` records why the
work ended without completion or was superseded. Unknown or contradictory
metadata is reported, never silently mapped, and nothing is inferred from
approval-sounding prose; closure checks report unresolved blockers and pending
tasks.

A work directory keeps a clean top level: only the canonical artifacts in use
plus an optional `README.md`. Decision memos, findings, change tables,
superseded handoffs and raw logs belong under `evidence/` and are linked from
the canonical records by that path; `evidence/decisions/`,
`evidence/findings/` and `evidence/history/` are a suggested, non-mandatory
sub-layout. At delivery, durable knowledge a future unrelated task would need is
promoted to project-owned documents and linked from `validation.md` or
`retrospect.md`. `check` and `resume` print a non-blocking layout warning naming
stray top-level files, capped at ten names; it never changes an exit status or
the authorized read set. The exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md), installed as
`.sdw/agents/shared/workflow.md`.

Track the canonical records plus only the small supporting files a record cites
or a test reads. Raw or bulk output — probe dumps, logs, build bundles,
datasets — stays untracked in a location the repository ignores (suggested:
`evidence/raw/`, ignored by a committed repository `.gitignore`) or in an
external archive, and the record that relies on it cites a pointer: a path, ref,
or tag, plus a hash. Never copy a source or build tree into the work directory;
cite the commit and path instead. A tracked record summarizes the finding it
needs, so a fresh checkout resumes from the records alone. `check` and `resume`
print a non-blocking evidence budget warning when one tracked evidence file
exceeds 1 MiB, tracked evidence exceeds 20 MiB or 500 files, or a tracked
evidence file is byte-identical to a tracked file outside the work directory. It
names the breached limits, a capped offender list, and the copies, and it never
changes an exit status or the authorized read set. The exact rule lives in the
same shared workflow instructions.

`next.md` also accepts one optional fixed field, `closure`, whose closed values
declare the completion path: `full` (the default when absent), `planning-only`,
`parked`, `interrupted`, `superseded`, or `abandoned`. Normal completion is
proportional to that path: a `closure: full` normal record whose position has
passed the review responsibility, or that is `complete`, must carry `review.md` and
`retrospect.md`, while a declared exception (`planning-only`, `parked`,
`interrupted`, `superseded`, `abandoned`) bounds the endpoint and does not
require them. `planning-only` has two accepted shapes: the planning package
(`scope.md`, `spec.md`, `plan.md`, `next.md`), or an assess stop (`assess.md`
plus `next.md`). `parked` requires `status: waiting`; `interrupted` requires
`waiting` or `abandoned`; `superseded` and `abandoned` require `abandoned`.
Compact records bypass the closure contract.

A reviewed, published PR is a valid normal endpoint: `sdw.deliver` closes the work
item on its own branch after CI and before external review, and the PR records the human merge;
the work item does not re-record it. A merge, issue closure, or publication
still to happen never delays `complete`: the record says what is owed and by
whom. `check deliver` fails a record that is neither `complete` nor `abandoned`
(declared exception closures keep their own status rules); an intermediate pull
request leaves the record `ready`. A post-merge bookkeeping
record rides on the next change's branch or the project's documented bookkeeping
route, never the default branch. Closing records are amended only when review feedback
changes something; `check deliver` is the agent's self-check, not a human, CI, or
merge gate, and small PR-ending work may use the compact path.

When the Agreement plans several pull requests, each one that is not the last is
an intermediate pull request: it is gated by `check … review` and
`check … handoff`, writes no retrospective, and leaves `next.md` non-terminal;
only the last one closes the item. The rule lives in the shared workflow's
Delivery policy (`.sdw/agents/shared/workflow.md`).

**Delivery policy.** A project may state how it delivers once, in a `## Delivery`
section of `.sdw/project-context/technical-context.md`: review mode (`none`,
`self`, `automated`, `human`), whether the agent fixes CI, who merges, and who
closes the issue. An item may override any line in its `next.md` Agreement, and
the effective policy is stated at plan approval. With no section the default
applies: pre-publication review only, fix CI within scope, merge on the owner's
word, sync and clean after an observed merge. Merge, issue closure, external
publication, and deletion beyond sync and clean are never inherited; only an
explicit grant allows them. After plan approval the agent stops only for
exceptions, not at stage boundaries.

A missing
responsibility is reported with a diagnostic naming it (for example, `normal
completion requires review.md (the review responsibility) or a recorded closure
exception`), so a historical complete record that omitted an artifact is flagged
rather than silently passing; the migration is to add the artifact or record the
applicable closure exception. The exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md), installed as
`.sdw/agents/shared/workflow.md`.

Records under `.sdw/work/` are committed on the work item's own branch and pull
request by default, so their handoff survives checkout, branch, and worktree
changes. Intentional untracking is a committed repository `.gitignore` decision,
not a per-record reason and not a checkout-local, global, or uncommitted exclude:
an untracked work directory that a committed repository `.gitignore` does not
ignore fails closure regardless of any `durability` reason, while a directory
ignored by a committed repository `.gitignore` is reported as intentionally
untracked and does not fail. The default is therefore not silently permissive.
`next.md` accepts three optional durable-continuity references: `branch` (the
branch where the work item's copy lives), `candidate` (the exact candidate
commit), and `durability` (an optional reason documenting a work directory
intentionally untracked under a committed repository `.gitignore`). A
read-only durability assessment in `resume` and in the `handoff` and
`deliver` checks inspects the work directory's
enclosing Git repository and reports an untracked work directory, a
recorded candidate that is unreachable from every local branch and remote (or
absent from the repository), a recorded branch the current checkout cannot see,
and a recorded branch that does not contain the work item, naming the condition,
the evidence source, the owner, and the next responsibility. A resolving
reference still makes an untracked work directory durable; a work directory
outside Git control is reported as unknown and does not fail.

When the recorded branch is absent, the assessment resolves the work item's
current path (including `.sdw/work/archive/<id>/next.md`) in a locally resolved
default branch, requiring identical `next.md` content: `origin/HEAD` first, then `origin/main`, `origin/master`, local
`main`, and local `master`. It reports a local-evidence-only note when a ref
contains the item, and fails closed when no ref contains it or no default
resolves. A deleted branch's tip is not resolved. This fallback is for the
records' durability only; `reconcile` remains remote-default-only. A
merge-ending record that pins a candidate keeps it reachable or omits the pin.

The assessment is
read-only: it never fetches and never mutates records, refs, or remotes, and it
never grants commit, push, merge, closure, or publication authority. The fields
are optional, so existing records remain readable, and the exact rule lives in
the [shared workflow instructions](../agents/shared/workflow.md).

`reconcile WORK_DIR` is a read-only terminal-state check. It reports the
reconciliation outcome (externally blocked, awaiting reconciliation, complete,
abandoned, or external state unknown), the observed local Git condition, the
evidence source, and the next responsibility; on `recover`, `resume` reports the same. It
never fetches, mutates records, branches, remotes, or issues. An ancestor of the
local remote-default base is integrated. After negative ancestry, only an exact
tip visible at a local remote-tracking ref is not-integrated; otherwise squash
merge, rebase merge, or deletion are locally indistinguishable and the state is
unknown. A waiting record is externally blocked only for not-integrated; unknown
stays external state unknown. No remote, no usable base, or an integration-branch
self-comparison also yields unknown. Local Git ancestry
is local evidence only and does not prove a remote PR merge or GitHub issue
closure; unknown, inaccessible, or absent remote state stays explicitly unknown
and fails closed, and reconciliation never grants merge, closure, or publication
authority. A record written before an external action completed moves from
`waiting` to `reconcile` and then to `complete` or `abandoned` once reconciled.
A reviewed, published PR is the endpoint (with no remote, the reviewed,
closed-out work branch); `complete` means that endpoint
was reached, not that a human merged, and reconciliation adds no new
merge-completion outcome.

A project may archive a closed work item; archived-ness is `status: complete`
plus `next_agent: none`. Archive on the work branch before the merge, and reach
archived items by explicit path; resume discovery is not widened. SDW ships no
archive command or work-README template.

Compact work uses `work.md` (purpose/boundary, intended result, approach,
actions/progress, checks/results, outcome/lessons) plus `next.md`; expand to
normal records only through an explicit superseding decision, keeping one
mutable authority.

## Planning and assess

`sdw.plan` is one planning stage. It writes `scope.md`, `spec.md`, `plan.md`, and
`tasks.md` in one run and stops once, at plan approval, where the owner approves
the whole package and the effective Delivery policy; scope agreement and
plan-before-tasks are not default stops, though a user may still ask for one. A
precise, already authorized request needs no redundant approval.

Assess is an optional opening of `sdw.plan` that decides whether the work is
worth doing — go, clarify, or stop — before any scope is written. It runs only
when the user asks, or accepts an offer for a "whether" question. Its record,
`assess.md` (template `.sdw/templates/assess.md`), holds the Question, Riskiest
Assumptions, Pass Marks (each with met, `Fails if`, `Unclear if`, and how the
chosen sample could meet it), Evidence (kind and source), Evidence Against, and
the Decision. Pass marks are saved before evidence is gathered; bounded evidence
work (a spike, an inventory, a replay) is never merged as product; simulated or
AI-generated evidence never alone justifies go. The decision is always a stop
for the owner. A stop closes the item as `status: complete`, `closure:
planning-only` with only `assess.md` and `next.md`. `check WORK_DIR plan` checks
an existing `assess.md` structurally and never judges its evidence. The exact
rules live in `.sdw/agents/shared/workflow.md` §Planning and assess.

## Delegation and repair handoffs

Before releasing delegated implementation, the planning owner assesses the
material decisions and coupled reasoning still left to the implementer and either
resolves them, bounds a smaller coherent vertical unit, or records why ordinary
implementation discretion suffices; a task ID, cohesion group, file count, or
many AC/V references is not by itself delegation fitness. A blocking finding or
failed validation states the original obligation, the reproduced failure, the
expected result, and the finite completion evidence. Route by cause: an ordinary
concrete defect against an unchanged contract returns to implementation; a missing
design or delegation decision returns to the planning owner; a
contradictory, stale, or infeasible verification returns to its author or the
planning owner; a new requirement returns to scope/spec. Accepting a delegated or
repair report includes checking it against the agreement's binding constraints and
decisions; an undisclosed substitution, a reinterpreted condition, or a skipped
demonstration goes back to its owner rather than being accepted. Preserve observation
strength — an invalid invocation, a missing capability, or an unrelated error
does not establish intended rejection or positive success. Before another repair
handoff, compare the evidence for the same underlying obligation; recurring
absence, an adjacent invariant escape, or an apparent resolution resting on
invalid evidence triggers lifecycle-owner reassessment and a changed handoff,
while a genuinely new bounded defect may still return directly to implementation.
Existing records carry the requirement and rationale, prior attempts and
evidence with their limits, unresolved decisions and owners, the candidate,
authority, and the exact next action so a fresh model or harness can continue;
`next.md` points to those records rather than duplicating them. The same owner
may resolve implementation, planning and verification responsibilities: a role
name is not a requirement to restart or ask again, and a user-chosen stage stop
or harness/model change is a supported continuation from the durable records. No
command, retry, or execution allowance is invented, and an evidence-driven rerun
needs no budget-extension request. The rule is
proportional and adds no required field, schema, ledger, stage, or automatic
reviewer. The exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md), installed as
`.sdw/agents/shared/workflow.md`.

## Early demonstrable value and material decisions

SDW keeps the whole intended outcome explicit while choosing the earliest safe
useful observable checkpoint within it. That first useful demonstration — a small
working path, a necessary safety proof, an exercised infrastructure boundary, or
an inspectable documentation result — is not automatically final acceptance.
Scope and plan state the first observable result and its recipient, the important
real dependency or uncertainty it exercises, the prerequisites required with
their evidence, and the breadth deliberately deferred; a small complete path is
ordered before independent breadth, and early delivery never waives a safety
prerequisite. A simulated, fixture, or documentation result counts as that
demonstration only when the real dependency genuinely cannot be obtained within
current authority — not because it has merely not been arranged yet — with the
reason, the dependency's owner, and the end condition recorded; the result is then
presented to its recipient with a way to see or run it, which is not a gate.
Implementation compares evidence with the next observable checkpoint and
changes the diagnosis, decomposition, or approach under the existing recurrence
rules rather than repeating the same repair. Validation and review assess the
actually demonstrated behavior, the necessity of the prerequisites, and the
unresolved real boundaries, keeping simulations, automated checks, real service
acceptance, and human demonstrations distinct.

Before a material decision — one that changes material cost, deployment, safety,
scope, or ongoing operational burden — the user receives a plain-language
explanation of the outcome, exclusions, operational prerequisites and their
ongoing burden, the simplest credible alternative, the risks and effort
uncertainty, and the effect on time to first value. Substituting anything the
agreement names — a provider or endpoint, a model, an external service, an
account, a credential, or a data source — is a material decision: put it to its
owner with a recommendation before the substitute is used, and never report it
afterwards as a completed fact. The rationale and the trigger
that would reopen the decision are recorded in the existing records, and an
earlier blanket approval is neither evidence of comprehension nor authority for
unagreed expansion. Human-facing reports, `next.md`, and handoffs name the
user's exact next action — or that no action is needed — in plain language. The
exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md), installed as
`.sdw/agents/shared/workflow.md`.

## Project context

Project-owned context lives in `.sdw/project-context/` and is reused across work
items rather than copied into each one. Two files are conventional:

- `constitution.md` — durable development law governing how specifications
  become code, not operational procedure or product policy: a preamble and a
  small set of project-specific, checkable articles in MUST/MUST NOT/SHOULD
  form, plus enforcement and amendments. It constrains every scope,
  specification, plan, implementation, validation, and review. Commands, stack,
  boundaries, and data handling belong in `technical-context.md`; product
  direction belongs in the roadmap or product docs.
- `technical-context.md` — the current technical orientation: project and stack,
  repository map, authoritative commands, environment and tooling, and hard
  boundaries.

The installer projects guidance templates to `.sdw/templates/constitution.md`
and `.sdw/templates/technical-context.md`. The constitution template follows the
Spec-Kit convention of a preamble plus numbered, checkable articles and states
that the constitution governs how specifications become code, not operational
procedure or product policy; operational detail goes to `technical-context.md`
and product direction to the roadmap or product docs. The technical-context
template carries a greenfield note so a brand-new project records what is
decided and marks the rest open rather than inventing commands. Both require
every placeholder and guidance comment to be replaced with project-specific
content. Normal work needs both files before scope: when either is missing or
unfinished and the project has not declined, `sdw.workflow`/`sdw.plan` draft them
with the owner, propose each default article, and stop once for the owner's
approval of both files before writing scope. That adoption happens once per
project and sits beside plan approval; compact work
needs neither file. A drafted file keeps its `TODO:` approval line until the owner
approves it, and a draft binds nothing. The owner may decline: only on the
owner's word, the agent records the line
`Status: declined - YYYY-MM-DD - <reason>` in `.sdw/project-context/README.md`,
which lifts the planning block, stays visible in `resume`, and is never read as
approval. A fresh install seeds only `.sdw/project-context/README.md`
(`Status: not configured`) when the directory is absent; it is never recorded in
`.sdw/install.json`. Install and update print the next step while either file is
missing and no decline is recorded, and never create `constitution.md` or
`technical-context.md`, touch an existing directory, or follow a symlinked path.
`.sdw/project-context/` is user-owned. A linked worktree has project context only
if the project tracks it in that checkout.

For a normal work item, `check WORK_DIR plan` fails while either file is missing,
unfinished (a line starting `TODO`, `TBD`, or `FIXME`, including inside a code
fence, the worksheet's usage comment, or an empty file), or unsafe (a symlink or
not a regular file), unless the README records the decline. The message names the
file and both ways forward. Compact work, `handoff`, `deliver`, and completed
items are not blocked; the other activities, `start`, and `resume` print a
warning without changing their exit status. The helper checks shape only: it
never reads approval from prose, and deleting the approval line from a draft
makes it look finished.

Plans carry a `## Constitution Check` (template guidance in
`.sdw/templates/plan.md`): the applicable articles and how the approach satisfies
them, technical-context constraints, and any exception with rationale, owner, and
validation evidence; a declined project, or one whose constitution is not yet
approved, has no constitution to check. When the checkout has a finished regular
`.sdw/project-context/constitution.md`, `check` (for the plan-bearing activities)
and `resume` require that section to be present and meaningful; the helper
checks structure only, never which articles apply or whether the plan complies,
and compact work is unaffected. A plan that predates the constitution satisfies
the check by saying so honestly, with an owner and evidence. The exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md), which are installed
as `.sdw/agents/shared/workflow.md`.

## Assurance profiles

Normal work records one explicit assurance profile in `plan.md` under an exact
`## Assurance` heading:

```text
Assurance profile: standard
```

or

```text
Assurance profile: hardened
```

The value is exact and case-sensitive; surrounding ASCII whitespace is ignored.
Compact work skips assurance. A normal plan saved without an exact declaration
keeps the current structural behavior and is not required to add hardened
fields. There is no record marker that can distinguish an intentionally removed
declaration, so the plan template, the planning prompt, and semantic review own
that limitation.

`standard` is the default experience and keeps the concise task and validation
shapes. `hardened` is an explicit choice for safety-boundary work and activates
stable `AC###`/`V###` traceability, the eight-field hardened plan and cohesion
groups, mapped tasks with a negative-space readiness audit, and one validation
result per `V`. Hardened `tasks.md` and `validation.md` repeat `Assurance
profile: hardened` and must match the plan.

The hardened gates are progressive: `check plan` verifies the profile and the
hardened plan and specification; `check task` adds tasks, readiness, mappings,
and cohesion groups; `check validate` adds complete results and requires every
task checked with nonpending evidence. A passing hardened check appends the
structural-only disclaimer. The helper checks exact syntax, IDs, mappings,
required fields, declared oracle/status coherence, and summaries only. It never
judges prose or test truth, infers approval or independence, or executes project
commands. The installed [shared workflow
instructions](../agents/shared/workflow.md) own the exact grammar; this page
does not restate it.

For hardened cross-context work whose agreed assurance approach explicitly
chooses a protected verification seed, the
[shared workflow instructions](../agents/shared/workflow.md) additionally own a
verification seed convention: the seed is authored and observed red against the
exact production candidate before production edits, its paths and SHA-256
hashes are protected and verified read-only by each implementing context, and
review performs one bounded full-surface pass. A new test, hardened assurance,
or cross-context work alone does not require a separate author. This stays
transparent for ordinary and compact work.

Isolated parallel work uses separate Git worktrees with distinct work IDs and
their own mutable records; comparison and integration are separate
responsibilities that reference candidate artifacts and their shared input
revision. Operational work records batches, validated outputs, and
rejections, and ends at its authorized result without a forced PR lifecycle.

The helper reports what it can observe. The primary session supplies the
substantive content, user authority, external publication evidence, and
decision to continue.

## Resuming a work item

The first line is `Resume outcome: recover|ask|refuse`. `recover` reports
continuity evidence and any notes; it does not establish authority or the truth
of records. `ask` identifies questions and local candidates; `refuse` names
unmet conditions and who acts next. Stop on `ask` or `refuse`: neither prints a
next prompt or authorized read list. Refusal takes precedence over questions,
which take precedence over recovery. Existing failure exit codes and stderr are
preserved; an entirely stashed or renamed missing item can ask while retaining
the existing failure exit. Resume does not fetch, write, or inspect archives or
evidence trees to decide the outcome.

The verdict uses local records and Git, including item-related stashes. It cannot
see closed or retargeted pull requests, work on another machine, or live
concurrent sessions. A well-formed false record can still recover. Rename
detection cannot find an item if the author updated `work_id` with the folder.
Agent obedience is by instruction only; older installed helpers have no verdict.

To continue elsewhere, resolve the work item before reading records. An explicit
direct `.sdw/work/<work-id>` path goes to `resume` immediately, even when absent
in the current checkout. The helper probes only that item across registered
local worktrees and local branches, comparing canonical record presence and
bytes (excluding generated metadata and evidence). Identical copies proceed
with locations named; divergent or uncomparable copies stop with an identity
question listing branch, worktree or not checked out, full HEAD, dirty count,
status, next_agent and last commit touching next.md. Branch-only copies stop
without materialization. If no copy, stash or rename evidence exists, the
missing-directory error remains.
Other explicit paths retain their previous interpretation. Use the reported
absolute Work directory for all subsequent reads/checks/saves, interpret its
relative read set there, and situate edits in that checkout.

Shorthand discovery stays checkout-scoped. Given a
short identity — a work ID or an issue reference —
consider only the direct work-item directories under `.sdw/work/` in the
checkout you are operating in (direct children such as `.sdw/work/<work-id>/`);
a direct-child listing or glob is an example, not a required platform API. An
explicit directory takes precedence but still has to reconcile. Discover them
with a single bounded listing or glob; do not run a recursive `find` or `grep`
for `next.md` across the checkout, and do not enumerate archive or evidence
trees or any retired layout to find candidates. Match by
evidence: the directory name, the direct `next.md` identity and context when
present, and then the actual Git/worktree. Records outside the direct work-item
directories — nested evidence copies, archived handoffs, and any retired layout
— are never candidate handoffs. Exactly one match is the work item; a matching
directory with no `next.md` is a missing-handoff blocker; no candidate, or more
than one plausible candidate, is an explicit identity question for the user —
never a guessed selection or an archive-wide search.

```bash
node .sdw/sdw.mjs resume .sdw/work/fix-login-timeout
node .sdw/sdw.mjs reads .sdw/work/fix-login-timeout
node .sdw/sdw.mjs check .sdw/work/fix-login-timeout handoff
```

Bounded recovery is an instruction to the agent, not an enforced read sandbox.
The native resume pilot still observed extra probing after an identity question,
framework inspection beyond the saved responsibility, and recursive work/evidence
enumeration. The helper's inventory does not prevent these actions, and the
observation does not establish reliable model compliance or improved efficiency.

The resume command is read-only. It reports Git context, record fields, the
named next prompt path, artifact availability, task progress, stop conditions,
detectable inconsistencies, and the authorized read set. The `reads` command
prints only that set: the current records, the checkout's own
`.sdw/project-context/constitution.md` and `technical-context.md` when they are
regular, non-symlink files (a symlinked one is diagnosed, never listed), the
explicit paths those records name, the next stage prompt, and the shared
lifecycle instructions. A named
locator resolves against the work directory and the actual Git checkout root: an
explicit `./` locator is work-relative only, one distinct safe file resolves, two
distinct matches are an ambiguity diagnostic, and a symlinked path component or
no match is reported rather than silently dropped. The inventory is a positive
list, not an exhaustive grant of authority, so an explicit pointer a current
record names may be followed when the saved responsibility requires it without a
stop-and-ask gate. The helper excludes case-insensitive `.env`/`.env.*`,
conventional SSH private-key names, common private-key/key-store extensions,
basenames beginning `credential`, `secret`, `service-account`/`service_account`,
or `token`, `.netrc`, `.npmrc`, `.ssh/config`, files under `secrets/`, and
`.aws/credentials`; suffixes are included (for example
`credentials-prod.json`). It reports these separately even when named
positively. Honor that diagnostic. This filename rule does not inspect contents,
enforce a read sandbox, or establish that other files are safe. After
selecting the exact directory, read the current `next.md` and the records the
saved responsibility needs — current decisions, blockers, material rationale,
relevant prior failed attempts, and explicit source/evidence locators — and read
only those records and the paths they name: do not recursively enumerate the
selected work-item directory or its `evidence/` tree, and do not read archived
`next.md` copies (for example under `evidence/`) or any retired layout. Expand
into historical records only when a current pointer or an unresolved obligation
requires them. The recorded
`next_agent`, Agreement, Next action, Waiting on and Work context govern; a task
or validate handoff does not become implement, and agents repair knowable record
gaps through explicit saves and continue within the recorded agreement. A work
item may resume under a different harness or model than the one that recorded it.
A user-chosen stage boundary does not by itself withdraw authority from an
incoming session the agreement already authorizes to proceed, so the recorded
next responsibility is recovered from the records alone without the previous chat
or routine reapproval. The boundary cannot grant a stage the agreement has not
authorized: when the agreement ends at a stage whose next step awaits a decision,
that pending decision is recovered and waited on rather than treated as
authorized. The
exact rule lives in the
[shared workflow instructions](../agents/shared/workflow.md), installed as
`.sdw/agents/shared/workflow.md`.

## Which rules are enforced

SDW's instructions tell the agent many things it must not do. Most of them are
only instructions. This section says which ones SDW's own code can stop or
report.

- **Enforced**: SDW's own code refuses the action, whatever the agent does.
- **Partly enforced**: SDW's code catches it only in some modes, or only when
  someone runs the command.
- **Text only**: nothing in SDW stops it.

**No rule below reaches Enforced.** A status is the same for Codex, OpenCode and
Claude Code: the agent files SDW generates for them hold a name, a description,
a mode (OpenCode) and instructions, with no permission, tool or hook settings.
Your own harness settings may block more; SDW neither sets nor checks them.

`node .sdw/sdw.mjs check` reads the structure of the records the agent writes.
It cannot see whether an action was really taken, and it does nothing unless
someone runs it. Run it yourself when the answer matters.

Related statements of one rule share a row.

| # | The agent must not | Status | What catches it, and what it misses |
| --- | --- | --- | --- |
| 1 | Push the default branch directly. | Text only | Protect the default branch on your Git host. The `pre-push` guard of `local-only` mode only stops commits that carry SDW files, and `git push --no-verify` skips it. |
| 2 | Merge, close an issue, publish or release without your grant. | Text only | |
| 3 | Delete branches, worktrees or other work beyond the cleanup you granted, or force a deletion. | Text only | |
| 4 | Discard or overwrite others' changes or partial edits, change unrelated files, switch branches under another agent, or blindly repeat an outside action whose result is unknown. | Text only | |
| 5 | Overwrite your files or your edits when installing or updating. | Partly enforced | `install.sh` and `update.sh` stop with `OWNERSHIP_CONFLICT` or `BLOCK_CONFLICT`. They also do not write your `constitution.md` or `technical-context.md`. This covers those two commands, not an agent editing files. If the recorded hash in `.sdw/install.json` is also rewritten, the edit is overwritten. |
| 6 | Treat silence as approval, infer approval, or reword your recorded agreement or change it without asking. | Text only | |
| 7 | Plan normal work on project context that is missing or that you have not approved. | Partly enforced | `check <work> plan` fails while a context file is missing or unfinished, for example still has its `TODO:` approval line. It passes if that line is removed or reworded. Compact work is not checked, and a recorded decline lifts the check. |
| 8 | Treat an expired availability window as permission. | Partly enforced | While the two availability lines are in `next.md`, `check` fails every activity except `handoff`, expired or not. It passes once they are removed. |
| 9 | Claim a merge or pull request it did not observe, or treat local Git state as proof or permission. | Text only | |
| 10 | Record the wrong status: unfinished work as complete, or finished work as still waiting. | Partly enforced | `check <work> deliver` fails on unchecked tasks, on a status other than `complete` or `abandoned` (recorded closure exceptions aside), and on `complete` while `Waiting on` names a condition. It cannot tell whether a ticked task was done. Compact work has no task-list check. |
| 11 | Change the agreed acceptance or verification definitions, or a protected test, to fit the work. | Text only | |
| 12 | Present weaker evidence as stronger: simulated as real, part as the whole, separate runs as one, missing access as a pass, or a weakened requirement as met. | Text only | |
| 13 | Call a review independent when it was not. | Partly enforced | Only when the plan opts into role-aware checks: `check <work> review` fails if a review recorded as `independent` names the implementer's harness, provider and model. It compares what was written, not who ran. |
| 14 | Re-run a reviewer on its own, close a disputed finding about work it wrote, add findings to a published `review.md`, or file an issue for each finding. | Text only | |
| 15 | Hide or soften a material decision, risk or failure, or switch provider, model, service, account, credential or data source before asking you. | Text only | |
| 16 | Invent what was not established (project principles, commands, strategy, scope), or guess which work item, default branch or next stage you meant. | Text only | |
| 17 | Add ceremony: new approvals, work for you, budget requests, reviewer sessions or unrequested assessments, stop or start a new agent only because a stage ended, or put off every usable result behind a whole plan. | Text only | |
| 18 | Start implementing only because a plan exists, continue after `resume` says `ask` or `refuse`, turn a planning or validation handoff into implementation, or merge throwaway trial work as product. | Text only | |
| 19 | Start using SDW for unrelated requests. | Text only | |
| 20 | Search the whole checkout for handoffs, or list archive and evidence folders to find work. | Text only | |
| 21 | Copy source trees or bulk output into a work item. | Partly enforced | `check` prints a warning, and still passes, when tracked files under the item's `evidence/` copy tracked files elsewhere or exceed the size or count limits. Untracked files and other folders are not seen. |
| 22 | Put sensitive data, raw outputs or `.git-checkpoint.json` in Git. | Text only | `save` adds an ignore rule for `.git-checkpoint.json`, which `git add -f` overrides. |
| 23 | Keep records and briefs carelessly: copy project documents or shared rules into them, add a second current-owner section, tie a handoff to an absolute path, or use internal names in example prompts. | Text only | |
| 24 | With the optional coordinator skill: the reviewer pushes or edits source, the implementer merges or opens a pull request without a grant, the coordinator polls a working agent, or a tool you need is installed on your machine instead of in the project. | Text only | |

## Checking installed files

To see whether the files SDW installed were changed, run a dry run from a copy
of SDW that you trust. Do not use `.sdw/installer.mjs` in the project: it could
be one of the changed files. A dry run writes nothing.

Keep the trusted copy outside the project: clone the public SDW repository, the
one named in the install command of its README. Replace `SDW_REPOSITORY_URL`
with its address, then run the copy's `update.sh` from your project's root:

```bash
git clone SDW_REPOSITORY_URL ~/sdw-trusted
cd /path/to/your-project
bash ~/sdw-trusted/update.sh --dry-run --tools codex,opencode,claude --mode tracked
```

Name the tools and the mode you installed with, and add `--skills coordinator`
if you installed that skill. Without these options the dry run takes them from
`.sdw/install.json`, so a change to that file can hide other changes.

Read the lines, not only the exit status, which is 0 even when changes are
listed:

| Output | Meaning |
| --- | --- |
| `Unchanged <file>` | It matches the trusted copy. |
| `OWNERSHIP_CONFLICT` or `BLOCK_CONFLICT` | A managed file, or SDW's block in `AGENTS.md`, was edited or is not recorded as SDW's. The run stops at the first one; more may follow. |
| `Would create <file>` | A file SDW installs is missing, or is new in the trusted copy. |
| `Would update <file>` | It differs from the trusted copy but matches the recorded hash: an ordinary upgrade, or an edit whose hash in `.sdw/install.json` was rewritten. The dry run cannot tell which. |
| `Would remove <file>` | A recorded file is no longer expected from the trusted copy and these options. |

`Would update .sdw/install.json` also appears when the trusted copy is not at
the address or folder SDW was installed from, because that file records it.

To compare with the revision you installed, look for `revision` under `source`
in `.sdw/install.json`. If it names a commit, run
`git -C ~/sdw-trusted checkout <revision>` before the dry run; then a
`Would update` on any other file is a difference from that revision.

An install or update with the `curl` command looks up the public commit with
`git ls-remote`, downloads every file from that commit and records it. It records
`null`, so SDW cannot tell you which release you installed, when:

- the lookup failed; the run then installs from the branch and says so;
- you set `SPEC_DRIVEN_WORKFLOW_REPO_URL` to an address that is not
  `https://raw.githubusercontent.com/<owner>/<repo>/<40-character commit>`;
- you ran the installed `.sdw/installer.mjs` yourself to download from a branch;
- the source folder is not a Git clone.

An earlier install that recorded `null` keeps it until you next update.

The dry run does not report:

- text outside SDW's block in `AGENTS.md`;
- extra files SDW never installed, such as an added agent file or harness
  settings;
- your records and project context under `.sdw/`.

When SDW's files are committed (the default `tracked` mode), Git shows what
changed and who committed it:

```bash
git status --short -- .sdw .codex .opencode .claude .agents AGENTS.md
git diff HEAD -- .sdw .codex .opencode .claude .agents AGENTS.md
git log -p -- .sdw .codex .opencode .claude .agents AGENTS.md
```

`git status` also lists new files that are not ignored. In `records-only` and
`local-only` mode Git ignores most or all of SDW's files, so these commands do
not show changes to them; use the dry run.
