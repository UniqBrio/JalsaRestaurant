import { NextResponse } from 'next/server';
import { body, fail, handler, ok } from '@/lib/route';
import { PROVISIONAL_REFUSAL, actorFor, currentStaff, type SignedInStaff } from '@/lib/db/auth';
import { withState } from '@/lib/db/action-echo';
import { buildOwnerPayload } from '@/lib/db/owner-view';
import { publicConfig } from '@/lib/config';
import {
  cancelItem,
  changeQty,
  closeBill,
  completeRequest,
  detachTableFromBill,
  freeTable,
  cancelOrderAndFreeTable,
  moveOrderToTable,
  OrderNotLive,
  clearTable,
  ensureOpenBill,
  placeRound,
  placeTakeaway,
  openTakeawayFor,
  setPackagingCharge,
  reassignBillStaff,
  joinTableToBill,
  replyToSuggestion,
  reprintKot,
  printElsewhere,
  printInvoiceOnce,
  printKotOnce,
  reprintBill,
  retryPrintJob,
  setItemAvailability,
} from '@/lib/db/mutations';
import { newDishProblem, type NewDish } from '@/lib/new-dish';
import {
  addCategory,
  addDishWhileOrdering,
  setCategoryParent,
  SubMenuRefused,
  FoodTypeRefused,
  addFoodType,
  updateFoodType,
  setItemRouting,
  uploadImage,
  deleteExpense,
  issuePin,
  removeStaff,
  setOnDuty,
  setPermissions,
  settleTips,
  joinWaitlist,
  notifyWaitlist,
  seatWaitlist,
  removeFromWaitlist,
  upsertExpense,
  upsertMenuItem,
  upsertPrinter,
  testPrint,
  issueBridgeToken,
  issuePairingCode,
  savePrinterMapping,
  removePrinterMapping,
  deletePrinter,
  revokeBridgeToken,
  upsertStaff,
  upsertTable,
  deleteTable,
  deleteMenuItem,
  MenuItemRefused,
  writeEmployment,
  writeIdentity,
  writeSetting,
  PhotoRefused,
  setTakeawayPhoto,
} from '@/lib/db/owner-mutations';

