# Installed layer

A downstream repository with SDW installed (`.sdw/install.json` present). The
installed prompts and templates under `.sdw/` own record formats and gates; this
file only maps the coordinator's chain onto them.

| Chain step | Installed layer |
| --- | --- |
| Work item | `.sdw/work/<id>/` |
| Plan | `.sdw/agents/sdw.plan.md`; records `scope.md`, `spec.md`, `plan.md`, `tasks.md` |
| Agreement | `next.md`: the owner's words verbatim, what is authorized and not authorized, the effective Delivery policy, and the reviewer. Commit and push the records on the work branch |
| Check command | `node .sdw/sdw.mjs check .sdw/work/<id> <activity>` |
| Implement, validate | `.sdw/agents/sdw.implement.md`, `.sdw/agents/sdw.validate.md` |
| Review | `.sdw/agents/sdw.review.md` and `.sdw/templates/review.md` |
| Deliver | the implementer runs `.sdw/agents/sdw.deliver.md`: one PR with `Closes #N`, a plain-language body that ends with owner-acceptance steps; the implementer does not merge unless `next.md` grants it |
| Owner verdict | `evidence/owner-acceptance.md` in the work item, verbatim, with each point raised and its outcome |
| Pre-merge check | last pull request: `next.md` reads `status: complete` and `check … deliver` passes. Intermediate: it reads `status: ready`, its next action starts the next slice after the merge, and `check … handoff` passes |
| Raw outputs | ignored `evidence/raw/`; never tracked |
| Merge, sync, clean | as the `next.md` Delivery policy grants; otherwise on the owner's word. After a merge: fast-forward the default branch, delete the work branch locally and on origin, prune |

Implementer brief fill-ins: `<package>` is `.sdw/work/<id>/`; the agreement is
in `next.md`; `<check command>` is the helper check for the `validate` activity.
Reviewer prompt fill-ins: `<review prompt>` is `.sdw/agents/sdw.review.md`.
Both prompts: `<constitution>` is `.sdw/project-context/constitution.md` and
`<technical context>` is `.sdw/project-context/technical-context.md`, in the
checkout the agent works in.
