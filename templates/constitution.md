# Project Constitution

<!--
HOW TO USE THIS TEMPLATE

This file is a shape and a worksheet, not your constitution. Write the
project-owned result to `.sdw/project-context/constitution.md`, replace every
placeholder with real content, and delete every comment (including this one).

THE APPROVAL LINE (read this first)
- `Review Status` has a line starting `TODO: OWNER APPROVAL PENDING`. Every
  draft keeps that line as it is until the owner approves, even when everything
  else is filled in. Do not replace it with a sentence saying approval is
  pending or not yet given: the leading `TODO:` is what marks the file as
  unfinished.

WHAT A CONSTITUTION IS
- The project's durable development law: the engineering principle set that
  governs how specifications become code and that every scope, specification,
  plan, task, implementation, validation, review, and release MUST satisfy.
- Development law only, not operational procedure or product policy.
  Operational detail belongs in `technical-context.md`; product direction
  belongs in the roadmap or product docs.
- Project-specific and checkable. A reviewer should be able to decide whether a
  change violates an article.
- Stable across work items, like a codebase's architectural DNA.

WHAT IT IS NOT
- Not an operational runbook or procedure. Commands, stack, service boundaries,
  and data handling are present-day technical reality and belong in
  `technical-context.md`.
- Not a description of how the work is run. Workflow steps, approvals, and
  record keeping are not articles.
- Not product-domain policy, a README, a roadmap, an architecture guide, or a
  design for the current task. Work-specific decisions belong in
  `.sdw/work/<work-id>/`.
- Not a wish list. Generic statements such as "write good code" or "be secure"
  constrain nothing and dilute the binding rules.

HOW TO BUILD YOURS (GREENFIELD OR EXISTING)
1. Read whatever already exists: `README.md`, `AGENTS.md`, `docs/`, any
   roadmap, ADRs, issues, or design notes. Reference an existing project
   document instead of copying it here.
2. Propose each default article (I to VI) to the owner. Each is kept unless the
   owner adapts or rejects it, and either of those needs a written reason.
   Project size or having a single user is not a reason to adapt Library First
   or Command-Line Interface: recommend keeping them. A project with no library
   to build, such as a static site, rejects both with that reason.
3. A saved article holds only its rule and gate question. A default that is not
   listed in `Adoption Record` is kept, and its rule and gate stay as written
   here, word for word. Any wording change is an adaptation: list it there.
4. Delete a rejected default's whole article, heading included, and list it in
   `Adoption Record`. Leave no empty or "not adopted" heading.
5. Ask what else must hold in this product's engineering: what must never break,
   which behavior is unacceptable, which boundaries or formats are locked, and
   why. Add at most three project articles, only for answers that pass the
   admission test under `Amendments`. State each as a principle
   a reviewer can check, not a procedure, using MUST, MUST NOT, or SHOULD.
6. Delete unused project slots and renumber the remaining articles in order.
7. Do not invent a principle the project has not established; record an
   unresolved topic as an open question outside the articles.
8. Nothing here binds until the owner approves it.
9. Delete comments and replace each TODO line as you resolve it; the approval
   line goes last. An approved constitution must contain no template guidance
   and no unresolved placeholder.
-->

## Preamble

<!-- One short paragraph naming the project, what this constitution governs, and
     where operational detail lives. Example: "This constitution is the durable
     development law for <project>. Specifications, plans, implementation,
     validation, reviews, and releases MUST comply with it. Operational commands
     and repository maps live in `technical-context.md`." -->

TODO: state the project, what this constitution governs, and what lives elsewhere.

## Review Status

<!-- Keep dates in YYYY-MM-DD form. Example after approval:
     - Owner approval: 2026-01-01
     - Stage: prototype | active | maintenance
     - Scope: what this constitution governs -->

TODO: OWNER APPROVAL PENDING. Keep this line, starting `TODO:`, in every draft; do not reword it as "pending" or "not yet given". Only after the owner approves, replace it with "Owner approval: YYYY-MM-DD."
TODO: the current stage and the scope.

## Article I — Test First

A behavior change MUST start with a test that fails for the expected reason. A
bug fix MUST start with a reproduction.

Gate: what fails before the change?

## Article II — Library First

<!-- A project with no library to build, such as a static site, rejects this
     article and the next one with that reason. -->

Every feature MUST begin as a standalone library, usable and tested on its own.
Applications, servers, and agents only call it.

Gate: which library holds the feature, and can it be exercised alone?

## Article III — Command-Line Interface

Every library MUST offer a command line that accepts text (arguments, input
stream, or files), prints text, and supports JSON for structured data.

Gate: which command exercises the feature, and what does it print?

## Article IV — Simplicity

Work MUST build only what the accepted specification needs. A new service, data
store, or dependency MUST have a recorded reason.

Gate: what here serves no current requirement?

## Article V — No Needless Abstraction

Language, framework, and platform features SHOULD be used directly. A new layer
MUST be justified by present uses or a stated boundary, not by possible future
ones.

Gate: which present need does each new layer serve?

## Article VI — Verify Against Real Things

Each external boundary a change touches MUST be checked against the real
dependency or a faithful local instance; fakes alone do not prove it. Costly or
unsafe dependencies get a bounded, recorded check.

Gate: which real boundary is exercised?

## Article VII — [Project-Defined Principle]

<!-- Up to three project articles (VII to IX). Use one only for a principle
     that genuinely constrains this product's engineering, such as a boundary
     on privacy, secrets, or publication, compatibility, accessibility,
     performance, or licensing. Delete the slots you do not need. -->

TODO: a project rule in MUST, MUST NOT, or SHOULD form, or delete this article.

TODO: Gate: the question a reviewer asks of a change.

## Article VIII — [Project-Defined Principle]

TODO: a project rule in MUST, MUST NOT, or SHOULD form, or delete this article.

TODO: Gate: the question a reviewer asks of a change.

## Article IX — [Project-Defined Principle]

TODO: a project rule in MUST, MUST NOT, or SHOULD form, or delete this article.

TODO: Gate: the question a reviewer asks of a change.

## Adoption Record

<!-- List only the defaults that were adapted or rejected, by title (article
     numbers move), each with its reason. A default not listed here is kept word
     for word. -->

TODO: list each adapted or rejected default by title, with its reason, or write "None."

## Enforcement

Each article ends with a gate question. A plan answers it, and a reviewer asks
it of the change. Only the owner approves an exception to an article.

<!-- Keep the sentences above in the saved file. Then state what else applies.
     Example: every scope, specification, and plan identifies the articles it
     must satisfy and records any exception with its rationale, owner, and
     validation evidence; reviews reject a violation of an article that rests on
     an exception the owner has not approved, or on none. -->

TODO: how else compliance is checked and where exceptions are recorded.

## Amendments

Every article and every amendment must pass this admission test:

1. Would it still hold after a redesign?
2. Does it constrain what is built, or how?
3. Can a reviewer decide from the change itself whether it was violated?
4. Is it about the product's engineering, not how the work is run?

What fails goes to technical context, the work item, or product documents.

<!-- State who may amend this constitution and how a change is recorded. Keep
     the admission test above in the saved file. -->

TODO: who may amend this constitution, what the change requires, and how it is
recorded.
