# Shared SDW lifecycle instructions

This file is shared workflow content installed by SDW. It is not a selectable
agent; the sdw.workflow and sdw.resume entrypoints read it in their primary
session, and every sdw.* stage prompt applies the relevant part of it. Every sdw.* prompt reads the relevant part of its content in the same
primary session; a stage never requires spawning another agent process.

## Communication with the user

Every stage reports to the user in two layers, in this order: a plain summary,
then the technical detail. The plain summary comes first so a reader without the
project's technical background can follow the outcome and stop there when that
is all they need; the technical detail follows for readers and downstream agents
who need it. This is a reporting contract, not a style preference.

The plain summary is short (a few sentences) and uses ordinary language. It
avoids undefined jargon, acronyms, and internal terms; when a technical term
cannot be avoided, it is defined in plain words at first use. It states, in
plain language:

- what was done or decided, and the result the user can observe;
- what the user must know, review, approve, or decide next;
- each material decision, why it was made, and the alternative that was
  rejected;
- known risks, limitations, or open questions that could affect the user later.

The plain summary always says what the user should do next. At a stop, a
handoff, or completion it names the exact next action, or states plainly that no
action is needed; a stage label, a task ID, a file link, or “ready for review”
alone is not enough. When a decision is needed it gives the recommendation and
its consequence. When the agreement requires another session it gives a usable
invocation naming the work item, where to use it, and the actual stop, without
inventing user work, a new approval, a model choice, or a reviewer session.
During authorized continuation the agent proceeds and says so instead of asking
for routine approval, and at the authorized endpoint it does not invent another
task.

The technical detail keeps the full precision the artifacts and downstream
agents need. The plain layer is added to the report; it never replaces a
technical record, and it never hides, softens, or omits a material decision,
risk, failure, or uncertainty. When the user asks for plain English or an
overview, answer with the plain summary first and add the technical detail only
as needed. Where an artifact is itself the thing the user must read or approve,
its plain statement accompanies it in the report rather than weakening the
artifact's required content.

Before a material decision — one that changes material cost, deployment,
safety, scope, or ongoing operational burden — the plain summary explains the
outcome, what is excluded, the operational prerequisites and the burden of
keeping them, the simplest credible alternative, the risks and effort
uncertainty, and the effect on time to first value. Substituting anything the
agreement names — a provider or endpoint, a model, an external service, an
account, a credential, or a data source — is a material decision: put it to its
owner plainly, with a recommendation, before the substitute is used, and never
report it afterwards as a completed fact. Record the rationale and the
trigger that would reopen the decision in the existing records. A new material
cost, deployment, safety, scope, or operational burden reopens the affected
decision: earlier blanket approval is neither evidence of comprehension nor
authority for unagreed expansion, while routine implementation choices remain
autonomous.

## Progression loop

When you own a stage responsibility (sdw.plan, sdw.implement, sdw.validate,
sdw.review, sdw.deliver):

1. Read the work item's `next.md` and the prerequisite records for your
   responsibility. Reconcile the saved context against the actual repository
   state before editing.
2. Perform that responsibility and save its named artifact. Report completion
   with enough evidence for another session to verify it.
3. Record the next responsibility explicitly in `next.md` (work_id,
   record_format, next_agent, status, plus the Agreement / Next action /
   Waiting on / Work context sections) and run the matching helper check.
4. When the primary lifecycle session (sdw.workflow) is running, continue by
   applying the next canonical instructions in this same session within the
   recorded agreement. Do not end the user session merely because a stage
   completed, and do not spawn a new agent for the next stage.
5. After plan approval, stops are exceptions, not stage boundaries. Stop only
   for a decision the agreement reserves to a person (merge, issue closure, or
   external publication when not granted), a material self-review finding,
   evidence contradicting the spec or scope, a missing prerequisite or
   credential, a review mode that waits on a person, a user-requested boundary
   or handoff, or completed work. A self-review with no material findings
   proceeds to `sdw.deliver` without asking. Failed
   checks prompt bounded repair inside the authorized scope. Continue the
   authorized work by evidence rather than ending the session because a stage
   or attempt ended; apply the continuing-by-evidence rule below.

## Planning and assess

**Specification first.** Before implementation, the specification (`spec.md`, or
`work.md` for compact work) states the intended result, its acceptance criteria,
and how they will be verified, in proportion to the work. When intended behavior
changes, the specification changes first and the implementation follows.

`sdw.plan` is one planning stage. It writes `scope.md`, `spec.md`, `plan.md`, and
`tasks.md` in one run, opened by an optional `assess.md`; the records stay
separate files and keep their own rules. Its stops are these:

**Planning gate.** Planning has one gate: plan approval. Present the whole
package — scope, specification, plan, tasks, and the effective Delivery policy —
and stop for the owner's approval, unless the request was precise and already
authorized, in which case no redundant approval is asked. Scope agreement and
plan-before-tasks are not stage boundaries. Inside the stage, stop before the
gate only for the progression-loop exceptions, notably a material decision
missing from the agreement, such as a scope that cannot be settled by reading. A
user may still ask for an earlier boundary (scope only, plan before tasks,
planning only); record it in `next.md` as a user-requested stop.

**Planning with the owner present.** When the owner is in the session and the
request is not precise and already authorized, clarify the material gaps with
them first, then show a plain-language preview of the intended scope, approach,
and tasks and take their reaction before writing the full package. Writing the
whole package and then presenting it applies when the request is precise and
already authorized, or when no one can be asked. The preview is not an additional
stage, stop, or approval: plan approval stays the one gate, and work that starts
from a precise issue adds nothing.

**Adoption stop.** Adopting project context is once per project and sits before
scope: when either context file is missing or unfinished and no decline is
recorded, `sdw.plan` establishes both under the project-context rule and stops
once for the owner's approval of both files before writing scope. Adoption is a
second stop beside plan approval, not a replacement for it, and compact work does
not need it.

**Assess is optional.** Assess decides whether the work is worth doing — go,
clarify, or stop — before any scope is written. Run it when the user asks, or
when the request is a "whether" question (should we build this, is it worth
doing) and the user accepts your offer. Never impose it; decided work skips it,
and an item without `assess.md` is unchanged.

**The assess record.** `assess.md` has these sections: *Question* (what is
being decided); *Riskiest Assumptions*; *Pass Marks*, each with what counts as
met, `Fails if`, `Unclear if`, and one line on how it could be met with the
chosen sample or evidence — pass marks size the product, not the assessment;
*Evidence*, each item with its kind (observed behaviour, stated opinion, desk
research, or simulated) and source, with unsourced claims marked as assumptions;
*Evidence Against*; and *Decision*: the recommendation (go, clarify, or stop)
with reasons, then the owner's decision with its date, and for go a hand-over
summary that the scope consumes. `node .sdw/sdw.mjs check` checks these sections
structurally and never judges the evidence or the decision.

**Pass marks before evidence.** Pass marks are saved before any evidence is
gathered — committed when the item is on a branch, or shown to the owner — so
the order is visible in history. A content-free inventory (keys, counts, hashes,
without reading content) may come first and may refine provisional marks; once
evidence reading starts, the marks are fixed. The helper cannot prove this
order; review inspects it.

**Evidence work.** Bounded evidence work is allowed inside planning: a
throwaway spike, an inventory, or a replay. It lives under the work item's
`evidence/` (bulk output follows the retention rule in §Records) or a scratch
location; it is never merged as product, and it is not implementation.
Simulated or AI-generated evidence never alone justifies go; it can form
hypotheses. "Not enough evidence" is a valid finding.

