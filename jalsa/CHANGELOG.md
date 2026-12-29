# Changelog

## Unreleased

### Fixed — 28-Dec-2026 — Thermal tickets print completely and cut only after the final line

- **Automatic Paper Cutting** is now available in both printer configure screens. It is ON by default for existing and new printers; turning it OFF sends no ESC/POS cut command, so the operator can tear the ticket manually.
- Kitchen tickets, bills and test prints now keep every item, special instruction, note and wrapped line before the final paper feed and optional cut. 58 mm and 80 mm layouts keep their existing widths.
- The Windows Print Bridge now sends RAW printer jobs in complete chunks and continues after a partial `WritePrinter` response. It does not treat Windows queue acceptance as proof of physical printing.
- Physical printing on a Retsol RTP82 remains hardware verification; the exact byte sequence and transport are automated and pinned, but real paper output must be checked on the printer.

### Applied — 29-Oct-2026 — The 27-October database updates are live on the development database

- **The database updates that were waiting for approval are now applied:** screens stop refreshing when a check found nothing to change, four internal functions are locked to the right schema, the fairer sign-in limit is on, and every table states that only this application's server may read or change it. Checked afterwards on the live database; nothing on any screen changes.

### Safer — 27-Oct-2026 — The database keeps working after Supabase's 30-October change (requests/2026-10-27-supabase-data-api-grants.md)

- **Database update ready for the owner to apply** (not applied yet): every table now states, in the database itself, that only this application's server may read or change it. From 30 October Supabase stops granting that by default, so without this a new or rebuilt database (production, a test copy) would have refused the app everything and every screen would have shown "We cannot reach the till just now". Nothing changes on any screen; the browser's keys, which the app never uses, are now refused outright.

### Faster and safer — 27-Oct-2026 — Fewer database calls, a fair sign-in limit, a quicker Menu (docs/audit/PERFORMANCE_OPTIMIZATION_REPORT.md)

