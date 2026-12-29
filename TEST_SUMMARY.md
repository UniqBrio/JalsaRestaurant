# Test summary

_Newest run first. **Append-only: never overwrite a prior run.**_

## Application run - jalsa - 2026-12-28 - Thermal printer cut/order fix - PASS

Targeted printing suite 108 passed, 1 skipped. Exact byte sequencing, 58/80 mm content, cut on/off and Windows staging passed. Tsc, lint and bridge build passed; production build passed with required environment variables. Retsol RTP82 physical printing is not verified and remains a hardware test.

## Application run - jalsa - 2026-10-29 - Four 27-Oct migrations applied to DEVELOPMENT, verified live

Owner-approved apply to `yxgxmbyilpivbmeemqkp` of `20261027090000`, `20261027090100`, `20261027100000`, `20261027120000`. Live privileges match `jalsa/tests/unit/data-api-grants.db.unit.spec.ts`; 15/15 role probes as expected; advisor search_path warnings cleared; the app's post-change Data API requests answer 200 with no errors. Test project not touched (INACTIVE). Details: `jalsa/TEST_SUMMARY.md`, `jalsa/docs/registers/ENVIRONMENTS.md`.

## Application run - jalsa - 2026-10-27 - Explicit Data API grants, review round - PASS except G8 (unchanged)

Request: `jalsa/requests/2026-10-27-supabase-data-api-grants.md`. The migration (still unapplied everywhere) narrowed `audit_entry`, `change_version` and `restaurant` to the verbs every call site uses; the spec gained five rungs (callable-function inventory, FK set-null without UPDATE, serial sequences, default privileges, a source scan of `.from`/`.rpc`) and a corrected PUBLIC check. Unit 1711 passed; tsc, lint OK; G1-G7, G9-G12 PASS; G8 16 failed / 32 did not run / 80 passed, identical to the pre-fix set. Real PostgreSQL 16: 39/39, fresh and existing identical.

FAIL-FIRST: jalsa/tests/unit/data-api-grants.db.unit.spec.ts (review round) - injected defects (unnarrowed migration; a PUBLIC-executable RPC; no sequence grant; no default-privilege revoke; a source file reading `sign_in_attempt`): the new rungs fail, 6 of 19 and 7 of 22 per injection set; details in `jalsa/TEST_SUMMARY.md`.

## Application run - jalsa - 2026-10-27 - Explicit Data API grants before Supabase's 30-Oct change - PASS except G8 (unchanged)

Request: `jalsa/requests/2026-10-27-supabase-data-api-grants.md`. Migration `20261027120000_jalsa_explicit_data_api_grants.sql` written and proven on PGlite and a disposable PostgreSQL 16; NOT applied to any Supabase project (awaits the owner). Root cause: RC-029.

- `service_role` gets explicit grants on exactly what the server uses; `anon`/`authenticated` get nothing; `postgres`'s old default privileges in `public` are revoked for the three API roles; an existing and a fresh database end identical. No `src/` change.
- New: `jalsa/tests/unit/data-api-grants.db.unit.spec.ts` (17, PGlite, fresh and old-defaults builds, every role executed).
- Full: unit 1706 passed; tsc, lint OK; audit:all 10/10 (root 11/11); guard:test 15/15. Gate run - 2026-10-27: G1-G7, G9-G12 PASS; G8 FAIL - 16 failed / 32 did not run / 80 passed, the identical set before and after the change (the journeys and `reachability` that need a reachable seeded database).
- NOT verified: the application through a real PostgREST against the migrated database (no Docker daemon here).

FAIL-FIRST: jalsa/tests/unit/data-api-grants.db.unit.spec.ts - against the pre-fix migrations, each case alone: 11 of 17 fail - on a fresh build `select ... from audit_entry` as service_role is `permission denied for table audit_entry`; on an old-defaults build anon/authenticated hold every privilege on 30 tables and their statements resolve (zero rows) instead of being refused. The 6 that pass pre-fix are stated in `jalsa/TEST_SUMMARY.md`.

## Application run - jalsa - 2026-10-22 - Enable KOT Printing / Enable Invoice Printing on one shared printer - PASS except G8 (unchanged)

Request: `jalsa/requests/2026-10-22-kot-and-invoice-print-switches.md`. No migration.

- Two switches in the existing `print` setting (`kotEnabled`, `invoiceEnabled`, default ON), on Settings → Printers & machines → Overview. OFF: nothing is queued and the screen that placed the round or recorded the payment asks; Print KOT / Print Invoice print that ticket once (a conditional claim on the round; a fixed first-invoice job id) and write no setting. A print that cannot be written no longer fails a saved round or a recorded payment.
- New: `jalsa/tests/unit/print-switches.unit.spec.ts` (36, real mutations, stateful fake), `jalsa/tests/unit/print-switches.db.unit.spec.ts` (8, PGlite), `jalsa/tests/render/print-ask.render.spec.ts` (11), `jalsa/tests/render/print-switches.render.spec.ts` (9). Superseded in place with dated notes: `review-fixes` S2, `takeaway-flow` closing totals.
- Full: unit 1619 passed; render 372 passed; tsc, lint OK; audit:all 10/10 (root 11/11); guard:test 15/15. Gate run - 2026-10-22: G1-G7, G9-G12 PASS; G8 FAIL - the three journeys that need a reachable seeded database (guest-journey, guest-total-visibility, closure-upsell-tip); re-run with `src/` stashed, they fail identically at `guest-welcome`.
- NOT verified: physical printing. No real printer or print bridge was exercised; the tests prove which jobs are written, once, and when.

FAIL-FIRST: jalsa/tests/unit/print-switches.unit.spec.ts - with `src/` stashed to the previous tree, beforeAll fails: `No matching export in "src/lib/db/mutations.ts" for import "printKotOnce"` (and `printInvoiceOnce`); no case passes. Defects injected one at a time and reverted: KOT switch ignored - 8 fail (KOT OFF asks, every round asks, Skip sends nothing, independence); the round claim without its `print_status` condition - 2 fail (tapped twice / same instant: two jobs; a round that printed by itself printed again); no fixed first-invoice id - 2 fail (two jobs for one bill at the same instant).
FAIL-FIRST: jalsa/tests/render/print-ask.render.spec.ts - with both client guards removed (the in-flight ref and the disabled Print), "Print KOT tapped twice sends ONE request" fails: two `print-kot` requests sent. Against the previous `src/` the mount cannot bundle (`print-ask.tsx` absent).
FAIL-FIRST: jalsa/tests/render/print-switches.render.spec.ts - against the previous `src/` all 9 fail: `owner-print-switches` not found.
NOT OBSERVED FAILING: jalsa/tests/unit/print-switches.db.unit.spec.ts - it pins database facts this change relies on and did not add (the `cancelled` label on `kot.print_status`, the conditional update, the primary key); they held before the change.

---

## Application run - jalsa - 2026-10-13 - Icon actions: copy and code reviews - PASS except G8 (unchanged)

Request: `jalsa/requests/2026-10-13-off-menu-delete-and-icon-actions.md` (REVIEW sections).

- Copy: expense labels in the dialog's own words with the amount; sheet Deletes name the saved table or printer. Code: the other five screens rendered (both themes, 390/1280 px); exact colour tokens instead of "not transparent"; the scan widened to nested text, string literals, chips and links; the strip bin's hover in the chip's tint; error on surface-raised and surface-sunken added to the contrast policy (124 pairs, clean).
- New: `jalsa/tests/render/icon-actions-screens.render.spec.ts` (20), `jalsa/tests/support/icon-action-probe.ts`. `icon-actions` unit and render tightened.
- Full: unit + render 1919 passed; 8 failed - the `/staff` contrast cases that fail identically on main here; tsc, lint OK; audit:all 10/10 (contrast 124 pairs).

FAIL-FIRST: jalsa/tests/render/icon-actions-screens.render.spec.ts - against `src/` at origin/main: 20 of 20 fail, `toHaveText` Expected "", Received "Edit" (12) / "Delete" (8).
NOT OBSERVED FAILING: jalsa/tests/unit/icon-actions.unit.spec.ts widened scan - nothing in the tree uses the forms it now reads; its planted probe (six offenders, one named Remove) is what proves it fires.

---

## Application run - jalsa - 2026-10-13 - Delete a dish straight from the off-menu strip; Edit and Delete as icons only - PASS except G8 (unchanged)

Request: `jalsa/requests/2026-10-13-off-menu-delete-and-icon-actions.md`. No migration.