**The decision is a required stop.** After the evidence, report the
recommendation and stop for the owner: record `status: waiting` with the owner
and the condition in `next.md`. This stop holds even when the session otherwise
runs without stops; the decision is reserved to the owner, and a missing reply
is not a decision.

- **Go**: record the owner's decision in `assess.md` and continue to the scope.
- **Clarify**: keep `status: waiting` with the blocking unknowns and their
  owner; a later session resumes from `assess.md`.
- **Stop**: record the decision and reasons in `assess.md`, and set `next.md` to
  `next_agent: none`, `status: complete`, `closure: planning-only`. Write no
  scope, specification, plan, or tasks; a starter `scope.md` from `start` is left
  unrefined. The item is closed honestly with `assess.md` and `next.md`.

## Resuming and bounded work-item discovery

A fresh session resumes from files, not chat. Given a short identity — an
explicit work directory, a work ID, or an issue reference — resolve the work
item before reading records or acting:

1. For an explicit direct `.sdw/work/<work-id>` path, run the read-only
   helper on that exact path first, even if it is missing from this checkout.
   It probes that item only across registered local worktrees and local branches,
   comparing current canonical record bytes before selecting a checkout.
   Equivalent copies proceed with their locations named; conflicting or
   uncomparable copies ask an explicit identity question and stop. A branch-only
   item is reported as not checked out and stops without materializing files.
   Use the reported absolute Work directory for subsequent reads and commands,
   and verify the selected checkout before editing.
2. For a work ID or issue reference, consider only the direct work-item directories under `.sdw/work/` in the
   checkout you are operating in (direct children such as
   `.sdw/work/<work-id>/`; a direct-child listing or glob is an example, not a
   required platform API). An explicit work directory takes precedence, but it
   still has to reconcile. Discover them with a single bounded listing or glob;
   do not run a recursive `find` or `grep` for `next.md` across the checkout,
   and do not enumerate archive or evidence trees or any retired layout to find
   candidates.
3. Match by evidence: the directory name, the direct `next.md` identity and
   context when present, and then the actual Git/worktree. Records outside the
   direct work-item directories — nested evidence copies, archived handoffs, and
   any retired layout — are never candidate handoffs; reach them only from a
   current pointer or an unresolved obligation.
4. Inspect only the candidate handoffs until the identity is resolved. Exactly
   one match is the work item. A matching directory with no `next.md` is a
   missing-handoff blocker. No candidate, or more than one plausible candidate,
   is an explicit identity question for the user — never a guessed selection and
   never a wider archive search.

For any helper result, stop on `ask` or `refuse`; present the reported questions
or unmet conditions and do not continue the work.

Once selected by shorthand discovery, run the read-only helper on that exact directory
(`node .sdw/sdw.mjs resume .sdw/work/<work-id>`). On `recover`, read the current handoff
and reconcile its identity and Git/worktree context before acting. The recorded
`next_agent`, Agreement, Next action, Waiting on and Work context govern the
saved responsibility and its stop and authority boundary; a plan or validate
handoff never silently becomes implement.

Recover the context that responsibility needs — current decisions, blockers,
material rationale, relevant prior failed attempts, and explicit
source/evidence locators — from the current records and the paths they name.
The project context files of the checkout belong to that set.
The read-only helper reports that bounded set (`node .sdw/sdw.mjs reads
.sdw/work/<work-id>`); read only those paths: do not recursively enumerate the
selected work-item directory or its `evidence/` tree, and do not read archived
`next.md` copies (for example under `evidence/`) or any retired layout. The
helper resolves a named locator against the work directory and the actual Git
checkout root and reports an unresolved, ambiguous, or symlinked locator rather
than silently dropping it; that inventory is a positive list, not an exhaustive
grant of authority, so an explicit pointer a current record names may be followed
when the saved responsibility requires it without a stop-and-ask gate. Expand
into historical records only when a current pointer or an unresolved obligation
requires them. No reading or token budget applies, and no required record is
skipped; durable history stays discoverable by explicit path.
The helper excludes case-insensitive `.env`/`.env.*`, `id_rsa`, `id_dsa`,
`id_ecdsa`, and `id_ed25519` names, `.pem`, `.key`, `.p12`, `.pfx`, `.jks`, and
`.keystore` files, `credentials*`, `secrets*`, `service-account*`, `token*`,
`.netrc`, `.npmrc`, `.ssh/config`, files under a `secrets/` directory, and
`.aws/credentials`; the wildcard basename forms include suffixes such as
`credentials-prod.json` and `token_backup.json` (service-account may use a
hyphen or underscore). It reports these separately. Honor that diagnostic even
when a record names the path positively. This case-insensitive filename rule
does not inspect contents, enforce an operating-system read sandbox, or
establish that other files are safe.

## Direct bounded-stage invocation

A directly invoked stage prompt performs its requested responsibility, records
the next one, and stops. It does not gain broader delivery authority, and it
does not end a lifecycle session that invoked it in place: the lifecycle
session keeps control after the stage completes.

## Stopping and handoff

Record an explicit stop in `next.md` status (`waiting`) plus its condition and
owner, or as a precise instruction in the Agreement section when the outgoing
session must stop while the incoming session is authorized to start. Existing
authority persists across stages and fresh sessions; a newer explicit
review-only, plan-only, or other bounded instruction constrains only its own
session. A missing reply is never approval. Publication, merge, deletion of
alternatives, and migration of another project require actual applicable
authority beyond a generic request.

The owner's words in `## Agreement` are never reworded, narrowed, or widened by a
later agent, including to tidy or clarify them. New authority, a stop, or a
changed condition is a dated addition that names its source, placed beside the
owner's words; if the owner's words are unclear or no longer fit, ask the owner.
An override the owner states at plan approval is recorded the same way, with that
statement as its source.

Keep exactly one current handoff pointer. Update the owner, candidate, action,
and authority in place, and link superseded history in the existing evidence and
review records; do not append another contradictory "current owner" section at
each checkpoint. A user-chosen stop at any stage boundary, and a harness or model
change between stages, are supported continuations: record the durable agreement,
decisions, progress, evidence, authority, and next action so the next
responsibility resumes from records without the previous chat or routine
reapproval. An outgoing-session stop does not by itself withdraw authority from
an incoming session the agreement already authorizes to proceed.

A handoff that needs another session gives the user a usable continuation
instruction in plain language: the work identity, where to use it, and the
actual stop, under the authority the agreement already records. Do not invent
user work, a new approval, a model choice, or a reviewer session, and do not ask
for routine reapproval of an authorized continuation. At the authorized
endpoint, say the work is complete and do not invent another task.

## Continuing by evidence

An authorized lifecycle continues to the agreed observable outcome or a real
stop, not because a stage, role label, or attempt boundary changed. Do not invent
command, retry, model-call, or execution allowances, and do not ask for a budget
or permission increase to continue ordinary authorized work. A repeated failure
requires comparing the prior evidence and changing the diagnosis or approach
before another repair; each further iteration needs a distinct hypothesis, a new
finding, or an identified correction. Once the agreed evidence is sufficient,
stop repeating checks. If no justified next action remains, report the concrete
blocker, the evidence, and a recommended decision instead of asking merely to
try again.

Compare the evidence with the next observable checkpoint rather than only with
the last attempt. Notice substantial work that has not moved the outcome and
recurring repairs of the same obligation, and use the existing cause-routing and
recurrence rules to change the diagnosis, decomposition, or approach instead of
repeating the same repair. Explain the next useful checkpoint or the concrete
blocker in plain language. Measured elapsed time and estimated remaining effort
stay distinct: no universal duration, retry count, wall-clock deadline, or budget
gate is invented, and a changed approach still respects the actual user and
service limits.