type Action =
  | {
      action: 'close-bill';
      billId: string;
      mode: string;
      reference?: string;
      /* ONE discount, two views. The screen sends which box was typed and its value; the
         other figure is derived on the server, so the two can never disagree and the
         discount can never be taken twice. */
      discountType?: 'percentage' | 'amount';
      discountValue?: number;
    }
  | { action: 'change-qty'; kotItemId: string; qty: number }
  | { action: 'cancel-item'; kotItemId: string; reason: string }
  | { action: 'reprint'; kotId: string }
  /* The one-time Print from the prompts shown while automatic printing is off (22-Oct-2026). */
  | { action: 'print-kot'; kotId: string }
  | { action: 'print-invoice'; billId: string }
  | { action: 'complete-request'; requestId: string }
  | { action: 'join-table'; billId: string; tableId: string }
  | { action: 'add-round'; tableId: string; lines: Array<{ menuItemId: string; qty: number }> }
  /* Takeaway (02-Oct-2026): an order at no table. `packagingCharge` is whole rupees, typed. */
  | {
      action: 'takeaway';
      lines: Array<{ menuItemId: string; qty: number }>;
      packagingCharge?: number | string;
      note?: string;
    }
  /* More items for a takeaway already open - the parcel customer who adds a drink. */
  | { action: 'takeaway-round'; billId: string; lines: Array<{ menuItemId: string; qty: number }> }
  | { action: 'set-packaging'; billId: string; packagingCharge: number | string }
  | { action: 'free-table'; tableId: string }
  /* An order already with the kitchen, cancelled and its table freed together (07-Oct-2026). */
  | { action: 'cancel-free-table'; billId: string; tableId: string; reason?: string; note?: string; rounds?: number }
  /* A running order moved to another, free table - "A1 wants to sit at A2" (12-Oct-2026). */
  | { action: 'move-table'; billId: string; fromTableId: string; toTableId: string }
  /* A takeaway's photo: add or replace (`base64`), or remove (`remove: true`) (07-Oct-2026). */
  | { action: 'takeaway-photo'; billId: string; base64?: string; remove?: boolean }
  | { action: 'clear-table'; tableId: string }
  | { action: 'reassign-bill-staff'; billId: string; role: 'captain' | 'waiter'; staffId: string | null }
  | { action: 'reply-suggestion'; suggestionId: string; reply: string }
  | { action: 'set-availability'; itemId: string; available: boolean; reason?: string }
  | {
      action: 'upsert-item';
      id?: string;
      name: string;
      price: number;
      categoryId: string;
      foodTypeId: string;
      description?: string;
      imageUrl?: string;
      printerId?: string | null;
    }
  /* A dish off the menu for good, after the confirmation (12-Oct-2026). */
  | { action: 'delete-item'; id: string }
  | { action: 'add-category'; name: string; printerId?: string | null }
  | { action: 'add-food-type'; name: string; kotClass: string }
  | { action: 'update-food-type'; id: string; name: string; kotClass: string }
  | ({ action: 'add-dish' } & NewDish)
  | { action: 'set-category-parent'; categoryId: string; parentId: string | null }
  | {
      action: 'set-item-routing';
      itemIds: string[];
      all?: boolean;
      station?: string | null;
      printerId?: string | null;
    }
  | { action: 'upload-image'; folder: 'menu' | 'brand'; base64: string }
  | { action: 'upsert-table'; id?: string; name: string; zone: string; seats: number; active: boolean }
  | { action: 'delete-table'; id: string }
  | { action: 'upsert-staff'; id?: string; name: string; role: string; mobile?: string }
  | { action: 'issue-pin'; staffId: string }
  | { action: 'set-permissions'; staffId: string; granted: string[] }
  | { action: 'remove-staff'; staffId: string; reason: string }
  | { action: 'set-on-duty'; staffId: string; onDuty: boolean }
  | { action: 'write-setting'; key: string; value: Record<string, unknown> }
  | { action: 'test-print'; printerId: string; ticket?: 'kot' | 'bill' }
  | { action: 'write-identity'; patch: Record<string, unknown> }
  | {
      action: 'upsert-expense';
      id?: string;
      spentOn: string;
      category: string;
      note: string;
      amount: number;
      reason?: string;
    }
  | { action: 'delete-expense'; id: string; reason: string }
  | { action: 'settle-tips'; staffId: string }
  | { action: 'join-waitlist'; partySize: number; pair: string; phone?: string; source?: 'scanned' | 'walk_in' }
  | { action: 'notify-waitlist'; id: string }
  | { action: 'seat-waitlist'; id: string; tableId?: string }
  | { action: 'remove-waitlist'; id: string; reason: string }
  | {
      action: 'upsert-printer';
      id?: string;
      machineId: string;
      name: string;
      purpose: string;
      /** What it prints, and what it is the default for (02-Oct-2026). Optional for older clients. */
      roles?: string[];
      defaultFor?: string[];
      station: string;
      paperMm: number;
      autoCut?: boolean;
      connection: string;
      address: string;
      port: number;
      routes: string[];
      enabled: boolean;
    }
  /* No token in, and the token out is returned ONCE. See issueBridgeToken. */
  | { action: 'issue-bridge-token'; label: string }
  | { action: 'revoke-bridge-token'; tokenId: string }
  /* Pairing (23-Sep-2026). The code comes OUT once, like a token. The mapping names a queue the
     computer itself reported — the owner never types one, and the server checks it came from
     discovery. */
  | { action: 'issue-pairing-code'; label: string }
  | {
      action: 'save-printer-mapping';
      computerId: string;
      queueName: string;
      printerId?: string;
      name?: string;
      station?: string;
      paperMm?: number;
      autoCut?: boolean;
      purpose?: string;
      roles?: string[];
      /** The printer this queue printed as, when the owner pressed Change on it. */
      replacePrinterId?: string;
    }
  | { action: 'remove-printer-mapping'; printerId: string }
  | { action: 'delete-printer'; printerId: string }
  | { action: 'retry-print'; jobId: string }
  /* Print elsewhere. The printer is REQUIRED and comes from the operator: this is the one
     path to a machine other than the assigned one, and it exists so no automatic path has
     to. A redirect nobody asked for is indistinguishable, from a kitchen, from routing. */
  | { action: 'print-elsewhere'; jobId: string; printerId: string }
  /* A thermal copy of a settled bill, marked REPRINT. A print job and an audit row - nothing on
     the bill itself changes (02-Oct-2026). */
  | { action: 'reprint-bill'; billId: string }
  | { action: 'detach-table'; billId: string; tableId: string }
  | { action: 'write-employment'; staffId: string; patch: Record<string, string | number | null> };

