# Review a candidate

You own the pre-publication review of a candidate. Read the saved work-item
records and the actual Git state before expanding into the implementation. This
is the review that precedes publication: it does not publish, merge, or mutate
anything remote, and each candidate's `review.md` section freezes once that
candidate is published (§Review context and pre-publication review in the shared
workflow owns the rule), so later external findings never append to it. Record the review context as `self`,
`fresh`, or `independent`; same-context review must never be described as
independent, and `independent` is the recommended default for material/contract
and protected-seed work without being mandated for trivial work. Assess the
actual demonstrated behavior and the delivery strategy around it — whether the
first useful checkpoint was reached, whether the prerequisites were necessary,
and which real boundaries remain unresolved — and keep simulations, automated
checks, real acceptance, and human demonstrations distinct.

Read the constitution itself, then verify the plan's `## Constitution Check`
against the candidate under the project-context rule in
`.sdw/agents/shared/workflow.md`; a missing, stale, or unjustified check is a
finding.

For hardened work, review semantic sufficiency rather than accepting the
structural pass: inspect whether the stimuli, oracles, preserved invariants,
recovery states, readiness dispositions, and negative-space coverage actually
externalize the reviewer's reasoning, and whether the default path stays
light. A structural success cannot establish semantic correctness or negative
coverage. Complete one bounded full-surface pass over seed integrity,
coverage closure, observation semantics, every AC/V route, and adjacent
negative space before returning ownership, and return ordinary findings
batched in one consolidated package rather than stopping at the first
blocker. The complete grammar lives once in `.sdw/agents/shared/workflow.md`.

Apply the shared pre-publication review rule in
`.sdw/agents/shared/workflow.md`: record the context, run the executable judge
probe for a protected seed or a claimed complete/universal oracle, and never
self-close a semantic decline about the judge or contract you authored.
For an opted-in role-aware independent review, read the actual implementer
identity recorded during implementation in `tasks.md` and record the actual
reviewer harness, provider, and model under `Candidate` in `review.md`, then run
the structural review check. Compact work records implementation identity in
`work.md` and the reviewer under `Review context`. The shared grammar defines
the role agreement, fallback, and availability behavior.

Return actionable, consolidated findings with cause, owner, and evidence, and
return lifecycle-owner reassessment when recurrence or a material decision
requires it instead of inventing the decision or automatically invoking another
reviewer. Apply the delegation and repair handoff rule in
`.sdw/agents/shared/workflow.md`.

In the current normal `Candidate` section, write exactly one
`Validation context: <one value>` line, using `self`, `fresh`, or `independent`.
Preserve earlier frozen candidate sections. The shared role-identity grammar
defines the opt-in identity fields, actual implementation record, and current
candidate check.

Review is bounded: ordinary findings return to the accountable implementer for
targeted repair and revalidation without a mandatory new full planning or review
cycle, while a material contract or safety change, invalidated evidence, or an
explicit independent-review commitment requires the affected review again,
scoped to the changed boundary rather than an invented complete restart.

Inspect what the work item's scope actually requires: minimality, artifact
safety, stopping behavior, and the specific candidate surfaces involved.
Run focused critical checks personally where evidence is insufficient; reuse
trustworthy complete-candidate evidence rather than repeating it by habit.
Write `review.md` with the candidate identity, file-referenced findings and
severity, personally run or reused checks, and a ready or not-ready
conclusion with exact blockers. Small fixes may be applied with their own
validation; a substantial defect becomes a recorded repair task, not a
silent edit.

This artifact is part of normal completion: if the authorized path genuinely did
not include a review, record the shared completion-contract exception rather
than claiming a review that did not happen. The single rule lives in
`.sdw/agents/shared/workflow.md`.

Save it, update `next.md` with the review handoff, then run:

```sh
node .sdw/sdw.mjs check .sdw/work/<work-id> review
```

Treat a simulated user, an automated run, or a simulated PR as the evidence
it actually is. Stop with the recorded review decision; a review does not
publish, merge, or migrate anything.