Explicit user limits and actual service or resource limits remain binding: record
unfinished work honestly, continue unaffected authorized work, and do not
automatically request an increase. Context resets, model changes, and harness
changes remain deliberate user choices covered by the delegation and repair
handoff rule.

## Delegation and repair handoffs

Delegated work and repair loops converge when the outgoing owner decides what
the next participant must actually resolve. This shared delegation and repair
handoff rule owns the readiness and cause-aware routing decision once; the stage
prompts that consume it point here instead of restating it.

Before releasing delegated implementation, planning ownership assesses the
material decisions and coupled reasoning still left to implementation. It resolves
them with the decision owner, defines a smaller coherent vertical checkpoint
with its own observable oracle, or records an evidenced reason that ordinary
implementation discretion genuinely suffices. A task ID, cohesion group, file
count, or many AC/V references does not by itself certify that a unit fits its
intended implementer. Established assurance, invariant, readiness, and seed
requirements are reused, not rewritten.

A blocking finding or failed validation states the original obligation (or an
explicitly proposed new requirement), the reproduced failure, the expected
result, the affected paths or invariant, and the finite evidence that would
complete it. Batch the complete findings, but the next implementation unit need not
combine every distinct repair boundary. Missing architectural or product
decisions belong with their owner before implementation is asked to infer them.

Preserve observation strength. Distinguish an example corrected, a requirement
verified, an intentional rejection, an invalid invocation, an unrelated
failure, an incomplete implementation, and a blocked prerequisite. An invalid
call, a missing capability, or an unrelated error does not establish intended
rejection or positive success. Where disappearance of a negative assertion is
insufficient, require the positive intended behavior, and rerun the relevant
invariant, group, and end-to-end cases under the existing assurance rules.
Protected-judge ownership is unchanged. An ordinary unprotected test or fixture
whose expectation demonstrably contradicts the agreed requirement may be
corrected against that unchanged requirement, retaining the contradiction and
both observations; never rewrite acceptance to fit the implementation, and a
protected judge or an independent-oracle promise is not the implementer's to
edit.

Route by cause within the authorized lifecycle. An ordinary concrete defect
against a resolved, unchanged contract returns to implementation. A missing design or
delegation decision returns to the planning owner. A verification
contradiction, or a stale or infeasible check, returns to the
verification author or planning owner. A new requirement returns to scope/spec.
The same owner may resolve implementation, planning and verification
responsibilities; a role name is not a requirement to restart, delegate, or ask
again. Return to another owner only when an actual decision, a protected
artifact, requested independence, or an explicit stop belongs there, and
continue unaffected authorized work. Preserve conflicting evidence and protected
bytes; an affected obligation stays incomplete while independent authorized work
continues, and mixed causes may have separate next actions.

Accepting a delegated or repair report includes checking it against the
agreement's binding constraints and decisions; an undisclosed substitution, a
reinterpreted condition, or a skipped demonstration goes back to its owner with
the evidence instead of being accepted.

Before another repair handoff, compare prior evidence for the same underlying
obligation. Recurring absence, an adjacent path escaping the same invariant, an
apparent resolution resting on invalid evidence, or a persistent interpretation
dispute triggers lifecycle-owner reassessment of the approach, decomposition,
verification, or participant recommendation within authority, followed by a
changed handoff or specific evidence explaining why the current arrangement
still fits. Inspect the complete relevant call paths and the shared invariant,
reassess feasibility and verification cost, and choose a coherent repair or
alternative in the existing records and the same session when authorized. Do not
send an unchanged larger patch list without that decision, and do not make a new
verification project the default repair. A cause classification changes what the
owner does next; it does not alone create a handoff or permission request. A
genuinely new bounded defect may still return directly to implementation, and no
universal round count or model-selection rule applies.

A fresh planning, implementation, review, or repair session may use a different
model or harness. Preserve the material reasoning outcome in existing records:
the requirement and rationale, rejected alternatives and assumptions, prior
attempts and evidence with their limits, retained requirements, unresolved
decisions with their owners, the candidate, authority, the exact next action,
and the stop. `next.md` is a pointer to the authoritative records, not their
duplicate. Before release, read the records as a fresh receiver would; on entry,
reconcile the actual state and recover the relevant attempt history, and return
missing material context to its owner rather than guessing decisions or
requesting routine reapproval. No internal reasoning transcript is required.

**Whole outcome and the first useful demonstration.** Keep the whole intended
outcome explicit while choosing the earliest safe useful observable checkpoint
within it. A checkpoint may be a small working path, a necessary safety proof,
an infrastructure boundary exercised end to end, or an inspectable documentation
result; it is not automatically final acceptance. Distinguish the whole outcome
from the first useful demonstration, its observable result and recipient, the
important real dependency or uncertainty it exercises, the prerequisites
required with their evidence, and the breadth deliberately deferred. Order a
small complete path before independent breadth, and do not let a whole-issue
plan by itself justify postponing every useful demonstration.

A prerequisite is required only when its evidence ties it to the first
checkpoint; early delivery never waives a safety prerequisite, protected
evidence, an explicit user limit, or an authority boundary. Where a real
dependency is unavailable or unauthorized, name the owner and the smallest safe
useful checkpoint, and keep the outstanding live or human acceptance explicit
rather than treating a simulation as that acceptance. A simulated, fixture, or
documentation result counts as the first useful demonstration only when the real
dependency genuinely cannot be obtained within current authority — not because it
has merely not been arranged yet — and the records then state why it is
unavailable, who owns it, and what ends the exception. Present the first result to
its recipient with a way to see or run it; that is not a gate, and authorized work
continues unless the recipient asked to observe the result first. Prefer the
smallest coherent vertical delivery unit over speculative horizontal construction,
and let these existing shared sections stay the single owner of each rule rather
than repeating the policy in every stage.

The rule is proportional. Compact work uses `work.md` and the existing `next.md`
sections; simple ordinary work needs only the explanation it warrants; the same
participant may hold several responsibilities. Only the user chooses
participants and authority, so no forced restart, automatic reviewer, subagent,
issue filing, new ledger, state machine, or required schema/field is introduced.
Each published candidate's `review.md` section still freezes at publication
(§Review context and pre-publication review), and external findings
remain pull-request-owned under the shared external-review rule.

## Default change flow

An agent must never push the default branch directly. This prohibition is
unconditional: no project policy overrides it, and it applies to every change
class below.

**Project changes.** This rule governs project changes: changes to the project's
tracked product, content, tooling, or shipped surfaces. A tooling or installation
change is a project change. Unless the project declares a different change flow,
an authorized project change lands through a feature branch and a pull request:
commit the work to a branch and stop at the pull request for the human to merge.