- **A guest's quick taps on + all count.** Tapping + slowly enough that the first tap was already saved could make the row jump back and lose a tap (three taps showed 2). Every tap now counts.
- **Screens ask the database less.** The menu, the settings and the restaurant details are kept between refreshes until they actually change, so the owner console asks 25 questions instead of 31, a captain's phone 10 instead of 14 and a guest's phone 8 instead of 12. Change a dish and every screen shows it on its next refresh, as before.
- **The owner console no longer waits on the print computer's printer list**, or on the once-a-minute check for stuck kitchen tickets, before it opens.
- **The Menu opens faster on a slow phone.** The first screenful of dishes appears straight away and the rest follow a moment later, below the fold. On a slow phone the tap now reaches the screen in about 0.36 s instead of 0.47 s. Nothing on the screen looks different.
- **Signing in: wrong PINs are limited per network, not for everyone at once.** Only PINs that did not work count, so a whole shift signing in together is never stopped. A phone or a computer that keeps guessing is stopped after five wrong PINs for 15 minutes (the restaurant's own wifi gets ten). The keypad says how long to wait. *Takes effect once the owner applies the new database update; until then the old limit stays.*
- **A page on another website cannot make changes here**, even in a browser that would send our sign-in along.
- **Database updates ready for the owner to apply** (not applied yet): screens stop refreshing when a check found nothing to change; four internal functions are locked to the right schema; the new sign-in limit.

### Faster — 26-Oct-2026 — Sign-in on a slow phone, and screens rebuilt for nothing (docs/audit/NAVIGATION_*)

- **The PIN keypad shows when it is ready.** On a slow phone the keypad appears about a second before it works. Taps made in that second used to vanish without a sign, so a PIN could be sent with a digit missing — or not sent at all, and the screen just waited. The keys are now dimmed until they work, then light up. On a modelled Indian 4G phone, sign-ins that reached their screen went from 10 in 20 to 20 in 20, in each of three runs. Both keypads: signing in, and choosing your own PIN.
- **The owner console and the captain's floor no longer rebuild themselves straight after opening.** Signing in, opening or refreshing either one used to load its whole screen a second time a few seconds later. In the console's first minute that is 76 database requests down to 22.
- **An empty print check no longer makes every screen reload.** A once-a-minute check for stuck kitchen tickets moved the "something changed" counter even when it found nothing, so every open console and captain phone reloaded its whole screen each minute. It now only writes when there is something to fix.
- **Signing in no longer waits for its own record.** The "signed in" entry in the audit log is still written, just after the screen opens rather than before.

### Security — 26-Oct-2026 — Audit fixes (docs/audit/)

- **The shared setup PIN no longer signs anybody in.** `1234` (and `0000`, `1111`, `4321`) are refused at the keypad with the usual "That PIN did not work". Four accounts were still on `1234`; until the owner issues each of them a PIN (Staff → Generate PIN), they cannot sign in. Before this, anyone who typed `1234` could take one of those accounts over.
- **An issued PIN opens only "Choose your own PIN" — now on every screen's data as well as its buttons.** The floor, the console, reports, table codes and the print-computer download refuse it too.
- **Reports and ledgers are read in full.** The sales report, expenses and net, the tip ledger and the expense ledger stopped at the first 1,000 rows without saying so. They now read every row. Nothing changes until a range holds more than 1,000.
- **Pages cannot be shown inside another site's frame**, and the browser is told not to guess file types or send full addresses to other sites.
- An issued PIN is drawn from a secure random source; the entrance-queue cookie is sent over HTTPS only.
- Next.js 16.4.2 and zod 4.6.7 (published security advisories, three of them critical for Next.js). `npm audit`: 0 vulnerabilities.

### Added — 22-Oct-2026 — Enable KOT Printing and Enable Invoice Printing

- **Settings → Printers & machines → Overview** has two switches, **Enable KOT Printing** and **Enable Invoice Printing**. Both are on unless you turn them off, so printing works as before. Each switch works on its own: turning one on or off does not change the other. Both print on the printers you have already set up. A printer set to print kitchen tickets and bills prints both. There is no second printer setting.
- **KOT printing on:** every new KOT prints by itself, with no question.
- **KOT printing off:** after a round is sent, the screen asks **Do you want to print this KOT?** **Print KOT** prints that KOT only, once. **Skip** prints nothing. Neither changes the switch, so the next KOT asks again. A round from a guest's phone is not printed. It shows **Not printed**, and staff can use **Print KOT** on the round in place of Reprint.
- **Invoice printing on:** the invoice prints by itself once the payment is recorded.
- **Invoice printing off:** after the payment is recorded, the screen asks **Payment successful. Do you want to print the invoice?** **Print Invoice** prints that bill's invoice only, once. **Skip** prints nothing. The switch does not change, so the next payment asks again. An invoice is never printed for a bill that is open, waiting for payment, or cancelled.
- A second tap, a retried request or a second screen never prints the same KOT or invoice twice. It is told the ticket was already sent.

### Fixed — 22-Oct-2026 — A print problem no longer looks like a failed order or payment

- If a KOT or an invoice could not be sent to the printer, the round or payment is still saved. Before, the screen said "did not go through", which invited a second tap. Now the screen says the order or payment went through and the ticket did not print. A round shows **Print failed**, with Reprint. Recording a payment also clears the counter's "Bill requested" notice, as it should.

### Added — 02-Oct-2026 — One printer for kitchen tickets and bills

- **Settings → Printers → Configure** (and Map printer): **Use for** has two chips, **Kitchen tickets** and **Bills**. Choose one or both. A restaurant with a single printer sets both, and that printer prints every KOT and every bill.
- **Default** chips choose which printer is the default for kitchen tickets and which for bills. Choosing a default on one printer takes it off any other.
- Two printers (kitchen + counter) route exactly as before. A bill is never sent to a kitchen-only printer, and a KOT never to a bills-only one. Turning on **Bills** for the main kitchen printer does not move dishes no station claims to a station printer (such as the Tandoor).
- Mapping a second role onto a Windows printer that is already in use adds the role to it. It no longer removes the other mapping without asking. Only **Change** replaces a mapping.

### Added — 02-Oct-2026 — Takeaway

- **Dashboard** and **Live orders** have a **Takeaway** button. It opens the same menu sheet as a table's new round, with no table to choose. The order is a real takeaway order with no table attached; no dummy table is used.
- **Packaging Charges**: typed for each takeaway, in whole rupees, 0 or more. There is no fixed price, rate or default: one order can carry ₹20, the next ₹100, another nothing. It is stored with that order's bill. It is a separate line on the bill, not a dish. It is never discounted, and it is never counted as item sales in Reports. It can be changed while the takeaway is open, but not once the guest has asked to pay.
- Kitchen tickets and bills for a takeaway print **TAKEAWAY** at the top and name no table. Live orders, Dashboard, Payments and the bill say **TAKEAWAY** where a table name would be.
- **Reports → Sales** gains **Dine-in and takeaway**: orders, income and packaging for each, adding back to total sales. **All orders** can be filtered by order type. A takeaway is not counted as a cover.
- **GST is charged on the food only.** The packaging charge is added after GST and is never taxed: ₹1,000 of food, ₹50 GST and ₹75 packaging come to ₹1,125. Settings → Tax & GST says so; there is nothing to configure.
- **Reports → GST and non-GST**: **Net** is the food GST was charged on. Packaging charges are shown separately as not taxed, so gross is net plus GST plus packaging.

### Changed — 02-Oct-2026 — How did you hear about us? answers are kept

- Answers are now kept as their own records. **Mark free**, a guest moving tables, and a deleted bill or table no longer erase them, and a later visit does not overwrite an earlier one. Every answer already saved is carried over.
- A guest whose phone joins a table after its first round is asked once, on the order screen. **Not now** puts the question away for that phone.
- **Reports → Sales** shows the answers over the selected range (Last 7 days, Last 30 days, This month, or Custom) as **Total guest responses**. Spellings that differ only in capitals, spacing, punctuation or a plural are counted together. Nothing else is merged.

### Fixed — 02-Oct-2026 — Printing

- **Print elsewhere** on a ticket that is waiting, or that failed, now cancels the original as part of the same step. The round can no longer print twice: the first printer cannot print it when it comes back, and the original cannot be retried. A cancelled ticket reads **Sent elsewhere**, and a failed one keeps its error in the note. A ticket that is printing at that moment, or was already sent elsewhere, is refused. A ticket that already printed is never cancelled; the new copy is marked a reprint, and so is a copy of a ticket that was already a reprint. Sending a bill elsewhere needs **Reprint a bill** as well.
- **Retry** is refused while a print computer is printing the ticket. Before, it could put the ticket back in the queue, and a second computer could print it.
- A ticket held by a print computer that stopped responding is now released automatically within about a minute, while the owner console or any print computer is open. Before, it stayed on **Sending…**.
- **Payments → a closed bill → Reprint on bill printer** sends a second copy to the bills printer with **\*\*\* REPRINT \*\*\*** at the top. It needs the **Reprint a bill** permission. It records nothing on the bill and takes no payment.

**Technical.** Four migrations, which must be applied in this order before this code is deployed:
- `20261002090000_jalsa_printer_roles` (`printer.roles`, `printer.default_roles`)
- `20261002100000_jalsa_takeaway` (`bill.order_type`, `bill.packaging_charge`; `kot.table_id` nullable for takeaway only)
- `20261002110000_jalsa_guest_attribution` (`guest_attribution`, with backfill; `guest_session.heard_dismissed_at`)
- `20261002120000_jalsa_print_redirect` (`print_status` gains `cancelled`; function `redirect_print_job`)

### Added — 30-Sep-2026 — Catch Your Craving

- **While a round is being cooked**, the guest's order screen offers a short, optional game: dishes from your own menu fall, and the guest catches them on a plate. It lasts about 24 seconds, can be played twice, and "Maybe later" puts it away. It ends with at most two suggestions from your menu (a dessert or a drink first), which go into the guest's cart like any other dish. It disappears the moment the round is Ready.
- A Veg order only ever sees Veg dishes. Dishes with the KOT classification **Other** (a juice, a dessert) do not change which dishes a table sees; they fall, and are suggested, for Non-veg, Egg and mixed tables.
- **Add** puts the dish in the guest's cart and says "nothing sent to the kitchen yet"; the guest sends it the usual way. **Maybe later** or **Close** puts the game away for that round; the next round offers it again.
- **Settings → What the customer sees → While they eat → Catch Your Craving game while they wait for their food** switches it off. It is on by default.

### Added — 30-Sep-2026 — Delete beside each printer

- **Settings → Printers → Printers**: every printer row now has **Delete** next to **Configure**. It asks first, as the Delete inside Configure does.

### Fixed — 30-Sep-2026 — Switching a printer off and saving

- **Settings → Printers → Configure**: a kitchen printer set to Ethernet or Wi-Fi with no IP address typed in can now be switched off with **Use this machine** and saved. **Save changes** stayed grey before, without saying why. The IP address is asked for only while the machine is in use, so switching it back on still needs one.

### Changed — 30-Sep-2026 — a + on every box where you can add your own

- **How did you hear about us?** (the guest's welcome screen) now shows a **+** in the box. Tapping it opens the list with the cursor ready, and the list ends with **Not listed? Type your own answer.** Whatever the guest types — "Coming due to my favourite menu" — is offered as **⊕ Add "…"**, and tapping **+** again adds it too.
- The same **+** and hint ("Not listed? Type the name to add it.") appear on every box that can take a new value: menu category, food type, expense category, printer station, default station. Search-only boxes (printer route, reassign staff) have none. Once a box holds a choice and is closed, the **+** steps aside so the choice keeps its full width.
- Fixed while doing it: tapping inside one of these boxes while typing used to empty it, and the **˅** could not close an open list. Both now behave.
- The three other screenshots in the same message (Reissue PIN failing, a seated queue party not taking the table, a closed-queue scan) were taken on 19-Sep and were fixed on 24-Sep; see `requests/2026-09-30-four-screenshots.md` for the evidence.

### Added — 28-Sep-2026 — Delete a table

- **Settings → Tables & QR → Edit** now has **Delete**, with a confirmation. A table that has never had a bill (added by mistake, never used) is deleted and its code stops working. A table that has had a bill is refused with "switch it off instead", so old bills and reports keep their table. On 28-Sep that is A1, A4, A5, A7, N3, N4 and N5; the other 13 can be deleted.

### Added — 28-Sep-2026 — Food Types of your own, each with a KOT classification

- **Menu → Food types.** Add Fish, Dessert, Juice, Seafood or anything else. Each type has a **name** (what you and guests see) and a **KOT classification**: Veg, Non-veg, Egg, or Other (no KOT classification). The classification decides which ticket a dish prints on when the veg/non-veg split is on, and the band it sits under on the KOT. Non-veg prints on the non-veg ticket; Veg, Egg and Other print on the veg-side ticket, under their own band (Other prints under **OTHER**).
- **Add item** and **add a dish while ordering** pick the Food Type the way Category is picked: search, or type a new name and choose its classification before it is saved. Renaming or re-classifying a type (Menu → Food types) applies to every dish of that type; tickets already printed are not changed.
- Guests' search finds dishes by their Food Type name, and the menu shows it. The Veg / Non-veg / Egg diet chips keep working by classification.
- Reports gain **What sold by food type**.
- Existing dishes keep exactly what they were: every restaurant starts with Veg, Non-veg and Egg, and each dish is linked to the matching one.

**Technical.** Migration `20260928090000_jalsa_food_type_master.sql`: enum `food_type` gains `other`; new table `menu_food_type` (name, `kot_class`); `menu_item.food_type_id`, with triggers that derive `menu_item.food_type` from it and propagate a re-classification; `kot_item.food_type_name` snapshot. Must be applied before this code is deployed.

### Added — 28-Sep-2026 — "Mark it clear" on the owner console

- A table showing **Needs clearing** on the owner dashboard now offers **Mark it clear** to anyone holding `tables.clear` (the owner, captains, waiters). It is the same verb the captain's To clear list has always sent, through a new `clear-table` action on the owner route, guarded in `clearTable` like everything else. Until now the console showed the state and offered nothing; Mark free is a different operation (`tables.free`, for a table holding an empty bill or a phone's cart) and is not offered on a released table.

### Changed — 25-Sep-2026 — the rest of the correction list

**For Javeed.**
- **Owner console and staff app sign in separately.** Signing in on one no longer signs the phone
  in on the other, so a captain's handset never carries your name onto the floor. Everyone
  signed in, on either app, signs in once more after this update.
- **Add a dish while ordering.** On Add items (captain) and New round (owner), search for a dish;
  if it is not on the menu, tap **+ Add "…" to the menu**, give it a price, category and food
  type, and it goes on the menu and into the round. Only people allowed to add menu items AND set
  prices see it (captains only if you give them both). A name already on the menu adds that dish,
  unless it is sold out, which the screen says.
- **Sub-menus.** Menu → **Sub-menus**: put a category under another (e.g. Biryani under Main
  course). Reports then show **What sold by menu**, with sub-menus included, and each category
  shows which menu it sits under. Sales already recorded keep the menu they sold under.
- **Reissue PIN** now works on the live system (the old database function was removed).

**Technical.** Migration `20260925120000_jalsa_menu_sub_categories.sql` (applied to test, then
live); `20260917120000` applied to live. CI: Node 20 Windows-1252 decoding fixed; the two CI
workflows no longer cancel each other. RC-025, RC-026, RC-027.
### Changed — 25-Sep-2026 — the 40-item correction list

**For Javeed — printers.**
- **Printers** lists every printer, each with **Added on**, **Last printed**, and a **Delete** that asks
  first and names the printer. Old tickets stay in History.
- The **10:15** you saw was not a print: it was the last time the kitchen PC checked in (10:15 pm on
  24-Sep). Bridges now say **Last ticket** and **last in touch**, each with its date.
- **Bills print in the order the items were ordered**, in clean columns — Item, Qty, Rate, Amount —
  with the totals lined up underneath and a large TOTAL that fits the paper. The big lines (the
  restaurant name, the KOT number) no longer run off the edge.
- **One bill format everywhere**: the counter printer, the preview, and **Print** on a bill all show
  the same invoice. It no longer counts a cancelled round.
- **Preview | Test Print** next to every printer, for a **KOT** or a **Bill**.
- **KOT template**: every line is **Off / On / Always on**. The restaurant's phone and address are
  now off on kitchen tickets.
- **Printing is faster** and uses the full paper width — this needs the new Jalsa Print Bridge
  (2.1.0) installed on the kitchen PC.
- As you asked: only **RP3160 GOLD(U) 1** is kept, and the four old disconnected bridges are
  removed. Its computer, **Kitchen PC**, still prints.

**Menu and routing.** Add Item takes a **photo** (PNG or JPEG, up to 1 MB), shown on the guest's
menu; **Food type** is searched like Category; each dish can have its own **Printer**. Routing lists
every dish with its own **Station** and **Printer**, and **Set all dishes to…** changes every
dish's station at once after asking. A new **category** can be given its printer. **Settings →
Printers & machines → Default station** decides where a dish goes when nothing else does.

**Tables and QR.** **Restaurant details → Logo**: upload your logo; it appears in the middle of
every QR code and at the door. **Scan to Block Your Table** is a poster for the entrance. **Zone**
is AC, Non-AC or Terrace. **Mark free** now only shows on a table that is holding something, and
after you press it the table reads Free (A5 fixed).

**Guests and payments.** When a guest asks to pay, the **captain** is told to see to the table and
the **bill counter** is told the bill is wanted — separately, once. **Share to WhatsApp** can send
straight to the guest's number. **Reports** show **Sales by day** and **Sales by category**. The
**Google review link** is checked before it is saved, and can be opened, shared and printed as a QR.

Not yet: nothing here has been printed on the TVS or opened on a phone from here — see the run
notes. The Google review link saved today is the placeholder from setup
(`https://g.page/r/jalsa-hosur/review`); replace it with your real one under Customer engagement.

### Changed — 24-Sep-2026 — the testing correction list

**For Javeed.**
- **Reports on Today** now says "No bills closed today", names the last bill and its day, and has
  a **View Yesterday** button. **Every "today"** — Payments, Dashboard, tips, printed tickets —
  now runs midnight to midnight in India, not from 5:30 am.
- **Income & expenses** (was Expenses): one date range, income from closed bills (tips left out),
  the expense ledger, and the net.
- **Uplift** shows how guests found Jalsa over the last 30 days.
- **Printers:** switching a printer off and saving now works for printers on the printing
  computer; a printer can be **deleted** (it asks first); a Windows printer shows **Change** and
  **Stop using**. A step-by-step install guide is in `docs/PRINT-BRIDGE-WINDOWS-INSTALL.md`.
- **Reissue PIN** works again, and the new PIN makes the person choose their own.
- **Seating from the queue** now opens the table's bill, so the table shows as taken everywhere.
  A **table code scanned while the queue is closed** shows a closed screen unless the table is
  already seated.
- **Welcome drinks** (Settings → Features): choose them once; the first order on a table offers
  one tap to add them.
- **Cash payments** show the change to hand back, and refuse a short payment.
- **Every KOT** says where it came from: Captain, Owner or Guest phone.

**For captains.** Tables waiting to be cleared are no longer listed as free. You can set the
**waiter** on your own bill. A table you open with nobody assigned becomes yours.

Not yet: none of this has been opened against the live database from here (the end-to-end tier
could not run). Sub-menu categories and a "favorite menu" quick add are not built — see the run
notes.

**Fixed — 24-Sep-2026 — Reports showed nothing, whatever dates you picked.** Every payment you
recorded was saved and the report was worked out correctly, but the Reports screen threw the
answer away and said "Nothing in this range" instead. It should now show the figures, and nothing
was lost: every bill closed since the start is still there. "Nothing in this range" now appears only
when the dates really have no bill and no expense. When a report cannot be shown (for example, a
role without access to sales), the screen now says why instead of a general message. The guest's
entrance queue had the same mistake: a guest whose queue closed after the page opened now sees
"We have stopped taking the queue" instead of "That did not go through."

Not yet: the corrected Reports screen has not been opened against real bills. To check it, open
Reports, pick 23-Sep and expect one bill, B-1044, paid by UPI.

### Added — 23-Sep-2026 — set up the thermal printer from Printers

**For Javeed.** A new **Printers** section on the console. Press *Connect Printing Computer*,
download Jalsa Print Bridge for Windows, run the installer on the computer the printer is plugged
into, and type the code the screen shows you — once. The computer then appears with the printers
Windows found on it; pick one, say which station it serves, press *Test Print*. Nothing to type
in the morning: the bridge starts with Windows and restarts itself. If it is switched off, not
running, or the printer is unplugged, the Printers screen says so in plain words. *Manage* still
opens the full print setup (templates, routing, history).

Not yet: none of this has been run on a Windows machine or a real TVS RP3160 — see KL-6 and KL-7.

**Fixed — 23-Sep-2026 — the installer would not start.** The first real Windows run of the download
stopped at once with a PowerShell error before asking for anything. The installer's text used an
arrow character that Windows read as a quotation mark. It now uses plain characters, and the
download is checked the way Windows will read it before it is built. Download the installer again
(Jalsa Print Bridge 2.0.1).

### Added — 10-Sep-2026 — the first build

**For a guest.** Scan the code on your table and the menu is on your phone: veg, non-veg and egg
marked, prices as printed, anything sold out shown as sold out rather than quietly missing. Order,
watch the kitchen work through it, add another round, ask for the bill when you are ready, leave a
tip if you want to, and pay a person. Your table's link keeps working if your phone dies, your
browser closes, or you hand it to whoever is paying.

**For a captain and a waiter.** Sign in with a four-digit PIN — everything you do that night is
recorded against your name. The floor, live, with what each table is waiting on. Take a round for a
table, change a quantity, cancel something before the kitchen starts, join two tables onto one
bill, reprint a ticket. A waiter sees the food and the status; the money stays with the captain and
the cashier.

**For Javeed.** Live orders across every table, closures with the payment mode and who recorded
them, the menu, the people and their permissions, the day's expenses, and an audit log of every
figure anyone changed. Table QRs, printable.

**Everyone's first sign-in.** The PIN you were given opens one screen: choose your own. Four digits
that are not a sequence and not four of the same. Nobody can see it afterwards, including Javeed —
if you forget it, he issues a new one.

**When the till cannot be reached.** Every surface now says so in a sentence, on the screen you
were on, and names what still works: the staff take your order the usual way. Previously the guest
surface showed a blank error page with no next step.

**Printing.** No printer has been connected yet, so every kitchen ticket is saved and then shown as
failed with a retry, rather than appearing to have printed. That is deliberate — a ticket that
silently did not print is the most expensive thing this application could hide.

### Not in this build
The entrance waitlist, the uplift report, the print-template designer, ranged reports and the HR
document pack. Each is named on the screen where it will live, rather than half-built.