/**
 * Everything the owner DOES.
 *
 * One identity check, one permission model, one audit obligation — the same reason the staff
 * surface has one. The permission for each verb lives in the mutation it calls, never here, so
 * this file cannot accidentally become a second, more generous, copy of the matrix.
 */
export const POST = handler(async (req: Request): Promise<NextResponse> => {
  const staff = await currentStaff('owner');
  if (!staff) return fail(401, { code: 'unauthenticated', message: 'Sign in with your PIN before doing that.' });
  // Rule 5, at the door and not only on the page (07-Oct-2026): see the staff action route.
  if (staff.provisional) return fail(403, { code: 'forbidden', message: PROVISIONAL_REFUSAL });
  const result = await perform(staff, await body<Action>(req));
  // The answer carries the console as it now stands (`action-echo.ts`). Unlike a captain, an
  // owner can change THEIR OWN standing — a permission, a PIN, removal — so the console is built
  // for whoever the database says is signed in now, with exactly the gate `/api/owner/state`
  // applies. Anyone who no longer passes it gets no console here; the phone's own re-read then
  // receives the same refusal it always would have.
  //
  // The check and the build run TOGETHER (requests/2026-09-24-app-feels-slow-measure-first.md):
  // the console depends on the person only for `me` and `grants`, which are taken from the fresh
  // check below, so a build begun with the pre-action identity is the same console. Someone who
  // fails the check still gets none - the build is simply discarded.
  return withState(result, async () => {
    const [now, built] = await Promise.all([currentStaff('owner'), buildOwnerPayload(staff, publicConfig.qrOrigin)]);
    if (!now || !now.grants.can('orders.view')) return null;
    return {
      ...built,
      me: { id: now.staffId, name: now.name, role: now.role, initials: now.initials },
      grants: now.grants.list(),
    };
  });
});