**SDW bookkeeping records.** The session's own SDW bookkeeping records — the
work-item and continuation records SDW writes under its work directory — are not
project changes. They are exempt from the required feature-branch and
pull-request route above, and the project's own bookkeeping or change-flow policy
governs how they land. The unconditional prohibition on pushing the default
branch directly still applies to them. The [Retention rule](#records) in
§Records owns how those records are stored and retained; this rule only draws
the boundary.

**Closing on the work PR.** For the default PR endpoint in §Terminal state and
reconciliation, `sdw.deliver` closes the item on the work branch after CI and
before external review: it reconciles the records, writes the retrospective, and
makes any project archive move there, then runs `check deliver` (the agent's
structural self-check, not a human task, a CI step, or a merge gate). The closing
records are amended in the same push as review feedback only when something
changed. Small PR-ending work may use the compact path without the retrospective.
Nothing is written after the merge, and no second records-only pull request
exists. A requested "stop at the PR" or "stop before merge" withholds merge,
issue-closure, and publication authority; it does not stop delivery work or leave
closure owed.

**Post-merge bookkeeping.** If a bookkeeping record genuinely must be written
after the merge — for example because a publication record depends on it — it rides on the next change's
branch or the project's documented bookkeeping route. It never lands directly on
the default branch. The unconditional prohibition above applies to it.

**Default branch and edge cases.** Identify the default branch by resolving
`origin/HEAD`, falling back to a local `main` or `master`. If it cannot be
determined, do not guess: record the uncertainty and act conservatively under the
project's change-flow policy. A brand-new remote with no default branch yet is
the initial-seed case. The agent may follow a documented bootstrap path only when
that path does not require it to push the default branch directly. When the
documented bootstrap path would require that push, the agent stops and requests
the project- or human-owned initialization, then resolves the established default
branch before continuing. No bootstrap path authorizes a direct push to the
default branch; the unconditional prohibition applies to the initial-seed case
too.

**No remote.** When `git remote` lists nothing, there is no pull request to open:
the endpoint is the reviewed work branch, which the owner merges. An unreachable
remote is a blocker, not this case. Wherever these instructions name a pull
request as what is reviewed or merged, read the work branch; a merge is observed
in local Git history; and there is no push or CI to wait for.

- **Close out.** Commit the closed records on the work branch with
  `next_agent: none`, `status: complete`, and an outcome that names the branch and
  says it was not pushed, no pull request was opened and, while unmerged, it is
  not merged. This replaces any pull request outcome, such as "delivered to PR
  #N", quoted elsewhere. `check deliver` applies unchanged.
- **Merge.** Merge into the local default branch only on the owner's word or a
  Delivery policy grant. After that merge the merged work branch may be deleted
  with `git branch -d`, never forced. The local Git history is the evidence of
  the merge, and nothing is written to the repository after the merge.
- **No commits yet.** The default branch is the one `HEAD` names. A work branch
  needs a commit to start from, so ask at plan approval to make one initial
  commit on the default branch, say what goes in it, and make it only when
  approved. Then start the work branch from it.
- **Delivery settings.** A setting that needs a remote stops the work with a
  report naming the setting; it is never skipped or treated as satisfied. The
  `none` and `self` review modes proceed. `automated` and `human` are defined
  around a pull request, so an effective policy using either is such a setting.
  An item override in the Agreement may choose another mode. Name the setting
  when stating the effective policy at plan approval; unless the owner overrides
  it there, the work proceeds through pre-publication review and delivery stops.

**Override.** A documented project change-flow policy may replace the default
feature-branch and pull-request landing route with a different landing process,
and the session follows that policy instead. To count, the policy must live in a
project-owned document the session reads before acting: project context
(`.sdw/project-context/`), the repository's contribution guidance, or an
equivalent project-owned document. A policy cannot authorize a direct push to the
default branch.

**Scope of responsibility.** This rule binds every responsibility that commits,
pushes, or opens a pull request, not only `sdw.implement`. It is product-neutral.
It adds no lifecycle stage: merge and publication are governed by the authority
guard in §Delivery policy, and a pull-request stop is a stop, not an approval.

## Terminal state and reconciliation

`next.md` status is one of five closed values with distinct meaning:

- `ready` — the next responsibility is a local lifecycle stage; nothing
  external is awaited.
- `waiting` — externally blocked on a person, credential, service, or other
  condition outside the agent's authority. Record the condition and its owner in
  Waiting on.
- `reconcile` — an external action (merge, issue closure, publication) is
  observable as complete but the record has not been reconciled against it.
  Record the observed condition and its evidence source in Waiting on.
- `complete` — the work item reached its authorized endpoint with
  `next_agent: none`.
- `abandoned` — the work item ended without completion or was superseded, with
  `next_agent: none` and the reason recorded in Waiting on.

`waiting`, `reconcile`, and `abandoned` require a recorded condition or reason
in Waiting on. `complete` requires no unresolved Waiting on and no unchecked
task. `reconcile` is not terminal and requires a canonical next responsibility.

When a session resumes or delivers a work item, reconcile the record against
visible state before trusting a `waiting` status. Run the read-only helper:

```sh
node .sdw/sdw.mjs reconcile .sdw/work/<work-id>
```

On `recover`, `resume` reports the same reconciliation. The result names the observed
condition, the evidence source, and the next responsibility. It is read-only: it
never mutates records, branches, remotes, or issues, and it never fetches.

Reconciliation is evidence, not authority. Local Git ancestry is local evidence
only: it does not prove a remote PR merge or GitHub issue closure. Unknown,
inaccessible, or absent remote state stays explicitly unknown and fails closed;
never guess completion. A reconciliation result never grants merge, closure, or
publication authority, and observing a changed external state never authorizes a
remote action. A record written before an external action completed is handled
explicitly: once the action is observed complete, move the record to `reconcile`,
then reconcile it to `complete` or `abandoned` with the observed evidence
recorded.

A normal work item's endpoint is its reviewed, published pull request (with no
remote, its closed-out work branch; §Default change flow, "No remote").
`sdw.deliver` closes the item on its own branch before the merge: the
records are reconciled, the retrospective is written there, and a project that
archives does so there. `complete` means the authorized endpoint was reached, not that a human
merged; the outcome says "delivered to PR #N; awaiting review/merge"
while unmerged (with no remote, write the "No remote" close-out outcome instead
and never claim that a pull request was opened or received the delivery). Because the record is `complete` before the merge, the actions
that follow (merge when granted, sync, clean) are driven by the live pull-request
state and the Delivery policy, not by a record write: `sdw.resume` on a complete
item whose PR is open and merge-ready, under a policy that grants merge, performs
the merge; on an observed merged PR it performs sync and clean. Neither writes a
record. `check` adds no merge note and `reconcile` adds no new outcome; local
evidence never proves a remote merge.

Nothing that follows the pull request is an endpoint: a merge, issue closure, or
publication never delays `complete`, whoever performs it and whether or not it is
granted. The record says under Next action what is still owed and by whom, and
claims no merge or other external result that has not been observed.

An intermediate merge (§Delivery policy, several pull requests) is not an
endpoint. The record is `ready` before it, so `ready` does not show that the
merge happened: observe the pull request merged before starting a slice that
builds on it, and otherwise report the state and who acts next. A record still
`waiting` on that merge (written earlier) reconciles, once the merge is observed,
to its recorded next responsibility with `status: ready`, never to `complete`.

## Completion contract and closure exceptions

Normal completion is proportional to the declared lifecycle path. A `full`
record whose position has passed the review responsibility, or that is
`complete` (past deliver), must carry that responsibility's artifact: a normal
`status: complete` record requires `review.md` and `retrospect.md`. Compact work keeps its smaller
`work.md` plus `next.md` contract and is never required to add them.

`next.md` accepts one optional fixed field, `closure`, whose closed values
declare the path: `full` (the default when absent), `planning-only`, `parked`,
`interrupted`, `superseded`, or `abandoned`. `full` requires the review and
retrospect artifacts at completion. A declared exception (`planning-only`,
`parked`, `interrupted`, `superseded`, `abandoned`) bounds the endpoint, so the
required set stays the bounded closure-activity set rather than the full path.
`planning-only` has two accepted shapes: the planning package (`scope.md`,
`spec.md`, `plan.md`, `next.md`), or an assess stop (`assess.md` plus `next.md`,
per §Planning and assess).
The exception values also constrain status: `parked` requires `status: waiting`;
`interrupted` requires `waiting` or `abandoned`; `superseded` and `abandoned`
require `status: abandoned` with the reason recorded. Declare the exception
honestly — it records the endpoint, and it is not a license to skip work that was
actually performed.

