# ShopLedger project change evidence

**Prepared:** 2026-11-30  
**Repository:** `shopledger-legacy-workshop`  
**Branch reviewed:** `fix/issues-4`  
**HEAD reviewed:** `9047df0` — `Hide coupon feedback when the cart is empty`  
**Prepared by:** Codex, based on GPT-6

## Submission scope

This evidence report inventories the 23 commits reachable from the reviewed branch and the local working-tree changes observed while preparing this report. It is a change inventory, not a copy of the full source tree or a complete patch bundle. The branch history may not include work on other branches that has not been merged into `fix/issues-4`.

The project history contains work from 2021-03-08 through 2026-11-30. Git commit subjects and file lists below are repository evidence; they do not establish who authored the work or which model, if any, was used. The model record applies only to preparing this evidence report.

## Committed change history

The list is in chronological order. Merge commits are included even when they have no direct file changes.

| Commit | Date | Recorded change | Files recorded in commit |
| --- | --- | --- | --- |
| `93a89c3` | 2021-03-08 | First version of orders API and JSON store | `.gitignore`, `config.js`, `lib/dates.js`, `lib/store.js`, `package.json` |
| `3a5cdfc` | 2021-03-19 | Initial product catalog, flat GST pricing, and stock check | `data/db.json`, `lib/coupons.js`, `lib/inventory.js`, `lib/pricing.js`, `lib/tax.js` |
| `c3605f1` | 2021-03-29 | Express routes for products and orders | `lib/orders.js`, `routes/orders.js`, `routes/products.js`, `server.js` |
| `f6c7d17` | 2021-04-14 | Basic POS UI and order history view | `public/css/style.css`, `public/index.html`, `public/js/app.js` |
| `a0a6fa0` | 2021-06-15 | Wholesale stock reservation buffer and quote release helper | `lib/inventory.js` |
| `cfc7803` | 2021-07-22 | Support HSN GST slabs and coupon max-discount caps | `lib/coupons.js`, `lib/pricing.js`, `lib/tax.js` |
| `49e3bc0` | 2021-08-23 | Customer Khata credit ledger and order cancellation | `lib/ledger.js`, `lib/orders.js`, `routes/customers.js` |
| `242e9ed` | 2021-10-08 | ERP dashboard redesign, date-range filter, and reports | `lib/dates.js`, `lib/reports.js`, `package.json`, `routes/reports.js` |
| `68c85a9` | 2021-11-17 | Invoice page for accountant | `lib/invoice.js`, `lib/reports.js`, `server.js` |
| `35b74a2` | 2026-11-28 | Fix invoice GST reconciliation | `lib/invoice.js`, `test/gst-reconciliation.test.js` |
| `fedf6be` | 2026-11-28 | Fix inventory billing and cancellation | `lib/inventory.js`, `test/inventory-incident.test.js` |
| `2a0809b` | 2026-11-30 | Fix order history and Khata calculations | `lib/dates.js`, `lib/ledger.js`, `lib/orders.js`, `test/ledger.test.js`, `test/orders.test.js` |
| `9f3dba7` | 2026-11-30 | Merge `issues-2` into `fix/issues-4` | Merge commit; no direct file list |
| `ddf32c1` | 2026-11-30 | Merge `issues-3` into `fix/issues-4` | Merge commit; no direct file list |
| `f64c2e6` | 2026-11-30 | Make JSON database writes atomic | `lib/store.js`, `test-support/bug-regressions.js`, `test/atomic-store-write.test.js` |
| `034edd7` | 2026-11-30 | Validate and deduplicate checkout requests | `lib/cart.js`, `lib/idempotency.js`, `routes/orders.js`, `routes/reports.js`, `test/cart-quantity.test.js`, `test/checkout-idempotency.test.js`, `test/gst-snapshot.test.js`, `test/historical-invoice-gst.test.js`, `test/order-status.test.js` |
| `0b8cf63` | 2026-11-30 | Deduplicate settlement submissions | `routes/customers.js`, `test/settlement-idempotency.test.js`, `test/settlement-precision.test.js` |
| `682bd96` | 2026-11-30 | Enforce explicit Khata credit limits | `lib/ledger.js`, `test/khata-credit-limit.test.js` |
| `3702ca8` | 2026-11-30 | Apportion coupon discounts to the paisa | `lib/pricing.js`, `test/coupon-apportionment.test.js` |
| `3ea896d` | 2026-11-30 | Add pending-order dispatch action | `lib/orders.js`, `routes/dispatch.js`, `server.js`, `test/dispatch.test.js` |
| `76de6bc` | 2026-11-30 | Improve checkout and settlement UI feedback | `public/css/style.css`, `public/index.html`, `public/js/app.js`, `test-support/ui.js`, `test/cart-preview-race.test.js`, `test/checkout-ui-loading.test.js`, `test/coupon-keyboard.test.js`, `test/network-failure.test.js`, `test/settlement-ui-loading.test.js` |
| `dca883a` | 2026-11-30 | Reject coerced nonnumeric order quantities | `lib/cart.js`, `test/cart-quantity.test.js` |
| `9047df0` | 2026-11-30 | Hide coupon feedback when the cart is empty | `public/js/app.js`, `test-support/ui.js`, `test/cart-preview-race.test.js` |