- The off-menu strip ("Off the customer menu right now") offered only Put back; the server already deleted a dish whatever its availability. Each chip now has a Delete (bin) for `menu.item_edit`, opening the row's own confirmation - one write, nothing put back first; a dish already off is not told to switch itself Off.
- Every Edit and Delete opener is the shared `IconAction` (Lucide pencil / bin, stroke 2.75, 44px), the word kept as accessible name and tooltip: Menu, Tables, Staff, Expenses, Printers, Print setup. Confirmations keep their words. Pattern JP-24.
- New: `jalsa/tests/unit/icon-actions.unit.spec.ts` (5, TypeScript parse of every component), `jalsa/tests/render/icon-actions.render.spec.ts` (7, the real Menu section, both themes, 390 px and desktop). Superseded in place with dated notes: `corrections-12oct` unit (the pending delete carries `available`) and render (the word is the button's name).
- Full: unit 1575 passed; render 324 passed, 8 failed - the `/staff` contrast cases of `jalsa-surfaces.render.spec.ts`, which fail identically on main without this change in this container. tsc, lint OK.

FAIL-FIRST: jalsa/tests/unit/icon-actions.unit.spec.ts - against the previous `src/` (IconAction moved aside): 4 of 5 fail - 10 text Edit/Delete buttons found (Expected []), no IconAction anywhere (Expected 1, Received 0), `icon-action.tsx` ENOENT, `owner-off-delete-` not in MenuSection.
NOT OBSERVED FAILING: jalsa/tests/unit/icon-actions.unit.spec.ts "the scan read the application" - a guard that the parse found files, elements and a planted offender; it held before the change by design.
FAIL-FIRST: jalsa/tests/render/icon-actions.render.spec.ts - against the previous `src/`: 6 of 7 fail - `owner-off-menu-m3` / `owner-off-delete-m3` not found (strip cases, both themes, grants), `owner-edit-m1` Expected "", Received "Edit" (both themes).
NOT OBSERVED FAILING: jalsa/tests/render/icon-actions.render.spec.ts "the Edit icon opens the editor" - Edit opened the editor before; it pins that the icon still does.

---

## Gate run - 2026-10-13 - VERDICT: BLOCKED

Steps: 8 pass, 0 fail, 4 blocked.
Time: 4.3s total - slowest G10 Backward compatibility (fixtures) (3.7s).
Application steps ran in starter

- **G1 Theme artifacts in sync** - PASS (95ms)
- **G2 Contrast (all tokens, both themes)** - PASS (58ms)
- **G3 Theme assets present per theme** - PASS (55ms)
- **G4 No hard-coded colours** - PASS (70ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" in starter - not fetched from the registry on purpose. Run `npm install` in starter (provides typescript), or state why this class is unverified. - **22 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass - **22 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass - **22 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass - **22 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G9 Automation addressability** - PASS (61ms)
- **G10 Backward compatibility (fixtures)** - PASS (3.7s)
- **G11 Wide tables are configurable** - PASS (91ms)
- **G12 Installable as an application** - PASS (96ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Application run - jalsa - 2026-10-12 - Move to another table: copy, permission and code reviews - PASS except G8 (unchanged)

Request: `jalsa/requests/2026-10-12-move-order-to-table.md` (REVIEW section). Migration `20261012090000` revised before it was applied anywhere.

- Copy: dialog title, chip heading, refusals, toast and audit line in the app's existing words. Permission: the captain grant scoped to this restaurant, skipping a captain the owner revoked it from, audited; a twice-moved phone keeps its first table; a second-restaurant test. Code: `moved_from_table_id` is not a foreign key (a second key would have made the guest poll's PostgREST embed ambiguous - its "unchanged" answer silently off for every phone); served rounds move too (a later detach would have billed the wrong party); not-yet-linked party phones come along; the destination rule is the floors' rule; a racing seat gets "no longer free"; a paid moved bill lists only the table it was paid at.
- `jalsa/tests/unit/table-move.db.unit.spec.ts` 16 passed (+8; one assertion superseded in place: served rounds), `jalsa/tests/unit/table-move.unit.spec.ts` 15 (+1), `jalsa/tests/render/table-move.render.spec.ts` 5 (copy assertions superseded in place). `mark-free-a5` pin superseded in place (closed-bill filter).
- Full: unit + render 1895 passed; tsc, lint OK; audit:all 10/10.

FAIL-FIRST: jalsa/tests/unit/table-move.db.unit.spec.ts - against the first committed migration: phones of another running order 'moved' (Expected 'taken'); moved twice left the marker on the middle table; a revoked captain was granted again (Expected false, Received true). Against the migration before the code review: the pocketed phone stayed behind; a cart on a paid order was refused 'taken'; two foreign keys from guest_session to dining_table (Expected 1, Received 2).
NOT OBSERVED FAILING: jalsa/tests/unit/table-move.db.unit.spec.ts other-restaurant and paid-order cases - held already; now pinned.
FAIL-FIRST: jalsa/tests/unit/table-move.unit.spec.ts paid-moved-bill case - against `queries.ts` at fcf5b8e, Received ['A1', 'A2'].

---

## Application run - jalsa - 2026-10-12 - Move a running order to another table - PASS except G8 (unchanged)

Request: `jalsa/requests/2026-10-12-move-order-to-table.md`. Migration `20261012090000` applied nowhere yet; the guest page falls back if it is missing.

- New: `jalsa/tests/unit/table-move.db.unit.spec.ts` (8, PGlite, every migration), `jalsa/tests/unit/table-move.unit.spec.ts` (14, the real mutation, both routes, the guest context, `lastClosedOnTable`), `jalsa/tests/render/table-move.render.spec.ts` (5, the real captain floor, both themes, 390 px). `tests/support/fake-supabase.ts` gains an optional error `__code`.
- Full: unit + render 1886 passed; tsc, lint OK; audit:all 10/10.

FAIL-FIRST: jalsa/tests/unit/table-move.db.unit.spec.ts - without the migration: `function move_bill_to_table(unknown, unknown, unknown, unknown, unknown, unknown) does not exist`.
FAIL-FIRST: jalsa/tests/unit/table-move.unit.spec.ts - against the previous `src/`: `Cannot find module '.../src/lib/table-move'`; the receipt case alone against the previous `lastClosedOnTable` returned the moved-away bill (Expected null).
NOT OBSERVED FAILING: jalsa/tests/unit/table-move.unit.spec.ts "a database without the migration" - written with the fallback it pins.
FAIL-FIRST: jalsa/tests/render/table-move.render.spec.ts - against the previous `src/`, 4 of 5 fail waiting for `staff-move-table-A1`.
NOT OBSERVED FAILING: jalsa/tests/render/table-move.render.spec.ts "without the grant there is no Move button" - there was no button for anybody.

---

## Application run - jalsa - 2026-10-12 - Print both faces prints the stand; the review code follows the review link - PASS except G8 (unchanged)

- Print: the modal's Tailwind v4 `translate` was never reset on paper (only `transform`), so the dialog printed shifted up-left by half its size - title and front face off the page, back face where the front should be. A `translate: none` beside `transform: none` is folded away by the CSS build; it is now its own rule under a distinct selector. A printable panel with page breaks prints as a column, without the dialog's title. Every Print button goes through `printOnPaper()` (light theme on paper, the person's theme back on `afterprint`).
- Review QR: the image URL's version hashed only the logo, so a code for the seeded placeholder link (`https://g.page/r/jalsa-hosur/review`) stayed on screen for an hour after the real link was saved. The review link is now in the version, and required by the builder's type.
- New: `jalsa/tests/render/print-stand.render.spec.ts` (5, the real TableStandSheet laid out for print and printed to PDF by Chromium), `jalsa/tests/unit/review-qr-cache.unit.spec.ts` (3). Superseded in place with dated notes: `qr-stand` (2 pins), `tables-qr-25sep` (review call), `guest-reports-25sep` (review href).
- Full: unit + render 1856 passed; tsc, lint OK; audit:all 10/10.

FAIL-FIRST: jalsa/tests/render/print-stand.render.spec.ts - against the previous `src/`, 4 of 5 fail: translate Expected "none", Received "-50% -50%" (both widths); the dark-theme print printed in dark; the printOnPaper pin.
NOT OBSERVED FAILING: jalsa/tests/render/print-stand.render.spec.ts light-theme print - printing from light was already light.
FAIL-FIRST: jalsa/tests/unit/review-qr-cache.unit.spec.ts - against the previous `qr-url.ts`, the URLs for the placeholder and the real link were identical (`/api/owner/review-qr?v=6e909450`).

---

## Application run - jalsa - 2026-10-12 - Code review of the 12-Oct corrections - PASS except G8 (unchanged)

- Fixed: a gone dish answered the generic 500 (now 409 in words, `MenuItemRefused`); an edit saved over a deleted dish answered "saved"; welcome drinks saved a deleted dish's id; the dish photo left in storage; a disabled select's chevron at full strength.
- `jalsa/tests/unit/corrections-12oct.unit.spec.ts` 16 passed (+3 real-route cases via `menu-item-doors.scenarios.ts`, +2 guards; two assertions superseded in place with dated notes). `jalsa/tests/render/corrections-12oct.render.spec.ts` 14 passed (+2).
- Full: unit + render 1848 passed; tsc, lint OK; audit:all 10/10; guard:test 15/15.

FAIL-FIRST: jalsa/tests/unit/corrections-12oct.unit.spec.ts "the owner route, called for real" - against the pre-review `src/`: delete of a gone dish Expected 409, Received 500; a malformed id Expected 409, Received 200; the edit of a deleted dish failed (answered as saved); welcome-drinks pin not found.
NOT OBSERVED FAILING: jalsa/tests/unit/corrections-12oct.unit.spec.ts "no bare select element anywhere" - a guard that already held.
NOT OBSERVED FAILING: jalsa/tests/render/corrections-12oct.render.spec.ts T5 cases (Remove on Add items, refused takeaway) - written after the behaviour existed; they pin paths that were only source-pinned.

---

## Application run - jalsa - 2026-10-12 - Copy review of the 12-Oct corrections - PASS (render 12/12, tsc, lint)

- Photo-failure toast: the reason was spliced after a dash, giving "... not saved - The photo could not be saved. Try again.. Add it again from Add items." Now whole sentences: the reason, then "To add it, open the order and tap Add items."
- Delete confirmation names the unsent-order effect and where the Off switch is (the Available column).
- Freeze rule checked with `git diff 1a0e229 HEAD -- jalsa/src`: every removed visible string ("Photo for <code>", "<code>: photo saved/removed", "Edit") reappears word for word.
- `jalsa/tests/render/corrections-12oct.render.spec.ts` +2 cases (appended), 12 passed.

FAIL-FIRST: jalsa/tests/render/corrections-12oct.render.spec.ts "whole sentences" - against the pre-review copy, the exact toast text is not found (toBeVisible failed).
FAIL-FIRST: jalsa/tests/render/corrections-12oct.render.spec.ts "names every effect" - against the pre-review copy, Expected substring "... and from any guest's order not yet sent." not found.

---

## Application run - jalsa - 2026-10-12 - Takeaway photo in the dialog, a chevron on every dropdown, Delete on menu items - PASS except G8 (no database here)

Request: `jalsa/requests/2026-10-12-takeaway-photo-dialog-dropdown-icon-menu-delete.md`.

- New: `jalsa/tests/unit/corrections-12oct.unit.spec.ts` (11, the REAL `deleteMenuItem` on the round rig + route, screen and schema pins). FAIL-FIRST observed (`src/` stashed): the scenario bundle cannot import `deleteMenuItem`, so no case passes; each pinned string checked absent from the old tree. NOT OBSERVED FAILING, by design: the schema pin and "no bare select element" (guards that already held).
- New: `jalsa/tests/render/corrections-12oct.render.spec.ts` (10, the REAL Takeaway dialog, Menu section, Select and Combobox, both themes, 390 px). FAIL-FIRST observed (`src/` stashed): all 10 fail, each at its own correction.
- Results: tsc OK, lint OK, audit:all 10/10, guard:test 15/15, unit + render 1839 passed. `npm run gate`: G1-G7, G9-G12 PASS; G8 FAIL - the same journeys that need a reachable seeded database (guest-journey, guest-total-visibility, closure-upsell-tip); re-run with `src/` stashed, they fail identically at `guest-welcome`.
- No migration.

FAIL-FIRST: jalsa/tests/unit/corrections-12oct.unit.spec.ts - with `src/` stashed to the previous tree, beforeAll fails: `No matching export in "src/lib/db/owner-mutations.ts" for import "deleteMenuItem"`; no case passes.
FAIL-FIRST: jalsa/tests/render/corrections-12oct.render.spec.ts - with `src/` stashed to the previous tree, 10 of 10 fail: `owner-new-round-photo-take` not found (takeaway), the Select chevron not visible (dropdowns), `owner-delete-m1` not found (menu delete).
NOT OBSERVED FAILING: jalsa/tests/unit/corrections-12oct.unit.spec.ts schema pin and "no bare select element" - guards that already held before this change; they fail only when a later change breaks what this one relies on.

---

## Application run - jalsa - 2026-10-08 - Captain's floor: action buttons over other tiles (fix)

- New: `jalsa/tests/render/staff-floor-actions.render.spec.ts` (3: 390px light, 390px dark, 608px) - the real FloorScreen with A1/A2 (1 round), A5 (6 rounds), A7 (Mark free). FAIL-FIRST observed on 1a0e229: 'staff-cancel-order-A1 overlaps tile A5' in all three; passing after the fix.
- Full: tsc PASS, lint PASS, audit:all 10/10, unit 1520 passed, render 301 passed (298 + 3).

## Application run - jalsa - 2026-10-07 - Cancel & free / takeaway photo, after review - PASS (unit, render, audits)

Fixes from the code, permission and copy reviews (request file, REVIEW section).

- `jalsa/tests/unit/order-cancel.db.unit.spec.ts` 13 passed (new: round count seen, tip removed + audited, failed ticket cancelled, triggers refuse a round / table / ticket on a dead bill; cross-restaurant case now uses a real second restaurant). Dated supersession notes on the helper, a test name and the cross-restaurant case. FAIL-FIRST: whole file fails at the first call against 678c0d9's migration; the new cases NOT OBSERVED FAILING on their own (serial file stops first).
- `jalsa/tests/unit/order-cancel.unit.spec.ts` 20 passed (new: the doors called for real - provisional PIN 403 on both routes, media route 404/no-store for signed out, provisional, no orders.view, other bill, replaced URL; 200 private for the current photo; dish photo still public). FAIL-FIRST observed for the provisional case with the route checks removed: Expected 403, Received 409.
- `jalsa/tests/render/order-cancel.render.spec.ts` 9 passed (photo-unreadable message superseded in place, dated).
- Full: unit 1520 passed; render 298 passed; tsc, lint, audit:all 10/10 OK. G8 unchanged (needs a database).

## Application run - jalsa - 2026-10-07 - Cancel order & free table; takeaway photo - PASS except G8 (no database here)

Request: `requests/2026-10-07-takeaway-photo-and-order-cancel.md`.

- New: `jalsa/tests/unit/order-cancel.db.unit.spec.ts` (10, PGlite: atomic void + free, kitchen rounds and waiting tickets cancelled, phones let go, one audit row; gone / changed / not_here change nothing; constraints; EXECUTE service_role only). FAIL-FIRST observed: `function cancel_bill_and_free(...) does not exist`.
- New: `jalsa/tests/unit/order-cancel.unit.spec.ts` (17, round rig over the real mutations + pure rules + source pins). FAIL-FIRST observed: bundle cannot import `cancelOrderAndFreeTable`. NOT OBSERVED FAILING on their own: the closeBill / requestPayment void cases (bundle cannot build on the old tree).
- New: `jalsa/tests/render/order-cancel.render.spec.ts` (9, real dialog and photo picker, both themes, 390 px, double tap sends once, a 3000x2250 photo sent as JPEG <= 1 MB). FAIL-FIRST observed: module not found.
- Superseded in place (dated note): `jalsa/tests/unit/menu-routing-25sep.unit.spec.ts` item 23 accept literal.
- Results: tsc OK, lint OK, audit:all 10/10, unit 1514 passed, render 298 passed. `npm run gate`: G1-G7, G9-G12 PASS; G8 FAIL - 16 = 4 specs x 4 viewports that need a reachable seeded database (reachability, guest-journey, guest-total-visibility, closure-upsell-tip); this container has none, as in CI, which runs only the degraded spec.
- Migration `20261007090000` applied nowhere yet.

## Application run - jalsa - 2026-10-04 - Catch Your Craving runs until the lives are gone; the score sets the speed

**The owner:** "why is the game getting stopped when a level is reached - do not stop. On missing a craving cut a life as well, make it 5, and as the points increase the speed increases."

**Changes:** no clock for the falling game (the 30 s stop - which is what ended it on Level 3 - now applies to the reduced-motion tap game only, where nothing can be missed); `CRAVING_LIVES` 3 → 5; a dish dropped past the plate costs a life (a germ let past costs nothing); points a flat 10; level = 1 + ⌊score / 100⌋, without end; `levelRules(n)` tightens fall time, spawn rate, germ share and plate width each level down to floors (1.2 s, 0.45 s, 40 %, 14 %); the tally is built in event handlers from a ref so two landings in one frame both count; level-up and "Missed X — −1 life" said under the area; end card "Out of lives — that round is over."

**Rungs:** `jalsa/tests/unit/craving.unit.spec.ts` 67 (superseded in place: the clock, three fixed levels, level-scaled points, three lives; new: score→level table, every level harder than the last down to the floors, a dropped dish costs a life); `jalsa/tests/render/craving-game.render.spec.ts` (a dish dropped past a parked plate costs a life and play continues; ten taps reach Level 2 by score; five germs end it; Play again restores five lives).

**Results (04-Oct):** typecheck 0 · lint 0 · audit:all 10/10 · unit 1487 passed · render 289 passed. NOT OBSERVED FAILING on the pre-change tree: the endless-play render case (the old game would have stopped at 30 s, beyond this case's window).

## Application run - jalsa - 2026-10-04 - Catch Your Craving: a picture per dish, two-line names, a decorated plate

**The owner, from the live game:** curries and fried items all fell as the same emoji (Mutton Masala / Shuka / Chettinadu → 🍖); the plate looked plain; long names ran off the edge.

**Changes:** `foodEmoji` matches the PREPARATION before the meat - curries/masalas 🥘, tandoori/tikka/kebab 🍢, dry/pepper (shuka, chukka) 🌶️, then prawn 🍤 / fish 🐟 / mutton 🍖 / chicken 🍗; falling emoji wobble (CSS `j-craving-wobble`, collapsed under reduced motion); chip capped at 7.5rem with a two-line name (`line-clamp-2`); plate: maroon rim, gold dotted band, shaded well - tokens only, same 1.25rem top so the fall still lands level.

**Rungs:** `jalsa/tests/unit/craving.unit.spec.ts` 67 (+2: the owner's five dishes fall as 4+ different pictures; two-line chip and wobble; plate pin superseded in place); `jalsa/tests/render/craving.render.spec.ts` +1 (a long name wraps to exactly two lines in ≤ 7.5rem; FOOD/PLATE copies superseded).

**Results (04-Oct):** typecheck 0 · lint 0 · audit:all 10/10 · unit 1487 passed · render 289 passed. NOT OBSERVED FAILING: the wrap case on the pre-change classes (`whitespace-nowrap` would give one line - not run).

## Application run - jalsa - 2026-10-04 - Catch Your Craving climbs by itself; the menu of the table's kind falls; the heart explains itself before Served

**The owner, after playing it live:** name it "Catch Your Craving" only; no level buttons - the speed and level should rise by themselves; fall the menu items of the order's kind (non-veg order → all non-veg dishes); keep "Play again"; and the heart, disabled before Served, puzzled them - say why.

**Changes:** one small Play; Level 1 → 2 → 3 at 10 s and 20 s of a 30 s game (faster, busier, more germs, narrower plate, 10/20/30 points a dish), announced "Level up!"; `cravingPool` (every available dish of `GAME_TYPES[route]`, Other never falls) replaces `orderTargets`; replay cap 2 → 5 so Play again stays; the heart keeps the Served rule on the server but is no longer `disabled` - before Served it is dimmed, `aria-disabled`, titled and toasts "You can mark a favourite once the dish is served." (A same-day "hearts at any time" change was reverted before commit at the owner's next message.)

**Rungs:** `jalsa/tests/unit/craving.unit.spec.ts` 65 (superseded in place with 04-Oct notes; new: levels climb at 10/20 s, level-scaled points, kind-only pool, Other never falls); `jalsa/tests/render/craving-game.render.spec.ts` rewritten (5: real component, non-veg table on a mixed menu - only available non-veg dishes fall, Level 2 arrives by itself with the narrower plate and faster fall, reduced-motion scoring and Play again); `jalsa/tests/unit/favourites.unit.spec.ts` +1 (heart explains itself, server still served-only).

**Results (04-Oct):** typecheck 0 · lint 0 · audit:all 10/10 · unit 1485 passed · render 288 passed. NOT OBSERVED FAILING: the level-up render case on the pre-change tree (it had no auto levels to observe); the unit rungs fail to load there (`levelAt`, `cravingPool` absent).

## Application run - jalsa - 2026-10-03 - Game on the order-placed screen, hearts kept, owner search, Guest insights reports

**Request:** `requests/2026-10-03-game-favourites-search-reports.md` (root causes, decisions, the five permission questions).

**New / revised rungs**
- `jalsa/tests/unit/craving.unit.spec.ts` - 53 → 64 cases; superseded in place with dated notes where the game moved (status screen → order-placed screen, menu pool → the order's own lines, one plate width → per level). New: emoji from the dish name, germ enemy, points/lives table, levels ordered on every axis, plate not slate, replay cap.
- `jalsa/tests/render/craving-game.render.spec.ts` (new, 5) - the REAL CravingGame bundled into the app's page (`jalsa/tests/support/mount.ts`): only the order's dishes and the germ fall, at the level's fall time; plate width per level; reduced-motion taps score +10 / −15 and a life, three germs end it, "Play Hard" starts a second game.
- `jalsa/tests/unit/favourites.unit.spec.ts` (new, 17) - the REAL `setFavourite` / `moveHeartsWithRounds` / `getBill` on the round rig (`jalsa/tests/support/rounds/favourite.scenarios.ts`): served-on-this-bill only, not on another bill's, idempotent upsert, un-heart deletes only this bill's, failures thrown, hearts read inside the bill read, table separation moves hearts with their dishes; route and screen pins.
- `jalsa/tests/unit/favourites.db.unit.spec.ts` (new, 7, PGlite with Supabase default privileges emulated) - one heart per dish per party, deleted dish keeps its name, empty name refused, RLS on and anon/authenticated revoked, bill version moves on heart and un-heart.
- `jalsa/tests/unit/owner-search.unit.spec.ts` (new, 12) and `jalsa/tests/render/owner-search.render.spec.ts` (new, 7, the REAL OwnerSearch) - registry from SECTIONS / REPORT_TABS / PANELS, no hint naming an unreal screen, exact > starts-with > keyword/alias > contains, RBAC filtering, Down/Up wrap/Enter/Escape, taps at 320 and 390 px, no sideways scroll, 44 px options.
- `jalsa/tests/unit/guest-reports.unit.spec.ts` (new, 5) - Guest insights tab, one source each (guest_favourite / guest_attribution), grants, empty/problem states.
- Superseded pins: `jalsa/tests/unit/heard-attribution.unit.spec.ts` (card moved from Sales to Guest insights), `jalsa/tests/unit/change-stamp.unit.spec.ts` (a later `bill_version_from_child` trigger counts as a counter).

**Fail-first evidence**
- OBSERVED FAILING on the pre-change tree (`aa2606e`, a worktree with only the new specs copied in): favourites / owner-search / craving specs fail to load (`src/lib/favourites`, `src/lib/owner-search`, `CATCH_POINTS` absent); guest-reports 5 of 5 failed; favourites.db failed (no `guest_favourite`).
- OBSERVED FAILING, replay cap: pre-change `shouldOfferCraving({plays: 2, phase: 'playing'})` → `false` (the card vanished on "Play again"); post-change → `true`.
- OBSERVED FAILING during the build: the first hearts read was a separate query and `jalsa/tests/unit/guest-rounds.unit.spec.ts` measured a live poll at 4 sequential rounds (budget 3); moved into `BILL_SELECT`, 3 again.
- NOT OBSERVED FAILING: the render specs' geometry cases (plate inside the area, no sideways scroll) - the pre-change component had no plate or levels to measure.

**Reviews:** code, copy and permission reviewers ran on the diff; fixed: hearts moved the 'floor' counter no guest reads (now the bill's version + echoed state), replay cap, owner's heart switch enforced server-side, strict uuid, report paging, hearts follow a separated table, RLS test emulates Supabase grants + explicit revoke, toast never shows browser error text, stale route line removed, copy (points, Play <level>, lives-out line, Guest insights), RBAC rows.

**Results (03-Oct):** typecheck 0 · lint 0 · audit:all 10/10 · unit 1483 passed · render 289 passed (dev server with an unreachable database, as the degraded instance) · `next build` passed.

**Databases:** production - read only (1 heard answer on record; 10 "Table freed by hand" deletions explain the missing ones). TEST - `20261004090000_jalsa_guest_favourite` NOT applied: three applies timed out in the connector, each verified not applied.

## Application run - jalsa - 2026-10-03 - Security: the four privileged database functions were callable with the browser's key - locked to the server

AUDIT (TEST, live): set_staff_pin, set_own_pin, verify_staff_pin and next_number are all SECURITY DEFINER with a fixed search_path, but EXECUTE was held by PUBLIC, anon and authenticated (Postgres and Supabase defaults, never revoked). Any holder of the publishable key could call /rest/v1/rpc/*, skipping the app's checks:
- set_staff_pin: set anyone's PIN, the owner's included, without the staff.pin grant - an account takeover;
- set_own_pin: an unthrottled oracle for a person's current PIN;
- verify_staff_pin: sweep all 10,000 PINs and get back each holder's id, name and role;
- next_number: advance the invoice series and leave gaps.
The app calls all four only from server code, as service_role.
FIX: migration 20261003090000_jalsa_lock_privileged_functions. EXECUTE is revoked from PUBLIC, anon and authenticated and granted to service_role. The functions stay SECURITY DEFINER and no function body changes. The four 02-Oct trigger functions get search_path = public. No data is touched; no applied migration was edited.
FAIL-FIRST: jalsa/tests/unit/privileged-functions.db.unit.spec.ts with the new migration removed: 'anon cannot execute set_staff_pin' fails - anon COULD call it (the exploit, reproduced). The other 15 did not run (serial). With the migration: 16 passed.
TEST: applied only this migration (recorded 20261003052210), after a snapshot of staff PIN hashes, permissions, number series and the 02-Oct fingerprints, all unchanged after. A 22-check block ran on TEST and rolled back, as the real roles: anon and authenticated DENIED on all 8 calls. As service_role: issue a PIN (bcrypt, provisional); sign in with the right PIN (columns id, initials, name, provisional, role; nothing secret); wrong PIN gives 0 rows; set_own_pin with the wrong current PIN returns false, with the right one true; the new PIN verifies and the old one does not; one person's PIN cannot change another's; next_number gives B-1053 then B-1054. After it, the staff hashes and number_series were unchanged.
ADVISOR (TEST): anon_security_definer_function_executable 4 -> 0; authenticated_security_definer_function_executable 4 -> 0; function_search_path_mutable 9 -> 5. The 5 left are pre-existing trigger functions, invoker, not touched. rls_enabled_no_policy (33, INFO) is by design (rule 3).
Unit tier: 1431 passed, 0 failed (+16). Local DB specs: 51 passed. Render: 277 passed. Typecheck, ESLint and audit:all pass, 10/10. Production NOT touched; this migration is required there before the 02-Oct code ships.

## Application run - jalsa - 2026-10-03 - TEST database: the four 02-Oct migrations applied and verified (production untouched)

Applied to uxmyomxtosjlkvjxnvpy (JalsaRestaurant-test) only, one at a time from c5b72ed: printer_roles, then takeaway, then guest_attribution, then print_redirect. Each was confirmed recorded, its schema checked, and all 8 data fingerprints compared before the next. Pre-flight: none of the four applied, nothing running. Snapshot: counts plus md5 fingerprints of bill, bill_table, kot, kot_item, print_job, printer, guest_session and setting. After all four, every count and fingerprint is identical; the printers' roles were backfilled to their one existing kind, and all 12 bills are dine_in with packaging 0.
Schema against the code: all 92 columns the application selects from printer, print_job, bill, kot, guest_session and guest_attribution exist. packaging_taxable does not, and bill_packaging_tax_decided does not.
INTEGRATION on the real TEST database: a 37-check block (dry-run first on PGlite with identical output), rolled back by its own final RAISE; afterwards no IT- row remained and every fingerprint was unchanged. The checks: one printer {KOT,Invoice} listed for both kinds; an older purpose-only writer gets its roles; one default per kind; unknown role refused. Takeaway bills at no table with packaging 0/10/50/100, independent per order; the ₹1,000 takeaway round at no table; a takeaway round, host or bill_table at a table refused; order type fixed; negative packaging refused; a dine-in round still needs its table. Packaging edit while open: 1 row; after the guest asks to pay: 0 rows, value kept. Attribution survives deleting its session and its bill (links null). Redirect: a waiting ticket is cancelled and copied (chosen, food_side kept), the original cannot be claimed after, a second redirect is refused, a ticket being printed is refused, a failed ticket is cancelled with its error kept and Retry then changes 0 rows, an OLD redirected ticket (failed + live copy) is refused, a printed ticket gives 2 marked reprints, an unknown printer is refused, and anon has no execute.
NOT RUN: the functional tier - it needs this container to hold the TEST project's secret key; it does not.
Advisors (TEST, after): the 4 new trigger functions join 5 older ones under function_search_path_mutable (WARN). Pre-existing, not from this change: next_number, set_own_pin, set_staff_pin and verify_staff_pin are SECURITY DEFINER and executable by anon and authenticated.
Unit tier: 1415 passed, 0 failed. Local DB specs: 35 passed. Render: 277 passed. Typecheck, ESLint and audit:all pass, 10/10.

## Application run - jalsa - 2026-10-02 - Final GST rule: food only; packaging is per order and never taxed

The owner fixed the rule that Phase 3 had left open: GST is charged on food only, and the packaging charge is never taxed.
- The unapplied migration 20261002100000_jalsa_takeaway no longer creates bill.packaging_taxable or the bill_packaging_tax_decided constraint. bill.packaging_charge (>= 0, typed per order) is the only packaging column. Applied to no database: test and production were verified unchanged before the edit, and nothing has been applied since.
- Removed: BillInput.packagingTaxable, BillTotals.packagingTaxed, PACKAGING_TAX_UNDECIDED, packagingTaxableFrom and currentTaxSettings (placeTakeaway now uses the existing currentTaxRate); the Settings chooser (Not decided / Charge / No GST); the packaging_taxable column from BILL_SELECT, the Bill / OwnerBillView / StaffBillView / InvoiceBill types, and the close and discount previews.
- totalBill: taxable = food after discount; payable = food after discount + GST + packaging + tip. Packaging is shown and printed once, after GST.
- GST report: net is now the food GST is charged on (income - GST - packaging). Each side carries its packaging, shown as 'Packaging charges (no GST)', so gross = net + GST + packaging.
FAIL-FIRST: jalsa/tests/unit/packaging-final-rule.unit.spec.ts, with src and supabase stashed (the 532c303 tree): 3 failed (the report net, the report labels, the removed-column scan, which found 18 files), 8 passed. NOT OBSERVED FAILING, the 8: the food-only GST, total and print rungs pass on the old tree too, because with no decision made the old code already left packaging out of the taxable figure; they pin the rule now that the switch is gone. The new takeaway.db rung (every column BILL_SELECT names exists after the full migration chain, and packaging_taxable does not) failed against the old queries.ts ('packaging_taxable' selected but not in the schema) and passes now.
Superseded in place, dated: takeaway-flow (the GST-decision refusal, the decision snapshot, the taxed close at 383); takeaway-money (taxed totals, taxed row placement, packagingTaxable on the ticket); takeaway.db (the column and the decided constraint); review-fixes N4 (taxed fixture) and S3 (the Not decided save). Registers: RBAC_MATRIX row for deciding GST on packaging marked SUPERSEDED, with a new row appended. CHANGELOG (unreleased) corrected.
Local migration chain from scratch (PGlite): the four DB specs pass, 35/35.
Unit tier: 1415 passed, 0 failed. Render tier: 277 passed, 0 failed. Typecheck, ESLint and audit:all pass, 10/10. NOT RUN: the functional tier (needs a reachable test database, KL-1). No Supabase write and no migration apply was made in this change.

## Application run - jalsa - 2026-10-02 - Phase 6, second review: old redirects, the takeaway clean-up, and the reprint wording

A second code review of the fixes found more problems. Fixed:
- A failed ticket redirected BEFORE this change is still failed and has a live copy elsewhere. retryPrintJob now refuses any job that has a copy, and redirect_print_job refuses to redirect a non-printed original that already has one. A printed original may still be reprinted elsewhere again.
- The takeaway clean-up looked at the wrong row: an EMPTY KOT kept the bill. It now counts the round's lines. A kept bill fails with "<code> may already be with the kitchen ... Check Live orders before placing it again". Read errors are logged.
- The packaging write is conditional on status = open, matching the check made when the bill is read.
- Retry is hidden while a ticket is being printed (Sending...).
- Sending a bill elsewhere needs bill.reprint only when it already printed.
- The reprint toast now says SENT, not reprinted.
- Message fixes: a void takeaway; every bills printer switched off; a printer read that failed.
- Comments brought up to date.
The pushed migration 20261002120000 was edited in place. It has been applied to no database, so the edit is safe; once any environment applies it, further changes must be new migration files.
FAIL-FIRST: new rungs in jalsa/tests/unit/print-reliability.unit.spec.ts, jalsa/tests/unit/review-fixes.unit.spec.ts and jalsa/tests/unit/print-redirect.db.unit.spec.ts, with src and supabase stashed: 6 rig/source rungs failed. The DB case 'a failed original redirected BEFORE this change cannot be sent again' failed with supabase stashed (1 failed, 11 passed). After the fixes, all pass.
Superseded in place, dated: print-reliability (scenario count 17 -> 19; the Retry visibility string); review-fixes S2 (a source-text rung replaced by real-code scenarios).
Unit tier: 1404 passed, 0 failed. Render tier: 277 passed, 0 failed. Typecheck, ESLint and audit:all pass, 10/10. The functional tier was not run here (no test database, KL-1).

## Application run - jalsa - 2026-10-02 - Phase 6: review of all five phases, the defects it found, and the full regression

Code, copy and permission reviewers read all five phases. Fixed:
- (B1) mainPrinter put any single-role machine ahead of a machine with no routes. Ticking Bills on the main kitchen printer would have sent every unrouted dish to the Tandoor. A machine with no routes now outranks it; with all machines single-role the order is the old one.
- (B2) Print elsewhere left a FAILED original as failed, so a later Retry printed the round on two machines. redirect_print_job now cancels failed originals too and keeps their error. A second redirect is refused. retryPrintJob is conditional on status in (queued, failed), checks it changed a row, and refuses a ticket being printed.
- (S1) A redirected reprint stays marked as a reprint.
- (S2) A takeaway bill is deleted only when no round reached the kitchen; before, the cascade would have removed the KOT and its print jobs.
- (S3) Choosing Not decided for GST on packaging now saves as not decided.
- (N4) A taxed packaging charge still prints when the GST lines are switched off.
- (N1) The captain app hides Add items on a takeaway.
- (N2) Print history says TAKEAWAY.
- Permissions:
  - set-packaging only while the takeaway is open;
  - Print elsewhere on a bill also needs bill.reprint;
  - upsertPrinter checks that the printer exists before moving a default;
  - a more-items round checks the grant before reading the bill;
  - the SQL function checks that the printer belongs to the restaurant.
- Copy: 9 strings corrected.
- Also: the RBAC_MATRIX rows and the CHANGELOG entry.

FAIL-FIRST: jalsa/tests/unit/review-fixes.unit.spec.ts, plus new cases in jalsa/tests/unit/print-redirect.db.unit.spec.ts and jalsa/tests/unit/print-reliability.unit.spec.ts, run with src and supabase stashed: 7 failed and 12 did not run. The review-fixes spec cannot build because openTakeawayFor does not exist. The failed-redirect, retry-filter, bill-grant, retry-while-printing and unknown-printer cases each fail on their own assertion. The B1 rung alone, run against the old print-routing.ts, expected main and received tandoor. After the fixes, all pass.
Superseded in place, dated: print-assignment (2 rungs on the redirect SQL); print-reliability (scenario count, retry filter, no-printer message); print-redirect.db (a failed original is now cancelled); takeaway-flow (the more-items route reads the bill through openTakeawayFor).
NOT RUN HERE: the functional tier, which needs a test database this container cannot reach (KL-1).
Render tier: 277 passed, 0 failed. The first attempt timed out because the degraded instance lacked 3 client variables. The second had 9 failures because my own dev server had no client variables (/staff returned 500). With non-secret placeholder values in the process environment, all 277 pass.
Unit tier: 1398 passed, 0 failed. One earlier run, made while the render tier was also running, failed outage.unit with EADDRINUSE on its fixed local port. Re-run alone, it passes; the outage spec was not changed. Typecheck, ESLint and audit:all all pass, 10/10.

## Application run - jalsa - 2026-10-02 - Phase 5: printing that cannot print a round twice, cannot strand a ticket, and can reprint a bill

Print elsewhere inserted a new job and left a WAITING original queued, so when its machine came back both printed. Migration 20261002120000_jalsa_print_redirect adds print_status 'cancelled' and redirect_print_job(): one transaction holding the original's row lock - queued -> cancelled + replacement inserted together; processing -> refused (paper may be moving); cancelled -> refused (second click); printed -> original untouched, replacement marked a reprint; failed -> original stays failed. The bridge's claim is conditional on status = 'queued', so exactly one of the two can ever print. Execute granted to service_role only. printElsewhere calls it; retryPrintJob refuses a cancelled job and its update carries .neq('status','cancelled'). A cancelled job reads 'Sent elsewhere' (neutral) with no Retry / Print elsewhere. sweepStaleClaims was never called: maybeSweepStaleClaims (at most once a minute per restaurant per server instance, failures logged not thrown) now rides the bridge's list poll and the owner console's state poll - no new loop. Thermal bill reprint: reprintBill (bill.reprint; settled bills only; refuses when nothing prints bills) queues ONE Invoice job with is_reprint and audits; it writes nothing on the bill. buildBill prints *** REPRINT *** above everything for such a job. Owner console -> Payments -> a closed bill -> Reprint at counter. Also: the closed-bill preview and Menu's printer list now recognise a printer that prints both kinds (printsKind).

FAIL-FIRST: jalsa/tests/unit/print-reliability.unit.spec.ts (real printElsewhere / retryPrintJob / reprintBill / maybeSweepStaleClaims on the round rig) and jalsa/tests/unit/print-redirect.db.unit.spec.ts (PGlite; both orders of the redirect/claim race, the double click, printed, failed, another restaurant, grants) - with src and the migration stashed: 2 failed (the scenario cannot build: no export reprintBill / maybeSweepStaleClaims; function redirect_print_job does not exist), the rest did not run (serial); after: 13 + 8 passed.
Superseded in place, dated: print-assignment (four rungs that read printElsewhere's insert, food_side copy and 'never writes print_job' - now asserted on the redirect function, where the write is).
First full run: 5 failed - the four superseded rungs, and table-allocation's project-name rung, which was this run's scratch config lacking the 'unit' project (config fixed; not a code change).
Unit tier: 1383 passed, 0 failed. Typecheck, ESLint, audit:all 10/10.

## Application run - jalsa - 2026-10-02 - Phase 4: How did you hear about us? answers kept, asked once of every phone, reported by range

The answer lived only on guest_session.heard_about, which Mark free (freeTable) and a phone moving tables delete, and a later visit on a reused session overwrote. Migration 20261002110000_jalsa_guest_attribution adds guest_attribution (session, table and bill links all ON DELETE SET NULL; RLS on, no policy; a floor-counter trigger like guest_session's) and guest_session.heard_dismissed_at, and backfills every answer still on a session. recordHeardAbout keeps writing the session and now writes the attribution: a re-pick within 4 hours corrects it, a later visit adds a row, clearing withdraws it. A phone that joined after the first round gets one prompt on its order screen (standard choices + type your own; nothing read on the polled path), and Not now is remembered. tallyHeard folds case, spacing, punctuation and a trailing plural, keeps the standard spellings and custom answers visible, guesses no synonyms. Reports -> Sales shows the same Uplift card over the selected range (presets or custom), for rep.sales holders, as Total guest responses.

FAIL-FIRST: jalsa/tests/unit/heard-attribution.unit.spec.ts (real recordHeardAbout / dismissHeardAbout on the round rig, tally rules) - with src and the migration stashed: fails to collect (no export SEEDED_HEARD_SOURCES in heard-about); after: 10 passed.
FAIL-FIRST: jalsa/tests/unit/guest-attribution.db.unit.spec.ts (PGlite; three real sessions, two answered, created BEFORE the migration) - stashed: 1 failed (relation guest_attribution does not exist), 6 did not run; after: 7 passed - the answers survive Mark free, a moved phone, a deleted bill and a deleted table.
First full run: 5 failed - the late-joiner prompt had added the source-list scan to the polled order screen, breaking guest-rounds / combobox-migration performance contracts. Redesigned (the prompt reads nothing), not loosened. Then 3 failed: guest_attribution needed a change counter (trigger added, as guest_session has) and the guest scenario fixture now answers the new table. Superseded in place, dated: heard-about-uplift (the report's source table).
Unit tier: 1362 passed, 0 failed. Typecheck, ESLint, audit:all 10/10.

## Application run - jalsa - 2026-10-02 - Phase 3: a takeaway's packaging charge, GST, bill, KOT, Live Orders, Dashboard and Reports

The packaging charge is a separate bill line (never an item, never discounted) threaded through the ONE totals function: billTotals -> totalBill (taxed only when bill.packaging_taxable is true; income, not item sales), so closeBill, every screen, the close previews (payableAtClose, DiscountFields), the invoice and the report all agree. GST on packaging is NOT decided by code: Settings -> Tax & GST has Not decided / Charge GST / No GST, starting Not decided; a non-zero charge is refused until the owner decides (and the DB refuses an undecided stored charge). Printed KOT and bill carry a TAKEAWAY band (not configurable, like REPRINT) and no TABLE row; the bill prints PACKAGING CHARGES after GST (above it when GST covers it). Live Orders: TAKEAWAY titles, Add items, Packaging Charges editor (set-packaging). Reports: Dine-in and takeaway panel (orders, income, packaging; the two add back to sales), order-type filter on All orders; a takeaway is not a cover.

FAIL-FIRST: jalsa/tests/unit/takeaway-money.unit.spec.ts - against the Phase 2 tree (src stashed): 7 failed, 2 passed (the two cases on Phase 2's own money helpers); after: 9 passed.
NOT OBSERVED FAILING: the four close scenarios appended to jalsa/tests/unit/takeaway-flow.unit.spec.ts (real closeBill: Rs.382 untaxed / Rs.383 taxed packaging, the bill print on a both-roles printer, failed-not-misrouted with only a kitchen printer) - they pass on the Phase 2 tree too, because the charge entered billTotals in Phase 2; they pin the close path, not this phase's change.
Unit tier: 1346 passed, 0 failed (first run: 1 failed - bill-share read bill.place off a partial fixture; the share text now derives it with placeLabel). Typecheck, ESLint, audit:all 10/10.

## Application run - jalsa - 2026-10-02 - Phase 2: a takeaway is an order at no table

Every order needed a dining_table. Migration 20261002100000_jalsa_takeaway adds bill.order_type ('dine_in' default / 'takeaway'), bill.packaging_charge (>= 0) and bill.packaging_taxable (snapshot; NULL = undecided), makes kot.table_id nullable ONLY for a takeaway round (trigger), refuses a takeaway host table or bill_table row, and fixes the order type once set. placeTakeaway (orders.create + orders.add_items, checked before any write) opens the bill and places the round through the ordinary placeRound; an all-sold-out order leaves no bill. Owner verbs takeaway / takeaway-round / set-packaging. Dashboard and Live Orders gain Takeaway (the Dashboard's NewRoundSheet, generalised to a table, a new takeaway or more items for one), and every place a bill's tables were joined reads placeLabel - TAKEAWAY for a takeaway.

FAIL-FIRST: jalsa/tests/unit/takeaway-flow.unit.spec.ts (real placeTakeaway on the round rig) and jalsa/tests/unit/takeaway.db.unit.spec.ts (PGlite; a pre-existing dine-in bill, table, round and line inserted BEFORE the takeaway migration runs) - with src and the migration stashed: 2 failed (the scenario cannot build: no export placeTakeaway; the DB spec's first case), 17 did not run; after: 12 + 7 passed.
Superseded in place, dated: owner-new-round (setSeating -> setTarget; tableId: target.table.id; key per target).
Unit tier: 1333 passed, 0 failed (the first run had 1 failed - owner-new-round "no second mode" - because the takeaway cases sat inside the add-round slice of the route; they were moved after free-table). Typecheck, ESLint, audit:all 10/10.

## Application run - jalsa - 2026-10-02 - Phase 1: one printer can print kitchen tickets and bills

printer.purpose held ONE kind, so a single physical printer could print KOTs or bills, never both; mapping the same Windows printer as a bill printer silently unmapped the kitchen printer. Migration 20261002090000_jalsa_printer_roles adds printer.roles (KOT / Invoice / both, backfilled from purpose) and printer.default_roles (one default per kind per restaurant, partial unique indexes), with a trigger keeping purpose and roles in step for code from before the change. Routing reads 'prints this kind' (roles @> {kind}); the owner's chosen default wins, then a machine dedicated to the kind, then the old rule. A bill never falls to a KOT-only machine and a KOT never to a bill-only one. Mapping a new printer on an already-used Windows queue merges its roles into that printer; only Change replaces a mapping.

FAIL-FIRST: jalsa/tests/unit/printer-roles.unit.spec.ts - with src and the migration stashed: fails to collect (no src/lib/printer-roles); after: 15 passed.
FAIL-FIRST: jalsa/tests/unit/printer-roles.db.unit.spec.ts (PGlite over every migration, the seed's four printers) - stashed: 1 failed (column "roles" does not exist), 6 did not run; after: 7 passed.
Superseded in place, dated: printer-management B3 (the queue-wide mapping delete), combobox-migration static Select count 13 -> 12 (the What it prints Select became the Use for toggles).
Unit tier: 1314 passed. Typecheck, ESLint, audit:all 10/10.

## Application run - jalsa - 2026-09-30 - Catch Your Craving review fixes: per-round phase, stable timers, honest copy

Code and copy review of the first wiring (84474ef), all taken except where noted:
- The phase was held above the screens: leaving mid-game and coming back mounted straight into 'playing' (a game nobody tapped, uncounted against the cap), and a finished card carried score 0 onto the next round. Now `phaseForRound`: only a dismissal is kept, per round; the game is keyed by its round.
- The 24 s stop depended on the pool derived from `data.menu`, which every live refresh replaces: the stop restarted during exactly the wait it fills. The pool is read through a ref; the setter passed down is stable.
- Two spawn ticks before one render could share a drop key (one landing removed both). Key decided before the update.
- Other: fair on every route but Veg (it says nothing about being vegetarian). Mixed pinned three types - superseded in place, dated.
- Keyframe: ended 4 px above the plate, exactly the render test's tolerance. Now `11.75rem - 100%`; tolerance 1 px.
- Copy: offer lines in the menu's Veg / Non-veg / Egg words ("going vegetarian" and "from the grill" claimed what nobody checked); "Nice catch!" only when something was caught; "You caught N dishes"; Add says "nothing sent to the kitchen yet" and is labelled per dish; live score labelled; owner row says what the guest gets. No offer when nothing on the menu can fall. `useReducedMotion` subscribes once.
- Left as requested strings, for the requester: "Maybe later" (now per round, so it does come back), "Skip" (ends the game and shows the result), the row's place under "While they eat".

FAIL-FIRST: jalsa/tests/unit/craving.unit.spec.ts, 10 appended cases - against 84474ef the file fails to collect (no export phaseForRound); after: 53 passed.
FAIL-FIRST: jalsa/tests/render/craving.render.spec.ts, the fall case at 1 px (superseded from 4 px, dated) - the 84474ef keyframe ends 4 px short; after: 31 passed, three runs.
NOT RUN: jalsa/tests/functional/guest-journey and closure-upsell-tip (they write to the test database, unreachable from this container). Read instead: every selector is a `guest-` test id, none matches a `craving-` one, and their taps are all in the action bar below the game.
Unit tier: 1281 passed. Typecheck, ESLint (React Compiler rules included), audit:all 10/10.

## Application run - jalsa - 2026-09-30 - Catch Your Craving: recovered, wired, and routed for Other

"Catch Your Craving" was built on 18-Sep and never committed. Its five own files were recovered byte-identical from origin/claude/catch-your-craving-recovery (fb5718e). The wiring that mounted it lived in uncommitted shared files mixed with other work and was not recovered; it was rebuilt here against the spec's source pins: the `craving` guest feature (default on) and its row under "While they eat", the `j-craving-fall` keyframe, phase/plays held in GuestApp, and the mount after the rounds list on the guest status screen. One engine change: cravingRoute now ignores the `other` KOT classification (added 28-Sep, after the game) - an order of only a juice routed to EGG and a veg order with a dessert to MIXED.

FAIL-FIRST: jalsa/tests/unit/craving.unit.spec.ts - the recovered spec against the recovered files with no wiring: 5 failed (17c, CSS motion, 13+14, 13b, owner switch), 36 passed; wired: 41 passed. The two appended `other` cases against the recovered engine: 2 failed (Received "mixed", "egg"); fixed: 2 passed.
FAIL-FIRST: jalsa/tests/render/craving.render.spec.ts "a falling dish ends its fall level with the plate" (appended, 2 widths) - with the keyframe stashed: 2 failed (the dish never finishes falling, so no catch is ever decided); with it: 2 passed. Whole render spec: 31 passed, three runs in a row (dev server, /opt/pw-browsers/chromium).
Unit tier: 1271 passed. Typecheck, ESLint, audit:all 10/10.

## Application run - jalsa - 2026-09-30 - printer row delete: Delete against each printer

"Add delete button against a printer." Settings -> Printers -> Printers had Delete only inside the Configure sheet. Each row now has Delete beside Configure (same `canEdit` gate), opening the existing confirmation; `delete-printer` is still sent from one place.

FAIL-FIRST: jalsa/tests/unit/printer-row-delete.unit.spec.ts - against the pre-change tree: 2 failed; with it: 2 passed.
Unit tier: 1228 passed. Typecheck and ESLint clean. audit:all 10/10.

## Application run - jalsa - 2026-09-30 - printer switch-off: a network printer with no address can be switched off

"After disabling the device, save changes is not working." The 24-Sep fix (B1) exempted only printers reached through a printing computer. A network printer (Ethernet / Wi-Fi) with no IP address and no computer behind it - every printer the seed creates - still greyed out Save changes once switched off. The address is now required only of a machine in use, in the form and in upsertPrinter; `printer_address_when_networked` already allows it (nothing sets `online` true).

FAIL-FIRST: jalsa/tests/unit/printer-switch-off.unit.spec.ts - with the src change stashed: 3 failed; with it: 3 passed. printer-management.unit.spec.ts B1 pins unchanged and passing.
NOT OBSERVED FAILING: jalsa/tests/unit/printer-switch-off.db.unit.spec.ts (3, PGlite over every migration) - it pins the database assumption the fix rests on (`printer_address_when_networked` accepts a switched-off, unaddressed network printer while `online` is false, and still refuses one marked online); no migration changed, so there is no pre-fix tree for it to fail against. Code review: upsertPrinter tests `enabled !== false`, so a request omitting `enabled` (column default true) still needs an address.

Unit (jalsa): 1226 passed; typecheck and ESLint clean; audit:all 10/10.

## Application run - jalsa - 2026-09-26 - CI: the outage spec on Node 20

The first CI run of jalsa/tests/unit/outage.unit.spec.ts (PR #14) failed all three rungs: CI runs Node 20, where WebSocket is behind a flag, and supabase-js builds its (unused) realtime client on createClient and throws "Node.js detected but native WebSocket not found". Only `realDb` scenarios create the real client. The round rig now starts its child with `--experimental-websocket` when the parent has no WebSocket.

FAIL-FIRST: jalsa/tests/unit/outage.unit.spec.ts - reproduced locally with NODE_OPTIONS=--no-experimental-websocket: 3 failed with CI's exact error; after the rig change, same flag: 3 passed.

Unit (jalsa): 1195 passed; typecheck and lint clean.

---

## Table delete - 2026-09-28 - only a table that has never carried a bill

FAIL-FIRST: jalsa/tests/unit/table-delete.unit.spec.ts - with the src change stashed (origin tree): 4 failed (no delete-table verb, no deleteTable, no Delete in the table sheet); with it: 4 passed.
Unit tier: 1220 passed. Typecheck and ESLint clean.

---

## Food Type list - 2026-09-28 - restaurant-defined types with a separate KOT classification

FAIL-FIRST: jalsa/tests/unit/food-type-master.db.unit.spec.ts - without migration 20260928090000: 1 failed (relation "menu_food_type" does not exist, the rest serial-skipped); with it: 8 passed.
FAIL-FIRST: jalsa/tests/unit/food-type-master.unit.spec.ts - against origin/main the file failed to collect (status.ts has no export KOT_CLASSES); with completeGroupOrder returning the saved order unchanged: 2 failed, 6 passed; reverted: 8 passed.
Unit tier: 1216 passed. Typecheck and ESLint clean.

---

## Application run - jalsa - 2026-09-26 - Merge with main; write-path latency; the owner console 500

**The full record lives in `jalsa/TEST_SUMMARY.md`.** Merged main (separate staff/owner sign-ins,
sub-menus, routing, payment notices) into the latency branch; `20260925090000_jalsa_change_versions_review`
renumbered to `20260925130000` (the version was taken by main's `jalsa_kot_item_line_order`; the
earlier entries below keep the old number, as written). Re-measuring found main's owner console
answering 500 (`print_job.printed_at` does not exist) and extra rounds on the staff poll, owner poll
and the guest's round. Fixed.

FAIL-FIRST: jalsa/tests/unit/write-rounds.unit.spec.ts - against the merged tree: first round 21 rounds (<= 15 expected), later round 15 (<= 10), floor 2 (1), staff screen 2 (1), owner console 3 (1), owner action 8 (<= 5); cart read separately 2x, printers 2x, open bills read 3x on the owner console.
FAIL-FIRST: jalsa/tests/unit/print-trail-columns.db.unit.spec.ts - against the merged tree: missing print_job columns Received ["printed_at"].

FAIL-FIRST: jalsa/tests/unit/write-rounds.unit.spec.ts (review rungs) - against the pre-review code: failed cart clear shown as empty (Expected 2 Received 0); no-session phone 500 not 401; grants failure built the console on presets. 3 of 11 failed.

Gate run (jalsa, local rig): G1-G7, G9-G12 PASS; **G8 FAIL** on one spec, guest-total-visibility "a run of taps all count", which fails on origin/main's own code on the same rig too (2 of 4 projects). guest-journey fixed (it read state before its own write landed). Unit 1194 passed.
## Application run - jalsa - 2026-09-26 - CI red on main and #12: `ansiView` depended on the Node build's ICU

`jalsa` CI job, run 27 on #12 and run 26 on main (`1e34b87`): the same two cases in tests/unit/bridge-package.unit.spec.ts failed. Root cause: `TextDecoder('windows-1252')` returns C1 controls for 0x80-0x9F on Node 20.19 / ICU 76 (the runner) and the cp1252 glyphs on Node 22 / ICU 78 (where the spec was written), so the "old installer as PowerShell 5.1 read it" fixture differed by runtime. Fix: `ansiView` decodes by hand with the WHATWG cp1252 table for those 32 bytes.
FAIL-FIRST: observed failing on Node 20.19.0 before the fix (CI run 27, and reproduced locally with `npx node@20.19.0`: `"â"` for E2 86 92); after: bridge-package.unit.spec.ts **17 passed under Node 22.22 and under Node 20.19**. Typecheck, lint: pass. Not this PR's defect (red on the base since PR #10); fixed here at the owner's choice so #12 and main go green.

---

## Application run - jalsa - 2026-09-25 - review fixes (G2, E1, I3)

Review (REQUEST CHANGES, nothing critical) found, and this run fixed: the staff app kept `jalsa_staff`, into which every pre-split owner sign-in was written (RC-027 - renamed `jalsa_staff_app`); a new dish from the floor needed only `menu.item_edit`, so a price could be set without `menu.price_edit` (now both, screen and server); an existing sold-out dish was put in the round (now left out, and said); "chick" beside Chicken Biryani offered a new dish called "chick" (now only when the search finds nothing); every form refusal showed under Category (now one line above the buttons); a trigger refusal on sub-menus became a 500 (23514 is now the sentence); re-choosing the same parent wrote an audit line (now nothing). The sub-menu parent picker is a combobox (an id picker), so the static-select ratchet moves 11 -> 12 only for the new-dish food-type enum (dated SUPERSEDED note).
FAIL-FIRST: against the pre-fix src/: session-surfaces + sub-menus + combobox-migration **3 failed**, 26 passed; new-dish (rule module kept) **3 failed**, 5 passed; after: all pass. Specs updated in place with dated SUPERSEDED notes (added in this same unpushed branch).
NOT CHANGED, raised with the owner: "Skip for now" on choose-PIN has no effect - `currentStaff` re-reads `pin_provisional` from the row on every request (since 10-Sep, 08d2dc2), so the cookie the skip rewrites is not what the pages gate on; fixing it needs a decision against guardrail 5. The one-level sub-menu trigger takes no lock: two owners re-parenting in opposite directions at the same instant could make two levels (low; a follow-up migration with an advisory lock would close it). `listMenu` ignores the category read's error (pre-existing).

---

## Application run - jalsa - 2026-09-25 - I3 sub-menus and sales by menu

FAIL-FIRST: jalsa/tests/unit/sub-menus.unit.spec.ts - `parentChoices` injected to offer sub-menus as parents and reverted: **1 failed**; against main's mutations, queries, routes and screens (rule module and migration kept): **3 failed** (snapshot, report roll-up, the owner's panel and verb); after: 7 passed. report-gst-split and print-assignment unchanged and passing (the single walk and `catKey` line are kept).
Migration `20260925120000_jalsa_menu_sub_categories.sql`: applied to TEST (uxmyomxtosjlkvjxnvpy), trigger exercised in a rolled-back DO block (accepted: sub-menu under a top-level; refused: under a sub-menu, under itself, a parent moved under another, deleting a parent; 0 rows left behind), then to LIVE (yxgxmbyilpivbmeemqkp): both columns and the trigger present, 0 sub-menus, 57 order lines untouched. The code reading the new columns is committed only after that - the 22-Sep lesson.
Not run here: the screens in a browser (G8). Needs a tester: Menu → Sub-menus → put a category under another → close a bill with a dish from it → Reports shows "What sold by menu" with the sub-menu counted under its menu.

---

## Gate run - 2026-09-25 - VERDICT: BLOCKED

Steps: 8 pass, 0 fail, 4 blocked.
Time: 3.7s total - slowest G10 Backward compatibility (fixtures) (3.3s).
Application steps ran in starter

- **G1 Theme artifacts in sync** - PASS (109ms)
- **G2 Contrast (all tokens, both themes)** - PASS (52ms)
- **G3 Theme assets present per theme** - PASS (52ms)
- **G4 No hard-coded colours** - PASS (55ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" in starter - not fetched from the registry on purpose. Run `npm install` in starter (provides typescript), or state why this class is unverified. - **21 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass - **21 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass - **21 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G8 Functional / integration** - BLOCKED (-) - no database reachable from this container: CONNECT to *.supabase.co refused (403)
- **G9 Automation addressability** - PASS (52ms)
- **G10 Backward compatibility (fixtures)** - PASS (3.3s)
- **G11 Wide tables are configurable** - PASS (52ms)
- **G12 Installable as an application** - PASS (55ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Application run - jalsa - 2026-09-25 - E1 add a dish from the ordering screen

FAIL-FIRST: jalsa/tests/unit/new-dish.unit.spec.ts - `dishKey` injected to keep case and reverted: **1 failed**; against main's routes, mutations, screens and staff view (the new rule module kept): **3 failed** (server write, both route verbs, both screens); after: 7 passed. The rule cases for the refusal sentences are new surface: NOT OBSERVED FAILING beyond the injection above.
No migration: the dish is an ordinary `menu_item` row written by `upsertMenuItem`; `menu_item_name_unique` (23505) is answered with the existing dish. RBAC_MATRIX: one row (same `menu.item_edit`).
Not run here: the screens in a browser (G8 - no database reachable). Needs a tester: Add items → search an unlisted dish → "+ Add ... to the menu" → it appears in the list with 1 in the round, without a reload.

---

## Application run - jalsa - 2026-09-25 - G2 separate owner and staff sessions (RC-026)

FAIL-FIRST: jalsa/tests/unit/session-surfaces.unit.spec.ts - against main's src/: **5 failed** (no owner cookie, argument-less readers, pages, routes and clients not surface-specific); after: 5 passed; pin-and-attribution still 7 passed (its sign-in audit case now reads the surface, not the Referer).
Functional sign-in specs stub `**/api/staff/session` and match `{ pin }` with toMatchObject, so the added `surface` field leaves them valid (not run here: G8, no database).

---

## Application run - jalsa - 2026-09-25 - CI red on Node 20 (RC-025)

FAIL-FIRST: jalsa/tests/unit/bridge-package.unit.spec.ts under Node 20.20.2 (`npx node@20`, CI's pinned major) against main's `ansiView`: **1 failed** (THE REGRESSION rung - the `’` never appears), 16 passed; with the Windows-1252 table: 17 passed on Node 20 and 18 passed on Node 22 (the appended rung included). The appended rung pins the table and forbids the ICU-dependent decoder.
Workflow concurrency: both files are named `CI`; each now has its own group. Not runnable here (GitHub Actions only) - verified on the next push's checks.
## Application run - jalsa - 2026-09-25 - 25-Sep correction list, code-review fixes

Review (REQUEST CHANGES, 2 blockers, 7 major, 12 minor). Fixed: new columns read before their migrations (applied to both projects before this branch can deploy; kotPrintableItems no longer turns a read error into an empty round); the floor's unbounded session `.in()` (now carts via an inner join + sessions on open bills only); "Set all" as a URL-sized id list (one update by restaurant; lists chunked by 100); a dish's printer changeable without `set.printer`; routing to an Invoice printer; the daily chart silently cut at 92 days; tipped bills printing a TOTAL without the tip; a big TOTAL and item figures clipped (never cut now; a space between every column); `large` never reaching the printer (font B at GS ! 0x11); two-tap duplicate notices (partial unique index, 23505 ignored; freeTable resolves them; the floor badge leaves the counter's out); the category routing table ignoring the default station; addCategory half-succeeding; unchecked upload/station input; 0% tax on the test bill; a test KOT to a bill printer always blocked; a half-written DLL; no index behind `on delete set null`; two misplaced doc comments; a look-alike Google host.
FAIL-FIRST: jalsa/tests/unit/review-fixes-25sep.unit.spec.ts - against the pre-fix tree the file fails to load (`dailyTruncated` absent; `totalLine` absent): 7 of 7 not passing; after: 7 passed. Three specs added earlier in this branch updated in place to the fixed shapes (mark-free-a5, menu-routing-25sep, print-corrections-25sep).
Unit tier: 1105 passed. Typecheck, lint, audit:all 10/10, next build, bridge build: pass.
NOT CHANGED (review #20): some rungs read source text rather than behaviour - the pattern this repo's unit tier already uses for DB-bound code; the behaviour cases run beside them.

---

## Application run - jalsa - 2026-09-25 - 25-Sep correction list, guest payment notices, WhatsApp share, report charts, review link (items 37-40)

FAIL-FIRST: jalsa/tests/unit/guest-reports-25sep.unit.spec.ts - against the pre-fix tree the file fails to load (`src/lib/payment-notice` absent; `whatsAppNumber`, `dailySeries`, `checkReviewLink` absent): 10 of 10 not passing; after: 10 passed.
Superseded in place: bill-detail-wiring - viewing is held by id, read from each poll (it held the bill object, freezing the shared text).
Unit tier: 1097 passed. Typecheck, lint: pass. Not verified from here: a real WhatsApp open on a phone; the charts on a device (no database reachable to load a real report).

---

## Application run - jalsa - 2026-09-25 - 25-Sep correction list, tables & QR (items 31-36)

Root cause, A5 (read from the live rows): A5 had 14 guest_session rows and six closed, released bills; the floor counted every session as a phone attached, so a free A5 was "freeable" and showed Mark free. Mark free on an empty bill voided it, and `listOpenBills` (`status <> 'closed'`) kept the VOID bill holding the table - so the button stayed and pressing it again did nothing. Also: freeTable never stamped cleared_at (a freed table went to "Needs clearing"), and an old uncleared release outranked a live bill in tableStateFrom.
FAIL-FIRST: jalsa/tests/unit/mark-free-a5.unit.spec.ts - against the pre-fix tree the file fails to load (`phonesHoldingTables` absent); the superseded case in status.unit.spec.ts ('ready' over an old release) failed against the old tableStateFrom (received 'clearing'). After: 7 passed.
FAIL-FIRST: jalsa/tests/unit/tables-qr-25sep.unit.spec.ts - against the pre-fix tree the file fails to load (`BLOCK_TABLE_HEADING` absent); the scan test with the obscured square widened to 50% of the width: **3 failed** (it can fail); at the real 27%: 3 of 3 codes decode, white and noise.
Superseded in place: status (clearing vs live bill), combobox-migration (still 11 selects: Food type out, Zone in), qr-stand (generator takes the logo, x2), restaurant-details (logo_url is the 11th read; upload-image allowed beside write-identity).
Unit tier: 1088 passed. Typecheck, lint: pass. QR scanning with a phone camera and on paper: not done from here.

---

## Application run - jalsa - 2026-09-25 - 25-Sep correction list, menu & routing (items 23-30) and KOT cases 15-22

FAIL-FIRST: jalsa/tests/unit/menu-routing-25sep.unit.spec.ts - against the pre-fix tree the file fails to load (`src/lib/media` does not exist; `routeItem`, `defaultPrinter`, `stationOptions` absent from print-routing): 16 of 16 not passing; after: 16 passed.
FAIL-FIRST: jalsa/tests/unit/kot-scenarios-25sep.unit.spec.ts - a verification suite over the production split/compose path; with egg injected onto the non-veg side in `splitRound` (reverted): **5 failed**, 4 passed; after: 9 passed.
Superseded in place (contract changes, dated notes): combobox-migration - static selects 11 -> 10 (Food type is a Combobox, item 24); addCategory signature gained `printerId` (item 29).
Unit tier: 1072 passed. Typecheck and lint: pass. Physical printing: not verified from here (no printer or bridge reachable).

---

## Application run - jalsa - 2026-09-25 - 25-Sep correction list, printing (items 1-9, 12-14)

FAIL-FIRST: jalsa/tests/unit/printers-activity.unit.spec.ts - against the pre-fix tree the file fails to load (`addedOnLabel`, `bridgeActivityLabel` do not exist in print-computer.ts): 8 of 8 not passing; after: 8 passed.
FAIL-FIRST: jalsa/tests/unit/print-corrections-25sep.unit.spec.ts - against the pre-fix tree the file fails to load (`src/lib/invoice` does not exist): 22 of 22 not passing; after: 22 passed. Case-level evidence for the layout change: tests/unit/ticket-golden.unit.spec.ts run against the new composer failed 4 of its goldens with exactly two differences - the big lines ("JALSA", "KOT-113") re-centred on the half-width grid, and the KOT address/phone lines gone - and nothing else; superseded in place (goldens kept, compared with big lines removed).
Unit tier: 1049 passed. Typecheck and lint (whole app, --max-warnings 0): pass.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, code-review fixes

Review (REQUEST CHANGES) found, and this run fixed: seating race could join a second party onto the first party's bill (ensureOpenBill `mustBeNew`, 23505 refused); add-round accepted a VOID bill or a table moved off the bill (only open/payment_requested, table must be on the bill; same status rule for the waiter picker); issuePin could pass a PIN held by both the person and another; Net went stale beside a live Expenses tile (now income - live expenses); entries outside the range could not be edited (Show every entry); the Disconnect dialog promised tickets would wait; sign-in audit could fail a successful sign-in; an unchecked write in savePrinterMapping; "No guest has answered" overclaimed; ticket month spelling depended on ICU.
FAIL-FIRST: finance-section, pin-and-attribution, queue-seat-and-closed, assign-waiter (appended) - with the review fixes reverted: **5 failed**, 20 passed; after: all pass. Unit tier: 1017 passed. Specs updated in place with dated SUPERSEDED notes (they were added in this same unmerged branch).
NOT CHANGED, raised with the owner: set_own_pin has no uniqueness check (a refusal would reveal a colleague's PIN); provisional PINs are gated by the pages, not the API routes, and "Skip for now" deliberately lets a provisional session proceed (KL-4) - an API-level block would contradict that design.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, final validation

Typecheck: PASS. Lint (whole app, --max-warnings 0): PASS. Unit tier: 1016 passed, 0 failed (also under TZ=UTC). Production build (`next build`, placeholder non-secret config): PASS, 19 static pages. audit:all 10/10. Gate: BLOCKED - G1-G7, G9-G12 PASS; G8 functional BLOCKED (no database reachable from this container; CONNECT to *.supabase.co refused, 403).
Sweeps: host-clock day boundaries - two left, both inert (`dates.ts` dayRange unused; `analytics/format.ts` Intl-failure fallback). Server toLocale* without a zone - none. Printer mapping writes - only savePrinterMapping, removePrinterMapping, revokeBridgeToken and the re-pair move. Source label maps - one (KOT_SOURCE_LABEL). Staff identity fallbacks - `opts.actor ?? GUEST_ACTOR` only, whose sole actor-less caller is the guest round; no fallback from one staff member to another.
K "Catch Your Craving": no code on any remote branch; mentioned only in TEST_SUMMARY notes on origin/claude/jalsa-restaurant-app-dev-j6k218 (quick-add, promotions, craving lost to a checkout, recovered only in a local tree). Nothing to integrate from this repository; left untouched.
Not built: E1 (no "favorite menu" flow exists to add a "+" to), I3 sub-menu categories (needs a menu_category level + migration applied to live first). Live migration outstanding: 20260917120000_jalsa_drop_ambiguous_set_staff_pin (in the repo since 17-Sep, never applied to yxgxmbyilpivbmeemqkp).

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, D1 welcome drinks

FAIL-FIRST: jalsa/tests/unit/welcome-drinks.unit.spec.ts - isFirstOrder injected to always true and reverted: **1 failed**; against HEAD's wiring: **1 failed**; after: 7 passed. Unit tier: 1016 passed. The rule cases for offer/add/added are new surface (functions did not exist): NOT OBSERVED FAILING for those beyond the injection above.
Stored in the existing `setting` table under key welcomeDrinks ({enabled, itemIds}); permission set.features. No migration.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, H1 income & expenses

FAIL-FIRST: jalsa/tests/unit/finance-section.unit.spec.ts - range end made exclusive (injected, reverted): **2 failed**; against HEAD's screen: **1 failed**; after: 4 passed. Unit tier: 1009 passed.
Decision (owner delegated to engineering, 24-Sep): Income = closed-bill revenue (tips excluded), read from the report route over the chosen IST range; no manual income ledger and no new table, so nothing can be counted twice. A manual "other income" ledger would be a new table + migration - not built.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, H2 heard-about in Uplift

FAIL-FIRST: jalsa/tests/unit/heard-about-uplift.unit.spec.ts - case folding injected away and reverted: **1 failed**; against HEAD's wiring (no query, route or card): **2 failed**; after: 5 passed. Unit tier: 1005 passed.
Live evidence (read-only): guest_session.heard_about holds 2 answers ("Friend recommended" x2). Caveat recorded: a session row is deleted when a phone moves to another table or a table with no kitchen rounds is freed by hand, and its answer goes with it - that is the existing store, unchanged.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, G1 captain assigns waiter

FAIL-FIRST: jalsa/tests/unit/assign-waiter.unit.spec.ts - rule injected to ignore the position (captain allowed too) and reverted: **1 failed** (the captain position); against HEAD's wiring: **2 failed** (server door, captain phone); after: 5 passed. Unit tier: 1000 passed. RBAC_MATRIX: one row added.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, C3 KOT source

FAIL-FIRST: jalsa/tests/unit/kot-source.unit.spec.ts - against HEAD's sources (shared map kept): **2 failed** (one map; printed words + locked field), 2 passed - those two verify EXISTING correct behaviour (each route already stamps captain/owner/guest), so they are verification, not fail-first.
FAIL-FIRST: jalsa/tests/unit/ticket-golden.unit.spec.ts - the four golden byte rungs failed when source became locked (every KOT gains one SOURCE line). SUPERSEDED IN PLACE with dated notes: goldens A and B are kept byte for byte and compared with today's ticket minus exactly the SOURCE line; a new rung pins the SOURCE line (Guest phone, after CAPTAIN, full width) even with a template that stored source off. Unit tier: 995 passed.
Live evidence (read-only): setting 'print'.kot.on has "source": false stored - why a default change alone would not have reached the paper.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, H3 cash change

FAIL-FIRST: jalsa/tests/unit/cash-change.unit.spec.ts - defect injected into cashChange (a shortfall returned as negative change) and reverted: **2 failed**, 5 passed; after: 7 passed. Unit tier: 990 passed. The UI (CashChangeField on both closure screens) is new surface: NOT OBSERVED FAILING beyond the source pin that both screens use it.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, batch 3 (B1-B4 printers)

FAIL-FIRST: jalsa/tests/unit/printer-management.unit.spec.ts - against HEAD's sources: **8 failed** of 8; after: 8 passed. Unit tier: 983 passed.
SUPERSEDED IN PLACE: jalsa/tests/unit/print-config.unit.spec.ts "revoking is a timestamp, never a delete" - previously "no .delete( at all"; now "the bridge_token row is never deleted, its bridge_printer mappings are" (dated note).

Live evidence (read-only): all five printers are USB, three already saved enabled=false; the paired
computer "Bill counter PC" (last seen 24-Sep) has NO printer mapped - consistent with B3 (no way to
change a mapping, chooser hiding mapped printers, revoked computers keeping theirs).
NOT VERIFIED: the save / delete / change paths against a running app and database (G8 not run
here). B1's confirmed cause is the address rule on computer-reached printers; if the tester's
failing save was on a USB printer, that path was not reproduced from here.
B4: jalsa/docs/PRINT-BRIDGE-WINDOWS-INSTALL.md, written from install.ps1, uninstall.ps1, the package
builder and the on-screen labels; no screenshots exist in the repository (KL-7).

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, batch 2 (F2, F3)

FAIL-FIRST: jalsa/tests/unit/queue-seat-and-closed.unit.spec.ts - against HEAD's sources (new shared sentence kept): **7 failed**, 1 passed (the sentence-shape case, which is new surface: NOT OBSERVED FAILING for that one); after: 8 passed. Unit tier: 975 passed.

F2 evidence (read-only, live): W-1 seated 19-Sep 17:59 IST with seated_table_id = A2; no bill was
opened on A2 that evening. Seating now opens the bill (owner decision 24-Sep: "Open a bill").
F3: the queue's own switch (settings.queue.open) now stops NEW tables on the table code, screen and
server; a table with a bill keeps ordering. Chosen over a new switch because the correction list
says to use the existing queue state.

---

## Application run - jalsa - 2026-09-24 - 24-Sep correction list, batch 1 (A2/I5, A1, F1, G2, C1)

FAIL-FIRST: jalsa/tests/unit/restaurant-day.unit.spec.ts - with the call sites reverted (new helpers kept): **2 failed** (source pins: a server "today" from the host clock; screens naming today with the UTC date), 6 passed; after, under TZ=UTC as on Vercel: 8 passed. The six helper cases cover functions that did not exist before: NOT OBSERVED FAILING for those six - new surface, no prior behaviour.
FAIL-FIRST: jalsa/tests/unit/report-empty-today.unit.spec.ts - emptyRangeCopy stubbed to the old screen's generic sentence: **2 failed** (both Today cases), 4 passed; after: 6 passed. Live read for Today = 24-Sep returns B-1044, closed 23-Sep IST.
FAIL-FIRST: jalsa/tests/unit/pin-and-attribution.unit.spec.ts - against HEAD's sources: **7 failed** of 7; after: 7 passed.
SUPERSEDED IN PLACE: jalsa/tests/unit/owner-new-round.unit.spec.ts - two assertions, with dated notes (ensureOpenBill now takes the actor; tables awaiting clearing are not free).

Evidence (read-only, live project yxgxmbyilpivbmeemqkp): pg_proc has set_staff_pin(uuid,text) AND
(uuid,text,boolean) - migration 20260917120000 not applied; the test project has only the
3-argument one. KOT-129 (24-Sep 08:33 IST, B-1052, captain Imran) is source=captain,
placed_by = Javeed Ahmed (Owner/Admin); its "Bill opened" entry reads Guest - QR. No two staff
share a PIN hash today. Unit tier: 967 passed. G8 functional not run (no database from here).

---

## Application run - jalsa - 2026-09-24 - Bug RC-015, review follow-up

Code review (REQUEST CHANGES; the fix itself judged correct) raised: the changelog claimed a
screen nobody had seen (now carries a "Not yet" line and the check to run); the new spec's claim
that server drift would fail it was untrue (now pinned: a case reads route.ts's ok()/fail()
lines); a 200 with a null body still read as an empty range (now a problem); and an empty range
had lost the designed "Nothing in this range" state (now `rangeIsEmpty`: no bill and no expense).

FAIL-FIRST: jalsa/tests/unit/report-answer.unit.spec.ts (appended cases) - null-body and empty-range cases: **2 failed** against the pre-follow-up code (rangeIsEmpty stubbed to the screen's old behaviour). Server-contract pin: **1 failed** with route.ts ok() re-wrapped as `{ data }`, injected and reverted (route.ts unchanged in this commit). After: 71 passed across the report and queue specs.

CORRECTION TO RC-015 (the register is append-only, so recorded here): its Files list omits
jalsa/tests/unit/indoor-queue.unit.spec.ts (rung 2e), which is part of the fix. Where this run's
gate line says the fix is "proven by" unit specs, read "the parser is proven by"; the SCREEN was
not observed. Rung 2e is a source assertion in that file's own idiom and would not catch every
spelling of the old read; a behavioural reader for queue refusals was not built here.
RC-015 also collides by number with an unrelated RC-015 in framework-upstream/'s own register;
the two registers are separate files and are not merged.

---

## Application run - jalsa - 2026-09-24 - Bug: Reports showed nothing for any range (RC-015, R-025 second report)

ROOT CAUSE: the Reports screen read `body.data` / `body.error.message`, an envelope nothing on the
server sends; `ok()` returns the report as the bare body and `fail()` returns `{ code, message }`.
Every report reached the screen and was discarded into "Nothing in this range". Proven from
Supabase edge logs: after B-1044 closed (23-Sep 08:00:05Z), eight report reads for 23-Sep returned
one row each. Sibling: GuestQueue read refusals the same way, so its "queue closed" screen could
never appear. Sweep: 6 `res.json()` sites in src; 2 wrong, both fixed.

FAIL-FIRST: jalsa/tests/unit/report-answer.unit.spec.ts - against the screen's pre-fix parsing (moved verbatim into `readReportAnswer` before the fix): **3 failed, 1 passed** - "expected report, received null" (twice) and "expected the 403 sentence, received 'The report could not be read.'". After the fix: 4 passed.
FAIL-FIRST: jalsa/tests/unit/indoor-queue.unit.spec.ts (appended rung 2e) - against HEAD's GuestQueue.tsx: **1 failed, 22 passed**; with the fix: 23 passed.

Gate (jalsa): G1-G7 and G9-G12 PASS, unit 942 then 943 after rung 2e; G8 functional BLOCKED, as
recorded with --skip G8: `*.supabase.co` CONNECT is refused from this container (403), so the
corrected screen was NOT opened against live rows. The first gate run of the day is also recorded
as FAIL: G7/G8 timed out because the dev servers had no environment; the rerun supplied
placeholder, non-secret values. Verify on the deployment: open Reports, pick 23-Sep, expect
1 bill (B-1044, UPI).

---

## Application run - jalsa - 2026-09-25 - Fix 4 review follow-ups: every counter moves when its screen does

**The full record lives in `jalsa/TEST_SUMMARY.md`.** A fresh-context review of fix 4 found change
counters that did not move (a detached table's old bill, a moved item, a staff rename, a print PC's
first contact and its printers), one that moved for nothing (a guest cart moved the staff counter),
stamps that ignored who was asking (staff) and the phone's own session and cart (guest), a stamp
surviving a URL change, and scopes locked in no fixed order. Migration 20260925090000 applied to
development and test; nothing in the triggers had been executed by a test before - now PGlite runs
every migration in-process.

FAIL-FIRST: jalsa/tests/unit/change-versions.db.unit.spec.ts - against the migrations before 20260925090000: 6 of 9 failed (detach, moved item, staff rename, cart moving floor, first contact, printers).
FAIL-FIRST: jalsa/tests/unit/change-stamp.unit.spec.ts (appended rungs) - against the pre-review stamps: "a guest phone re-reads when its own session or cart changes elsewhere" and "a staff stamp belongs to the person" both Expected true Received false. 2 of 10 failed.

Gate run (jalsa): unit 994 passed, typecheck and lint clean. Load at 40 phones: busy 27.6 /s,
quiet 16.8 /s (original 84.5 / 84.3). G8 functional NOT run here.

---

## Application run - jalsa - 2026-09-25 - Latency fix 5 of 5: outages fail fast

**The full record lives in `jalsa/TEST_SUMMARY.md`.** The Supabase client retried failed reads
1 s + 2 s + 4 s, and reads had no deadline. Retries are off; reads give up after 2 s; writes wait.

FAIL-FIRST: jalsa/tests/unit/outage.unit.spec.ts - against the pre-fix client: refused "Received: 7092" (< 1000 expected); a hanging database never failed (ETIMEDOUT at the rig's 30 s cap). 3 of 3 failed.

Gate run (jalsa): unit 982 passed, typecheck and lint clean. Whole app: refused 7.17 s -> 0.27 s,
hanging no deadline -> 2.2 s. G8 functional NOT run here.

---

## Application run - jalsa - 2026-09-25 - Fix 4 correction: heartbeats move nothing

**The full record lives in `jalsa/TEST_SUMMARY.md`.** Applying the change-version migration to
development showed the print bridge's sync (which rewrites `hostname`/`bridge_version` unchanged)
moving the floor counter every few seconds. A second migration makes those triggers fire only on
a real difference. Both migrations applied to development and test.

FAIL-FIRST: observed on development before the correction ('floor' 0 -> 10 in minutes from bridge traffic alone); after it, locally: two unchanged syncs moved nothing, a real change moved it once.

Gate run (jalsa): unit 979 passed. G8 functional NOT run here.

---

## Application run - jalsa - 2026-09-24 - Latency fix 4 of 5: polling asks "changed?"

**The full record lives in `jalsa/TEST_SUMMARY.md`.** Every open screen re-read its whole world on a
timer. Database-kept counters (migration 20260924120000) now let a tick ask "changed?" in one
round; the screen is re-read only on a change, or on the clock for time-derived labels.

FAIL-FIRST: jalsa/tests/unit/change-stamp.unit.spec.ts - against the pre-fix routes: no stamp on full screens (Received: null); a quiet tick not answered unchanged; a guest phone re-reading for another table's change. 3 of 8 failed.
FAIL-FIRST: jalsa/tests/unit/change-check.unit.spec.ts - "Cannot find module .../src/hooks/change-check" against the pre-fix tree.

Gate run (jalsa): unit 979 passed, typecheck and lint clean. Load at 40 open tables (local
PostgREST): 84.5 -> 28.5 calls/s busy, 84.3 -> 17.3 quiet. G8 functional NOT run here.

---

## Application run - jalsa - 2026-09-24 - Fix 3 review follow-ups

**The full record lives in `jalsa/TEST_SUMMARY.md`.** Review of fix 3 found a late poll could undo an
echoed write on screen (the double-send the refresh gate exists to stop) and a hung screen build
could turn a committed write into a 504. Both fixed.

FAIL-FIRST: jalsa/tests/unit/refresh-gate.unit.spec.ts - against the pre-fix tree: "does not provide an export named 'superseded'" (the old gate never knew about writes).
FAIL-FIRST: jalsa/tests/unit/action-echo.unit.spec.ts (deadline rung) - against the pre-fix withState the hung build's state arrived after 6 s ("Received + 1").

Gate run (jalsa): unit 963 passed, typecheck and lint clean. G8 functional NOT run here.

---

## Application run - jalsa - 2026-09-24 - Fix 2 review follow-ups

**The full record lives in `jalsa/TEST_SUMMARY.md`.** Review of fix 2 found: every live poll downloaded
the last closed bill in full and could fail on it; a moved phone could be left without a session
on a failed bill read; a cold instance sent duplicate restaurant lookups. All three fixed.

FAIL-FIRST: jalsa/tests/unit/guest-rounds.unit.spec.ts (appended rungs) - against the fix-2 tree: heavy closed-bill read "Expected false Received true"; live screen threw "closed-bill read failed"; moved phone insert "Expected true Received false". 3 of 13 failed.

Gate run (jalsa): unit 959 passed, typecheck and lint clean; local PostgREST payloads identical.
G8 functional was NOT run here (no database reachable from the container).

---

## Application run - jalsa - 2026-09-24 - Latency fix 3 of 5: actions answer with the screen

**The full record lives in `jalsa/TEST_SUMMARY.md`.** A captain's or owner's tap used to answer
`{done:true}` and make the phone send a second request for the whole screen. The answer now
carries the screen (`action-echo.ts`), and the sign-in check reads the staff row and grants together.

FAIL-FIRST: jalsa/tests/unit/action-echo.unit.spec.ts - against the pre-fix tree: staff action returned [done] with no state; owner action had no state; currentStaff took 2 rounds; 3 of 6 failed.

Gate run (jalsa): unit 952 passed, typecheck and lint clean; local PostgREST: staff tap 2 requests
-> 1, staff poll 3 -> 2 rounds, owner poll 5 -> 4; echoed screens identical to the old re-read.
G8 functional was NOT run here (no database reachable from the container).

---

## Application run - jalsa - 2026-09-24 - Latency fix 2 of 5: guest screen in 2 rounds, not 8

**The full record lives in `jalsa/TEST_SUMMARY.md`** and the request file. The guest page and its
6 s poll waited for 8 database round trips in sequence; independent reads now share a round, the
bill is fetched with its membership row, and the bill pointer is written only when wrong.

FAIL-FIRST: jalsa/tests/unit/guest-rounds.unit.spec.ts - against the pre-fix tree: live poll "Expected: <= 2 Received: 8", first scan "Received: 7", cart echo "Received: 4", bill pointer rewritten every poll; 4 of 6 failed.

Gate run (jalsa): unit 946 passed, typecheck and lint clean; local PostgREST check: live poll
8 → 2 rounds (867 → 233 ms at 100 ms per call), payloads identical before/after. G8 functional
was NOT run here (no database reachable from the container).

---

## Application run - jalsa - 2026-09-24 - Latency fix 1 of 5: functions next to the database

**The full record lives in `jalsa/TEST_SUMMARY.md`** and `jalsa/requests/2026-09-24-app-feels-slow-measure-first.md`.
The functions ran in Vercel's default iad1 (Washington DC); Supabase is Sydney. Measured ≈250–375 ms
per database call, against ~1 ms of Postgres time. `jalsa/vercel.json` now pins `syd1`.

FAIL-FIRST: jalsa/tests/unit/function-region.unit.spec.ts - "ENOENT: no such file or directory, open '.../jalsa/vercel.json'" against the pre-fix tree.

Gate run (jalsa): unit 940 passed, typecheck and lint clean. G8 functional was NOT run on this
runner (no database reachable from the container). The effect on real latency is measured after
deploy from the Supabase edge logs, not here.

---

## Application run - jalsa - 2026-09-23 - Bug: the Windows installer would not parse (bridge 2.0.1)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** First real Windows run: install.ps1 failed
at 125:97 (a `→`, read as the quote `’` by Windows PowerShell 5.1 in the ANSI code page, no BOM).
Reproduced with PowerShell 7; sources made ASCII-only; the packager now validates every script
(tokenizer, Windows-1252 view, real parser when present) and ships .ps1 with a BOM, .cmd without.

FAIL-FIRST: jalsa/tests/unit/bridge-package.unit.spec.ts (appended rungs) - the arrow put back: 1 failed; BOM dropped: 1 failed; typographic quotes ignored by the tokenizer: 2 failed; validation skipped in the packager: 1 failed.

Gate run (jalsa): unit 938 passed, typecheck and lint clean, bridge:package clean with the real
PowerShell parser; G8 functional BLOCKED on this runner (no database), as before. The corrected
package has NOT been run on Windows yet.

---

## Application run - jalsa - 2026-09-23 - Printers: connect the printing computer

**The full record lives in `jalsa/TEST_SUMMARY.md`** (the mutation table, the fifteen cases of the
brief and where each executes, what was run, what was not, and the database evidence). This block
exists because guard G3 reads only the root file.

Software-tested; Windows runtime pending (KL-7); physical printer pending (KL-6). 17 defects
injected into the finished tree, all 17 observed failing on the rung written for each:

FAIL-FIRST: jalsa/tests/unit/bridge-pairing.unit.spec.ts - redeem without `used_at IS NULL`: 1 failed (SINGLE-USE); the pair route reading a restaurant from the request: 1 failed (RESTAURANT-SCOPED); the code sent untidied: 1 failed (PAIRING SUCCESS).
FAIL-FIRST: jalsa/tests/unit/bridge-paired-config.unit.spec.ts - config written in place with no rename: 1 failed (a write that fails midway leaves the previous config intact).
FAIL-FIRST: jalsa/tests/unit/bridge-discovery.unit.spec.ts - an unreadable printer list returned as an empty success: 1 failed (a list this bridge cannot read is a FAILURE).
FAIL-FIRST: jalsa/tests/unit/bridge-service.unit.spec.ts - duplicate machine id taking the LAST queue: 1 failed; a 401 treated as an outage: 1 failed (REVOKED); the outage rethrown: 1 failed (RESTART / RECONNECT); the queue name dropped from the script environment: 1 failed.
FAIL-FIRST: jalsa/tests/unit/print-computer.unit.spec.ts - a printer Windows no longer lists reading as Ready: 1 failed (READINESS); a raw last_error shown to the owner: 1 failed (ERROR MAPPING).
FAIL-FIRST: jalsa/tests/unit/printers-screen.unit.spec.ts - the screen given a queue-name input: 1 failed (THE OWNER NEVER TYPES); the mapping save accepting any queue string: 1 failed (PRINTER MAPPING).
FAIL-FIRST: jalsa/tests/unit/bridge-package.unit.spec.ts - the task registered as the installing user: 1 failed; the README dropped from the package: 1 failed; a bridge token committed in a tracked file: 1 failed (NO SECRETS COMMITTED).
FAIL-FIRST: jalsa/tests/unit/bridge-contract.unit.spec.ts (superseded, four verbs) - a paired claim no longer limited to its mapping: 1 failed | 24 passed.

Gate run (jalsa): G8 functional FAIL/BLOCKED on this runner - no database, as every prior run
here; every other step PASS. unit 932, render + degraded 266, framework audits 11/11, guards 15/15.

---

## Application run - jalsa - 2026-09-22 - MERGE: main into the printing branch

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

`main` had moved on by four commits, one of which (`c35f64f`) adds a Test Print feature - the same
thing Gate 6 built, independently. "Keep both" was achievable for ONE of three conflicts (an import
line, a true union) and impossible for the other two: two `export async function testPrint` do not
compile, and two buttons with the same `data-testid` are one broken control. A fourth collision
merged CLEANLY and was the more dangerous one - `src/lib/test-print.ts`, a second test-ticket
builder, conflicting with nothing.

THIS BRANCH'S `testPrint` HAD TO WIN, AND NOT AS A PREFERENCE: main's writes no `station`, and
`bridge-payload` matches a test job to its machine BY the station. A naive "take main's" merge
would have shipped, green, a Test Print button that queues jobs the bridge then fails to render.

MAIN'S SIDE CONTRIBUTED MOST OF THE REST: `testPrintBlocker()` (one definition of "is this machine
testable", shared by button and server - its own comment gives the reason and it is right), the
non-throwing `{queued, printerName, reason}` shape, the per-printer `testing` flag, and
`action: 'Printer'` on the audit rather than Gate 6's `'Reprint'` - a diagnostic filed among the
night's reprints reads as trade that never happened.

REMOVED: `buildTestTicket()` and its eight cases. Nothing called it but its own spec; a test ticket
is composed by `buildTicket` through `test-ticket.ts`, on the template a kitchen ticket uses.

TWO USER-VISIBLE SENTENCES REWRITTEN because they stopped being true - they said no print service
was connected and no paper would come out, which was accurate on main and false the moment Gates
2-6 landed an encoder, three transports and a bridge. Neither now says "printed".

FAIL-FIRST for the merge: 3 defects injected, all 3 observed failing - the shared blocker no longer
refusing, a test print filed as trade (main's own rung), and the blocker not refusing a switched-off
machine (both branches' rungs).

Merged tree: 998 passing, 0 failing, 10/10 audits, typecheck and lint pass, bridge build clean.
GATE 7 IS UNAFFECTED AND STILL BLOCKED - nothing here is evidence that a printer printed.

---

## Application run - jalsa - 2026-09-22 - Phase 2 Gate 7: BLOCKED (hardware-pending)

**The full record lives in `jalsa/TEST_SUMMARY.md`.**

Gate 7 is BLOCKED. No physical printer has printed a Jalsa ticket, and nothing claims otherwise.
Binding rule 4: PASS, FAIL, BLOCKED, and no fourth value for "the software all works so it will
probably be fine".

Proven by Gates 1-6: the claim, the composition, the ESC/POS bytes (golden, to the byte), both
development transports, the Windows spooler transport behind an injected command, every failure
branch, the report, the lifecycle against a real Postgres. NOT proven: that paper came out - the
Windows transport reports that the SPOOLER ACCEPTED the bytes, and Windows queues happily for a
printer that is switched off. Also unverified: whether the RP3160 honours the `ESC t 0` codepage
the encoder DECLARES, and whether bold, double-size, feed, cut and 80 mm width render as intended.

`jalsa/docs/GATE-7-HARDWARE-ACCEPTANCE.md` carries the 32-row procedure, written now so whoever has
the machine runs a checklist rather than inventing one. Recorded as KL-6. DC-012 stays AUTHORISED
and does not become VERIFIED - paper verifies it, nothing else does.

---

## Application run - jalsa - 2026-09-22 - Phase 2 Gate 6 (configuration, test print, bridge credentials)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

A TEST PRINT IS AN ORDINARY PRINT JOB. `testPrint()` inserts a row into `print_job` and stops;
everything after it is the path a kitchen ticket takes, unchanged. A button that opened the printer
directly would prove the one part of the path that never fails. A rung pins that no second print
path exists: `encodeTicket` has exactly one caller in the system, and no application module holds a
transport.

THE BRIDGE CREDENTIAL: 32 bytes of CSPRNG, only the SHA-256 stored, returned exactly once, never
logged or audited, and not readable back - `listBridgeTokens` does not even expose the hash.
Revoking is a timestamp, never a delete. The console has no field, state or request that carries a
token back in, and a rung walks every `send()` payload to prove it.

DATABASE EVIDENCE (TEST project; rows deleted afterwards): a Test job inserts with kot_id and
bill_id NULL; the bridge's own list predicate finds it, by the same query a KOT is found by;
`bridge_token` stores a 64-char hex hash and has no token/secret/raw_token column.

FAIL-FIRST: 11 defects injected. NINE fired first time. TWO did not, and both were rungs of mine
that checked for a STRING rather than a behaviour: the switched-off guard (the words survive
`if (false)`, so the GUARD EXPRESSION is pinned instead) and the token-in-audit rung (looked for
`token)` while the injection wrote `${token}`; then went red on the clean tree twice more, because
"token" is also an English word in the detail and because the slice swept in the legitimate
`return { …, token }`). It now reads the audit call only and checks interpolations separately.
Third appearance of this class after Gate 1's ternary and Gate 4's side rule.

A GATE 4 RUNG NARROWED: `bridge-contract` asserted across the whole FILE that the payload composes
from the origin. Gate 6 added a second `composeTicket` call site (the test print, which has no
origin) and the file-scoped regex went red on correct code. Narrowed to `ticketPayloadFor`, then
re-injected with the original defect to confirm it still fires.

Finished tree: 715 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint pass.

---

## Application run - jalsa - 2026-09-22 - Phase 2 Gate 5 (the Windows print bridge)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

The bridge becomes a program a restaurant can run: `WindowsSpoolerTransport`, a startup that
refuses a broken configuration, one-line-JSON logs, signal handling and graceful shutdown.

WHAT A SUCCESS MEANS, STATED FIRST: the spooler ACCEPTED the bytes. It does not mean paper came
out - Windows queues happily for a printer that is switched off - and no spooler-based transport
anywhere can promise more. The success sentence says `accepted by queue`, never `printed`, and a
rung asserts it keeps saying so. Hardware is Gate 7 and nothing green here moves it.

`copy /b` rather than a native `winspool.drv` binding: no compiler on a restaurant's PC, no
rebuild per Node upgrade, no unreadable binary. `/b` is load-bearing - without it `copy` runs in
text mode, stops at the first 0x1A and translates line endings. The command is INJECTED so that
every failure path (non-zero exit, timeout, missing queue) is executable off Windows; wired
directly to `spawn` they would be testable nowhere.

A REGRESSION THIS GATE CAUSED AND THE HARNESS CAUGHT: making `JALSA_BRIDGE_SPOOL_DIR` required
broke two fixtures in `bridge-loop.unit.spec.ts` and took 20 Gate 4 rungs red. Surfaced by the
fail-first harness reporting 21 failures for a defect injected into a file `bridge-loop` does not
import. Fixed in the FIXTURES, not by relaxing the requirement.

FAIL-FIRST: 12 defects injected into the finished tree, all 12 observed failing - `copy` losing
`/b` (1 failed, 79 passed), a non-zero exit reported as success, a hung spooler unnoticed, the
queue-name whitelist removed (7 failed; the empty name is still caught by the length test, which
was not the injected half), the stream staged through a text path, success claiming the ticket
printed (2), the Windows transport allowed on any platform, the token logged (2), startup
reporting only the first problem, a second signal being a second shutdown, the staged file left
behind, and a throwing command escaping the transport.

Added: `bridge/src/transport/windows.ts`, `bridge/src/main.ts`, `bridge/README.md` (the Windows
runbook), `bridge-windows.unit.spec.ts` (26 cases), `bridge-startup.unit.spec.ts` (14 cases).
FileTransport and NullTransport are untouched and still shipped. `bridge:build` now produces one
file whose only imports are `node:fs/promises`, `node:path` and `node:child_process`.

Finished tree: 695 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint pass.

---

## Application run - jalsa - 2026-09-22 - Gate 4 remediation (R4-1 food side, R4-2 station)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

Two correctness defects the Gate 4 investigation found, both crossing Phase 1 contracts, both
approved as controlled amendments before any file was touched.

R4-1: `splitRound` keys buckets on `printer | station | side` and `queuePrint` persisted only the
first two, so a split round wrote two rows identical in every stored field. The severe consequence
was NOT the split: `printElsewhere` writes the destination machine's station, so a redirect to a
machine the round also touches composed the WRONG HALF and printed it - an ordinary-looking ticket
for food that had already printed elsewhere, while the intended round was never delivered. Fixed
with `RoundTicket.side`, migration `20260922090000` (`food_side`, a check constraint and a separate
immutability trigger), `queuePrint` persisting it, `printElsewhere` copying the ORIGIN's, and a new
pure `redirect-lineage.ts` that walks `redirected_from_job_id` to its root capped at 8. The legacy
refusal is KEPT for pre-migration rows, which the `'all'` default cannot rescue - recorded as KL-5.

R4-2: routing carried `station` the whole way and `TicketData`/`buildKot` dropped it at the last
step, so a fallback ticket was byte-identical to a main-kitchen ticket. Fixed as data-contract
propagation; it prints by default, recorded as DC-012.

BYTE EVIDENCE: goldens captured from the PRE-remediation tree at both widths before any file
changed. R4-1 byte identity - 58mm IDENTICAL (572 bytes), 80mm IDENTICAL (804 bytes). R4-2 change -
58mm 572 to 611, 80mm 804 to 859, one bold STATION line each, with a rung asserting nothing else
moved.

DATABASE EVIDENCE (TEST project, each assertion its own statement; rows deleted afterwards):
default 'all'; an invalid insert violates `print_job_food_side_check`; a valid-but-different update
raises "print_job.food_side is immutable"; retryPrintJob's exact patch leaves it 'non_veg'; a
redirect row carries the origin's 'non_veg'.

FAIL-FIRST: 13 defects injected into the finished tree, all 13 observed failing - splitRound
hard-coding the un-split side (5 failed, 181 passed), queuePrint hard-coding food_side (2),
printElsewhere taking the half from the destination (1), retryPrintJob patching food_side (2),
ticket-compose matching on machine+station only (4), the legacy guard removed (1), the redirect cap
stopping halfway (3), the walk never following the lineage (8), buildKot losing the station case
(7), the station shipping switched off (7), composeTicket dropping the job station (7), the ticket
field order changing (4, both goldens both widths), and bridge-payload composing from the redirect
itself (1).

A RUNG THAT WAS WRONG, RECORDED: the "only difference is the station line" rung first diffed
DECODED bytes and reported two added lines - keeping printable bytes leaks the `E` out of
`ESC E 01`, the bold-on the station line introduced. Decoding properly would mean an ESC/POS parser
inside a test. It diffs the composer's `TicketLine[]` instead; the bytes are pinned exactly by four
rungs above it.

Two Gate 4 specs superseded under the contract-change exception with dated notes; every other Gate
4 scenario re-run UNCHANGED and passing.

Finished tree: 655 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint pass, bridge
build clean.

---

## Application run - jalsa - 2026-09-21 - Phase 2 Gate 4 (the end-to-end software bridge)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

The whole path proved without a printer: queued -> claim -> TicketLine[] -> ESC/POS ->
FileTransport -> report -> printed, and the failure path beside it ending at `failed` with the
`printer_id` untouched and no second job. Three specs added (`bridge-loop` 25 cases,
`ticket-compose` 16 cases, `bridge-import-hygiene` superseded under the contract-change
exception). The unit tier goes 573 -> 615.

BLOCKER FOUND AND REPORTED RATHER THAN WORKED AROUND: `splitRound` buckets a round by
`printerId | station | side`, but the `print_job` row stores only the first two. With the
food-type split ON, one round produces two jobs that are identical as rows, and nothing can say
which half belongs to which ticket. `composeTicket` REFUSES that case instead of guessing, because
guessing prints the whole round twice at one machine. The fix is one additive column written at
queue time, which means changing `queuePrint` - a Phase 1 contract this gate may not touch.

DATABASE EVIDENCE (TEST project, each transition its own statement; rows deleted afterwards):
claim A = 1 row / claim B = 0 rows; loser report = 0; holder report = 1; reclaim after printed = 0;
second report = 0; reassigning printer_id raised "print_job.printer_id is immutable"; a job left
`processing` was offered 0 times, claimed 0 times and stayed `processing`.

FAIL-FIRST: 16 defects injected into the finished tree, each observed failing - the losing bridge
carrying on past the claim (1 failed, 80 passed), the local machine filter removed, an
unrenderable ticket encoded anyway, a transport failure not reported (2 failed), the backoff never
growing, the loop learning the word "queued", a machine it cannot serve not refused, the
veg/non-veg ambiguity guard removed (2 failed), the routing-changed guard removed (2 failed), a
job taking the whole round (2 failed), the template deciding the paper, a Supabase credential no
longer stopping the bridge, a bridge serving nothing allowed to start, a nonsense poll interval
becoming a tight loop, and the bridge reaching a fourth application file.

THE RUNG THAT COULD NOT SEE ITS OWN DEFECT: injecting an inverted food-type side rule left the
equivalence rung GREEN - it compared machines and bucket counts and stripped the side off the key
before comparing, so the one thing it was named after was the one thing it could not see. Same
class as the Gate 1 "must not write printed" rung that passed over the exact ternary that wrote
it. Replaced with a rung asserting the rule's meaning, which fires. A first replacement also
compared `splitRound`'s aggregate; that half was wrong and went red on the clean tree, because the
ambiguous case is two buckets sharing one machine and the aggregate cannot tell them apart - so it
was removed rather than weakened.

SECOND FINDING: the station never reaches the paper. `print-routing.ts` carries `station` so a
fallback ticket can be stamped TANDOOR, and `TicketData`/`buildKot` have no field for it. Recorded
as a rung that goes red the day one is added.

Finished tree: 615 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint pass,
`npm run bridge:build` clean with only `node:fs/promises` and `node:path` imported.

---

## Application run - jalsa - 2026-09-21 - Phase 2 Gate 3 (PrintTransport abstraction)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

Two specs added: `jalsa/tests/unit/bridge-transport.unit.spec.ts` (26 cases) and
`jalsa/tests/unit/bridge-import-hygiene.unit.spec.ts` (14 cases). The unit tier goes 533 -> 573.

FAIL-FIRST: jalsa/tests/unit/bridge-transport.unit.spec.ts - the payload written as text
(`Buffer.from(bytes).toString('latin1')` with a `utf8` encoding argument, the single most likely
accident in this file): 2 failed, 38 passed - "what lands on disk is byte-for-byte what was handed
over, for all 256 byte values" and "bytesSent is measured from the file, not echoed from the
input". Note which rung did NOT fail: the encoded-ticket round-trip, because that ticket is pure
ASCII and survives the mangle intact. That is exactly why the 256-value case exists.

FAIL-FIRST: jalsa/tests/unit/bridge-transport.unit.spec.ts - a short write (`bytes.slice(0, 10)`):
4 failed, 36 passed - the two byte-identity rungs, the measured-size rung, and the `.txt` rung.
A transport that reported success on a truncated stream would print half a ticket and record it
as printed.

FAIL-FIRST: jalsa/tests/unit/bridge-transport.unit.spec.ts - the destination containment guard
disabled: 7 failed, 33 passed - the escape case and six of the seven malformed-destination cases.
The `..` case stayed GREEN, and honestly so: the second, belt-and-braces `startsWith(root + sep)`
check still refused the write. The layer that was removed is the one that names the fault.

FAIL-FIRST: jalsa/tests/unit/bridge-transport.unit.spec.ts - the job-id guard disabled: 1 failed,
39 passed - "a job id that is not a safe filename is refused rather than sanitised". Sanitising
would collapse two jobs onto one filename and the second would overwrite the first silently.

FAIL-FIRST: jalsa/tests/unit/bridge-transport.unit.spec.ts - the `.txt` rendering written
unconditionally: 1 failed, 39 passed. FAIL-FIRST: the hex rendering made to DROP control bytes
rather than show them: 1 failed, 39 passed - "the rendering shows control bytes as hex and never
pretends to parse them".

FAIL-FIRST: jalsa/tests/unit/bridge-transport.unit.spec.ts - a caught write failure returned as
`ok: true`: 1 failed, 39 passed - "an unwritable directory is a returned failure, not a thrown
exception". This is Phase 1's exact defect re-injected one layer down.

FAIL-FIRST: jalsa/tests/unit/bridge-transport.unit.spec.ts - NullTransport made to report success
because nothing went wrong: 4 failed, 36 passed, including "NullTransport never reports a success,
over many attempts" and the result-shape rung. FAIL-FIRST: its failure marked `retryable: true`:
1 failed, 39 passed - a bridge loop would spin on a configuration fault and call it a flaky
printer.

FAIL-FIRST: jalsa/tests/unit/bridge-import-hygiene.unit.spec.ts - `import 'react'` added to a
transport: 2 failed, 38 passed - the node-builtins allow-list and the named `react` rung.

FAIL-FIRST: jalsa/tests/unit/bridge-import-hygiene.unit.spec.ts - a TYPE-ONLY
`import type { TicketLine } from '@/lib/print-template'` added: 2 failed, 12 passed - the
allow-list and "the app alias is unreachable from the bridge". A type-only import is erased at
build time and still couples the bridge to the application's module graph; it is how the first
honest-looking `@/lib/db` reference gets in.

FAIL-FIRST: jalsa/tests/unit/bridge-import-hygiene.unit.spec.ts - a browser-only global
(`typeof document`) added to a transport: 1 failed, 39 passed. FAIL-FIRST: the walk pointed at a
directory holding no `.ts` sources: 2 failed, 38 passed - the parse guard and "Node builtins ARE
allowed, and the bridge does use them". Binding rule 5: a scan matching zero files must not look
like a clean codebase.

FINDING, not a rung: the first attempt at the `@/lib/db` defect imported `@/lib/db/bridge-mutations`
at RUNTIME. It did not fail a test - it killed the whole spec file at load with "This module cannot
be imported from a Client Component module", because that module pulls in `server-only`. Worth
recording: an application data-layer import into the bridge is not a subtle coupling, it is an
immediate hard failure. The rung was re-run with the type-only form, which is the one that would
actually get committed.

Finished tree: 573 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint all pass.
`npm run bridge:build` bundles both transports for node20; the bundle's only imports are
`node:fs/promises` and `node:path`.

---
_`## Application run - jalsa - 2026-09-21 - Phase 2 Gate 2 (ESC/POS encoder)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

One spec added: `jalsa/tests/unit/escpos.unit.spec.ts` - 26 cases, golden bytes throughout. The
encoder is pure, so every assertion is an exact byte string; nothing downstream can check this,
because a spooler accepts whatever it is handed and a printer that receives `1B 45 00` where
`1B 45 01` was meant prints a line that is merely not bold - legible, plausible and wrong.

FAIL-FIRST: jalsa/tests/unit/escpos.unit.spec.ts - unmapped character made to fall through as
`0x3F` instead of throwing: 4 failed, 22 passed - "AN UNMAPPED CHARACTER FAILS - it is never
silently replaced", "THE ERROR NAMES THE CODEPOINT, THE LINE AND THE COLUMN", "THE RUPEE SIGN IS
DELIBERATELY UNMAPPED", and the code-point column case. A '?' on a bill is a character nobody can
trace back to its cause.

FAIL-FIRST: jalsa/tests/unit/escpos.unit.spec.ts - `encodeTicket` made to slice each line to the
configured column count: 1 failed, 25 passed - "THE ENCODER NEVER TRUNCATES AND NEVER WRAPS".
Deciding a line is too long is the template's job; an encoder that trimmed would turn a caught
layout fault into a quietly clipped figure on a bill.

FAIL-FIRST: jalsa/tests/unit/escpos.unit.spec.ts - the end-of-stream emphasis reset removed:
3 failed, 23 passed - including "THE STREAM NEVER ENDS MID-EMPHASIS - the next job starts clean".
A job that ends bold makes the NEXT job wrong, and that one prints in a different room from the
person who could connect the two.

FAIL-FIRST: jalsa/tests/unit/escpos.unit.spec.ts - the `line`/`column` clause removed from the
`EncodeError` message: 1 failed, 25 passed - "THE ERROR NAMES THE CODEPOINT, THE LINE AND THE
COLUMN". "Cannot encode U+20B9" sends somebody reading the whole ticket.

FAIL-FIRST: jalsa/tests/unit/escpos.unit.spec.ts - `GS !` changed from `0x11` to `0x01`, double
height without double width: 3 failed, 23 passed - "BIG IS GS ! 11", the whole-ticket golden, and
the big-to-bold transition. The defect prints a heading that is subtly the wrong shape, which is
exactly the class golden bytes exist to catch.

NOTE ON THE CODEPAGE: `ESC t 0` (CP437) is DECLARED, not verified. No device has confirmed which
table it holds or that it honours the selection. The encoder therefore emits no high bytes on the
strength of it - ASCII passes through and anything else must be named in the charset map or the
job fails. A verified CP437 upper half is Gate 7 work, after hardware says so.

Finished tree: 533 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint all pass.

---

## Application run - jalsa - 2026-09-21 - Phase 2 Gate 1 (print bridge contract)

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file.

One spec added: `jalsa/tests/unit/bridge-contract.unit.spec.ts`. Its guarantees are properties of
writes and type shapes, so each was checked by injecting its own defect into the finished tree.

The claim's ATOMICITY is not a source property and is not asserted by that file. It was proved
against the TEST Supabase project through MCP: one queued job, two identical conditional updates,
`A updated 1 row(s), B updated 0 row(s)` - exactly one winner, assignment intact through the
claim, and `printed` reachable only from `processing`.

FAIL-FIRST: jalsa/tests/unit/bridge-contract.unit.spec.ts - `reportPrintJob`'s patch given a
`printer_id` key: 1 failed, 18 passed - "THE REPORT CANNOT NAME A PRINTER - rerouting is not
expressible". That is the boundary between Jalsa and the bridge, asserted as a closed key set.

FAIL-FIRST: jalsa/tests/unit/bridge-contract.unit.spec.ts - `sweepStaleClaims` changed to write
`status: 'queued'` instead of `'failed'`: 1 failed, 18 passed - "A STALE CLAIM EXPIRES TO failed
AND NEVER TO queued". Re-queueing asserts no paper came out, and a wrong assertion prints the
round twice.

FAIL-FIRST: jalsa/tests/unit/bridge-contract.unit.spec.ts - `claimPrintJob` with its
`.eq('status', 'queued')` predicate removed: 1 failed, 18 passed - "THE CLAIM IS ONE CONDITIONAL
UPDATE - the property atomicity rests on".

FAIL-FIRST: jalsa/tests/unit/bridge-contract.unit.spec.ts - `authenticateBridge` changed to ignore
a lookup error (`if (!data)` instead of `if (error || !data)`): 1 failed, 18 passed - "AUTH FAILS
CLOSED - an unreachable lookup is \"no\", never \"yes\"". Failing open there turns a database
outage into an authorisation bypass.

Two rungs in this file first went red on the code's own COMMENTS - `bridge-auth.ts` carries a
heading "WHY NOT `SUPABASE_SECRET_KEY`" and the route mentions the sweeper while explaining late
reports. Both now strip comments before asserting absence: a rung that punishes a file for
explaining itself teaches people to stop explaining.

Finished tree: 507 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint all pass.

---

## Gate run` blocks are written by `scripts/gate-runner.mjs`; guard G2 greps for them._

---

FAIL-FIRST: jalsa/tests/unit/qr-stand.unit.spec.ts - run against the tree as it stood before
this change (the three modified sources restored from the index and the three new sources moved
aside, nothing else touched): the file could not load at all - `Cannot find module
'src/lib/qr-svg'` - because the generator it exercises did not exist. That is the honest
result for a spec whose first import is the thing being built, and Playwright reports it as the
whole file failing. Restored from saved copies, every file verified byte-identical by `cmp`:
**12 passed**, including the real generator producing a real SVG.
FAIL-FIRST: jalsa/tests/render/table-stand.render.spec.ts - same pre-change tree, run alone:
**1 failed, 18 passed**. The one that failed is the pin - `ENOENT` on TableStandSheet.tsx,
which did not exist - and it is the ONLY case that can fail there: the eighteen width cases
build their own DOM from the pinned strings and measure that, so they are green on either tree.
The pin is what binds the measurement to the component, and it is the one that fired. Restored:
**19 passed**.
Full suite: **1101 passed** (unit + render), 0 failed - main's 1070 plus exactly these 31.
Chromium only; the WebKit-backed tablet and mobile-ios projects cannot run in this container.

WHAT THIS IS: the three QR items from the 23-Sep request. (6) The table and entrance codes now
carry the Jalsa badge in their centre. (7) A Google review code for the back of the stand. (8)
The scan instructions, in the owner's own words, printed on the front. Plus the thing that makes
7 and 8 a single object: a printable two-faced stand, opened from Tables & QR beside the existing
QR button, previewed side by side and printed as two pages to fold.

WHY THE CODE BECAME A VECTOR, AND WHAT DID NOT CHANGE: the badge needs compositing, and a PNG is
pixels with no compositor installed. The QR library emits SVG as a path, and a second shape can
be written into a path with string arithmetic. What the table code ENCODES is untouched -
`indoor-queue.unit.spec.ts` pins that target expression byte for byte and still passes. The
badge is 22% of the width, about 5% of the area, inside level H's 30% recovery margin - the
level the code already used because it lives under a water jug.

WHY THE MARK IS DRAWN AND NOT LOADED: an SVG served as an image may not reference another file,
and a runtime read of `public/brand/mark-light.svg` from a serverless function is a file the
bundle may not carry. The glyph's path data lives in `lib/qr-svg.ts`, byte for byte the shape in
the asset, and EVERY colour comes from the token map - the hardcoded-colour audit scans that file
and ratchets on a literal. A case asserts the source carries none and that the output carries no
external reference.

WHY THE REVIEW CODE IS ITS OWN ROUTE AND TAKES NO INPUT: a `?url=` would let any signed-in staff
member print a code pointing anywhere and hand it to a guest as the restaurant's. The link is
read from `settings.engagement.reviewUrl` - the SAME setting the guest's phone offers after the
meal, already set in production - so the card and the phone can never disagree. No link set is a
404 that names the setting to fill; a link that is not `https://` is a 422. Both are pinned.

ONE FINDING THE RENDER PROBE MADE BEFORE IT SHIPPED: an address has no spaces to wrap at, and at
320px it set the face's floor width and pushed it out of the dialog. `break-all` on that element
was added before the first green run, and the pin now asserts it - the measurement exists for
exactly this class of defect.

NO DATABASE CHANGE: no migration, no new column, no new setting. The review link was already a
setting; the stand only reads it.

NOT BUILT: submenu category, from the same request, which needs a second level on a flat
`menu_category` table plus menu-editing changes and is reported rather than half-built.

Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so the stand was not opened against a live table
row and no code was scanned by a phone. The generator is exercised for real in the unit spec; the
routes and the sheet are pinned at the source level; the layout is measured at nine widths.

---

FAIL-FIRST: jalsa/tests/unit/report-gst-split.unit.spec.ts - run against the five source files
as they stood before this change, restored from the index with nothing else touched:
**11 failed, 0 passed**. Every case failed, which is the honest result for a split, a category
breakdown and a payment panel that did not exist: `summarise` returned no `gstSplit` and no
`byPaymentMode`, a line carried no category, and the screen had neither panel. Restored from
saved copies and re-run: **11 passed**.
Full suite: **1070 passed** (unit + render), 0 failed - main's 1059 plus exactly these 11.
Chromium only; the WebKit-backed tablet and mobile-ios projects cannot run in this container.

WHAT MARKS A BILL AS GST, STATED BECAUSE IT IS A JUDGEMENT AND NOT A LOOKUP: nothing in the
database says "this bill was billed under GST". What it records is the tax actually charged, so
a bill that carried tax is counted as a GST bill and one that carried none is not. That is the
honest reading of what was stored. A flag invented now could not be backfilled onto bills already
closed and would disagree with their printed copies, and adding a column would have meant a
migration deployed ahead of code - the exact ordering that took the application down on
22-Sep-2026. The screen states the rule out loud, because a reconciliation done against a number
whose rule is unstated is one nobody can check. If GST status ever needs to differ from "tax was
charged" - a zero-rated item under GST, say - that is a column plus a control at closure, applied
to production BEFORE the code that reads it ships.

GROSS, NET, AND THE TAX BETWEEN THEM: gross is `restaurantIncome`, what the customer paid less
any tip, which was never the restaurant's. Net is the base before GST, DERIVED as gross minus
tax rather than carried as a third number that could be passed in disagreeing with the other two.
A case asserts `gross - net === tax` for exactly that reason, and another asserts a tip never
reaches either side.

SALES BY CATEGORY: built in the SAME walk over the lines that the dish list already made - a case
counts the loops and fails at two, because two walks over one set of lines is how a category
total ends up disagreeing with the dishes listed inside it. The category is the one `placeRound`
snapshots into `kot_item.menu_category_name`, so a category renamed or deleted next month cannot
rewrite what last month sold. Rounds placed before that column existed are shown as Uncategorised
rather than dropped: a sale that happened is not a sale that can be hidden. The column is in
production already - it arrived with the print-bridge migration applied on 22-Sep - so reading it
needs no migration of its own, which was checked before the select was widened.

PAYMENT DISTRIBUTION: cash, card, UPI, ordered by amount, each with its share and bill count. A
bill closed before the mode was captured gets its own Unrecorded row rather than being folded
into Cash, because overstating the one figure a cash reconciliation is done against is worse than
an honest gap. The share is guarded against an empty range so the panel cannot print NaN%.

NO DATABASE CHANGE: no migration, no new column, no new permission. The one query change widens
an existing select by a column production already has.

NOT BUILT, AND NOT STARTED: submenu category. `menu_category` is a flat table with no second
level, so a breakdown below category needs a schema change plus menu-editing changes, and it is
reported rather than half-built. The Jalsa QR with the logo, the Google review QR and the menu
card scan instructions are separate items from the same request and are not in this change.

Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so the panels were not rendered against live
bills. The arithmetic is exercised against the real `summarise` with constructed bills; the
screen is pinned at the source level only.

---

FAIL-FIRST: jalsa/tests/unit/owner-new-round.unit.spec.ts - run against the owner route and the
dashboard as they stood before this change, restored from the index with nothing else touched:
**9 failed, 0 passed**. Every case failed, which is the honest result for a verb and a control
that did not exist: the route had no `add-round`, and the floor tile was `disabled={!t.billId}`,
so a free table was inert by construction. Restored from saved copies and re-run: **9 passed**.
Full suite: **1059 passed** (unit + render), 0 failed - main's 1050 plus exactly these 9.
Chromium only; the WebKit-backed tablet and mobile-ios projects cannot run in this container.

WHAT THIS IS: the owner half of the free-table ordering the captain's floor gained in 56075f3.
A free, active table on "Floor right now" opens a sheet with the menu; the round sent from it
opens the table's bill and goes to the kitchen, and the dashboard then opens that bill.

ONE OPERATION, NOT TWO: the route calls `ensureOpenBill` then `placeRound` - the same pair the
captain's route calls - with `source: 'owner'`, which the bill and every report already read to
say where an order came from. The verb has no `billId` mode: adding to a bill that exists is the
captain's screen, and a branch here for it would never be walked. A case pins the absence.

WHERE THE PERMISSION LIVES: `placeRound` already demands `orders.add_items` for every non-guest
source, so the route does NOT check again. The dashboard checks the grant only to decide whether
to OFFER the control (Standard 5.6, the argument `free-table` makes in the same file). Two cases
hold both halves of that: the control is offered on the grant, and the door does not re-check.

ONE REQUEST, SO NO EMPTY TAB: there is deliberately no "open the bill" step. A bill opened by its
own call is a tab on a table nobody is sitting at, waiting for somebody to notice and free it.
Nothing exists until food is ordered.

A LINT RULE CHANGED THE DESIGN, CORRECTLY: the sheet first cleared its cart in an effect, which
`react-hooks/set-state-in-effect` refused - a render that fixes a render. It is keyed by the
table instead, so choosing a different one remounts it and the cart starts empty. The case pins
the key rather than the effect.

NO DATABASE CHANGE: no migration, no new column, no new permission. One additive field on the
response (`billId`), because the call may have created that bill.

Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so no walk-in was seated from the owner console
and no bill was opened. Pinned at the source level only; nobody has opened the sheet.

---

FAIL-FIRST: jalsa/tests/unit/free-table-order.unit.spec.ts - run against the three source files
as they stood before this change, restored from the index with nothing else touched:
**8 failed, 0 passed**. Every case failed, which is the honest result for a control that did not
exist: the chip was a `<span>`, the shell had no second selection, the menu screen refused a
table without a bill, the request always carried a `billId`, the route never answered with one,
and the header promised "a new round on the same bill" for a table that had none. Restored from
saved copies and re-run: **8 passed**.
Full suite: **1050 passed** (unit + render), 0 failed - main's 1042 plus exactly these 8.
Chromium only; the WebKit-backed tablet and mobile-ios projects cannot run in this container.

WHAT THIS IS: the tables listed under "Free right now" on the captain's floor are now the way a
walk-in starts. Tapping one opens the menu for that table and the first round sent opens its
bill. WHAT IT IS NOT: a new rule about who may open a bill, and no new bill lifecycle.
`add-round` has opened a bill for a table that has none since it was written - `ensureOpenBill`,
reached whenever the request carries no `billId` - so the verb, the permission and the lifecycle
were already there and are unchanged. Only the way in was missing. The one server change is
additive: the response now also carries `billId`, because the call may have CREATED that bill and
the screen otherwise has to wait for the next poll to learn its id.

DESIGN NOTE, RECORDED BECAUSE THE ALTERNATIVE LOOKED CHEAPER: the table being seated is held in
its own `selectedTableId` rather than reusing `selectedBillId`. One slot meaning "either a bill
or a table" needs no signature change and is a trap afterwards - every screen receiving it has to
guess which kind it holds, and the guess is invisible in the type. Choosing a bill clears the
table and choosing a table clears the bill, so the two are never both live.

NO DATABASE CHANGE: no migration, no new column, no new verb, no permission change.

NOT DONE, AND NOT STARTED: the request also asked for this under the owner console. The owner
console has no "Free right now" list and no ordering surface at all - `api/owner/action` has no
`add-round` and `features/owner/` contains no menu screen. That is a new section plus a server
verb, not a wiring change, so it is reported rather than half-built.

Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so no walk-in was seated against a live table and
no bill was opened. The flow is pinned at the source level only; nobody has tapped the chip.

---

FAIL-FIRST: jalsa/tests/unit/report-timezone.unit.spec.ts - the original defect restored inside
the new helper (`startOfDay` back to ``new Date(`${day}T00:00:00`)`` and `dayIn` back to
`toISOString().slice(0, 10)`), nothing else touched: **7 failed, 2 passed**. The two that stayed
green are the ones that should: the zone constant, and the half-open window's arithmetic, which
is correct in any zone. The seven that failed are every case that depends on WHICH zone a
calendar day belongs to - the local-midnight boundary, the month-end range, the after-midnight
sitting, the day stamp, the server's idea of "today", and the two source pins. Reverted from a
saved copy and re-run: **9 passed**.
Full suite: **1042 passed** (unit + render), 0 failed - main's 1033 plus exactly these 9.
Chromium only; the WebKit-backed tablet and mobile-ios projects cannot run in this container.
THE DEFECT, AND WHY IT IS NOT THE ONE THAT WAS REPORTED: R-025 said "nothing is showing up" in
Reports and was never built - the intake of 17-Sep read the screenshot as a permanent loading
state and recorded, correctly, that it had not reproduced it. With database access this run, the
cause is provable and is a WRONG WINDOW rather than a hung request: `listClosedBillsBetween`
parsed `YYYY-MM-DD` with no offset, which JavaScript reads in the host's zone, and the host is
UTC. A Hosur day was covered from 05:30 to 05:30. Live bill B-1048 is stamped
`2026-09-21T18:46:01.597Z` - 00:16 on the 22nd in the restaurant - and was therefore missing from
the 22nd and counted on the 21st. Two more instances of the same mistake sat on the same path:
the range was validated against the server clock, so between midnight and 05:30 local the server
refused the shift in progress as "not happened yet", and each bill's day came from slicing the
stored UTC string. All three now read src/lib/restaurant-time.ts. Recorded as RC-014.
I did not observe the permanent loading state and do not claim to have fixed it. If it returns,
it is a separate fault and the evidence to collect is the Vercel runtime log line tagged
`guest.page` or `api`, which carries the real message, code and status.
NO DATABASE CHANGE: no migration, no new column, no query shape change - only the two timestamps
the window is built from. The zone is a code constant because `restaurant` has no timezone column
and inventing one would be a schema change smuggled in behind a bug fix; the helpers take the
zone as an argument so that becoming a per-restaurant setting later moves only the default.
SIBLINGS FOUND AND NOT CHANGED, DELIBERATELY: four `toISOString().slice(0, 10)` sites take the
UTC date where a local one is meant - the CSV export filename, StaffPaperwork's `today()`,
LedgersSection's default `spentOn`, and an Intl fallback in analytics/format.ts. None is on the
report path. They are named in RC-014 rather than swept into a bug fix for another screen.
Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so the corrected report was not opened against the
live rows; the bill that proves the defect was read through the Supabase management connector,
which is evidence of the DATA, not of the screen.

---

FAIL-FIRST: jalsa/tests/unit/bill-share.unit.spec.ts - four deliberate defects, one per run,
each reverted; recorded when the WhatsApp bill text was built (jalsa/TEST_SUMMARY.md, run of
17-Sep-2026). Carried forward rather than re-injected: the spec promoted here is that same file,
byte for byte, and the source it pins is the same source.
FAIL-FIRST: jalsa/tests/unit/bill-detail-wiring.unit.spec.ts - **8 failed, 1 passed** with the
bill-detail sheet's wiring removed, from the same run. Its ninth case, the print-block scoping,
was recorded then as NOT OBSERVED FAILING and remains so: it asserts the ABSENCE of a blanket
`* { display: none }` inside `@media print`, and no injection makes an absence assertion fail
without writing the very rule it forbids.
FAIL-FIRST: jalsa/tests/unit/close-bill-order-pane.unit.spec.ts - **5 failed, 3 passed** against
the pre-change close-bill sheet, and jalsa/tests/render/close-bill-panes.render.spec.ts -
**9 failed, 18 passed** with the two-pane layout absent. Both from the record-payment run.
NEW EVIDENCE THIS RUN: run against main BEFORE the sources were copied in, the three
source-pinning specs could not resolve their subjects at all, and bill-detail-wiring's print case
failed on `body:has(.j-print-root)` because main's `@media print` block held only the
`.j-no-print` rule. With the sources in place: **1033 passed** (unit + render), 0 failed.
Chromium only; the WebKit-backed tablet and mobile-ios projects cannot run in this container.
WHAT THIS PROMOTION IS: the owner-side bill detail screen with Print and Share to WhatsApp, the
record-payment order pane, and src/lib/restaurant-identity.ts, which both import. NO DATABASE
CHANGE OF ANY KIND: no migration, no new column, no new table, no query change. The four bill
closure fields added to `OwnerBillView` (paymentMode, paymentReference, closedAt, closedBy) were
already being selected by `BILL_SELECT` and already shaped onto `Bill` - the view simply never
projected them, which `tsc` passing with no change to queries.ts proves.
WHAT IT DELIBERATELY IS NOT: the promotions, quick-add and logo-upload workstreams share these
files on the development branch and are NOT here - each needs a migration production has not had,
and the candidate was scanned line by line for their symbols with zero hits. The printer template
preview and its WhatsApp template are also held back: they rewrite the same PrintSetupSection
panel the print-bridge work just rebuilt, and combining the two is its own change with its own
evidence rather than a copy over the top.
REBASED WITHOUT REBASING: this candidate was first built on 760a983 and validated there. The
print-bridge merge landed on main first, so it was rebuilt file by file on c627f62 and every
check re-run against that base, rather than merged over it.
Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so no bill was opened, printed or shared against
a real row. The deployed application is additionally unable to reach its own database at the time
of writing, which is an environment fault outside this change.

---

## Application run - jalsa - 2026-09-21 - Phase 1 print job assignment

**The full record lives in `jalsa/TEST_SUMMARY.md`.** This block exists because guard G3 reads
only the root file — the same subdirectory-layout gap noted in the 10-Sep block below, still
recorded as a candidate rather than escaped with a token.

488 unit, 181 render, 20 degraded, 10/10 audits, typecheck and lint all pass. The four
DB-dependent functional specs are environment-blocked, not failing: this runtime cannot reach
`*.supabase.co`.

Two specs were added. `print-assignment.unit.spec.ts` does not collect against the pre-fix tree at
ef930ea — it imports `src/components/ui/print.tsx`, which did not exist — so per-rung evidence was
obtained by re-injecting each shipped defect into the finished tree instead.

NOT OBSERVED FAILING: jalsa/tests/unit/print-assignment.unit.spec.ts (whole file, pre-fix tree) - it
cannot collect at ef930ea because `src/components/ui/print.tsx` did not exist; Playwright reports "No
tests found". The three injection runs below are the per-rung evidence.

FAIL-FIRST: jalsa/tests/unit/print-assignment.unit.spec.ts - `retryPrintJob` restored to re-select a
printer and patch `printer_id`, as it shipped: 3 failed, 23 passed - "RETRY MUST NOT REASSIGN THE
PRINTER", "RETRY MUST NOT RE-RUN ROUTING", and "a failed Tandoor ticket can never be retried onto the
Main Kitchen machine".

FAIL-FIRST: jalsa/tests/unit/print-assignment.unit.spec.ts - `queuePrint` restored to one job per round
with `status: reachable ? 'printed' : 'failed'`: 2 failed, 24 passed - "a printer answering is not a job
succeeding" and "NOTHING IN THE PRINT PATH MAY WRITE printed". The second went red only after the rung
was rewritten: the first version matched `status: 'printed'` literally and the real defect is a TERNARY,
so it passed over the exact thing it is named after.

FAIL-FIRST: jalsa/tests/unit/print-assignment.unit.spec.ts - `reprintKot` restored to pass no items: 1
failed, 25 passed - "A REPRINT ROUTES ON WHAT THE ROUND CONTAINS".

FAIL-FIRST: jalsa/tests/unit/print-assignment.unit.spec.ts - "the split is what the order path actually
calls" re-run with the production call behind a dead `false &&` guard: 1 failed - Expected
"input.items?.length", Received "false && input.items?.length". This rung had stayed GREEN under that
same injection before the guard expression was pinned.

FAIL-FIRST: jalsa/tests/unit/spec-supersession.unit.spec.ts - `jalsa/CLAUDE.md` reverted to its
pre-amendment wording: 2 failed, 4 passed - "the exception exists and is narrowly scoped to a CONTRACT
change" and "the exception names its pattern".

---

FAIL-FIRST: jalsa/tests/unit/restaurant-details.unit.spec.ts - the HR email control's setter in
jalsa/src/features/owner/sections/SettingsSection.tsx changed from `set('hr_email')` to
`set('email')` (a copy-paste mis-binding that would silently stop saving HR email edits), and
nothing else touched: **1 failed, 9 passed**. Case "all TEN columns are still read into the form
and still written back" failed on `hr_email must have a setter`. The other nine read the tab
row, the shipped sentences, the one `write-identity` call, the `pair` grid and the token pair,
none of which the injection touched, and correctly stayed green. Restored and verified
byte-identical by checksum: **10 passed**.
FAIL-FIRST: jalsa/tests/render/restaurant-details.render.spec.ts - run against main's
IdentityPanel (the pre-fix tree, `git show HEAD:` of the same file, which has no `pair`
constant): **1 failed, 18 passed**. Case "the pinned classes are the ones the panel actually
ships" failed on `the grid measured here must be the grid that ships`. The eighteen width cases
build their own DOM from the pinned constants and measure that, so they stayed green on either
tree - the source assertion is the one that binds the measurement to the panel, and it is the one
that fired. Candidate restored from the index, checksum identical: **19 passed**.
Full suite on the isolated tree: **719 passed** (unit + render), 0 failed - main's 690 plus
exactly the 29 new cases. Chromium only: the WebKit-backed tablet and mobile-ios projects did not
run in this container (bundled Chromium supplied via PLAYWRIGHT_CHROMIUM_PATH; WebKit cannot be
fetched here). One earlier full run showed 22 render failures with corrupted class names in the
generated CSS while an untracked `.next-rd` build directory sat beside `src/` and was being read
by Tailwind's content scanner; with that directory removed the same tree passed 719/719. An
environment artefact of running the build before the suite, not a property of the change.
SHIPPED-STRING CHANGE, DECLARED: the single section label "One identity block, read by every
screen and every printed document" becomes four card headings - "Restaurant identity", "Contact
& location", "Business details", "Who signs" - and the brand block adds "What every screen and
every printed document reads." plus the HR email hint "Where offer letters and experience
certificates come from." Both sentences the unit spec freezes are unchanged and still inside the
panel. No string that any other spec asserts was touched.
THE BEHAVIOUR THE INJECTIONS PROVE IS PROTECTED: every one of the ten `restaurant` columns is
read into the form and bound to a control with its own setter, and the save is the same single
`write-identity` call carrying the whole patch; the grid the render cases measure is the grid
the panel ships. Presentation only - `writeIdentity`, the action route and the schema are
untouched, and no migration was needed or written. The logo upload, which shares this file on
the development branch, is NOT part of this change: the brand block shows the static badge.
Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so the panel was not opened against a real
restaurant row and no save was round-tripped.

---

FAIL-FIRST: jalsa/tests/unit/test-print.unit.spec.ts - the two checks inside `testPrintBlocker`
in jalsa/src/lib/test-print.ts removed so it returned null for every printer (the switched-off
refusal and the no-address refusal), and nothing else touched: **2 failed, 26 passed**. Case 13
"a printer with no address is called unconfigured, not unreachable" and case 13c "a switched-off
printer says so" both failed on `Received has value: null`. Case 13b (a USB printer needs no
address) and "a configured, switched-on printer is testable" expect null and correctly stayed
green, as did the other 24. Restored byte-for-byte from backup, verified identical to the source:
**28 passed**. Full suite on the isolated tree: **690 passed** (unit + render), 0 failed - main's
662 plus exactly the 28 new cases.
THE BEHAVIOUR THE INJECTION PROVES IS PROTECTED: a switched-off printer is refused; a non-USB
printer with no address is refused, with a sentence that sends the owner to Configure rather than
to the kitchen; a configured, switched-on printer remains testable. `testPrint` in
owner-mutations runs that blocker before writing, so a refused printer gets no `print_job` row.
No migration was needed and none was written: `print_job` with every column the test job sets,
`print_status` with `queued`, and free-text `kind` are all in the core schema.
Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so no test job was queued against a real row and
no printer was reached; nothing in this deployment can open a connection to a thermal printer in
any case, which is the limitation the note beside the button states.

---

FAIL-FIRST: jalsa/tests/unit/kot-status.unit.spec.ts - the 13-line server guard removed from
`advanceKot` in jalsa/src/lib/db/mutations.ts (the `if (!canAdvanceKot(from, input.to)) throw`
block, and nothing else), then restored byte-for-byte: **1 failed, 42 passed**. Case 4c "the
server refuses it too - the UI is the courtesy, not the boundary" failed on `the transition is
checked before anything is written`. That is the right shape: 4c is the only case that reads the
guard. Cases 4 and 4b exercise `canAdvanceKot` as a pure function in status.ts and correctly
stayed green; 7b (stamp written once) and 8b (status pinned in the WHERE) read other parts of the
same body and stayed green. With the guard restored: **43 passed** (28 KOT + 15 status). Full
suite on the isolated tree: **657 passed** (unit + render), 0 failed - main's 629 plus exactly the
28 new cases.
SHIPPED-STRING CHANGE, DECLARED: `KOT_STATUS.new.guest` moves from `'Sent to the kitchen'` to
`'Order received'`, in the one vocabulary module, because the reference design draws the guest's
first step as Order received and CLAUDE.md makes the design set the specification. The status
spec case is amended to assert the new value AND that guest and staff words still differ - re-
expressed, not weakened. No other file on main carried the old string.
Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so no captain tapped a real button against a real
row. The transition rules, the server guard, the once-only stamp and the concurrency pin are
source-level and pure-function assertions, and are recorded as such.

---

FAIL-FIRST: jalsa/tests/unit/combobox.unit.spec.ts and jalsa/tests/unit/combobox-migration.unit.spec.ts
- two injected defects, each reverted.
(A) the Expenses > Category migration reverted to the native `<datalist>` it replaced:
**3 failed, 13 passed** - "the three old implementations are gone" on `no datalist element`,
"the four migrated owner fields use the shared component" on `expense category renders it`, and
"creation is allowed on the two data-entry fields and nowhere else" on
`expense category allows create`.
(B) `comboboxExactMatch` made case-SENSITIVE (the `.toLowerCase()` dropped from both sides), so
typing `desserts` against an existing `Desserts` would offer to create a duplicate the database
would then refuse: **2 failed, 10 passed** - "the duplicate guard ignores case and surrounding
space" and "matching and the duplicate guard agree on the same string".
With both reverted: **28 passed**. Full suite on the isolated tree: **628 passed** (unit +
render), 0 failed.

THE GUEST BOUNDARY IS A RATCHET, NOT AN OMISSION. The sixth migrated field - Guest > "How did
you hear about us?" - is held back with its own workstream: `listHeardSources` selects
`guest_session.heard_about`, and 20260918030000_jalsa_guest_heard_about is not applied to
production, so shipping the field would throw on the guest's first screen (jalsa/CLAUDE.md
guardrail 6). The four cases covering it are named in the last test of
combobox-migration.unit.spec.ts, which asserts the field's ABSENCE and fails the moment the
guest workstream lands.

Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so no seeded database was reachable. No browser
interaction case was executed against a running application; the interaction guarantees above
are source-level assertions, and are recorded as such rather than as a rendered pass.

---

FAIL-FIRST: jalsa/tests/unit/indoor-queue.unit.spec.ts - the queue-closed guard removed from
`guestJoinQueue` in jalsa/src/lib/db/mutations.ts (the two lines reading the `queue` setting and
throwing `QUEUE_CLOSED`), then reverted: **2 failed, 20 passed**. Case 2 "a CLOSED queue refuses a
new party in the mutation, not only on the screen" failed on `the closed check exists -
expect(received).toBeGreaterThan(expected) / Expected: > -1 / Received: -1` at
indoor-queue.unit.spec.ts:107, and case 1 "an open queue accepts a join" failed with it. With the
guard restored: **22 passed**. The injection targets the mutation deliberately - a guard that
lived only in the screen would leave the two cases green while a second tab could still enqueue.
Full suite on the isolated tree: **600 passed** (unit + render), 0 failed.
Gate for this change: **BLOCKED** - G8 functional did not run. This container's egress policy
refuses the CONNECT tunnel to `*.supabase.co`, so no sanctioned seeded database is reachable and
no data-bearing journey was executed. Recorded as BLOCKED, never as a pass.

---

FAIL-FIRST: jalsa/tests/unit/staff-access-tabs.unit.spec.ts - four injected defects on the
Owner > Staff access/availability organisation, each reverted. (A) `hasAccess` narrowed to
`p.hasPin && p.onDuty`, folding availability into access: **3 failed**, including case 6
"access must be decided by the PIN alone". (B) the Available section dropped from the section
list: **1 failed** - "tabs sit above the list, and Available comes before Unavailable".
(C) role grouping replaced with `[['All staff', members]]`, flattening the list: **2 failed**,
including case 8 "role grouping is preserved INSIDE each section". (D) `CHIP_NAV_WRAP` set back
to the pre-fix scrolling value: **1 failed** - "the tab row is the existing chip NAVIGATION".
19 passed with the change intact.
NOT OBSERVED FAILING: the 8 Staff-tab cases appended to
jalsa/tests/render/settings-submenu.render.spec.ts - run against defect (D) above, **8 passed**.
Two chips this short occupy about 270px of the 328px content box at 360px, so they fit whether
the row wraps or scrolls; the defect is real but cannot express itself through THESE labels. It
is caught at the unit tier instead (row D), and the container's own observed-failing evidence is
the ten-label block at the top of that same render file (17-Sep: 15 failed, 4 passed). The eight
are kept as a FORWARD guarantee - a third tab, a longer label or a three-digit count would be
caught there and nowhere else. Recorded verbatim in the spec header.
Gate for this change: **BLOCKED** - 11 pass, 0 fail, 1 blocked (G8 functional, no sanctioned
seeded database in this container). Full account in jalsa/TEST_SUMMARY.md,
"Change - 18-Sep-2026 - Owner > Staff organised by application access".

---

FAIL-FIRST: jalsa/tests/unit/restaurant-details.unit.spec.ts - three injected losses on the
Restaurant details redesign, each reverted: `hr_email` dropped from the save patch, a test id
renamed, and the old wrapping flex row restored. **1 failed, 9 passed** each time, 10 passed
with the redesign intact.
NOT OBSERVED FAILING as a fix: jalsa/tests/render/restaurant-details.render.spec.ts - **1 failed,
18 passed** against the old shape, and the one failure was the class-drift check rather than a
layout assertion. Measured, not assumed: the old `flex-wrap` + `min-w-[14rem]` row wrapped
correctly at 320px. The spec is a regression guard on the new grid, not evidence of an overflow
that existed. Full account in jalsa/TEST_SUMMARY.md, "Gate run - 2026-09-18 (fifth)".

---

FAIL-FIRST: jalsa/tests/unit/guest-phase.unit.spec.ts and
jalsa/tests/unit/guest-session-wiring.unit.spec.ts - the two new specs for the single-QR /
sequential-customer session model. Observed failing 18-Sep-2026: **9 failed, 10 passed** with
`decideGuestPhase` rewritten to the shipped table-first rule, and **5 failed, 3 passed** with
`src/` stashed. Full account in jalsa/TEST_SUMMARY.md under "Gate run - 2026-09-18 (third)".

NOT OBSERVED FAILING: 3 of the wiring cases passed pre-change because the new visit route is an
untracked file and survived the stash. Recorded rather than counted as coverage.

---

FAIL-FIRST: the four pre-commit-review cases added to
jalsa/tests/unit/combobox-migration.unit.spec.ts on 18-Sep-2026 — the polled-payload scan, focus
restored on close, focus-to-open removed, and the listbox owning its options. Each fix was
reverted in turn and its case observed failing: **1 failed, 16 passed** each time, 17 passed with
all four in place. Full account in jalsa/TEST_SUMMARY.md under "Gate run - 2026-09-18 (second)".

---

FAIL-FIRST: jalsa/tests/unit/combobox.unit.spec.ts and
jalsa/tests/unit/combobox-migration.unit.spec.ts - the two new specs for the shared Jalsa
combobox and the five fields migrated onto it. Both observed failing on 18-Sep-2026; the full
evidence is in jalsa/TEST_SUMMARY.md under "Gate run - 2026-09-18".

  - combobox.unit: THREE deliberate defects, each reverted, 12 passed each time afterwards.
    Search made case-sensitive: **6 failed, 6 passed**. The duplicate guard made case- and
    space-sensitive: **2 failed, 10 passed**. Matching only at the start of a label:
    **2 failed, 10 passed**.
  - combobox-migration.unit: **7 failed, 6 passed** with `src/` stashed.

NOT OBSERVED FAILING: the 6 migration cases that passed pre-change did so because
`git stash push -- src/` does not stash untracked files, so the new component survived into the
"pre-change" tree. They guard regressions in a file that existed in both; they are not evidence
of the defect. Recorded rather than counted as coverage.

These lines are at the repository root for the same reason as the ones below them: guard G3
reads TEST_SUMMARY.md relative to the working-tree root and cannot see a nested application's
ledger.

---

FAIL-FIRST: jalsa/tests/unit/bill-share.unit.spec.ts and
jalsa/tests/unit/bill-detail-wiring.unit.spec.ts - the two new specs for the bill-detail screen
opened from Closed today. Both observed failing on 17-Sep-2026; the full evidence is in
jalsa/TEST_SUMMARY.md under "Gate run - 2026-09-17 (third)".

  - bill-share.unit: FOUR deliberate defects, one per run, each reverted and the suite returned
    to 11 passed. Cancelled lines billed to the guest: **1 failed, 10 passed**. GST hard-coded
    instead of the bill's own totals rows: **3 failed, 8 passed**. An open bill claiming it was
    paid: **1 failed, 10 passed**. The text not URL-encoded: **1 failed, 10 passed**.
  - bill-detail-wiring.unit: **8 failed, 1 passed** with the component replaced by a placeholder
    and Payments.tsx and globals.css checked out.

NOT OBSERVED FAILING: jalsa/tests/unit/bill-detail-wiring.unit.spec.ts - the print-block scoping
case. The pre-change `@media print` block had no unscoped hide rule either, so it guards a
regression rather than proving the defect.

These lines are at the repository root for the same reason as the ones below them: guard G3
reads TEST_SUMMARY.md relative to the working-tree root and cannot see a nested application's
ledger.

---

FAIL-FIRST: jalsa/tests/unit/close-bill-order-pane.unit.spec.ts and
jalsa/tests/render/close-bill-panes.render.spec.ts - the two new specs for the Record payment
dialog's order pane. Both observed failing on 17-Sep-2026 against the pre-change tree; the full
evidence is in jalsa/TEST_SUMMARY.md under "Gate run - 2026-09-17 (second)".

  - close-bill-order-pane.unit: **5 failed, 3 passed** - "the rounds must come from the bill",
    "the veg/non-veg mark", the money-pane testid, "the grid must be responsive", the
    empty-state testid.
  - close-bill-panes.render: **9 failed, 18 passed** with `GRID` set to the shipped
    `flex flex-col gap-4` - the class pin went red and every side-by-side assertion from 768px
    up reported `both panes start on the same line (y 900 vs 936)`.

  The render spec also found a REAL defect in the change it was written for, which is the
  reason the tier exists: `md:grid-cols-[...]` alone left the base grid with one `auto` track,
  `auto` sizes to max-content, and an unbreakable dish name therefore set the dialog's width -
  the panes spilled at 430, 390, 375, 360 and 320px. Fixed with `grid-cols-1` at the base.

NOT OBSERVED FAILING: the 3 unit cases and 18 render cases that passed on the pre-change tree
are regression guards by construction, not proofs of the defect - a parse-found-the-file sanity
check, a list that was already singular, an import that was already absent, and the containment
and stacking checks that a flex column satisfies anyway.

These lines are at the repository root for the same reason as the ones below them: guard G3
reads TEST_SUMMARY.md relative to the working-tree root and cannot see a nested application's
ledger.

---

FAIL-FIRST: jalsa/tests/unit/upsell-action-bar.unit.spec.ts,
jalsa/tests/render/guest-upsell-bar.render.spec.ts,
jalsa/tests/render/settings-submenu.render.spec.ts,
jalsa/tests/unit/bill-role-eligibility.unit.spec.ts and
jalsa/tests/unit/function-overloads.unit.spec.ts - the five new specs for the guest closure bar,
the Settings submenu wrap, the bill-role guard and the set_staff_pin overload. All observed
failing on 17-Sep-2026 against the pre-fix tree; the full evidence, verbatim failure messages
included, is in jalsa/TEST_SUMMARY.md under "Gate run - 2026-09-17 - VERDICT: BLOCKED".

  - upsell-action-bar.unit: **5 failed, 1 passed** - ids came back as the three shipped buttons,
    "no nested flex row inside the bar", "the tip button must exist · expected > -1".
  - guest-upsell-bar.render: **20 failed, 6 passed** - "each button gets its own line
    (y: 840, 842, 842)" at all 13 widths; "No thanks, continue to payment (x 554 -> 841,
    viewport 834)". The 6 that passed are the viewport half at 1024px and wider, where the old
    three-button row genuinely fit; recorded rather than smoothed over.
  - settings-submenu.render: **15 failed, 4 passed** - "Printers & machines (x 1271 -> 1421,
    viewport 1280)", "the nav must not scroll sideways (1405 > 1248)".
  - bill-role-eligibility.unit: **6 failed, 3 passed**.
  - function-overloads.unit: **2 failed, 3 passed** with the DROP migration removed - "widen a
    function by DROPPING the narrow signature first, as verify_staff_pin does". Its
    parse-found-functions assertion passed in the same run, which is what proves those two
    failures are a real finding and not an empty scan.

NOT OBSERVED FAILING: jalsa/tests/render/responsive-sweep.render.spec.ts - it is a standing
sweep of the reachable routes at 13 widths rather than the proof of one fix, and it passed 79/79
on its first run. The defect it would have caught is the one settings-submenu.render.spec.ts
records above, on a route this sweep cannot sign into.

NOT OBSERVED FAILING: jalsa/tests/unit/upsell-action-bar.unit.spec.ts:119 - the sixth case in
that file guards the `resume-ordering` write which the request's MUST NOT CHANGE line protects,
so it passes on the pre-fix tree and the fixed one by design. It is a regression guard, not a
proof of the defect.

These lines are at the repository root for the same reason as the ones below them: guard G3
reads TEST_SUMMARY.md relative to the working-tree root and cannot see a nested application's
ledger.

---

FAIL-FIRST: jalsa/tests/unit/separate-a-table.unit.spec.ts - the new spec for separating a table
from a group bill. Observed failing on 16-Sep-2026; the full evidence is in jalsa/TEST_SUMMARY.md,
"FAIL-FIRST EVIDENCE - 2026-09-16 (twelfth)". Two deliberate defects: removing the
payment-requested branch (2 failed, 9 passed - the behaviour survived, the useful sentence did
not) and removing the host-table branch (3 failed, 8 passed). Both reverted; 11 passed.

---

FAIL-FIRST: jalsa/tests/unit/hr-documents.unit.spec.ts and
jalsa/tests/unit/report-range.unit.spec.ts - the two new specs for Jalsa's HR documents and the
Reports date range. Both observed failing on 16-Sep-2026; the full evidence is in
jalsa/TEST_SUMMARY.md, "FAIL-FIRST EVIDENCE - 2026-09-16 (eleventh)". Four deliberate defects
across four runs: a merge that drops blanks instead of marking them (5 failed, 22 passed), a
pronoun fallback to he/him on an unrecorded gender (1 failed, 26 passed), a date range that
swaps reversed dates instead of refusing them (2 failed, 19 passed), and a net that folds tips
into income (2 failed, 19 passed). All reverted; the suites returned to 27 and 21 passed.

This line is at the repository root for the same reason as the one below it: guard G3 reads
TEST_SUMMARY.md relative to the working-tree root and cannot see a nested application's ledger.

---

FAIL-FIRST: jalsa/tests/unit/print-template.unit.spec.ts and
jalsa/tests/unit/print-routing.unit.spec.ts - the two new specs for Jalsa's Print Setup slice.
Both were observed failing on 16-Sep-2026. The full evidence, with each injected defect and the
counts it produced, is in the application's own ledger at jalsa/TEST_SUMMARY.md, under
"FAIL-FIRST EVIDENCE - 2026-09-16 (tenth)". In short: four deliberate defects across four runs -
a `validateTemplate` that returns canSave regardless of its own failures (4 failed, 30 passed),
a reprint band spliced below the header instead of prepended (one of those four), a
`resolvePrinter` that returns nothing instead of falling back (3 failed, 15 passed), and a
fallback reporting the machine's own station rather than the one the ticket was meant for
(2 failed, 16 passed). All four reverted; both suites returned to 34 and 18 passed.

This line is at the repository root because guard G3 reads TEST_SUMMARY.md relative to the
working-tree root and cannot see a nested application's ledger. It is a pointer to the evidence,
not a second copy of it - the detail belongs beside the specs it describes.

---

NOT OBSERVED FAILING: starter/tests/unit/pwa.unit.spec.ts - arrived with the framework v1.35.0
sync (CP-30's named rung), not written here, and it cannot be run in this checkout: starter/ has
no node_modules, which is the same absence that leaves gate G5 BLOCKED and G6-G8 blocked behind
it. There is no pre-fix tree to run it against either — the code it exercises (starter/src/lib/
pwa.ts, PwaProvider) arrives in the very same commit, so the state where it would fail has never
existed in this repository. Recording the honest negative rather than escaping the guard: this
spec is unproven HERE, and whoever installs starter/'s dependencies should run it before relying
on it. Jalsa's own PWA work does not depend on it — jalsa/ keeps its own worker and registrar,
and that behaviour WAS proven, in a browser, in bc35c4e.

## Gate run - 2026-09-16 - VERDICT: BLOCKED

Steps: 8 pass, 0 fail, 4 blocked.
Time: 3.4s total - slowest G10 Backward compatibility (fixtures) (3.0s).
Application steps ran in starter

- **G1 Theme artifacts in sync** - PASS (91ms)
- **G2 Contrast (all tokens, both themes)** - PASS (53ms)
- **G3 Theme assets present per theme** - PASS (50ms)
- **G4 No hard-coded colours** - PASS (53ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" in starter - not fetched from the registry on purpose. Run `npm install` in starter (provides typescript), or state why this class is unverified. - **20 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass - **20 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass - **20 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass - **20 consecutive runs**: a verdict that never changes is not a signal; make this class runnable or accept it in writing
- **G9 Automation addressability** - PASS (50ms)
- **G10 Backward compatibility (fixtures)** - PASS (3.0s)
- **G11 Wide tables are configurable** - PASS (50ms)
- **G12 Installable as an application** - PASS (53ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## FAIL-FIRST EVIDENCE - 2026-09-15 (fourth) - a probe that asked before the screen existed

FAIL-FIRST: jalsa/tests/functional/guest-journey.functional.spec.ts:120. OBSERVED FAILING in CI
run 34957008824 on 08b5e91, on five of six projects - desktop-wide, tablet, mobile, mobile-ios,
mobile-short:

    Test timeout of 30000ms exceeded.
    Error: expect(locator).toBeVisible() failed
    Locator: getByTestId('guest-tip')
    Call log:
      - Expect \"toBeVisible\" getByTestId('guest-tip') with timeout 8000ms
      - waiting for getByTestId('guest-tip')
    > 120 |   await expect(page.getByTestId('guest-tip')).toBeVisible();

(The sixth project, desktop, fails earlier at :82 on `guest-placed` - the residual send-to-kitchen
latency case, 1/12 slots since faf47f8. Unrelated, and not touched here.)

THE SYNCHRONIZATION DEFECT. `guest-tip` has no server contract at all: `guest-upsell-skip` is
`onClick={() => go('tip')}` (GuestClosure.tsx:274) and `phase === 'tip'` renders TipScreen
(GuestApp.tsx:263), so the tip row appears one React commit after the click - no API call, no
mutation, no poll ('upsell' and 'tip' are both PHONE_OWNED, so reconcilePhase cannot move them).
The transition works: closure-upsell-tip test 2 clicks the same control and reaches `guest-tip` on
four projects in the same run.

What failed is the step BEFORE it. Line 111 clicks `guest-request-payment`, and `requestPayment`
(GuestProgress.tsx:80-87) awaits its POST and only THEN calls `go('upsell')`. Playwright's click
returns as soon as the click dispatches. The `state()` read on line 112 is an independent request
that needs only the row to have landed, so line 113 can observe `payment_requested` seconds before
the phone has left the order list.

WHY `isVisible()` WAS INSUFFICIENT. The old probe was:

    const skip = page.getByTestId('guest-upsell-skip');
    if (await skip.isVisible().catch(() => false)) await skip.click();

`isVisible()` is a point-in-time check - it does NOT wait. At that instant the phone is still on
the STATUS screen, so there are three possible screens (status / upsell / tip) and the probe asks
a two-state question. It answered "no upsell", never clicked Skip, and the phone then landed on
the upsell - where line 120 waited for a tip screen it could never reach on its own. Deterministic,
not a race that sometimes wins.

THE FIX - the wait-then-branch pattern already validated by `reachTheUpsell` in
closure-upsell-tip:

    const upsell = page.getByTestId('guest-upsell');
    const tip = page.getByTestId('guest-tip');
    await expect(upsell.or(tip), '...').toBeVisible();
    if (await upsell.isVisible()) {
      await page.getByTestId('guest-upsell-skip').click();
    }
    await expect(tip).toBeVisible();

`expect(a.or(b)).toBeVisible()` waits for whichever closure screen the application actually
produces; only then is `isVisible()` a meaningful two-way question. The branch is still required -
UpsellScreen returns TipScreen directly when the owner's upsell switch is off or no tab has an
available item - so "skip the upsell IF it appears" remains the real contract, unchanged. No
sleep, no retry, no arbitrary wait, no timeout touched. The `guest-tip` assertion is not weakened;
it is the same line, now reachable. Every surrounding assertion is untouched: the tip-20 click,
`tipChosen === 20`, `billStatus === 'payment_requested'`, pay-at-table and `guest-status`.

AFTER: NOT OBSERVED PASSING. The seeded Supabase test project is unreachable from this container
(CONNECT tunnel 403) and .env.local points at yxgxmbyilpivbmeemqkp, the development/production
project, which is never an automated target - so no DB-backed functional spec can run here and
none was run. CI is the first execution. Observed locally: `playwright test --list` resolves the
file across all six projects, 247/247 unit, tsc and eslint clean, `next build` clean, guard:test
14/14, pre-commit guard exit 0.

HONEST CAVEAT, RECORDED RATHER THAN HIDDEN. All five failures hit the 30 000ms TEST cap while the
8 000ms expect was still waiting, which proves lines 62-119 already consume MORE than 22.6s of the
30s budget. The remaining steps after line 120 (the tip POST, the state read, pay-at-table) will
add roughly 5-8s, so this test may still land near or over the cap. This fix is necessary and
correct either way - it removes a probe that could never succeed - but it is not claimed to be
sufficient to turn the test green. The remainder is critical-path latency, not a budget to raise.

---

## FAIL-FIRST EVIDENCE - 2026-09-15 (third) - the same isolation defect, one test along

FAIL-FIRST: jalsa/tests/functional/closure-upsell-tip.functional.spec.ts, test 3 ("a table that
decides on one more round never has to cancel anything first"). OBSERVED FAILING in CI run
34949294483 on faf47f8, on all five projects where the file got that far - desktop, desktop-wide,
mobile, mobile-ios, mobile-short:

    Error: expect(locator).toBeVisible() failed
    Locator: getByTestId('guest-welcome')
    Timeout: 8000ms
    Error: element(s) not found
    >  41 |   await expect(page.getByTestId('guest-welcome')).toBeVisible();
      at orderAndAskForTheBill (...closure-upsell-tip.functional.spec.ts:41:51)   <- called from :179

That run is the FIRST that ever executed test 3: before faf47f8 the file died at `guest-placed` in
test 1, and before that at `guest-upsell-skip` in test 2. Each fix moved the frontier one test on,
and this is the frontier.

ROOT CAUSE - the same class as the test 2 defect, not a new one. Test 3 opened on
`orderAndAskForTheBill`, whose first act is to assert the WELCOME screen. That holds only on a
table with no bill. The table is shared by this file's tests BY DESIGN - one table per spec per
browser project, tests/support/tables.ts - so by the time test 3 runs, tests 1 and 2 have opened a
bill on it and the phone lands on the order list instead. The helper is not wrong; the assumption
that test 3 runs first is.

WHAT TEST 3 ACTUALLY REQUIRES, which is narrower than "a fresh table":
  1. a bill on this table with at least one round - otherwise StatusScreen renders
     `guest-status-empty` (rounds.length === 0), not `guest-status`;
  2. that bill in `payment_requested` - because `guest-continue-ordering` is rendered ONLY in the
     payment_requested branch of the status action bar (src/features/guest/GuestProgress.tsx:197),
     and that button is the whole subject of the test.

THE FIX - two lines, and no new helper. `reachTheUpsell`, added for test 2 and validated by run
34949294483 (test 2 passed on all five projects, 5.7-7.0s), already guarantees exactly those two
things and ends on the very assertion test 3 carried on its second line:

    - welcome            -> orderAndAskForTheBill: orders, requests payment, lands on the upsell
    - `guest-continue-closure` visible -> the bill is ALREADY payment_requested; tap it -> upsell
    - `guest-request-payment` visible  -> tap it; `requestPayment` posts request-payment and then
                                          go('upsell') (GuestProgress.tsx:80-87)
    - then: await expect(page.getByTestId('guest-upsell')).toBeVisible();

So `await orderAndAskForTheBill(page); await expect(guest-upsell).toBeVisible();` becomes
`await reachTheUpsell(page);`. Every branch is a control a guest has; none is a test-only path; no
sleep, no retry, no arbitrary wait. Test 3's own assertions - the `guest-continue-ordering`
control, `{billStatus: 'open', paymentPaused: true}`, `rounds.length > 1`, `billStatus === 'open'`,
`guest-payment-paused` and `guest-request-payment` - are untouched, and so are tests 1 and 2. Test
1 still calls `orderAndAskForTheBill` directly, which is correct: it runs first, on a reset table.

Writing a second helper for test 3 was rejected. Two ways to reach one screen is how the two
drift, and the second is always the one that rots.

AFTER: NOT OBSERVED PASSING. The seeded Supabase test project is unreachable from this container
(CONNECT tunnel 403) and .env.local points at yxgxmbyilpivbmeemqkp, the development/production
project, which is never an automated target - so no DB-backed functional spec can run here. CI is
the first execution. What IS observed locally: `playwright test --list` resolves all 18 tests in
the file across the six projects at their new lines (110/149/186), 247/247 unit, tsc clean, eslint
clean, `next build` clean, guard:test 14/14, pre-commit guard exit 0.

KNOWN AND NOT ADDRESSED HERE: the serial-group retry structure. When a later test in the group
fails, Playwright re-runs the whole group, and test 1 then fails at `guest-welcome` because its own
first attempt opened the bill - which is why run 34949294483 reported test 1 as "flaky" on five
projects although it passed first time. Retries cannot help this file. That is a separate decision,
not a workaround to be smuggled in here.

---

## FAIL-FIRST EVIDENCE - 2026-09-15 (second) - an 8s budget and a 22-trip path

FAIL-FIRST: no new spec file. This is an APPLICATION LATENCY change; the rung that fails against
the pre-fix tree already exists and is unchanged -
jalsa/tests/functional/guest-journey.functional.spec.ts:82 and the same assertion reached through
`orderAndAskForTheBill` in closure-upsell-tip.functional.spec.ts:49.

    Error: expect(locator).toBeVisible() failed
    Locator: getByTestId('guest-placed')
    Expected: visible
    Timeout: 8000ms
    Error: element(s) not found

OBSERVED FAILING in CI run 34940426793 (c2ba09a), 12 of 12 spec x project slots. ALSO OBSERVED
FAILING in run 34936577339 (cab1349), 2 of 12 - closure-upsell-tip on desktop and guest-journey on
mobile-short, byte-identical message. The defect is not new; its hit rate went from ~17% to 100%.

NOT A c2ba09a REGRESSION. `git diff --stat cab1349 c2ba09a` is two files: TEST_SUMMARY.md and
closure-upsell-tip.functional.spec.ts. No application code changed, so no test file can have
slowed a route. The two failing specs own disjoint tables (guest-journey A1-A6,
closure-upsell-tip N3-N8, tests/support/tables.ts), so neither can write into the other's state.
Both runs reset from the same seed - the reset step reported `bill=12 guest_session=72` and
`counters -> bill 1041, kot 105, group 7` in BOTH. And run 34940426793 was on the FASTER machine:
across the 380 tests that passed in both runs the total fell 375s -> 333s, and `reachability:53`,
which measures app-to-Supabase health directly, fell 855/776/1200ms -> 763/734/1000ms. A faster
runner against an equally reachable database still failed 12/12, which leaves only the budget.

ROOT CAUSE. `guest-placed` has NO polling contract. `place()` in GuestOrdering.tsx awaits
`flushCart()`, awaits `POST /api/guest/round`, then calls `go('placed')`; `PlacedScreen` renders
the testid unconditionally and `reconcilePhase` preserves `'placed'`. So the 8000ms expect is a
hard budget on ONE request - and that request performed ~22 serial PostgREST round trips to
Sydney on a fresh table.

THE OPTIMISATION - four independent reads taken off the serial path, no write reordered across
the response:
  1. queries.ts `listMenu`: the `menu_category` read is keyed by restaurant_id alone and never
     reads a menu item; it now issues alongside the `menu_item` read. -1 trip on EVERY payload
     build (first render, 6s poll, and every echo).
  2. guest-view.ts `assembleGuestPayload`: `readCart(ctx.sessionId)` depends on the context only,
     not on the menu or the settings; it joins the existing Promise.all. -1 trip. With (1) a
     payload build is now one wave instead of three.
  3. guest-echo.ts `freshState(session?)`: every echoing route has ALREADY read the session row to
     authorise the write. The round, cart and bill routes now hand it in instead of having it
     re-read by token. The round route passes the `bill_id` `attachBillToSession` just wrote, so
     `contextForSession` still finds the pointer correct and still skips its corrective write.
     -1 trip on four write paths, the tip among them.
  4. mutations.ts `ensureOpenBill`: the audit entry only ever needed the bill for its table NAMES,
     and a bill one line old has exactly one membership. That name is now read in the parallel
     wave already being awaited at the top, so `audit` overlaps `getBill` instead of following it.
     BOTH ARE STILL AWAITED BEFORE THE FUNCTION RETURNS - no response can observe an open bill
     whose audit entry has not landed. -1 trip.

~22 -> ~18 serial trips on the round critical path, about 18%. STATED PLAINLY: this is very
unlikely on its own to bring the path under 8s. It removes waste that is provably waste; it does
not claim to close the budget.

DELIBERATELY NOT DONE: `clearCart()` was NOT parallelised with the echo. `assembleGuestPayload`
READS the cart (guest-view.ts) to build `inCart`, `cartCount` and `cartSubtotalLabel`, so racing
them would echo the round just sent as though it were still in the cart. It also cannot be folded
into the earlier Promise.all, because the sold-out branch deliberately does not clear the cart.

VALIDATION: tsc --noEmit clean; eslint clean on all eight files; 247/247 unit; 5/5
degraded.functional against the real no-database instance on :3101 (the changed `resolveGuest` ->
`buildGuestPayload` path, rendered by a real server); `npm run build` clean; `npm run guard:test`
14/14; pre-commit guard exit 0 over the eight staged files (G7 SKIPPED at the repo root - covered
by the jalsa tsc run above).

LIMITATION - LOCAL E2E CANNOT PROVE THE FIX. The seeded Supabase TEST project is unreachable from
this container (CONNECT tunnel 403) and `.env.local` points at yxgxmbyilpivbmeemqkp, the
development/production project, which is never an automated target. So the render tier and every
DB-backed functional spec were NOT run here, and no local measurement of the round trip exists.
The trip counts above are read off the source, not measured. CI against the test project is the
first execution that can confirm or refute the reduction.

---

## FAIL-FIRST EVIDENCE - 2026-09-15 (first) - a test that opened on about:blank

FAIL-FIRST: jalsa/tests/functional/closure-upsell-tip.functional.spec.ts, test 2 ("the tip row
takes a preset in one tap and any other amount in one tap and a number"). OBSERVED FAILING in CI
run 34936577339 on cab1349, in four projects - desktop-wide, mobile, mobile-ios, mobile-short:

    TimeoutError: locator.click: Timeout 10000ms exceeded.
    Call log:
      - waiting for getByTestId('guest-upsell-skip')
    >  97 |   await page.getByTestId('guest-upsell-skip').click();

Nothing on screen to wait for. Playwright's `page` fixture is per-TEST; `describe.serial` orders
the tests and keeps them in one worker but does NOT hand a page from one to the next, so this test
opened by clicking into `about:blank`. It was predicted from the code on 14-Sep and recorded then;
run 34936577339 is the first run that ever got far enough to execute it and prove it.

THE FIX: `reachTheUpsell(page)`, called at the top of test 2. It navigates to the spec's own table
and drives to the upsell along whichever route the application actually offers from where that
table is:
  - no rounds yet            -> welcome screen -> `orderAndAskForTheBill` (the existing helper)
  - a bill already requested -> order list -> "Carry on to pay" (`guest-continue-closure`, the
    payment_requested branch of the status action bar in GuestProgress.tsx)
  - rounds but no request     -> order list -> "Request payment"
Every one is a control a guest has; none is a test-only path. It branches rather than always
ordering because the table is shared by this file's tests BY DESIGN - one table per spec per
browser project - so assuming a fresh table would reintroduce the same ordering dependence in the
other direction. `expect(a.or(b)).toBeVisible()` waits for whichever screen the table opens on
before anything is probed: no sleep, no retry, no guess.

Test 2's assertions and intent are untouched; only the setup in front of them is new. Tests 1 and
3 are unchanged.

AFTER, OBSERVED LOCALLY: the same test, run alone against a deliberately unreachable database,
now fails at `unreachable-guest` toHaveCount(0) (line 82, inside the new helper) instead of timing
out on `guest-upsell-skip`. It navigates, renders the outage screen and goes RED honestly - the
property this file's header already claims for itself. That is the before/after in one line: a
10-second timeout on an empty tab becomes an 8-second assertion against a real rendered screen.

NOT OBSERVED: the test passing. It needs the seeded test project, which is unreachable from this
container (its host is not in the egress allowlist) and production must never be a target. CI is
where the fix meets a real database.

VALIDATION RUN: 247 unit tests pass · tsc clean · eslint clean (whole app) · `next build` green ·
pre-commit guard exit 0 · `playwright test --list` resolves 12 tests in the file across the four
Chromium-backed projects. `audit:all` is 7/8 - `theme-sync` drift, pre-existing from the framework
v1.35.0 sync and untouched by this change.

---

## FAIL-FIRST EVIDENCE - 2026-09-14 (second) - eighteen executions, one table

FAIL-FIRST: jalsa/tests/unit/table-allocation.unit.spec.ts (new) - `allocateTable` replaced with
the behaviour it replaces, `() => 'A5'`, in a temporary copy of the spec: **5 failed, 6 passed**.
The failures name the collision:
  - "different specs in the SAME project never share a table" - `desktop: A5, A5, A5`
  - "the same spec in DIFFERENT projects never shares a table" -
    `guest-journey: A5, A5, A5, A5, A5, A5`
  - "all 18 combinations are distinct" - `distinct tables among A5, A5, ...` (18 allocations,
    1 distinct)
  - "running out of tables throws loudly" - a constant never throws, so it would wrap silently
  - "an unknown spec or project is refused by name" - likewise silent
The temporary copy was removed after the run; nothing from it remains in the tree.

THE DEFECT IT ANSWERS: `guest-journey`, `guest-total-visibility` and `closure-upsell-tip` all
wrote to table A5, and six browser projects run all three - eighteen executions against one table.
None cleans up (each says so deliberately in its header) and the reset runs ONCE before the whole
suite, so the first execution to open a bill occupied A5 for the other seventeen. CI run
34834299122 on 3a43532: **18 failed, 48 did not run, 375 passed**, every failure on the same first
assertion - `guest-welcome` not visible, because a table with an open bill shows that bill's order
list instead (JP-4). Bill B-1041 was opened at 10:41:45 and never closed or released.

It is NOT primarily a race, and that is why serialising was rejected: the bill persists for the
rest of the run, so the collision happens at one worker as surely as at two. The six passing
assertions above are the ones a hard-coded 'A5' satisfies by luck - it IS seeded, it IS active, it
IS stable - which is exactly why nothing in the suite could have caught this.

NOT OBSERVED FAILING: "the allocator and the seed still agree", "the project list matches
playwright.config.ts", "the matrix is the size the seed has to cover" and "the registry the specs
actually use is the seeded one". All four were already true of this tree; they are asserted so the
hand-kept lists cannot drift from the seed or the config without a red test, and so a registry
that parsed to nothing cannot make the rest vacuous (binding rule 3).

RUNTIME EVIDENCE, not only unit: a temporary probe spec run across the four Chromium-backed
projects printed the live allocation - desktop `A1/A7/N3`, desktop-wide `A2/A8/N4`, mobile
`A4/A10/N6`, mobile-short `A6/N2/N8`. Twelve distinct tables, matching the allocator exactly.
tablet and mobile-ios were dropped by the container's Chromium override (KL-3), so their six
allocations are proven by the unit rung only. The probe was removed after the run.

NOT OBSERVED: the three functional specs passing. They cannot run here - the local environment
points at the development/production project, which they must never write to, and the test project
is unreachable from this container. They were run against a deliberately unreachable database to
prove the wiring loads and the specs go red rather than error on import: **2 failed** on
`guest-welcome` not visible, which is the documented pre-existing state on this container. The
end-to-end proof is the next CI run.

KNOWN, DELIBERATELY NOT FIXED HERE: two pre-existing defects in `closure-upsell-tip`, which this
change makes reachable for the first time. Test 2 (line 88) never navigates before using
`guest-upsell-skip`, and Playwright's `page` fixture is per-test, so `describe.serial` does not
carry a page into it. Test 3 (line 122) expects `guest-welcome` on a table test 1 deliberately
left at `payment_requested`. Isolation was never going to fix either; they are recorded so the
next CI run's failures are expected rather than surprising.

---

## FAIL-FIRST EVIDENCE - 2026-09-14 (first) - presence is not ownership

FAIL-FIRST: jalsa/tests/unit/schema-columns.unit.spec.ts (table-aware assertions appended) - the
new `declaresColumnOn(table, column)` was deliberately replaced with the old table-blind
`declaresColumn(column)` in a temporary copy of the spec, and the injected defect was observed:
the assertion accepted `audit_entry.created_at`, a column that does not exist. **2 failed, 8
passed**:
  - "audit_entry timestamps with `at`, and has no `created_at` - the CI reset defect" -
    `audit_entry.created_at must NOT be declared - expected false, received true`
  - "no table in the reset list may be filtered on a column it does not have" -
    `audit_entry.created_at - expected false, received true`
The temporary spec was removed after the run; nothing from it remains in the tree.

THE DEFECT IT ANSWERS: `jalsa/scripts/reset-test-db.mjs` filtered six tables on `created_at`.
`audit_entry` timestamps with `at`, so CI on main @ 91004d1 emptied the other five and then
refused - `column audit_entry.created_at does not exist`. The existing rung could not see it:
`declaresColumn('created_at')` asks whether the NAME appears anywhere in the migrations, and
fifteen tables have one. Ownership is the question that can fail.

NOT OBSERVED FAILING: "the table-aware parse actually parsed", "every bill column the app writes
by name exists ON THE BILL TABLE", and "the hand-swept columns are on the tables the application
writes them to". All three were already true of this tree; they are asserted so the new parser
carries its own parsed-something assertion (binding rule 3) and so the 12-Sep sweep is pinned with
its owning table rather than by name alone.

NOT OBSERVED FAILING: the reset script's own fix. `uxmyomxtosjlkvjxnvpy` is unreachable from the
build container (no secret key, and the host is not in its egress allowlist), so the corrected
delete loop has not been executed end to end. The predicate was verified against that database
read-only instead: `where id is not null` parses on all six tables; `where created_at >=
'1970-01-01'` still fails on `audit_entry` with 42703. The end-to-end proof is the next CI run.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 (eighth) - the after-discount figure

FAIL-FIRST: jalsa/tests/unit/discount-both-ways.unit.spec.ts (appended) - modelled against what the
screen actually showed before this change: the discount and the base ("Taken once: Rs100 off
Rs1,300"), never the answer, using the naive `base - discount` a person reaches for without GST
in mind. **1 failed**: "the after-discount payable recharges GST on the reduced amount" -
`expected 1260, received 1200`.

Neither figure on the screen was the one the cashier needed: 1200 is the food after the discount,
1365 is the payable BEFORE it, and the guest hands over 1260.

NOT OBSERVED FAILING: "the preview IS the closure figure" and "a tip is added after tax, so a
discount never touches it". Both were already true of `totalBill`; they are asserted because the
screen now CALLS that function rather than repeating the rule, and the whole value of that choice
is that the two can never drift apart.

NOT OBSERVED FAILING: the layout itself - two fields in one row, and the captain's discount block
moving above Paid by. Owner-surface UI the functional tier cannot reach without a database.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 (seventh) - a column name nothing was checking

FAIL-FIRST: jalsa/tests/unit/schema-columns.unit.spec.ts - run against the mapping exactly as it
shipped (`{ captain: 'captain_id', waiter: 'waiter_id' }`): **1 failed** -
`bill.captain_id must be declared in the core schema - expected true, received false`.

THE INCIDENT, recorded because it happened twice in one afternoon:
  1. `closeBill` shipped writing `discount_type` before its migration was applied. PostgREST
     rejected the update and bill closure broke in production.
  2. `reassignBillStaff` shipped writing `captain_id` / `waiter_id`. The real columns are
     `captain_staff_id` / `waiter_staff_id`, so "Change captain" would have thrown on every use.

Both are the same class: **application code naming a database column, with nothing checking the
column exists.** A column name is a string by the time PostgREST sees it, so tsc, the build, lint
and every existing spec are blind to it. The second was found BY ACCIDENT - a snapshot query
failed while applying the first one's migration - which is not a detection mechanism.

The rung reads the migration files rather than a live connection: the gate must run where there is
no database, and a rung that needs one is a rung that skips, and a skip reads as a pass. It carries
its own parsed-something assertion (binding rule 3) so a glob matching zero files cannot make every
other assertion vacuously true.

NOT OBSERVED FAILING: "the two roles map to two different columns" and "the other columns this run
added writes for are all real" - both were correct before the fix, and are asserted to pin a
hand-sweep of the live schema so it need not be repeated from memory.

WHAT THE RUNG STILL CANNOT SEE: whether a migration has been APPLIED to a given database. That is
a deployment question, and it is the half that broke production. Recorded rather than pretended
away.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 (sixth) - column filters on the owner's tables

FAIL-FIRST: jalsa/tests/unit/column-filters.unit.spec.ts - run against the pre-change tree, modelled
exactly (`list-controls.ts` held SET-MEMBERSHIP filters only: no text kind, no range kind, no
notion of a per-column filter being "active", nothing counting columns for a badge). **4 failed**:
  - "a text filter narrows by what the cell contains" - `expected false, received true`. There was
    no text kind, so everything matched.
  - "a range filter keeps only what falls between its ends" - the same.
  - "the badge counts the columns actually narrowing the list" - `expected 2, received 0`.
  - "an emptied filter is not an active one" - `expected true, received false`: nothing could be
    active, so nothing could be counted or marked.

NOT OBSERVED FAILING: nothing in that file. The assertion worth naming is "a filter that matches
nothing returns nothing, rather than quietly returning everything" - a bad match rule that falls
back to `true` looks exactly like a working filter on a list where most rows happen to match, and
it was run red first with the rest.

NOT OBSERVED FAILING: the control itself (the header popover, the badge, Clear all). It is UI on
an owner screen the functional tier cannot reach without a database, and this container has no
egress. The pure rules underneath it are the ones carrying the evidence above.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 (fifth) - one discount on both closure screens, and the captain's name

FAIL-FIRST: jalsa/tests/unit/discount-both-ways.unit.spec.ts - run against the pre-change tree,
modelled exactly (no shared both-ways helper existed at all: the owner's dialog had a
string-returning `mirrorDiscount`, the captain's sheet had a single percentage box, and there was
no `bill.reassign_staff` key). **3 failed**:
  - "a percentage becomes the rupees it comes to" - `expected {pct:10,amount:10}, received
    {pct:0,amount:0}`.
  - "an amount becomes the percentage it represents" - the same, the other way round.
  - "there is a permission for changing the captain on a bill" - `expected [..] to contain
    "bill.reassign_staff"`.

NOT OBSERVED FAILING: nothing in that file; every assertion was run red first, including the
requester's own ten cases.

DELIBERATE DEVIATION, recorded rather than fudged: the requester's case 3 asks for "Bill ₹1,030 →
5% → ₹51.50". The spec asserts **₹52**. This application holds money in integer rupees (JP-5,
CLAUDE.md, enforced by money.unit.spec.ts), and ₹52 is what the bill is actually discounted by,
what GST is then charged on, and what the ledger records. A box reading ₹51.50 beside a bill
discounted by ₹52 would be worse than no box. Moving the application to paise is a real option and
a separate piece of work.

NOT OBSERVED FAILING: the cancel-dialog string change ("Order status needs to be verified before
cancelling...") - a visible string with no behaviour behind it. The permission rule that decides
whether a captain may cancel or must escalate is untouched, and its rungs are unchanged. No new
rung was added; recorded here rather than left silent.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 (fourth) - the stale banner, and freeing a table

FAIL-FIRST: jalsa/tests/unit/stale-notice.unit.spec.ts - run against the pre-change rule, modelled
exactly (the FIRST failed poll set `staleReason` from `handleError`'s generic fallback).
**2 failed**:
  - "one failed read says nothing" - `expected null, received "Something went wrong. Please try
    again."` That is the reported defect in one line: the screen was correct, the order was safe,
    and the application raised an alarm about neither.
  - "what it does say is the restaurant's sentence, not the runtime's" - the taxonomy fallback,
    which names nothing and asks a guest to retry something they did not do.

NOT OBSERVED FAILING: "a success resets the count" - the counter did not exist to reset, so there
was no pre-change behaviour to run it against. Asserted because the threshold is worthless if a
run of blips separated by successes ever accumulates into an alarm.

FAIL-FIRST: jalsa/tests/unit/free-a-table.unit.spec.ts - run against the pre-change tree (the Tables
permission group ended at `tables.transfer`; no floor view carried any notion of a releasable
table). **2 failed of 3**:
  - "there is a permission for freeing a table by hand" - `expected [..] to contain
    "tables.free"`. There was no such key, which is the whole of "there is no way we can free the
    table".
  - "a table held by an empty bill can be released" - `expected true, received false`.

NOT OBSERVED FAILING: "a table with food in the kitchen cannot be freed". It PASSED against the
pre-change rule, because that rule was `false` for every table — nothing could be freed, so
nothing unsafe could be freed either. Recorded honestly, and it is the assertion that matters most
in the file: it is the only thing between a tile on a floor grid and writing off a bill, and the
fix that made the other two pass is exactly the fix that could have broken it.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 (third) - adding an item was never immediate

FAIL-FIRST: jalsa/tests/unit/cart-draft.unit.spec.ts - run against the pre-change tree's own
rules, modelled exactly (a row's quantity was `item.inCart` and nothing else, no overlay existed,
and `runBusy` opened with `if (busy) return`). **3 failed**:
  - "a tap shows on the row before the server has confirmed it" - `expected 2, received 0`. The
    number under the guest's thumb was the last thing on the screen to move.
  - "the bar appears on the first add, not a round trip later" - `expected 1, received 0`. The
    Review order bar is gated on the count, so the first add left the screen looking inert.
  - "a second tap during a write is never silently dropped" - `expected "ran", received
    "dropped"`. This is the half that made it look erratic rather than merely slow.

NOT OBSERVED FAILING: jalsa/tests/functional/guest-total-visibility.functional.spec.ts, the
appended rung "a tap lands on the row at once, and a run of taps all count" - it cannot execute
here (no database egress; curl to the project REST endpoint returns 000). Its timeouts are
deliberately tight (400ms) so that it could not pass on the old write-then-wait behaviour, and
its last assertion covers the risk this fix INTRODUCES: the 200ms collapse window means the
screen can be ahead of the stored cart, and Send reads the stored cart, so a tap made just
before Send must still be in the round. First execution is the next CI run.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 (second batch) - closure path, tip, dashboard, discount

Repeated from `jalsa/TEST_SUMMARY.md` because this is the ledger the pre-commit guard at this
repository root reads.

FAIL-FIRST: jalsa/tests/unit/write-echo.unit.spec.ts - against the pre-change rules (`send`
posting then calling `refreshNow()` unconditionally; four fixed tip presets; the upsell screen
navigating away on the first add). **3 failed**: `expected ["POST"], received ["POST","GET"]`;
`expected "upsell", received "tip"`; `expected true, received false`.

FAIL-FIRST: jalsa/tests/unit/discount-mirror.unit.spec.ts - against the pre-change rules (two
independent boxes; preview = the sum of both). **3 failed**: `expected {pct:"10",flat:"166"},
received {pct:"",flat:""}`; the same the other way round; and `expected 166, received 332` — the
double-discount that is the reason one of the two boxes had to become a readout.

FAIL-FIRST: jalsa/tests/functional/closure-upsell-tip.functional.spec.ts - the database is
unreachable on this container (curl to the project's REST endpoint returns 000) and the first
assertion fails with `unreachable-guest`. The file goes RED rather than silent.

NOT OBSERVED FAILING: jalsa/tests/functional/closure-upsell-tip.functional.spec.ts (every
behavioural assertion) - not executable here at all; the first CI run is their first execution.

NOT OBSERVED FAILING: the owner Dashboard move - placement only, no rung added, recorded rather
than left silent.

---

## FAIL-FIRST EVIDENCE - 2026-09-12 - the guest's order total, the footer, the categories

Two new specs in the app (`jalsa/`). The app's own ledger, `jalsa/TEST_SUMMARY.md`, carries the
same entries alongside the gate run they belong to; they are repeated here because this is the
ledger the pre-commit guard at this repository root reads.

FAIL-FIRST: jalsa/tests/unit/guest-features.unit.spec.ts - run against the PRE-change tree's
own rules, modelled exactly (the owner panel's `checked={values[key] !== false}` and a
DEFAULT_FEATURES literal with no `orderTotal` in it). **3 failed**:
  - "an unsaved feature resolves to its own default, not to 'on'" - expected false, received
    true. The panel drew every unsaved key as ON, unconditionally.
  - "the owner switch and the guest phone agree about an unsaved feature" - expected false,
    received true. The switch said the guest could see their total while the phone showed none.
    That disagreement across the server boundary is what the shared module exists to prevent.
  - "the order total is off until someone turns it on" - expected false, received undefined.
    There was no such default to read.

FAIL-FIRST: jalsa/tests/functional/guest-total-visibility.functional.spec.ts - on this build
container, where the database is unreachable (curl to the project's REST endpoint returns 000),
the first assertion fails with `unreachable-guest` rendered instead of the welcome screen. The
file goes RED rather than silent where it cannot run, which is the property that matters for a
spec whose real execution is in CI.

NOT OBSERVED FAILING: jalsa/tests/functional/guest-total-visibility.functional.spec.ts (every
behavioural assertion - default hidden, tick reveals, choice survives navigation, nothing under
the bar, every category reachable in one tap, the thumbnail holds its space) - they cannot be
executed here at all, for the reason above. The first CI run against the test project is their
first execution, and its log is the evidence to record in the change that proves it green. Two
of them are known red on the pre-change tree by inspection of the diff - there was no
`guest-menu-total-toggle` element to find, and the bar overlapped its own totals card - but
inspection is a weaker claim than a recorded run, which is why it is written here as one.

---

## Test project seeded and the reset interlocks proven - 2026-09-11

Supabase project uxmyomxtosjlkvjxnvpy (JalsaRestaurant-test, ap-southeast-2) created on the
user's free-tier confirmation ($0/month, second of two free projects) and seeded with the four
migrations verbatim. Verified by SQL: restaurant 1, tables 20 (A5 active), menu items 57,
staff 27 (10 with PIN, all provisional), permission rows 278, settings 11, tip options
[0,10,20,30], counters bill 1041 / kot 105 / group 7, bills 0, sessions 0.

FAIL-FIRST: jalsa/scripts/reset-test-db.mjs - all four interlocks observed refusing with exit 2
BEFORE any network call: APP_ENV=development -> `APP_ENV is "development", not "test"`;
RESET_TEST_DB=no -> `RESET_TEST_DB is not "yes"`; the development/production ref
yxgxmbyilpivbmeemqkp -> `is the development/production project. This script must never touch
it`; empty SUPABASE_SECRET_KEY -> refused. With all four satisfied for the TEST ref it got past
every interlock and failed only at `deleting bill: TypeError: fetch failed` - this container's
egress policy - which is the proof the deny-list ALLOWS the test project.

Spec correction before first run: the seed's first tip option is 0, so "click the first chip"
would have chosen a zero tip that addTip drops; the spec now chooses guest-tip-20 and asserts
tipChosen === 20. Found by reading the seed, not by a run - recorded so the first CI run is not
credited with a defect the fixture already revealed.

## Guest journey spec - 2026-09-11 - written, not yet executed against data

Runs ONLY against a dedicated test project, reset to its seed first by
jalsa/scripts/reset-test-db.mjs (refuses the development/production project by ref, refuses
without APP_ENV=test and RESET_TEST_DB=yes). Issue #3, row 1.

FAIL-FIRST: jalsa/tests/functional/guest-journey.functional.spec.ts - run first on the build
container, where the database is unreachable: the first assertion (`guest-welcome` visible)
fails with `unreachable-guest` rendered instead. Proves the file goes red, not silent, where it
cannot run.

NOT OBSERVED FAILING: jalsa/tests/functional/guest-journey.functional.spec.ts (every data
assertion - round present in state, status payment_requested, tip recorded, second phone joins
the same bill) - they cannot be executed on the build container at all. The first CI run against
the test project is their first execution; its log is the evidence to record here in the same
change that proves it green. Until then this file has never been seen passing.


---

## Close-out - KL-1 - 2026-09-11 - run 34577750747 on claude/close-kl1-kl3 @ 5e49d73

304 passed, 0 skipped, 0 failed. `reachability.functional.spec.ts` green on all six functional
projects; zero unreachable/unseeded errors from the configured instance. KL-1 CLOSED on this run.
The residual - the data journeys still have no specs - is a coverage gap, recorded as such.

---

## Close-out - KL-1 and KL-3 - 2026-09-11

KL-3 closed on CI run 34575687627 (298 passed, 0 skipped, `[tablet]` and `[mobile-ios]` present,
zero `SKIPPED:` lines). KL-1 could NOT be closed on the same run: `grep supabase.co` on its log
matches zero lines - nothing in the suite touched the database. The rung below is what makes the
claim true; KL-1 closes on the first green run that includes it.

FAIL-FIRST: jalsa/tests/functional/reachability.functional.spec.ts - run first on the build
container, where egress to *.supabase.co is refused by policy: `expect(locator).toBeVisible()
failed - Locator: getByTestId('guest-unknown-table') - element(s) not found` after the 8s wait;
the page rendered `unreachable-guest` instead. That is the pre-fix state of KL-1 observed by the
assertion written to close it. The file must go red, never skip, wherever the database cannot be
reached; it is expected green only in CI.


---

## Review run - Track R - 2026-09-11 - VERDICT: PASS

Post-generation review of the generated Jalsa application. Framework `audit:all` 10/10,
`guard:test` 10/10 (89 assertions, 6 new), fixtures green -> green, app gate PASS 11/11.

FAIL-FIRST: jalsa/tests/unit/refresh-gate.unit.spec.ts - "a refresh a person caused is never
dropped" was written against the behaviour `useLiveData` actually shipped with: a single
`inFlight` boolean and an unconditional `if (inFlight.current) return;`. Modelled exactly, it
fails - `begin(g)` true, `begin(g, true)` false, `end(g)` **false** where true is required, so
nothing ever re-runs the read. `expected true, received false`. That is a captain's round sent,
the screen refused its own confirmation for up to six seconds, and the obvious human response
being to press Send again. Fixed by src/hooks/refresh-gate.ts; the same run turned green.

NOT OBSERVED FAILING: jalsa/tests/unit/refresh-gate.unit.spec.ts ("a scheduled poll is dropped
freely") - it is the behaviour the old code already had. It is asserted so the fix above cannot
be implemented by making every refresh queue, which would rebuild the request pile-up the drop
existed to prevent.

FAIL-FIRST: scripts/audit-scope.test.sh - all six cases failed against the pre-scope audits,
which printed the OK line and nothing else. The load-bearing one is "the scope travels WITH the
verdict, whatever the verdict is": it was observed failing a second time mid-run, when adding
the test file itself turned the dead-weight audit BLOCKED and the assertion was still pinned to
the OK line. Both the audit (it caught its own new unreferenced script) and the test (it was
over-specified) were doing their jobs; the assertion is now verdict-agnostic.

FAILFIRST-NA: framework-upstream/** - every spec under this path is a READ-ONLY SNAPSHOT of
UniqBrio/custom-web-app-development-framework v1.35.0 (commit 4cdc7b4), copied verbatim so this
review could read the current canonical runbooks rather than this repository's v1.29.0 copy.
Nothing under that directory is executed, maintained, or authoritative here, and re-deriving
fail-first evidence for sixteen upstream specs would mean injecting sixteen defects into code
this repository did not write and does not run. See framework-upstream/README-SNAPSHOT.md.

> Guard G3 reads only the ROOT `TEST_SUMMARY.md`, so `jalsa/`'s own evidence is invisible to it
> and has to be summarised here as well. That is CAND-002 in `docs/registers/CANDIDATES.md`,
> parked at n=1 - and this run is its second sighting. It is now at n=2 and eligible for
> promotion through `workflows/promote.md`.


---

## Application run - jalsa - 2026-09-10 - VERDICT: PASS

Gate 11/11, 0 blocked. 252 assertions across three tiers, 8/8 audits clean.

**The full record for this run lives in `jalsa/TEST_SUMMARY.md`**, which is the append-only gate
log for that application. This block exists because guard G3 reads only the root file, and an
application in a subdirectory is a layout the guard does not yet understand - recorded as
CAND-002 rather than escaped with a token.

FAIL-FIRST: jalsa/tests/functional/signin.functional.spec.ts - "submits exactly once" failed on
its first run against shipped code: `expected 1, received 2`. PinSignIn called submit() inside a
setPin updater and React 19 invokes updaters twice under StrictMode, so every correct PIN made two
sign-in attempts. Fixed.

FAIL-FIRST: jalsa/tests/functional/keyboard-signin.functional.spec.ts - the same defect, found
independently by the keyboard route: `expected 1, received 2`.

FAIL-FIRST: jalsa/tests/functional/degraded.functional.spec.ts - every assertion failed before the
fix. `/t/A5` returned **500**: supabase-js's `TypeError: fetch failed` escaped a server component
and Next.js rendered its own error page in a guest's hand. Fixed with `attempt()` and
`UnreachableState`.

FAIL-FIRST: jalsa/tests/render/jalsa-surfaces.render.spec.ts - two dark-theme targets failed at
2.40:1, reporting colours in neither palette, because the theme was applied after navigation and
`transition-colors` was still running. The measurement was wrong, not the screen.

FAIL-FIRST: jalsa/tests/unit/{money,status,permissions,guest-phase}.unit.spec.ts - four mutations
observed failing; two of them are recorded with their own corrections, where the FIRST attempt did
not reproduce and was therefore not evidence.

NOT OBSERVED FAILING and FAILFIRST-NA entries for every remaining spec in that tree - including
the fifteen inherited from the scaffold, which this change did not write - are enumerated in
`jalsa/TEST_SUMMARY.md`.


> The run below is real — produced while this framework was being verified. It is BLOCKED rather
> than PASS because the build environment had no package registry, so the type, lint and test
> steps could not be obtained. That is the correct verdict: those classes were **not verified**,
> and reporting them as passing would be exactly the green-by-omission this design prevents.
>
> Note that the blocked steps name the reason, and that the four gates needing no dependencies —
> theme sync, contrast, theme assets, and colour literals — all ran and passed.

---

## Gate run - 2026-09-10 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 4.3s total - slowest G10 Backward compatibility (fixtures) (3.8s).

> **This run was avoidable.** The tree is byte-identical to the previous gate run, so this verdict was already known. The gate verifies a TREE, not a change: corrections landing in one commit share one verification, and only the last run describes what ships. Corrections in SEPARATE commits each need their own, so every commit is independently bisectable.

- **G1 Theme artifacts in sync** - PASS (76ms)
- **G2 Contrast (all tokens, both themes)** - PASS (71ms)
- **G3 Theme assets present per theme** - PASS (73ms)
- **G4 No hard-coded colours** - PASS (91ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (74ms)
- **G10 Backward compatibility (fixtures)** - PASS (3.8s)
- **G11 Wide tables are configurable** - PASS (73ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Cases added - 2026-09-10 - v1.29.0 (the six design directives)

Four new unit specs, 36 assertions, executed against the **tsc-compiled actual modules** with a
minimal `test`/`expect` harness, because this environment has no package registry and therefore
no Playwright runner. That substitution is stated rather than hidden: the specs are written for
`@playwright/test` and will run under `npm run test:unit` in any environment with dependencies
installed; what was verified here is the **logic**, not the runner.

FAIL-FIRST: starter/tests/unit/pricing.unit.spec.ts - with `payable` summed from the RAW line
values instead of the rounded rows, "THE ROWS SHOWN ADD UP TO THE TOTAL SHOWN" failed: three
rows of 33.34 under a total of 100.01. Fixed: 11 passed.

FAIL-FIRST: starter/tests/unit/loading.unit.spec.ts - with `resolveThresholds` returning the
configured value unordered, "a stalled threshold at or below the slow one is REPAIRED" failed
with `expected > 5000, got 1000` - the state carrying the only way out of the screen was
unreachable. Fixed: 7 passed.

FAIL-FIRST: starter/tests/unit/undo.unit.spec.ts - with `pushToast` returning an empty commit
list for its overflow, "AN OVERFLOWING QUEUE COMMITS THE OLDEST" failed with
`expected ["a"], got []` - a pending archive silently discarded. Fixed: 9 passed.

FAIL-FIRST: starter/tests/unit/selection.unit.spec.ts - with `reconcileSelection` keeping every
id regardless of the view, "a filter change drops what left the view, and SAYS how many" failed
with `expected ["r1","r2"], got ["r1","r2","r9"]` - a bulk action reaching a row the user could
no longer see. Fixed: 9 passed.

FAIL-FIRST: scripts/audits/check-column-control.mjs (gate change, so it carries cases) - the
detector counted `<th scope="row">` as a column, so a correct three-column table with a row
header was reported as four and demanded a column control. Observed BLOCKED on
`starter/src/components/PricingPanel.tsx|4` before the fix. After the fix, executed against
scratch fixtures: a 4-column table with a row header still BLOCKS (exit 2), an unmarked
4-column table still BLOCKS, and the 3-column table with a row header passes (exit 0). The gate
can still fire; it no longer pushes an accessibility regression to make itself green.

NOT OBSERVED FAILING: starter/tests/render/contrast.render.spec.ts (two tab targets added under
DR-3) - it needs a browser and a running application, and this environment has neither. The
token pair it asserts (`primarySurface` / `onPrimarySurface`) IS verified here, in both themes,
by G2.

---

## Gate run - 2026-09-10 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 4.1s total - slowest G10 Backward compatibility (fixtures) (3.6s).

> **This run was avoidable.** The tree is byte-identical to the previous gate run, so this verdict was already known. The gate verifies a TREE, not a change: corrections landing in one commit share one verification, and only the last run describes what ships. Corrections in SEPARATE commits each need their own, so every commit is independently bisectable.

- **G1 Theme artifacts in sync** - PASS (74ms)
- **G2 Contrast (all tokens, both themes)** - PASS (67ms)
- **G3 Theme assets present per theme** - PASS (64ms)
- **G4 No hard-coded colours** - PASS (69ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (67ms)
- **G10 Backward compatibility (fixtures)** - PASS (3.6s)
- **G11 Wide tables are configurable** - PASS (77ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

FAIL-FIRST: starter/tests/unit/audit.unit.spec.ts - 19 assertions executed against the
esbuild-compiled actual lib (19/19 pass). Two defects were INJECTED into
starter/src/lib/audit.ts and both were observed failing before revert:

  1. renderActor() returning 'System' for an unresolved actor - the RC-007 defect verbatim.
     Observed: FAIL "an UNRESOLVED actor never becomes System - it renders visibly wrong"
  2. sameValue() comparing arrays POSITIONALLY instead of as sets.
     Observed: FAIL "reordering a role list is NOT a change"

  Injected run: 17 passed, 2 failed. After revert: 19 passed, 0 failed.
  Harness: esbuild-compiled ESM + a minimal test shim, because this repository carries no
  node_modules; the same route v1.17.0/v1.18.0 took for their pure libs.

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.6s total - slowest G10 Backward compatibility (fixtures) (5.8s).

> **This run was avoidable.** The tree is byte-identical to the previous gate run, so this verdict was already known. The gate verifies a TREE, not a change: corrections landing in one commit share one verification, and only the last run describes what ships. Corrections in SEPARATE commits each need their own, so every commit is independently bisectable.

- **G1 Theme artifacts in sync** - PASS (130ms)
- **G2 Contrast (all tokens, both themes)** - PASS (129ms)
- **G3 Theme assets present per theme** - PASS (128ms)
- **G4 No hard-coded colours** - PASS (143ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (159ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.8s)
- **G11 Wide tables are configurable** - PASS (148ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.3s total - slowest G10 Backward compatibility (fixtures) (5.6s).

- **G1 Theme artifacts in sync** - PASS (112ms)
- **G2 Contrast (all tokens, both themes)** - PASS (111ms)
- **G3 Theme assets present per theme** - PASS (108ms)
- **G4 No hard-coded colours** - PASS (116ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (111ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.6s)
- **G11 Wide tables are configurable** - PASS (117ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.2s total - slowest G10 Backward compatibility (fixtures) (5.5s).

- **G1 Theme artifacts in sync** - PASS (109ms)
- **G2 Contrast (all tokens, both themes)** - PASS (107ms)
- **G3 Theme assets present per theme** - PASS (109ms)
- **G4 No hard-coded colours** - PASS (125ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (113ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.5s)
- **G11 Wide tables are configurable** - PASS (113ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.3s total - slowest G10 Backward compatibility (fixtures) (5.5s).

> **This run was avoidable.** The tree is byte-identical to the previous gate run, so this verdict was already known. The gate verifies a TREE, not a change: corrections landing in one commit share one verification, and only the last run describes what ships. Corrections in SEPARATE commits each need their own, so every commit is independently bisectable.

- **G1 Theme artifacts in sync** - PASS (124ms)
- **G2 Contrast (all tokens, both themes)** - PASS (138ms)
- **G3 Theme assets present per theme** - PASS (130ms)
- **G4 No hard-coded colours** - PASS (121ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (122ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.5s)
- **G11 Wide tables are configurable** - PASS (117ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.1s total - slowest G10 Backward compatibility (fixtures) (5.4s).

- **G1 Theme artifacts in sync** - PASS (111ms)
- **G2 Contrast (all tokens, both themes)** - PASS (107ms)
- **G3 Theme assets present per theme** - PASS (108ms)
- **G4 No hard-coded colours** - PASS (117ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (112ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.4s)
- **G11 Wide tables are configurable** - PASS (111ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.3s total - slowest G10 Backward compatibility (fixtures) (5.6s).

- **G1 Theme artifacts in sync** - PASS (109ms)
- **G2 Contrast (all tokens, both themes)** - PASS (109ms)
- **G3 Theme assets present per theme** - PASS (116ms)
- **G4 No hard-coded colours** - PASS (122ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (118ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.6s)
- **G11 Wide tables are configurable** - PASS (116ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.3s total - slowest G10 Backward compatibility (fixtures) (5.5s).

- **G1 Theme artifacts in sync** - PASS (113ms)
- **G2 Contrast (all tokens, both themes)** - PASS (155ms)
- **G3 Theme assets present per theme** - PASS (111ms)
- **G4 No hard-coded colours** - PASS (123ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (115ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.5s)
- **G11 Wide tables are configurable** - PASS (112ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 7.0s total - slowest G10 Backward compatibility (fixtures) (6.3s).

- **G1 Theme artifacts in sync** - PASS (120ms)
- **G2 Contrast (all tokens, both themes)** - PASS (123ms)
- **G3 Theme assets present per theme** - PASS (110ms)
- **G4 No hard-coded colours** - PASS (122ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (130ms)
- **G10 Backward compatibility (fixtures)** - PASS (6.3s)
- **G11 Wide tables are configurable** - PASS (153ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.2s total - slowest G10 Backward compatibility (fixtures) (5.5s).

- **G1 Theme artifacts in sync** - PASS (110ms)
- **G2 Contrast (all tokens, both themes)** - PASS (110ms)
- **G3 Theme assets present per theme** - PASS (107ms)
- **G4 No hard-coded colours** - PASS (122ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (115ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.5s)
- **G11 Wide tables are configurable** - PASS (114ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.1s total - slowest G10 Backward compatibility (fixtures) (5.4s).

- **G1 Theme artifacts in sync** - PASS (110ms)
- **G2 Contrast (all tokens, both themes)** - PASS (109ms)
- **G3 Theme assets present per theme** - PASS (108ms)
- **G4 No hard-coded colours** - PASS (119ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (110ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.4s)
- **G11 Wide tables are configurable** - PASS (118ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.2s total - slowest G10 Backward compatibility (fixtures) (5.5s).

- **G1 Theme artifacts in sync** - PASS (115ms)
- **G2 Contrast (all tokens, both themes)** - PASS (115ms)
- **G3 Theme assets present per theme** - PASS (108ms)
- **G4 No hard-coded colours** - PASS (118ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (112ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.5s)
- **G11 Wide tables are configurable** - PASS (113ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.
Time: 6.1s total - slowest G10 Backward compatibility (fixtures) (5.4s).

- **G1 Theme artifacts in sync** - PASS (110ms)
- **G2 Contrast (all tokens, both themes)** - PASS (106ms)
- **G3 Theme assets present per theme** - PASS (105ms)
- **G4 No hard-coded colours** - PASS (117ms)
- **G5 Types** - BLOCKED (-) - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED (-) - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED (-) - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED (-) - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS (113ms)
- **G10 Backward compatibility (fixtures)** - PASS (5.4s)
- **G11 Wide tables are configurable** - PASS (112ms)

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-08 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS
- **G10 Backward compatibility (fixtures)** - PASS
- **G11 Wide tables are configurable** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-09-04 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS
- **G10 Backward compatibility (fixtures)** - PASS
- **G11 Wide tables are configurable** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-08-30 - VERDICT: BLOCKED

Steps: 7 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS
- **G10 Backward compatibility (fixtures)** - PASS
- **G11 Wide tables are configurable** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-08-30 - VERDICT: BLOCKED

Steps: 6 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS
- **G10 Backward compatibility (fixtures)** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-08-30 - VERDICT: BLOCKED

Steps: 6 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS
- **G10 Backward compatibility (fixtures)** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-08-28 - EVOLUTION RELEASE (v1.1.0) - VERDICT: PASS (framework-runnable classes)

Change under test: EVOLUTION_PLAN.md implementation - lineage, upgrade, promote, fixtures,
conformance, backward-compat, quadruple close-out.

### New behaviour rungs + FAIL-FIRST evidence
FAIL-FIRST: scripts/upgrade.test.sh - injected "review files copied like pristine" into
upgrade.mjs -> 3 cases red ("the app's edit SURVIVED", "incoming copy staged", "incoming copy is
the NEW seed"); injected "dirty-tree check disabled" -> "apply REFUSES a dirty tree" red
(expected 2, got 0). Both injections reverted; suite green (18/18).
FAIL-FIRST: scripts/audits/check-backward-compat.mjs - injected the pre-fix RC-005 behaviour
(adopted-modified not sticky) into lib/lineage.mjs -> "fixture diverged: required PASS, got
FAIL". Reverted; audit green.
FAIL-FIRST (inherent): scripts/conformance.mjs was observed failing on its FIRST run against
the real defects RC-005 and RC-006 - the red output preceded both fixes.

### Execution ledger (framework scope)
| suite | cases | pass | fail |
|---|---|---|---|
| upgrade/lineage (upgrade.test.sh) | 18 | 18 | 0 |
| conformance fixtures | 3 fixtures / 10 checks | 10 | 0 |
| backward-compat | 3 verdicts | 3 | 0 |
| guard reachability + adapter | 19 | 19 | 0 |
| theme/audit gates | 8 | 8 | 0 |

### Registry delta
Framework-level executable cases added: upgrade.test.sh (18), conformance checks (10),
compat audit (3). App-level registry: N/A - framework repo carries executable rungs, per
FRAMEWORK_MANIFEST. RC-005 and RC-006 appended to the root-cause register.

---

## Gate run - 2026-08-28 - VERDICT: BLOCKED

Steps: 5 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-08-28 - VERDICT: BLOCKED

Steps: 5 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - no local "tsc" - not fetched from the registry on purpose. Run `npm install` (provides typescript), or state why this class is unverified.
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-08-28 - VERDICT: BLOCKED

Steps: 5 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - toolchain not installed: no local "tsc" under Custom-Web-App-Development-Framework. Run `npm install` (provided by typescript), or state why this class is unverified. Not fetched from the registry on 
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

## Gate run - 2026-08-28 - VERDICT: FAIL

Steps: 5 pass, 1 fail, 3 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - FAIL

```
exit 1
```

- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS

_Merge blocked. Every FAIL above must resolve. No partial merges._

---

## Gate run - 2026-08-28 - VERDICT: FAIL

Steps: 4 pass, 2 fail, 3 blocked.

- **G1 Theme artifacts in sync** - FAIL

```
BLOCKED: 2 generated theme file(s) are stale or hand-edited.
```

- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - FAIL

```
exit 1
```

- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS

_Merge blocked. Every FAIL above must resolve. No partial merges._

---

## Gate run - 2026-08-28 - VERDICT: BLOCKED

Steps: 5 pass, 0 fail, 4 blocked.

- **G1 Theme artifacts in sync** - PASS
- **G2 Contrast (all tokens, both themes)** - PASS
- **G3 Theme assets present per theme** - PASS
- **G4 No hard-coded colours** - PASS
- **G5 Types** - BLOCKED - tooling unavailable - npm error code E403
- **G6 Lint** - BLOCKED - prerequisite G5 did not pass
- **G7 Unit + pure specs** - BLOCKED - prerequisite G5 did not pass
- **G8 Functional / integration** - BLOCKED - prerequisite G5 did not pass
- **G9 Automation addressability** - PASS

_One or more classes could NOT be verified. This is a decision for the owner, not a pass. Name the accepted IDs in writing or make the class runnable._

---