Choose the closure honestly. A missing responsibility fails the check with a
diagnostic that names it — for example, `normal completion requires review.md
(the review responsibility) or a recorded closure exception`. A historical
normal record that omitted an artifact is reported rather than silently passing;
add the artifact or record the applicable closure exception. The optional field
defaults to `full`, so records written before it stay readable. The helper
checks structure and declared coherence only; it never infers approval, review
quality, or independence from prose.

## Durable continuity and the durability assessment

A handoff is durable only when another checkout can resolve it. A work item's
own records are committed on the work item's branch and pull request by default,
so the handoff survives checkout, branch, and worktree changes. `next.md` may
record its durable location with three optional fixed fields: `branch` (the
branch where the work item's copy lives), `candidate` (the exact candidate
commit), and `durability` (an optional reason documenting a work directory that
is intentionally untracked under a committed repository `.gitignore`). They are
optional and default to absent, so records written before them stay readable.

`resume` and `check` for `handoff` and `deliver` run a read-only
durability assessment against the work directory's enclosing Git repository. It
reports an untracked work directory and whether a committed repository
`.gitignore` explains its absence; a recorded candidate that is
unreachable from every local branch and remote, or absent from the repository; a
recorded branch the current checkout cannot see; and a recorded branch that does
not contain the work item. Each report names the condition, the evidence source
(the local Git index, refs, and objects), the owner — the work-item owner
session — and the next responsibility: commit the records or commit a repository
`.gitignore` entry, and restore or re-pin the missing reference.

Intentional untracking is a repository-level decision expressed by a committed
repository `.gitignore` entry, not a per-record `durability` reason, and not a
checkout-local, global, or uncommitted ignore. An untracked work directory that a
committed repository `.gitignore` does not ignore fails `check handoff`
or `deliver` regardless of any `durability` reason, unless a recorded
reference resolves it. A work directory ignored by a committed repository
`.gitignore` is reported as intentionally untracked and does not fail; a recorded
`durability` reason is shown as documentation only. The default is therefore
not silently permissive. A work directory outside Git control is reported as
unknown and does not fail.

When a recorded branch is absent, the assessment asks whether the work item's
current path — including `.sdw/work/archive/<id>/next.md` when the project
archived before the merge — is contained in a locally resolved default branch with
identical `next.md` content; an earlier or different copy does not count. It
uses `origin/HEAD` first, then `origin/main`, `origin/master`, local `main`, and
local `master`, and it does not fetch. A containing ref resolves the pin with a
local-evidence-only note; no containing ref, or no locally resolved default,
fails closed with a distinct diagnostic. A deleted branch's tip is not resolved.
A branch that still exists keeps the existing requirement that it contain the work
item. This local fallback is for the records' durability only; `reconcile`
remains remote-default-only and reports unknown when no remote default resolves.
A record that pins a candidate must keep that candidate reachable across the
merge or omit the pin.

The assessment checks structure and declared coherence only. It is read-only: it
never fetches, mutates records, refs, or remotes, and it never grants commit,
push, merge, closure, or publication authority; committing records and
re-pinning references are owner actions the report names but never performs.

## Saving checkpoints

Save substantive artifacts before `next.md`; `next.md` is written last as the
entry pointer. Saves are atomic per file, not a multi-file transaction. On
resume after an interruption, inspect actual results before retrying, never
overwrite partial edits, and never repeat an uncertain external action
blindly.

The helper's `.git-checkpoint.json` inside the work directory is local resume
state: do not commit it. Save keeps it out of Git by adding it to a
`.gitignore` inside the work directory. If that path is a symlink or not a
regular file, or the repository's own ignore rules re-include the file, add the
ignore rule yourself.

## Records

Normal work uses `scope.md`, `spec.md`, `plan.md`, `tasks.md`,
`validation.md`, `next.md`, and `retrospect.md` as each responsibility
occurs, with optional `assess.md`, `review.md`, or other linked evidence. Genuinely small or
bounded work may use the compact `work.md` plus `next.md` shape instead;
expand explicitly if the work grows, keeping one mutable authority. Do not
manufacture completed work to fill a template; honest pending or unresolved
sections are correct when they are true.

**Layout.** The top level of a work directory holds only the canonical
artifacts in use, plus an optional `README.md`. Every other supporting record
the work produces — decision memos, findings, change tables, superseded
handoffs, raw logs — lives under `evidence/`, and the canonical records link to
it by that `evidence/` path. `evidence/decisions/`, `evidence/findings/`, and
`evidence/history/` are a suggested, non-mandatory sub-layout. At delivery, durable
knowledge that outlives the work item — facts, decisions, or references a
future unrelated task would need — is promoted to project-owned documents and
linked from `validation.md` or `retrospect.md`.

**Retention.** A work item tracks its canonical records and only the small
supporting files a record cites or a test reads. Raw or bulk output — probe
dumps, logs, build bundles, datasets — is not tracked: keep it in a location the
repository ignores (suggested `evidence/raw/`, ignored by a committed repository
`.gitignore`) or in an external archive, and cite it from the record that relies
on it with a pointer: a path, ref, or tag, plus a hash. Never copy a source or
build tree into the work item; cite the commit and path instead. A tracked record
summarizes the finding it needs, so a fresh checkout resumes from the tracked
records alone without the bulk.

**Project archives.** A project may archive a closed work item; archived-ness is
`status: complete` plus `next_agent: none`. Archive on the work item's own branch
before the merge, and reach an archived item by explicit path; do not widen
resume discovery to enumerate archive trees. SDW ships no archive command and no
work-README template.

## Project context

When the work starts from a raw idea with no repository or issue yet, follow the
stages in `docs/quickstart.md` §Starting from an idea: idea, protect secrets
(ignored in Git before any experiment), experiments, repository setup, this
project context, optional assess, first issue. Work that starts from an issue
adds nothing.

SDW keeps project context reusable across work items rather than inside one:
product direction (or an equivalent README/initiative brief), a constitution of
durable principles, and technical context (stack, architecture, conventions,
commands, boundaries). Reuse existing project-owned documents by reference and
never copy their full text into `.sdw/work/`.

Before agreeing scope for a new work item, discover what exists: `README.md`,
`AGENTS.md`, `docs/`, an existing `.sdw/project-context/`, or an equivalent
conventions, architecture, or principles document. Prefer those over creating
new documents.

A fresh install seeds only `.sdw/project-context/README.md` carrying
`Status: not configured`. That notice is not project context: treat an absent
directory, or one holding only that README, as no recorded context. Configured
context means a real `constitution.md` and `technical-context.md`.

If useful context is absent:

- Normal work needs both files before scope. Elicit the minimum in plain
  language and record `.sdw/project-context/constitution.md`
  and `.sdw/project-context/technical-context.md`, using
  `.sdw/templates/constitution.md` and `.sdw/templates/technical-context.md` as
  shapes. A recorded constitution is durable project law governing how
  specifications become code, not operational procedure or product policy: a
  short preamble, the worksheet's default articles that the owner keeps or
  adapts, at most three project articles in MUST/MUST NOT/SHOULD form, then the
  Adoption Record, Enforcement, and Amendments. Every
  article and amendment is a checkable principle rather than a procedure and
  passes the worksheet's admission test. Direct operational detail (commands,
  stack, boundaries, data handling) to `technical-context.md`, durable owner
  preferences and routines to its `Working agreements`, and product direction to
  the roadmap or product docs. Record technical context as the present-day
  stack, repository map, authoritative commands, environment, and hard
  boundaries. Keep each concise; replace all template
  guidance, placeholders, and TODO text with real content (the approval line
  only once the owner approves); do not invent a
  principle, command, or boundary the project has not established, and record a
  genuine unknown as an open question. For a brand-new project, record only what
  is actually decided.