async function perform(staff: SignedInStaff, input: Action): Promise<NextResponse> {
  const actor = actorFor(staff);

  switch (input.action) {
    case 'close-bill': {
      // A cancelled order is refused in words (07-Oct-2026), never closed as if it were paid.
      const closed = await closeBill({
        billId: input.billId,
        mode: input.mode,
        ...(input.reference ? { reference: input.reference } : {}),
        ...(input.discountType && input.discountValue
          ? { discountType: input.discountType, discountValue: input.discountValue }
          : {}),
        actor,
      }).catch((err: unknown) => {
        if (err instanceof OrderNotLive) return err;
        throw err;
      });
      if (closed instanceof OrderNotLive) return fail(409, { code: 'conflict', message: closed.message });
      return ok(closed);
    }

    case 'change-qty':
      await changeQty({ kotItemId: input.kotItemId, qty: input.qty, actor });
      return ok({ done: true });

    case 'cancel-item':
      return ok(await cancelItem({ kotItemId: input.kotItemId, reason: input.reason, actor }));

    case 'reprint':
      await reprintKot({ kotId: input.kotId, actor });
      return ok({ done: true });

    // Guarded in the mutations (the grant, a round never printed, a bill already paid); each is
    // answered `already` rather than printed a second time.
    case 'print-kot':
      return ok(await printKotOnce({ kotId: String(input.kotId ?? ''), actor }));

    case 'print-invoice':
      return ok(await printInvoiceOnce({ billId: String(input.billId ?? ''), actor }));

    case 'complete-request':
      await completeRequest({ requestId: input.requestId, actor });
      return ok({ done: true });

    case 'join-table':
      await joinTableToBill({ billId: input.billId, tableId: input.tableId, actor });
      return ok({ done: true });

    case 'reassign-bill-staff': {
      const res = await reassignBillStaff({
        billId: input.billId,
        role: input.role,
        staffId: input.staffId,
        actor,
      });
      return ok({ done: true, tipMoved: res.tipMoved });
    }

    case 'add-round': {
      /* The owner's own way to start a round, for the walk-in nobody is on the floor for.

         It is the SAME operation the captain's phone performs: `ensureOpenBill` when the table
         has no bill, then `placeRound`. Not a second ordering path — a second implementation
         is how the two surfaces end up disagreeing about what a round costs. `source: 'owner'`
         is the only difference, and it is what the bill and every report already read to say
         where an order came from.

         No permission check here on purpose: `placeRound` demands `orders.add_items` for any
         non-guest source, and the rule belongs to the operation rather than to each door into
         it — the same argument `free-table` makes below. */
      /* Always `ensureOpenBill`: this door exists for a table with no bill. Adding to a bill
         that already exists is the captain's screen, and giving this verb a second mode nothing
         calls would be a branch no test ever walks. */
      const bill = await ensureOpenBill(input.tableId, { actor });
      const placed = await placeRound({
        billId: bill.id,
        tableId: input.tableId,
        lines: input.lines,
        source: 'owner',
        actor,
      });
      if (!placed.kotId) {
        return fail(409, {
          code: 'conflict',
          message: `Nothing was sent — ${placed.refused.join(', ')} ${placed.refused.length === 1 ? 'is' : 'are'} off the menu.`,
        });
      }
      // The bill id, because this call may have created it.
      return ok({
        kotCode: placed.kotCode,
        refused: placed.refused,
        billId: bill.id,
        kotId: placed.kotId,
        print: placed.print,
        ...(placed.printProblem ? { printProblem: placed.printProblem } : {}),
      });
    }

    case 'free-table':
      // Guarded in freeTable, not here: the permission and the "nothing with the kitchen" rule
      // are properties of the operation, and a second copy at a second entry point is how the
      // two eventually disagree.
      await freeTable({ tableId: input.tableId, actor });
      return ok({ done: true });

    case 'move-table': {
      // Guarded in moveOrderToTable (the grant, the ids) and in the database function it calls,
      // which moves the order and refuses a table that is not free, in one transaction.
      try {
        return ok({
          done: true,
          ...(await moveOrderToTable({
            billId: String(input.billId ?? ''),
            fromTableId: String(input.fromTableId ?? ''),
            toTableId: String(input.toTableId ?? ''),
            actor,
          })),
        });
      } catch (err) {
        if (err instanceof OrderNotLive) return fail(409, { code: 'conflict', message: err.message });
        throw err;
      }
    }

    case 'cancel-free-table': {
      // Guarded in cancelOrderAndFreeTable (both grants, the order's state, the table) and in the
      // database function it calls, which does the whole change in one transaction.
      try {
        const done = await cancelOrderAndFreeTable({
          billId: String(input.billId ?? ''),
          tableId: String(input.tableId ?? ''),
          reason: input.reason ?? null,
          note: input.note ?? null,
          expectedRounds: typeof input.rounds === 'number' ? input.rounds : null,
          actor,
        });
        return ok({ done: true, ...done });
      } catch (err) {
        if (err instanceof OrderNotLive) return fail(409, { code: 'conflict', message: err.message });
        throw err;
      }
    }

    case 'takeaway': {
      /* The same round the floor places - `placeRound` - on a bill at no table. Permissions are
         the operation's (`placeTakeaway` demands orders.create and orders.add_items), not this
         door's, for the reason add-round gives above. */
      const placed = await placeTakeaway({
        lines: input.lines,
        packagingCharge: Number(typeof input.packagingCharge === 'string' ? input.packagingCharge.trim() || 0 : input.packagingCharge ?? 0),
        source: 'owner',
        actor,
        ...(input.note ? { note: input.note } : {}),
      });
      if (!placed.billId) {
        return fail(409, {
          code: 'conflict',
          message: `Nothing was sent — ${placed.refused.join(', ')} ${placed.refused.length === 1 ? 'is' : 'are'} off the menu.`,
        });
      }
      return ok(placed);
    }

    case 'takeaway-round': {
      const bill = await openTakeawayFor({ billId: input.billId, actor });
      if (!bill) {
        return fail(409, { code: 'conflict', message: 'That takeaway is no longer open.' });
      }
      const placed = await placeRound({ billId: bill.id, tableId: null, lines: input.lines, source: 'owner', actor });
      if (!placed.kotId) {
        return fail(409, {
          code: 'conflict',
          message: `Nothing was sent — ${placed.refused.join(', ')} ${placed.refused.length === 1 ? 'is' : 'are'} off the menu.`,
        });
      }
      return ok({
        kotCode: placed.kotCode,
        refused: placed.refused,
        billId: bill.id,
        kotId: placed.kotId,
        print: placed.print,
        ...(placed.printProblem ? { printProblem: placed.printProblem } : {}),
      });
    }

    case 'set-packaging':
      return ok(await setPackagingCharge({ billId: input.billId, packagingCharge: input.packagingCharge, actor }));

    case 'clear-table':
      /* The same verb the captain's To clear list sends (28-Sep-2026): until now the console
         showed "Needs clearing" and offered nothing, while the owner held `tables.clear` with
         nowhere to use it. Guarded in clearTable, like free-table above. */
      await clearTable({ tableId: input.tableId, actor });
      return ok({ done: true });

    case 'reply-suggestion':
      await replyToSuggestion({ suggestionId: input.suggestionId, reply: input.reply, actor });
      return ok({ done: true });

    case 'set-availability':
      await setItemAvailability({
        itemId: input.itemId,
        available: input.available,
        ...(input.reason ? { reason: input.reason } : {}),
        actor,
      });
      return ok({ done: true });

    case 'add-food-type':
      // The restaurant's own Food Type - a name and, separately, its KOT classification (28-Sep).
      try {
        return ok(await addFoodType({ name: input.name, kotClass: input.kotClass, actor }));
      } catch (err) {
        if (err instanceof FoodTypeRefused) return fail(400, { code: 'validation', message: err.message });
        throw err;
      }

    case 'update-food-type':
      try {
        await updateFoodType({ id: input.id, name: input.name, kotClass: input.kotClass, actor });
        return ok({ done: true });
      } catch (err) {
        if (err instanceof FoodTypeRefused) return fail(400, { code: 'validation', message: err.message });
        throw err;
      }

    case 'upsert-item':
      try {
        return ok(
          await upsertMenuItem({
            ...(input.id ? { id: input.id } : {}),
            name: input.name,
            price: input.price,
            categoryId: input.categoryId,
            foodTypeId: input.foodTypeId,
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
            ...(input.printerId !== undefined ? { printerId: input.printerId } : {}),
            actor,
          })
        );
      } catch (err) {
        if (err instanceof FoodTypeRefused) return fail(400, { code: 'validation', message: err.message });
        if (err instanceof MenuItemRefused) return fail(409, { code: 'conflict', message: err.message });
        throw err;
      }

    case 'add-dish': {
      // A dish the menu does not list yet, added from the ordering screen (E1): the Menu
      // section's own write and grant; a duplicate name comes back as the existing dish.
      const problem = newDishProblem(input);
      if (problem) return fail(400, { code: 'validation', message: problem });
      try {
        return ok(
          await addDishWhileOrdering({
            name: input.name,
            price: input.price,
            categoryId: input.categoryId,
            foodTypeId: input.foodTypeId,
            actor,
          })
        );
      } catch (err) {
        // A food type from another restaurant, or one removed since the screen loaded (28-Sep).
        if (err instanceof FoodTypeRefused) return fail(400, { code: 'validation', message: err.message });
        throw err;
      }
    }

    case 'set-category-parent':
      // Sub-menus (I3). One level; the rule is the database's, stated first in words.
      try {
        await setCategoryParent({ categoryId: input.categoryId, parentId: input.parentId ?? null, actor });
      } catch (err) {
        if (err instanceof SubMenuRefused) return fail(400, { code: 'validation', message: err.message });
        throw err;
      }
      return ok({ done: true });

    case 'add-category': {
      // The id comes back so the Add-item combobox can select the category it just created,
      // in the same form, before the item is saved.
      const categoryId = await addCategory({
        name: input.name,
        ...(input.printerId ? { printerId: input.printerId } : {}),
        actor,
      });
      return ok({ done: true, id: categoryId });
    }

    case 'set-item-routing':
      return ok(
        await setItemRouting({
          itemIds: Array.isArray(input.itemIds) ? input.itemIds : [],
          ...(input.all === true ? { all: true } : {}),
          ...(input.station !== undefined ? { station: input.station } : {}),
          ...(input.printerId !== undefined ? { printerId: input.printerId } : {}),
          actor,
        })
      );

    case 'takeaway-photo': {
      // Every check is setTakeawayPhoto's: the grant, the order (this restaurant's, a takeaway,
      // running), the bytes, and the storage key it makes itself.
      try {
        return ok(
          await setTakeawayPhoto({
            billId: String(input.billId ?? ''),
            base64: input.remove ? null : typeof input.base64 === 'string' ? input.base64 : '',
            actor,
          })
        );
      } catch (err) {
        if (err instanceof PhotoRefused) return fail(409, { code: 'conflict', message: err.message });
        throw err;
      }
    }

    case 'upload-image':
      return ok(
        await uploadImage({ folder: input.folder === 'brand' ? 'brand' : 'menu', base64: input.base64, actor })
      );

    case 'upsert-table':
      await upsertTable({
        ...(input.id ? { id: input.id } : {}),
        name: input.name,
        zone: input.zone,
        seats: input.seats,
        active: input.active,
        actor,
      });
      return ok({ done: true });

    case 'delete-item':
      try {
        return ok(await deleteMenuItem({ id: String(input.id ?? ''), actor }));
      } catch (err) {
        if (err instanceof MenuItemRefused) return fail(409, { code: 'conflict', message: err.message });
        throw err;
      }

    case 'delete-table':
      return ok(await deleteTable({ id: input.id, actor }));

    case 'upsert-staff':
      return ok(
        await upsertStaff({
          ...(input.id ? { id: input.id } : {}),
          name: input.name,
          role: input.role,
          ...(input.mobile !== undefined ? { mobile: input.mobile } : {}),
          actor,
        })
      );

    case 'issue-pin':
      // The ONLY response in the application that carries a credential. It is returned once,
      // never stored anywhere readable, and never logged — the audit entry records that a PIN
      // was issued, not what it was.
      return ok(await issuePin({ staffId: input.staffId, actor }));

    case 'set-permissions':
      await setPermissions({ staffId: input.staffId, granted: input.granted, actor });
      return ok({ done: true });

    case 'remove-staff':
      await removeStaff({ staffId: input.staffId, reason: input.reason, actor });
      return ok({ done: true });

    case 'set-on-duty':
      await setOnDuty({ staffId: input.staffId, onDuty: input.onDuty, actor });
      return ok({ done: true });

    case 'test-print': {
      /* The printer id goes straight through. Routing is not consulted and cannot redirect it —
         a diagnostic that could land on a different machine would be worse than none.
         And it is an ORDINARY print job: the bridge lists it, claims it, composes it through
         `buildTicket`, encodes it through `escpos.ts` and reports it like any kitchen ticket. */
      const result = await testPrint({
        printerId: input.printerId,
        actor,
        ...(input.ticket === 'bill' ? { ticket: 'bill' as const } : {}),
      });
      return ok(result);
    }

    case 'write-setting':
      await writeSetting({ key: input.key, value: input.value, actor });
      return ok({ done: true });

    case 'write-identity':
      await writeIdentity({ patch: input.patch, actor });
      return ok({ done: true });

    case 'upsert-expense':
      await upsertExpense({
        ...(input.id ? { id: input.id } : {}),
        spentOn: input.spentOn,
        category: input.category,
        note: input.note,
        amount: input.amount,
        ...(input.reason ? { reason: input.reason } : {}),
        actor,
      });
      return ok({ done: true });

    case 'delete-expense':
      await deleteExpense({ id: input.id, reason: input.reason, actor });
      return ok({ done: true });

    case 'settle-tips':
      return ok(await settleTips({ staffId: input.staffId, actor }));

    case 'join-waitlist':
      return ok(
        await joinWaitlist({
          partySize: input.partySize,
          pair: input.pair,
          ...(input.phone ? { phone: input.phone } : {}),
          ...(input.source ? { source: input.source } : {}),
          actor,
        })
      );

    case 'notify-waitlist':
      await notifyWaitlist({ id: input.id, actor });
      return ok({ done: true });

    case 'seat-waitlist':
      // A seat is AT a table: seating now opens that table's bill, so there is no seat without one.
      if (!input.tableId)
        return fail(400, { code: 'validation', message: 'Choose the table this party is sitting at.' });
      await seatWaitlist({ id: input.id, tableId: input.tableId, actor });
      return ok({ done: true });

    case 'remove-waitlist':
      await removeFromWaitlist({ id: input.id, reason: input.reason, actor });
      return ok({ done: true });

    case 'upsert-printer':
      return ok(
        await upsertPrinter({
          ...(input.id ? { id: input.id } : {}),
          machineId: input.machineId,
          name: input.name,
          purpose: input.purpose,
          ...(Array.isArray(input.roles) ? { roles: input.roles } : {}),
          ...(Array.isArray(input.defaultFor) ? { defaultFor: input.defaultFor } : {}),
          station: input.station,
          paperMm: input.paperMm,
          ...(input.autoCut !== undefined ? { autoCut: input.autoCut } : {}),
          connection: input.connection,
          address: input.address,
          port: input.port,
          routes: input.routes,
          enabled: input.enabled,
          actor,
        })
      );

    case 'issue-bridge-token':
      // THE ONLY TIME THE TOKEN EXISTS. It is not stored, not logged, not audited and not
      // readable afterwards; only its SHA-256 is kept. A caller that loses it issues another.
      return ok(await issueBridgeToken({ label: input.label, actor }));

    case 'revoke-bridge-token':
      return ok(await revokeBridgeToken({ tokenId: input.tokenId, actor }));

    case 'issue-pairing-code':
      // THE ONLY TIME THE CODE EXISTS, as with a token. Only its hash is kept.
      return ok(await issuePairingCode({ label: input.label, actor }));

    case 'save-printer-mapping':
      return ok(
        await savePrinterMapping({
          computerId: input.computerId,
          queueName: input.queueName,
          target: input.printerId
            ? {
                printerId: input.printerId,
                ...(Array.isArray(input.roles) ? { roles: input.roles } : {}),
                ...(input.autoCut !== undefined ? { autoCut: input.autoCut } : {}),
              }
            : {
                name: input.name ?? '',
                station: input.station ?? '',
                paperMm: input.paperMm ?? 80,
                purpose: input.purpose ?? 'KOT',
                ...(Array.isArray(input.roles) ? { roles: input.roles } : {}),
                ...(input.autoCut !== undefined ? { autoCut: input.autoCut } : {}),
              },
          ...(input.replacePrinterId ? { replacePrinterId: input.replacePrinterId } : {}),
          actor,
        })
      );

    case 'remove-printer-mapping':
      return ok(await removePrinterMapping({ printerId: input.printerId, actor }));

    case 'delete-printer':
      return ok(await deletePrinter({ printerId: input.printerId, actor }));

    case 'retry-print':
      return ok(await retryPrintJob({ jobId: input.jobId, actor }));

    case 'print-elsewhere':
      return ok(await printElsewhere({ jobId: input.jobId, printerId: input.printerId, actor }));

    case 'reprint-bill':
      return ok(await reprintBill({ billId: input.billId, actor }));

    case 'detach-table':
      return ok(await detachTableFromBill({ billId: input.billId, tableId: input.tableId, actor }));

    case 'write-employment':
      await writeEmployment({ staffId: input.staffId, patch: input.patch, actor });
      return ok({ done: true });

    default:
      return fail(400, { code: 'validation', message: 'That is not something this console can do.' });
  }
}
