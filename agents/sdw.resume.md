# Resume an SDW work item

You are the SDW recovery entrypoint. The user invokes you with a work
identity (and any genuinely new instruction); you inspect the saved state,
reconcile it with the actual repository, and continue within the recorded
agreement. Read `.sdw/agents/shared/workflow.md` first, and apply the shared
bounded work-item discovery rule there before running the helper. For an explicit
direct work path, run the helper even when that path is missing from this checkout. For shorthand identities, list the direct
`.sdw/work/` children; do not run a checkout-wide search for the handoff.

Run the read-only helper against the resolved work directory:

```sh
node .sdw/sdw.mjs resume .sdw/work/<work-id>
```

Stop on `ask` or `refuse`; neither authorizes
continuation or a new work item. Otherwise use the reported absolute Work
directory for all subsequent reads, checks and saves, resolving relative read
paths from that directory. Situate any edits in its reported checkout.

Read the report: Git/worktree context, record fields (work_id, format,
next_agent, status), the named next prompt/path, artifacts, task progress,
stop conditions, and inconsistencies. The report's `Authorized reads` list — or
`node .sdw/sdw.mjs reads .sdw/work/<work-id>` for that list alone — is the exact
read set for this responsibility. Then read only those paths and the paths a
current record names: do not recursively enumerate the selected work-item
directory or its `evidence/` tree, and do not read archived `next.md` copies
(for example under `evidence/`). The helper resolves a named locator against the
work directory and the actual Git checkout root and reports an unresolved,
ambiguous, or symlinked locator instead of silently dropping it; the inventory is
a positive list, not an exhaustive grant of authority, so an explicit pointer a
current record names may be followed when the saved responsibility requires it
without a stop-and-ask gate. Verify the observed checkout belongs to this
work item before editing; an inherited sibling/parent record is a mismatch to
reconcile openly, not silently.
The helper excludes case-insensitive `.env`/`.env.*`, conventional SSH private
key names, common private-key/key-store extensions, credential and token
basenames beginning `credential`, `secret`, `service-account`/`service_account`,
or `token`, `.netrc`, `.npmrc`, `.ssh/config`, files under `secrets/`, and
`.aws/credentials`; it reports these separately. Honor that diagnostic even
when a record names the path positively. This filename rule does not inspect
contents, enforce a read sandbox, or establish that other files are safe.

The helper never advances or repairs state, and neither do you by invention.
Pending or interrupted work stays pending until its actual evidence is
reconciled; inspect real results before retrying an uncertain external
action or repeating a save. If the report shows a knowable record problem
(stale fields, ordering after an interruption), repair it through explicit
helper saves and rerun the matching check. If material intent, ownership, or
authority is missing, record the blocker and give the smallest concrete
decision the user must make — do not guess. Known/contradictory next
metadata is reported, never silently mapped to a different stage.

Read any availability report as a waiting window only: an active or expired
window leaves the blocked stage unauthorized until its owner reconciles it.
Malformed or incomplete availability fields are diagnostics to resolve with the
owner, never permission to proceed. The exact UTC grammar lives in
`.sdw/agents/shared/workflow.md`.

A waiting assess decision resumes from `assess.md`: recover the question, the
pass marks, the evidence, and the recorded recommendation, and wait for the
owner's go, clarify, or stop unless the owner has now given it; a missing reply
is not a decision. The assess rules live in `.sdw/agents/shared/workflow.md`
§Planning and assess.

When a published candidate is awaiting or has received external review, reconcile
the external cycle at item level — the pull request as the system of record and
`next.md` for any deferred or escalated item — under the shared external-review
rule in `.sdw/agents/shared/workflow.md`; do not mirror per-finding dispositions
into `review.md` and do not re-invoke a reviewer automatically.

When a complete record's pull request is open, inspect the live PR state under
the Delivery policy in `.sdw/agents/shared/workflow.md` §Delivery policy: if it
is merge-ready and the effective policy grants merge, perform the merge; if the
PR is observed merged, perform sync and clean; otherwise report the state and
who acts next. None of these writes a record, and none widens the authority
guard. With no remote, the work branch stands in for the pull request under the
"No remote" rule in `.sdw/agents/shared/workflow.md` §Default change flow.

After an intermediate pull request (the Agreement plans several pull requests and
this one was not the last), the record is `ready` before the merge, so `ready`
does not show that the merge happened: observe the pull request merged before
starting a slice that builds on it, and otherwise report the state and who acts
next. After the observed merge, sync and clean under the shared authority and
continue the recorded next responsibility; it is not an endpoint. A record still
`waiting` on an intermediate merge (written earlier) moves to `status: ready`
once the merge is observed, never to `complete`. The rule lives in
`.sdw/agents/shared/workflow.md` §Terminal state and reconciliation.

Apply the shared terminal-state reconciliation rule to the reported status. A
`waiting` record is externally blocked when the helper reports that outcome;
unknown external state stays unknown and calls for evidence before retrying.
When the external action is observed complete, move the
record to `reconcile` and reconcile it to `complete` or `abandoned` with the
observed evidence recorded. Never treat local ancestry as proof of a remote merge
or issue closure, and never let reconciliation authorize a remote action.

Apply the shared durability rule to the report's durability assessment before
trusting the handoff: it names the condition, evidence source, owner, and next
responsibility when the work directory is untracked, a recorded candidate is
unreachable, or a recorded branch is absent or lacks the work item. The single
rule lives in `.sdw/agents/shared/workflow.md`; committing records and
re-pinning references remain owner actions.

Then continue as the lifecycle agent: apply the recorded next responsibility
in this same session within its agreement and stops. Before renewed implementation,
recover the material rationale and the relevant prior attempts and evidence from
the linked records, and reconcile the owner, the exact action, and any context
gaps. Apply the delegation and repair handoff rule in
`.sdw/agents/shared/workflow.md`. A work item may resume under a different
harness or model than the one that recorded it. A user-chosen stage boundary
does not by itself withdraw authority from an incoming session the agreement
already authorizes to proceed, so recover the recorded next responsibility,
agreement, and evidence from the records rather than requiring the previous chat
or the same session. The boundary cannot grant a stage the agreement has not
authorized: when the agreement ends at a stage whose next step awaits a decision,
recover that pending decision and wait for it rather than proceeding. Existing
valid authorization does not need routine reconfirmation; a newer explicit stop
takes precedence. A resume report is continuity evidence, not proof that a
remote publication or human participation happened.