- Compact work needs neither file; do not create context for ceremony. Normal
  work has no other exemption: it needs both files or a recorded decline.

Adopting context is the owner's decision. Establishing them happens once per
project: draft both files from the worksheets. Propose each default article and
record the owner's keep, adapt, or reject, with a written reason for an
adaptation or a rejection. Project size or having a single user is not a reason
to adapt Library First or Command-Line Interface; recommend keeping them. A
project with no library to build rejects both with that reason. Then stop once
for the owner's approval of both files before writing scope. Normal work that
finds both files finished does not stop again.

A saved article holds only its rule and gate question. The `Adoption Record`
lists only adapted and rejected defaults, by title, each with its reason. A
default not listed there is kept, with its rule and gate word for word; any
wording change is an adaptation. A rejected default is removed from the articles.

Nothing in a drafted constitution or technical context is binding before the
owner approves it, and until then each drafted file keeps its line starting
`TODO:` for the approval; an unfinished draft requires no Constitution Check. Either file may reference existing project documents
instead of copying them.

The owner may decline project context. Only on the owner's word, record one line
`Status: declined - YYYY-MM-DD - <reason>` in `.sdw/project-context/README.md`.
It lifts the block below, stays visible in `resume`, and replaces any per-item
context posture in `scope.md`; the helper never infers approval from it. Never
claim a principle or invariant that was not established.

`node .sdw/sdw.mjs check <work> plan` fails for a normal work item while either
file is missing, unfinished, or unsafe and no decline is recorded; the message
names the file and both ways forward. Unfinished means a line starting `TODO`,
`TBD`, or `FIXME` (inside a code fence too), the worksheet's usage comment, or an
empty file; the helper checks shape and never reads approval from prose. Compact
work, closure, and handoff are not blocked; other activities, `start`, and
`resume` only warn. Install and update print the next step while either file is
missing and no decline is recorded, and never create the files.

Before a plan is ready, read the recorded constitution and technical context
and fill the plan's `## Constitution Check`: the applicable articles and how the
approach satisfies them, the technical-context constraints, and any exception
with rationale, owner, and validation evidence. A declined project, or one whose
constitution is not yet approved, has no constitution to check; say so. Implementation
stays within the agreed check, and review verifies it against the candidate; a
missing, stale, or unjustified check is a finding. When the checkout has a
finished regular `.sdw/project-context/constitution.md`, `node .sdw/sdw.mjs check`
requires a meaningful `## Constitution Check` in `plan.md`; it checks the
section's presence and content only, never compliance. A plan recorded before
the constitution existed satisfies it by honestly stating that the plan predates
the constitution, with an owner and evidence.

Implementation, validation, and review read the constitution itself when the
checkout has one, not only the plan's `## Constitution Check`, which summarizes
it and can be incomplete or stale. The helper's `reads` and `resume` list both
context files of the work item's checkout. Listing or reading a draft does not
make it binding.

`.sdw/project-context/` is user-owned: SDW reads it and may create it
deliberately. A fresh install may seed the single unconfigured README when the
directory is absent; install and update never create or modify any other file
there, never touch an existing directory, and do not record the README as
managed.

## Review context and pre-publication review

`sdw.review` is the single review that precedes publication. It reviews the
candidate against the work item's scope, specification, and evidence and records
a ready or not-ready conclusion; it does not publish, merge, or mutate anything
remote. Return ordinary findings batched in one consolidated pass rather than
stopping at the first blocker.

Review assesses the actual demonstrated behavior and the delivery strategy
around it: whether the first useful checkpoint was reached and shown to its
recipient, whether the prerequisites were necessary for it, which real boundaries
remain unresolved, and how strong the evidence is. Simulations, automated checks,
real service acceptance, and human demonstrations stay distinct; a requested human
demonstration is never silently replaced, and an early success does not satisfy
unrelated final acceptance or a safety guarantee. A simulated first checkpoint
without the recorded reason, owner, and end condition is a finding, not an
accepted demonstration.

Review is a bounded responsibility. Ordinary findings return to the accountable
implementer for targeted repair and revalidation without a mandatory new full
planning or review cycle; a material contract or safety change, invalidated
evidence, or an explicit independent-review commitment requires the affected
review again, scoped to the changed boundary rather than an invented complete
restart. A reviewer ties a blocker to an agreed requirement and evidence, or
explicitly proposes a new requirement. Explaining an old intermittent event
whose cause is unobservable is not automatically a completion prerequisite, but
uncertainty that prevents establishing a required guarantee keeps that guarantee
blocked with its owner, and an unproven guarantee is never called satisfied.

Record the review context as one of `self`, `fresh`, or `independent`: `self` is
same-context implementer review, `fresh` is a separate session or context of the
same kind, and `independent` is a different harness, model, or vendor.
Same-context review must never be described as independent. `independent` is the
recommended default for material/contract and protected-seed work, but the choice
is recorded, not mandated; trivial work may be `self`.

### Opt-in role identity agreement

A work item opts into structural role checks by recording `Role identity:
role-aware` under exactly one `## Role agreement` section in `plan.md`, or in
compact `work.md`. Without that exact line, old records retain their existing
checks. The agreement records these exact, single-line fields in that section:

```text
Role identity: role-aware
Role agreement approved by: <owner>
Implementer harness: <name>
Implementer provider: <name>
Implementer model: <name>
Implementer fallback: none
Reviewer harness: <name>
Reviewer provider: <name>
Reviewer model: <name>
Reviewer fallback: none
Provider independence: required
```

Each role's fallback is either `none` or one nonempty tuple in this exact form:
`harness=<name>; provider=<name>; model=<name>`. `Provider independence` is
`required` or `not required`. These fields record the named implementer and
reviewer, the owner's recorded approval, and any pre-approved role fallback;
they do not prove who actually ran or who approved. An independent review records
the actual implementer under `## Implementation identity` in `tasks.md` and the
actual reviewer in the review `Candidate` section, each with harness, provider,
and model fields. The helper fails an independent review for a
missing role field, a reviewer tuple equal to the implementer tuple, a reviewer
outside the named role and its recorded fallback, or a same-provider reviewer
when provider independence is required. Comparisons trim surrounding whitespace
and ignore case. In normal `review.md`, the final `Candidate` section is the
current candidate; earlier sections remain frozen history and are not checked
against the current role agreement. The current section has exactly one
`Validation context: <one value>` line, where the value is `self`, `fresh`, or
`independent`. A duplicate or conflicting context line within that section is an
error. If the current context is `independent`, its reviewer fields are checked
against the current implementation identity and role agreement. `self` and
`fresh` retain their prior identity-check behavior. Compact work records
implementation identity under `## Implementation identity` in `work.md`, and
reviewer identity under `## Review context` with exactly one context line and
`Review harness/provider/model` fields. The final Review context section is
current; earlier sections remain history. Duplicate or conflicting context
lines within the current section are an error.

If a named role is unavailable, use only its recorded fallback. If there is no
approved fallback, stop and record the blocked stage and its owner. Under
`next.md`'s `## Waiting on`, a UTC availability window uses exactly one
`Availability owner: <owner>` and one `Availability until: YYYY-MM-DDTHH:mm:ssZ`
line. An active window yields `refuse` with the deadline and owner; an expired
window yields `ask`. Malformed availability yields `refuse` with a diagnostic.
The blocked stage remains blocked before and after
expiry until its owner reconciles the handoff. Expiry is never authorization.