## Local working-tree changes at preparation

These files are not included in the committed history above. The source and purpose of pre-existing local edits are marked unknown where attribution is unavailable. The two evidence documents were written or updated by Codex during the evidence-pack work.

| File | Observed state | Evidence note |
| --- | --- | --- |
| `.gitignore` | Modified; 2 insertions | Pre-existing local edit; author and purpose unknown. Adds ignore entries for `package.json` and `package-lock.json`. |
| `data/db.json` | Modified; 409 insertions and 9 deletions | Pre-existing local edit; author and purpose unknown. Contains local business records. Content is excluded; review data and privacy implications before submitting it. |
| `docs/architecture.svg` | Untracked; 12,197 bytes | Present before this report; author and purpose unknown. Content not audited. |
| `docs/codex-evidence-pack.md` | Untracked and updated during evidence preparation | Pre-existing Codex evidence document; this session added the latest register entry. |
| `docs/codex-project-evidence-submission.md` | Added during this session | This submission report, created by Codex. |

The `data/db.json` local diff grew from 99 insertions and 6 deletions in the 2026-11-27 snapshot to 409 insertions and 9 deletions at preparation on 2026-11-30. The source of the intervening changes is unknown.

## Lifecycle and verification record

- **Understand:** Reviewed repository `AGENTS.md`, project metadata, current branch, reachable commit history, working-tree status, changed-file summaries, and the latest commit summary.
- **Plan:** Prepare a submission-oriented inventory that separates committed history from local edits and avoids reproducing business data.
- **Prepare:** Read-only inspection only; no application data was changed.
- **Build:** Added this Markdown evidence report.
- **Verify:** Re-read the report and reviewed Git status and diff summaries. No application tests were run because this change only adds documentation.
- **Debug:** No failures encountered.
- **Review:** Confirmed the current branch and HEAD, listed 23 reachable commits, recorded local modifications separately, and did not include the contents of `data/db.json`.
- **Ship:** Report is ready for review. The working-tree changes listed above remain uncommitted and need their owner’s review before they are included in any external submission.

## Capabilities and model record

Codex used repository file reading, Git history/status inspection, shell commands, and workspace file creation. No delegation was used. **Model:** Codex based on GPT-6, as identified by this session. This is not evidence of which models or people produced the project’s historical commits.

## Submission limitations

- This report inventories changes; it does not package the source tree, generate a repository archive, or include full patch contents.
- Only history reachable from `fix/issues-4` was inventoried. Unmerged branches, remotes, and work outside this repository checkout were not included.
- The local database diff contains business records and requires a separate review before sharing.
- The two untracked SVG and evidence documents are identified by status; the SVG’s design content was not independently reviewed.
