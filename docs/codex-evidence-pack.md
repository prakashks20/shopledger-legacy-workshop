# Codex evidence pack

This document is the project’s lightweight Codex evidence pack. It records the work lifecycle, workspace capabilities, model identity for Codex-assisted changes, and a running register of observed changes. It does not claim independent certification or verification.

## Work lifecycle

For each repository change, Codex should leave enough evidence to show these stages:

| Stage | Evidence to record |
| --- | --- |
| Understand | User request, current behavior, and relevant repository guidance or files reviewed. |
| Plan | The smallest change that satisfies the request and any assumptions made. |
| Prepare | Relevant context, safe sample data, or a disposable database copy where needed. |
| Build | Files changed and a short description of the implementation. |
| Verify | Checks or manual reproduction performed, their results, and any checks that could not be run with the reason. |
| Debug | Failures encountered and how they were resolved, if applicable. |
| Review | Final diff reviewed, including data-safety and scope checks. |
| Ship | Final status and any remaining limitations reported to the user. |

For bug fixes, first record a failing test or reliable reproduction, then make the smallest fix. Do not test write endpoints against the shared `data/db.json`; use a backup or disposable copy. This repository currently has no configured automated test suite.

## Codex capabilities in this workspace

Capabilities available and used for this documentation change:

- Read repository guidance and inspect files and Git status.
- Create and edit files within the project workspace.
- Run shell commands to inspect repository state and review changes.
- Summarize the changes and verification in the conversation.

These capabilities do not imply that Codex ran the application, changed business data, deployed the application, or committed/published changes. Those actions should only be recorded when they actually occur.

## Model record

- **Assistant/model identity:** Codex, based on GPT-6, as identified by the session configuration.
- **Delegated models:** None used for this evidence-pack change.
- **Scope of this record:** The current Codex session only; it is not a claim about models used in earlier project work.

## Change tracking

Update the register whenever Codex makes or reviews repository changes. At the start of work, record the working-tree baseline so existing edits are not attributed to the current task. For each change, record the date, files or areas affected, purpose, verification, and model identity when known. At completion, review the final working-tree status and update the entry with its outcome.

Changes outside Codex sessions are not monitored automatically. Add them to the register when they are brought into a Codex session or otherwise reported. Do not copy sensitive business data or credential values into this document; describe the affected data file at a high level.

### Register

| Date observed | Change / files | Attribution and status | Evidence / verification |
| --- | --- | --- | --- |
| 2026-11-27 | `.gitignore` adds ignore entries for `package.json` and `package-lock.json`. | Present before the evidence-pack task; author and purpose unknown. | Working-tree diff inspected. Kept untouched. |
| 2026-11-27 | `data/db.json` has pre-existing local edits (99 insertions, 6 deletions). | Present before the evidence-pack task; author and purpose unknown. | Diff size recorded without copying business records into this file. Kept untouched. |
| 2026-11-27 | `docs/architecture.svg` is untracked (12,197 bytes). | Present before the evidence-pack task; author and purpose unknown. | Working-tree status inspected. Kept untouched. |
| 2026-11-27 | Added `docs/codex-evidence-pack.md`. | Codex; completed. | Repository guidance and package metadata reviewed; document content and working-tree status reviewed. No app tests run because this was documentation-only. Model: Codex based on GPT-6; no delegated model. |
| 2026-11-28 | Expanded this file with the change-tracking policy and initial register. | Codex; completed. | Baseline status and `.gitignore` diff reviewed; database diff size recorded without reproducing its contents. Final status reviewed. Model: Codex based on GPT-6; no delegated model. |
| 2026-11-30 | Committed change `9047df0` (“Hide coupon feedback when the cart is empty”): `public/js/app.js`, `test-support/ui.js`, and `test/cart-preview-race.test.js`. | Already committed before this register refresh; author attribution not inferred from commit metadata here. | Commit summary inspected: 40 insertions, 1 deletion. |
| 2026-11-30 | Refreshed working-tree snapshot: `.gitignore` remains modified (2 insertions); `data/db.json` has grown to 409 insertions and 9 deletions; `docs/architecture.svg` and this evidence pack remain untracked. | Local edits were present before this refresh; author and purpose remain unknown. The database diff size changed from the 2026-11-27 snapshot (99 insertions, 6 deletions), so edits occurred since that snapshot, but their source is unknown. | Status, diff summary, and latest commit summary inspected. Database content was not copied into this file. |
| 2026-11-30 | Added `docs/codex-project-evidence-submission.md`, inventorying all 23 commits reachable from `fix/issues-4` and the current local changes. | Codex; completed. | Commit history, changed-path lists, working-tree status, and diff summaries reviewed. Report explicitly states scope and attribution limits; no app tests run for this documentation-only change. Model: Codex based on GPT-6; no delegated model. |

### Entry template

| YYYY-MM-DD | Short description and files/areas | Attribution and status | Evidence / verification |
| --- | --- | --- | --- |
| YYYY-MM-DD | What changed and why | Author if known; in progress/completed | Checks run, outcome, and any limitation |