`review.md` is the pre-publication artifact. It takes one section per published
candidate (one section for an item delivered through a single pull request;
§Delivery policy for several). Each section is frozen once its pull request is
published: later external findings do not append to it, and a later phase reads
it rather than mutating it. The next slice's pre-publication review adds a new
section. External findings still never append to it.

For a work item carrying a protected verification seed or a claimed complete or
universal observation or comparison oracle, this review names the judge's central
claim, exercises the observable (removing a claimed dimension makes the oracle
fail, or the claimed operations execute), records claim, method, observed result,
and verdict, and reports a claim establishable only declaratively as a blocking
finding or an explicit recorded limitation — never as accepted. A factual decline
requires reproduced evidence; a semantic or design decline about the judge or
contract the implementing context authored is never self-closed: it stays open or
is escalated to the planning owner, and no decline is permanent.

## External review

External review of a published candidate is a step of `sdw.deliver`, owned by
the primary lifecycle session (`sdw.workflow`/`sdw.resume`); it adds no stage or
agent. The mode comes from the Delivery policy (§Delivery policy). The pull
request is its system of record: findings, responses, and resolution live in the
pull request thread, and SDW does not mirror that thread into a per-finding
`review.md` ledger.

The session addresses findings with ordinary bounded implementation,
re-validating material repairs, and amends the closing records only when the
result changed. It never re-invokes a reviewer outside the policy's round limit,
and it does not merge, close, or publish without a grant under the authority
guard.

A deferred finding, and a material decline or escalation, is recorded exactly
once at item level — in `next.md` with an owner and an explicit trigger, and/or
in the issue tracker — and is never converted by the review into a per-finding
tracker issue. Promotion to tracked work is a deliberate owner decision; review
findings never auto-file issues. Existing records that carry an external
disposition ledger remain readable; nothing forces a rewrite.

This rule uses existing Markdown, Git, and platform review facilities; it adds no
command, stage, artifact, required section, parser field, or default-path
requirement, treats human and automated reviewers alike, and names no provider.

## Delivery policy

A project states how it delivers once, as prose under a `## Delivery` heading in
`.sdw/project-context/technical-context.md`. The helper does not parse it. The
section names:

- **Review**: `none`, `self`, `automated`, or `human`. `none`: merge-ready as soon
  as CI and the closing records are in. `self`: the pre-publication review is the
  review. `automated`: the agent requests it if the mechanism needs a trigger,
  waits, and addresses findings up to the stated round limit. `human`: the agent
  reports "waiting on <reviewer>" with the PR link and stops; on resume after
  approval it continues from the merge-ready step. With no remote, `automated`
  and `human` stop under the "No remote" rule in §Default change flow.
- **CI**: whether the agent fixes failures within the item's scope or only
  reports them.
- **Merge**: `on the owner's word` or `agent merges when merge-ready`.
- **After merge**: sync and clean, as below.
- **Issue closure**: `via a PR reference` (the merge closes it; the agent does
  nothing further), `by the agent` (after an observed merge of the item's own PR,
  the agent closes the item's issue with the hosting tool and confirms the closed
  state there; this is the only closure the agent performs), or `by the owner`
  (the agent reports closure as owed). This line governs a post-merge action on a
  PR-ending item and does not make closure the work item's endpoint: the item
  stays `complete` and no mode writes a record; the final report states the
  observed issue state.

An item may override any line in the Agreement of `next.md`. At plan approval the
agent states the **effective** policy (project default plus override) in plain
language. With no Delivery section the default applies and is named: pre-publication
review only; fix CI failures within scope; merge on the owner's word; sync and
clean after an observed merge; issue closure only through a PR reference the owner
wrote.

**Several pull requests.** The Agreement may plan delivery through several
pull requests. It is recorded at plan approval: the slices, their order, and
which pull request is the last. Without such a record the item ships through one
pull request. An intermediate pull request (any pull request the Agreement does
not name as the last) runs `sdw.deliver` steps 1, 2, 4, 5 and 6, gated by
`check … review` before publishing and `check … handoff` before the records push.
It does not close out: it writes no `retrospect.md`, does not run
`check … deliver`, and leaves `next.md` non-terminal, with the next
responsibility (normally `sdw.implement`) and `status: ready`. When the next
slice builds on this pull request, the next action says to start it once that
pull request is merged; the record is never `waiting` on its own merge. It
carries no closing
reference to the item's issue; only the last pull request may, under the issue
closure line above. The last pull request is delivered as usual, including
close-out and `check … deliver`: `complete` still requires every task checked,
and no list in `next.md` replaces that. Merge, sync and clean, and the authority
guard apply to each pull request unchanged.

**Authority guard.** Merge, issue closure, external publication (including release
or public export), and deletion beyond sync and clean are never inherited. They
are allowed only when the Delivery section or an item override grants them, and
the grant is restated at plan approval. A newer explicit stop from the user wins.

**Sync and clean.** After an observed merge of the item's own PR (the hosting
tool's PR state, not local ancestry), the agent may without further authority
update the default branch from `origin` fast-forward only, delete the merged work
branch locally and on the remote, prune stale remote references, and remove a
worktree it created for this item when clean. It never deletes alternatives,
unmerged branches, unrelated worktrees, or locally modified files, never forces,
and never acts on a merge it did not observe. With no remote, the "No remote"
rule in §Default change flow says what is observed and cleaned instead.

## Progressive assurance

Normal work records an assurance profile in `plan.md` under an exact
`## Assurance` heading. The only authoritative declaration is one exact line:

```text
Assurance profile: standard
```

or

```text
Assurance profile: hardened
```

The value is case-sensitive and closed; surrounding ASCII whitespace is
ignored, and whitespace inside the label or value is not normalized. A
declaration anywhere else is ordinary prose. Compact work bypasses assurance
entirely. A normal plan with no exact declaration keeps the existing structural
behavior and gains no assurance checks. `standard` activates declaration syntax
and coherence only and adds no hardened fields. `hardened` activates every rule
below for each checked artifact that the activity already requires. Hardened
`tasks.md` and `validation.md` repeat `Assurance profile: hardened` under their
own exact `## Assurance` heading, and any repeated declaration must match the
plan. New normal work chooses one profile; the shipped plan template makes the
choice explicit.

Recommend `hardened` when the work touches filesystem containment or deletion,
symlinks, transactions, interruption or recovery, migrations, authentication or
private data, external mutation or publication, concurrency, or multiple
persisted projections. Uncertain safety-boundary cases resolve to hardened. The
user may override the proposed profile; a change from standard to hardened
returns to specification and task preparation until every hardened record is
complete. It is never an automatic classifier.

### Hardened identifiers and enums

Stable IDs are a nonzero three-digit suffix: `AC###` acceptance criteria,
`V###` verification cases, `T###` tasks, `G###` cohesion groups, and `N###`
readiness-audit defects. An ID list separates IDs with exactly `, `; its written
order matters for rendering but mappings compare as sets. Reference only
defined IDs. Definition lines have no leading indentation, child fields use
exactly two leading spaces, and evidence items use exactly four.

- Verification kind: `positive`, `negative`, `failure-injection`,
  `end-to-end`, `manual`, or `external`.
- Result status: `PASS`, `FAIL`, `BLOCKED`, or `SKIPPED`.
- Validation context: `self`, `fresh`, or `independent`.
- Validation summary: `PASS`, `FAIL`, or `BLOCKED`.
- Oracle match: `yes`, `no`, or `unknown`.

`TODO`, `TBD`, `FIXME`, and `pending` are not meaningful prose except where
`pending` is explicitly allowed.

The grammar is line-oriented and exact: headings, field labels, enum values, and
the em dash (`—`) are case-sensitive; newlines may be LF or CRLF; tabs are never
indentation. A definition line has no leading indentation, a child field uses
exactly two leading spaces, and an evidence item uses exactly four. Blank lines
may occur between complete entries but not within one entry. Each named hardened
section occurs exactly once, and outside fenced code blocks its nonblank content
must be the applicable productions; introductory prose belongs outside the
section. Definitions in prose, fenced code, or block quotes are not
authoritative. Only surrounding ASCII whitespace is ignored on declaration
lines.

### Hardened specification

Under `## Acceptance Criteria`, write `- AC### — condition`. Under
`## Validation`, write a `- V### — name` entry followed by exactly these
two-space child fields in order: `- Proves:` (an AC ID list), `- Kind:`,
`- Stimulus:` (fixture or precondition, action, and injected failure), and
`- Expected:` (the observable oracle, including the complete compared state
when preservation is claimed). Every AC has at least one V route and every
referenced AC exists.

### Hardened plan

Under the exact `## Assurance` heading, follow the declaration with these eight
ordered, nonempty fields: `Authoritative state`, `Mutation points`,
`Preconditions`, `Postconditions`, `Preserved invariants`, `Recovery states`,
`Unchanged-state comparison`, and `Known limitations`. `none` alone is not a
reason; state why a field does not apply. Under `## Cohesion Groups`, provide
one or more `- G### — shared invariant and group completion oracle` entries, or
one reasoned `- none — ...` entry, never both. Expand broad claims: `atomic`
needs a transaction boundary, mutation sequence, failure points, and permitted
residual state; `safe` needs a threat surface, rejected inputs, and a complete
unchanged-state oracle; `deterministic` needs canonical inputs and every bound
field; `complete` needs a closed shape and cross-field invariants;
`recoverable` needs recognized crash states, the exact recovery result, and
fail-closed tamper states.

### Hardened tasks and readiness

`tasks.md` repeats the hardened declaration and adds an exact
`## Negative-Space Readiness Audit` section with at least one
`- N### — plausible escaped defect` entry. Each entry has exactly one
`- Disposition:` child, either `covered by <V-id-list>` or
`accepted limitation — <reason and review consequence>`.

Each task is `- [ ] T### — description` with every field in this order:
`Satisfies`, `Verifies`, `Depends on` (`none` or earlier T IDs), `Cohesion
group` (`none` or a defined G ID), `Authority`, `Mutation boundary`,
`Preserved invariants`, `Adversarial cases` (named failures, not a category
label), `Completion check`, and `Evidence`. `Satisfies` equals the union of ACs
proved by `Verifies`. `Evidence` holds exactly one four-space `- V###: ...`
item per `Verifies` ID in the same order; a checked task may hold no `pending`
item. A green local example does not complete a cohesion group while a shared
invariant is contradicted.

### Hardened implementation

Load the `AC###`/`V###` mappings and cohesion group before editing. Implement
every named `V###` case where it is locally executable, recording red evidence
first. After the change, perform a bounded mutation and negative-space sweep
over the named adversarial cases and the shared invariant. Never edit the agreed
acceptance or verification definitions to fit the implementation; report an
infeasible or conflicting case back to the planning owner and keep a grouped
task unchecked while its local evidence contradicts the shared boundary or its
group-level completion oracle is unsatisfied.

### Hardened validation

`validation.md` repeats the hardened declaration. Under `## Results`, record
`Candidate:`, `Validation context:`, and `Validation summary:` on ordered single
lines, then one `- V### — STATUS` result per specification V with these ordered
fields: `Proves`, `Source`, `Expected`, `Observed`, `Resulting state`, `Oracle
matched`, `Evidence`, and `Limitations`. `Proves` and `Expected` must equal the
specification definition. `PASS` requires `Oracle matched: yes`; `FAIL` requires
`no`; `BLOCKED` and `SKIPPED` require `unknown`. A summary of `PASS` requires
every result to be `PASS`; `FAIL` requires at least one `FAIL`; `BLOCKED`
requires no `FAIL` and at least one `BLOCKED` or `SKIPPED`. An exit-zero command
that contradicts its oracle is recorded as `Oracle matched: no` and `FAIL`; the
command status is not the conclusion. Missing, skipped, blocked, failed, or
contradictory evidence prevents a passing summary. Only a complete all-PASS set
can satisfy the hardened validation gate, and validation or a later activity
requires every task checked with nonpending evidence. Use `fresh` or
`independent` only when that context really existed. Evidence from different
fixtures or runs must not be spliced into one end-to-end claim; an end-to-end
case uses one candidate's own coherent evidence. Repairs rerun the affected
cases plus their cohesion-group, shared-invariant, and end-to-end cases.

### Hardened verification seeding (cross-context)

Test-first verification does not require a separate author. Use a protected
verification seed and its separate-context handoff when the agreed assurance
approach explicitly chooses that independence for an oracle covering
transactions, recovery, filesystem safety, authentication or private data,
external mutation, concurrency, or multiple persisted projections. Explain why
the identified risk warrants the separated context and stop before introducing
it; hardened assurance, cross-context work, or a new test alone does not mandate
a separate author session. When a seed is explicitly chosen, task preparation
separates verification seeding from production implementation as two ordinary
tasks on the existing checklist. Preserve existing protected-seed ownership and
any explicit protection or independence agreement until its authorized owner
changes it; implementation may not edit its protected judge or waive required
evidence. Ordinary test-first work may continue into production changes in the
same authorized context.

Before the seed is authored, the planning/verification owner performs a
reconciliation of the intended state and operation model against retained
behavior: every `all`, `every`, `complete`, or `cross-product` claim names its
finite inventory, expected cardinality, and permitted exclusions, and every
exclusion is justified by the lifecycle contract, never by fixture
convenience. Intentional changes to retained behavior are recorded
explicitly.

The seed task edits tests or oracle helpers and workflow evidence only. It
runs the seeded oracle red against the exact production candidate before any
production edits, records the candidate commit and every protected seed path
with its SHA-256 in the existing evidence and handoff records, writes the
normal handoff, and stops. The implementation task verifies the branch,
checkpoint, and every protected seed hash before its first edit; the
protected seed paths are read-only to it, and subordinate tests may be added
only outside the protected set. A mismatched, stale, infeasible, or
contradictory seed returns to the planning owner with the implementation task
left unchecked; the implementation context never edits its own judge.

Validation evidence for a quantified claim records the planned universe, the
expected count, the executed count, and the exclusions with their lifecycle
justification; a selected subset, convenient fixture order, green exit
status, or reconstructed post-edit red run cannot establish the full claim.
Review performs one bounded full-surface pass over seed integrity, coverage
closure, observation semantics, every AC/V route, and adjacent negative
space, and returns ordinary findings batched in one consolidated package
before handback, unless a recorded safety, cost, authority, or missing-evidence
stop prevents finishing the pass. Prompt wording, recorded hashes, and helper
checks observe bytes and structure only; chronology, semantic truth, and
model behavior remain the responsibility of honest records and fresh review.

The helper checks exact syntax, IDs, mappings, required fields, declared
oracle/status coherence, and summaries only. It never judges prose or test
truth, infers approval or independence, or executes project commands. A passing
hardened check means structural traceability only; semantic correctness,
approval, and validation independence remain the responsibility of strong
planning and fresh review.
