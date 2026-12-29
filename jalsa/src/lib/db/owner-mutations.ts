import 'server-only';
import { db, currentRestaurantId } from '@/lib/supabase/server';
import { PermissionDenied, ROLE_PRESETS } from '@/lib/permissions';
import { rupees } from '@/lib/money';
import { NEW_DISH_GRANTS, existingDish, type NewDish } from '@/lib/new-dish';
import { subMenuProblem } from '@/lib/sub-menus';
import { KOT_CLASS_LABEL, isKotClass, type FoodType } from '@/lib/status';
import { testPrintBlocker } from '@/lib/test-print';
import { printsKind } from '@/lib/print-routing';
import { normalizeRoles, rolesLabel } from '@/lib/printer-roles';
import { audit, ensureOpenBill, nextNumber, type Actor } from './mutations';
import { openBillForTable } from './queries';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { checkReviewLink } from '@/lib/review-link';
import { IMAGE_CONTENT_TYPE, IMAGE_MESSAGES, MAX_IMAGE_BYTES, imageProblem, isMediaUrl, sniffImage, type MediaFolder } from '@/lib/media';
import { hashToken } from '@/lib/bridge-token';
import { formatPairingCode, hashPairingCode, newPairingCode, pairingExpiry } from '@/lib/bridge-pairing-code';

/**
 * owner-mutations — the configuration writes, kept apart from the operational ones.
 *
 * WHY THE SPLIT
 *   `mutations.ts` is the service: rounds, quantities, closures. Everything here changes what
 *   the service will do NEXT — the menu, the people, the rates, the words a guest reads. They
 *   have different blast radii and different audit obligations, and mixing them means the file
 *   that decides whether a guest can be charged also decides what colour a food-type mark is.
 *
 * EVERY WRITE BELOW IS AUDITED WITH ITS BEFORE AND AFTER where a figure changed. A settings
 * screen that records "settings updated" answers no dispute anyone will ever actually have.
 */

function demand(actor: Actor, permission: string): void {
  if (!actor.grants || !actor.grants.can(permission)) throw new PermissionDenied(permission);
}

/* ── Menu ──────────────────────────────────────────────────────────────── */

export async function upsertMenuItem(input: {
  id?: string;
  name: string;
  price: number;
  categoryId: string;
  /** The restaurant's Food Type (`menu_food_type.id`). Its KOT classification follows it (trigger). */
  foodTypeId: string;
  description?: string;
  /** `/api/media/menu/...` from `uploadImage`, or '' to remove the photo (item 23). Absent: unchanged. */
  imageUrl?: string;
  /** The dish's own printer (item 25). null: follow its category / the default. Absent: unchanged. */
  printerId?: string | null;
  actor: Actor;
}): Promise<{ id: string }> {
  demand(input.actor, input.id ? 'menu.item_edit' : 'menu.item_edit');
  const restaurantId = await currentRestaurantId();
  await ownFoodType(input.foodTypeId, restaurantId);

  // Only an image this app stored, and only a printer of this restaurant - a crafted request
  // cannot point a dish at somebody else's file or machine.
  if (input.imageUrl !== undefined && input.imageUrl !== '' && !isMediaUrl(input.imageUrl)) {
    throw new Error('That image was not uploaded here. Choose the photo again.');
  }
  if (input.printerId !== undefined) {
    // A dish's printer IS routing, so it takes the printer grant - the one `setItemRouting` and a
    // category's printer take - whenever it would change (review, 25-Sep-2026).
    const before = input.id
      ? ((await db().from('menu_item').select('printer_id').eq('id', input.id).eq('restaurant_id', restaurantId).maybeSingle()).data
          ?.printer_id as string | null | undefined) ?? null
      : null;
    if ((input.printerId ?? null) !== before) demand(input.actor, 'set.printer');
    if (input.printerId) await ownPrinter(input.printerId, restaurantId);
  }
  const extras = {
    ...(input.imageUrl !== undefined ? { image_url: input.imageUrl } : {}),
    ...(input.printerId !== undefined ? { printer_id: input.printerId } : {}),
  };

  if (input.id) {
    const { data: before } = await db()
      .from('menu_item')
      .select('name,price')
      .eq('id', input.id)
      .eq('restaurant_id', restaurantId)
      .maybeSingle();
    // Deleted from another screen while this one was editing it (12-Oct-2026, review): said in words,
    // never "saved" for a row that is not there.
    if (!before) throw new MenuItemRefused(MENU_ITEM_GONE);
    const priceChanged = before && Number(before.price) !== input.price;
    // A price change is a different act from an edit, and a confidential one. It is checked
    // separately so a person who may fix a typo cannot quietly reprice the biryani.
    if (priceChanged) demand(input.actor, 'menu.price_edit');

    const { data: changed, error } = await db()
      .from('menu_item')
      .update({
        name: input.name,
        price: input.price,
        category_id: input.categoryId,
        // Only the Food Type is written: the database derives the KOT classification from it
        // (menu_item_food_type_sync), so the two can never disagree.
        food_type_id: input.foodTypeId,
        description: input.description ?? '',
        ...extras,
      })
      .eq('id', input.id)
      .eq('restaurant_id', restaurantId)
      .select('id');
    if (error) throw error;
    if ((changed ?? []).length !== 1) throw new MenuItemRefused(MENU_ITEM_GONE);

    await audit({
      action: priceChanged ? 'Price' : 'Menu item',
      detail: priceChanged
        ? `${input.name}: ${rupees(Number(before?.price ?? 0))} → ${rupees(input.price)}`
        : `${input.name} edited`,
      actor: input.actor,
      confidential: !!priceChanged,
    });
    return { id: input.id };
  }

  const { data, error } = await db()
    .from('menu_item')
    .insert({
      restaurant_id: restaurantId,
      name: input.name,
      price: input.price,
      category_id: input.categoryId,
      food_type_id: input.foodTypeId,
      description: input.description ?? '',
      ...extras,
    })
    .select('id')
    .single();
  if (error) throw error;

  await audit({ action: 'Menu item', detail: `${input.name} added at ${rupees(input.price)}`, actor: input.actor });
  return { id: data.id as string };
}

/**
 * Delete a menu item, after the owner has confirmed it (12-Oct-2026).
 *
 * Nothing already ordered READS differently: every round snapshots the dish's name, price and
 * food type, and its link becomes empty (`kot_item.menu_item_id on delete set null`), as does a
 * guest's heart (`guest_favourite`). A guest's unsent cart line for it goes with it (`on delete
 * cascade`) - a dish that is no longer sold cannot be sent. The edit grant, the one that adds
 * and edits a dish.
 *
 * WHAT IT COSTS (review, 12-Oct-2026): emptying those links is an UPDATE of every line the dish
 * ever sold, so their `updated_at` and their bills' `version` move (nothing reads either for
 * money or reports), and the floor's change counter is held for the length of the delete. For a
 * rare owner action on one restaurant's history that is a moment, not an outage; it is recorded
 * in the request file rather than designed around.
 */
export async function deleteMenuItem(input: { id: string; actor: Actor }): Promise<{ name: string }> {
  demand(input.actor, 'menu.item_edit');
  if (!UUID.test(String(input.id ?? ''))) throw new MenuItemRefused(MENU_ITEM_GONE);
  const restaurantId = await currentRestaurantId();

  const { data: gone, error } = await db()
    .from('menu_item')
    .delete()
    .eq('id', input.id)
    .eq('restaurant_id', restaurantId)
    .select('name,image_url');
  if (error) throw error;
  const row = (gone ?? [])[0] as { name?: string; image_url?: string } | undefined;
  if (!row?.name) throw new MenuItemRefused(MENU_ITEM_GONE);
  const name = row.name;

  // The dish's photo goes with it - best effort, as a replaced takeaway photo does: the dish is
  // already deleted, and a file left behind is untidy, not wrong. Never a file another dish shows.
  const { count: sharing } = row.image_url
    ? await db().from('menu_item').select('id', { count: 'exact', head: true }).eq('image_url', row.image_url)
    : { count: 0 };
  if (row.image_url && isMediaUrl(row.image_url) && sharing === 0) {
    const { error: rmErr } = await db().storage.from('media').remove([row.image_url.replace('/api/media/', '')]);
    if (rmErr) console.warn('[menu-delete] the dish photo could not be removed', input.id, rmErr.message);
  }

  await audit({ action: 'Menu item', detail: `${name} deleted`, actor: input.actor });
  return { name };
}

/** A menu write refused in words (12-Oct-2026): the route answers 409 with the message. */
export class MenuItemRefused extends Error {}
const MENU_ITEM_GONE = 'That item is no longer on the menu. Reload the page.';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Put a category under a top-level one, making it a sub-menu - or back to the top (I3).
 *
 * One level only. The database trigger `menu_category_one_level` is the rule (a parent is
 * top-level, on this menu, not the category itself, and a category with sub-menus cannot go
 * under another); the same rule is checked here first so the owner reads a sentence rather than
 * a trigger's error. Rounds already placed keep the menu they sold under - that is a snapshot.
 */
export async function setCategoryParent(input: {
  categoryId: string;
  parentId: string | null;
  actor: Actor;
}): Promise<void> {
  demand(input.actor, 'menu.category');
  const restaurantId = await currentRestaurantId();
  const { data: cats, error: readErr } = await db()
    .from('menu_category')
    .select('id,name,parent_id')
    .eq('restaurant_id', restaurantId);
  if (readErr) throw readErr;
  const all = (cats ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    parentId: (c.parent_id as string | null) ?? null,
  }));
  const problem = subMenuProblem(all, input.categoryId, input.parentId);
  if (problem) throw new SubMenuRefused(problem);

  const { data: updated, error } = await db()
    .from('menu_category')
    .update({ parent_id: input.parentId })
    .eq('id', input.categoryId)
    .eq('restaurant_id', restaurantId)
    .select('id');
  // The trigger's own refusal (a change made elsewhere since the read above) is the same kind of
  // answer: its message is the sentence, raised as check_violation.
  if (error?.code === '23514') throw new SubMenuRefused(error.message);
  if (error) throw error;
  if (!updated || updated.length !== 1) throw new SubMenuRefused('That category is not on this menu.');

  const cat = all.find((c) => c.id === input.categoryId);
  const parent = all.find((c) => c.id === input.parentId);
  await audit({
    action: 'Menu category',
    detail: parent
      ? `${cat?.name ?? 'A category'} is now a sub-menu of ${parent.name}`
      : `${cat?.name ?? 'A category'} is now a top-level menu`,
    actor: input.actor,
  });
}

/** A refusal the owner can act on, carried to the route as a 400 with this sentence. */
export class SubMenuRefused extends Error {}

/* ── Food Types (28-Sep-2026) ──────────────────────────────────────────── */

/** A refusal about a Food Type the owner can act on, carried to the route as a 400. */
export class FoodTypeRefused extends Error {}

/** A Food Type of THIS restaurant, or a sentence. A crafted id cannot borrow another's list. */
async function ownFoodType(id: string, restaurantId: string): Promise<void> {
  if (!id) throw new FoodTypeRefused('Choose a food type.');
  const { data, error } = await db()
    .from('menu_food_type')
    .select('id')
    .eq('id', id)
    .eq('restaurant_id', restaurantId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new FoodTypeRefused('That food type is not on this menu any more. Choose it again.');
}

/**
 * Add a Food Type - its NAME and, separately, its KOT CLASSIFICATION - or hand back the one that
 * already has this name (the Add-item picker selects what it gets back, as `addCategory` does).
 *
 * The name is the restaurant's own (Fish, Dessert, Juice); the classification is how the kitchen
 * treats it: which side of the veg/non-veg split it prints on, the band on the KOT, the guest's
 * diet filter. 'other' is "no KOT classification". Behind `menu.category`, the grant that already
 * decides who may shape the menu's structure.
 */
export async function addFoodType(input: { name: string; kotClass: string; actor: Actor }): Promise<{ id: string; existed: boolean }> {
  demand(input.actor, 'menu.category');
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 40) throw new FoodTypeRefused('A food type name is 1 to 40 characters.');
  if (!isKotClass(input.kotClass)) throw new FoodTypeRefused('Choose how the kitchen treats it: Veg, Non-veg, Egg or Other.');
  const restaurantId = await currentRestaurantId();

  const { data: last } = await db()
    .from('menu_food_type')
    .select('sort')
    .eq('restaurant_id', restaurantId)
    .order('sort', { ascending: false })
    .limit(1)
    .maybeSingle();
  const { data, error } = await db()
    .from('menu_food_type')
    .insert({ restaurant_id: restaurantId, name, kot_class: input.kotClass, sort: ((last?.sort as number) ?? 0) + 1 })
    .select('id')
    .single();
  if (error) {
    if ((error as { code?: string }).code !== '23505') throw error;
    const { data: rows } = await db().from('menu_food_type').select('id,name').eq('restaurant_id', restaurantId);
    const found = (rows ?? []).find((r) => (r.name as string).trim().toLowerCase() === name.toLowerCase());
    if (!found) throw error;
    return { id: found.id as string, existed: true };
  }
  await audit({
    action: 'Menu item',
    detail: `Food type "${name}" added - KOT classification ${KOT_CLASS_LABEL[input.kotClass]}`,
    actor: input.actor,
  });
  return { id: data.id as string, existed: false };
}

/**
 * Rename a Food Type or change its KOT classification. A new classification reaches every dish of
 * that type at once (menu_food_type_reclassify); tickets already placed keep what they printed.
 */
export async function updateFoodType(input: {
  id: string;
  name: string;
  kotClass: string;
  actor: Actor;
}): Promise<void> {
  demand(input.actor, 'menu.category');
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 40) throw new FoodTypeRefused('A food type name is 1 to 40 characters.');
  if (!isKotClass(input.kotClass)) throw new FoodTypeRefused('Choose how the kitchen treats it: Veg, Non-veg, Egg or Other.');
  const restaurantId = await currentRestaurantId();
  const { data: before } = await db()
    .from('menu_food_type')
    .select('name,kot_class')
    .eq('id', input.id)
    .eq('restaurant_id', restaurantId)
    .maybeSingle();
  if (!before) throw new FoodTypeRefused('That food type is not on this menu any more.');

  const { error } = await db()
    .from('menu_food_type')
    .update({ name, kot_class: input.kotClass })
    .eq('id', input.id)
    .eq('restaurant_id', restaurantId);
  if (error) {
    if ((error as { code?: string }).code === '23505') throw new FoodTypeRefused(`There is already a food type called ${name}.`);
    throw error;
  }
  const changes = [
    before.name !== name ? `renamed "${before.name as string}" -> "${name}"` : '',
    before.kot_class !== input.kotClass
      ? `KOT classification ${KOT_CLASS_LABEL[before.kot_class as FoodType]} -> ${KOT_CLASS_LABEL[input.kotClass]}`
      : '',
  ].filter(Boolean);
  if (changes.length) await audit({ action: 'Menu item', detail: `Food type ${name}: ${changes.join('; ')}`, actor: input.actor });
}

/**
 * Add a dish from the ordering screen, or hand back the one that already means this (E1).
 *
 * The write is `upsertMenuItem`'s own insert, so the grant, the columns and the audit line are the
 * Menu section's. What this adds is the duplicate answer: two captains typing the same new dish,
 * or one dish the screen had not polled yet, meets `menu_item_name_unique` (23505) and gets the
 * existing dish back with `existed: true` - never a second row, never a 500. Nothing is audited
 * then, because nothing was added.
 */
export async function addDishWhileOrdering(input: NewDish & { actor: Actor }): Promise<{
  id: string;
  existed: boolean;
  available: boolean;
}> {
  const name = input.name.trim();
  // The price is set here, so the price grant is asked for as well as the item grant.
  for (const grant of NEW_DISH_GRANTS) demand(input.actor, grant);
  try {
    const { id } = await upsertMenuItem({
      name,
      price: input.price,
      categoryId: input.categoryId,
      foodTypeId: input.foodTypeId,
      actor: input.actor,
    });
    return { id, existed: false, available: true };
  } catch (err) {
    if ((err as { code?: string } | null)?.code !== '23505') throw err;
    const restaurantId = await currentRestaurantId();
    const { data, error } = await db()
      .from('menu_item')
      .select('id,name,available')
      .eq('restaurant_id', restaurantId);
    if (error) throw error;
    const found = existingDish((data ?? []) as Array<{ id: string; name: string; available: boolean }>, name);
    if (!found) throw err;
    // Sold out is said, not discovered as a refused round at Send.
    return { id: found.id, existed: true, available: found.available === true };
  }
}

/**
 * Add a category, or hand back the one that already means this.
 *
 * WHY IT RETURNS THE ID (18-Sep-2026)
 *   It returned `void`, which was enough while the only caller was a settings form that
 *   re-read the console afterwards. The Add-item combobox cannot work that way: it has to
 *   SELECT the category it just created, in the same form, before the item is saved. A picker
 *   that creates a row and then cannot name it leaves the item pointing at nothing.
 *
 * WHY A DUPLICATE IS NOT AN ERROR
 *   `menu_category_name_unique` is on `(restaurant_id, lower(btrim(name)))`, so the database
 *   already decides that `Desserts`, `desserts` and ` Desserts ` are one category. Two people
 *   typing it in the same second is not a mistake either of them made, and neither is a second
 *   tap on a slow connection. On 23505 this re-reads and returns the existing id — the same
 *   insert-then-re-read idiom `ensureOpenBill` uses for two phones at one table.
 *
 *   The combobox's own exact-match guard hides the Add row when the name is already on screen.
 *   This is the guard for the case the screen could not see.
 */
export async function addCategory(input: {
  name: string;
  /** Item 29: the printer this category prints on. Absent or null: the default printer. */
  printerId?: string | null;
  actor: Actor;
}): Promise<string> {
  demand(input.actor, 'menu.category');
  // Checked BEFORE anything is written: a category saved and then refused its printer would be a
  // failure on screen for a row that exists (review, 25-Sep-2026).
  if (input.printerId) demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();
  const name = input.name.trim();
  // The same bounds the column's own check constraint states. Refused here so the person gets a
  // sentence rather than a constraint violation.
  if (name.length < 1 || name.length > 60) {
    throw new Error('A category name is between 1 and 60 characters.');
  }

  const { data, error } = await db()
    .from('menu_category')
    .insert({ restaurant_id: restaurantId, name })
    .select('id')
    .single();

  if (error) {
    if (error.code !== '23505') throw error;
    const existing = await db()
      .from('menu_category')
      .select('id')
      .eq('restaurant_id', restaurantId)
      .ilike('name', name)
      .maybeSingle();
    if (existing.error) throw existing.error;
    const id = (existing.data?.id as string | undefined) ?? null;
    if (!id) throw error;
    // Not audited: nothing was added. An audit row saying "added" for a category that already
    // existed is a register telling the owner something untrue. A printer chosen with it still
    // applies - the owner asked for this category on that machine.
    if (input.printerId) await routeCategoryTo(name, input.printerId, restaurantId, input.actor);
    return id;
  }

  await audit({ action: 'Menu category', detail: `${name} added`, actor: input.actor });
  if (input.printerId) await routeCategoryTo(name, input.printerId, restaurantId, input.actor);
  return data.id as string;
}

/* ── Tables ────────────────────────────────────────────────────────────── */

export async function upsertTable(input: {
  id?: string;
  name: string;
  zone: string;
  seats: number;
  active: boolean;
  actor: Actor;
}): Promise<void> {
  demand(input.actor, 'set.tables');
  const restaurantId = await currentRestaurantId();

  if (input.id) {
    // Renaming a table keeps its QR working, because the QR resolves on the row, not the name.
    const { error } = await db()
      .from('dining_table')
      .update({ name: input.name, zone: input.zone, seats: input.seats, active: input.active })
      .eq('id', input.id);
    if (error) throw error;
    await audit({
      action: 'Table',
      detail: `${input.name} updated — ${input.seats} seats, ${input.active ? 'on' : 'off'} the floor`,
      actor: input.actor,
      tableId: input.id,
    });
    return;
  }

  const { error } = await db().from('dining_table').insert({
    restaurant_id: restaurantId,
    name: input.name,
    zone: input.zone,
    seats: input.seats,
    active: input.active,
  });
  if (error) throw error;
  await audit({ action: 'Table', detail: `${input.name} added in ${input.zone}`, actor: input.actor });
}

/**
 * Delete a table - ONLY one that has never carried a bill (28-Sep-2026).
 *
 * A table that has served guests is part of their bills: `bill_table` would cascade away with it
 * (the bill forgets where it was served) and its KOTs refuse the delete outright. So a used table
 * is refused with the way out that keeps its history - switch it off. An unused one (added by
 * mistake, or never put into service) goes, with its stale scans and requests.
 */
export async function deleteTable(input: { id: string; actor: Actor }): Promise<{ name: string }> {
  demand(input.actor, 'set.tables');
  const restaurantId = await currentRestaurantId();

  const { data: table, error: readErr } = await db()
    .from('dining_table')
    .select('id,name')
    .eq('id', input.id)
    .eq('restaurant_id', restaurantId)
    .maybeSingle();
  if (readErr) throw readErr;
  if (!table) throw new Error('That table is no longer on the floor plan. Reload the page.');
  const name = table.name as string;

  const [bills, kots] = await Promise.all([
    db().from('bill_table').select('bill_id', { count: 'exact', head: true }).eq('table_id', input.id),
    db().from('kot').select('id', { count: 'exact', head: true }).eq('table_id', input.id),
  ]);
  if (bills.error) throw bills.error;
  if (kots.error) throw kots.error;
  if ((bills.count ?? 0) > 0 || (kots.count ?? 0) > 0) {
    throw new Error(
      `${name} has bills on record, so it cannot be deleted. Switch it off instead (Edit, then On the floor) - it leaves the floor and its history stays.`
    );
  }

  const { data: gone, error } = await db()
    .from('dining_table')
    .delete()
    .eq('id', input.id)
    .eq('restaurant_id', restaurantId)
    .select('id');
  if (error) throw error;
  if ((gone ?? []).length !== 1) throw new Error('That table is no longer on the floor plan. Reload the page.');

  await audit({ action: 'Table', detail: `${name} deleted`, actor: input.actor });
  return { name };
}

/* ── People ────────────────────────────────────────────────────────────── */

export async function upsertStaff(input: {
  id?: string;
  name: string;
  role: string;
  mobile?: string;
  actor: Actor;
}): Promise<{ id: string }> {
  demand(input.actor, 'staff.create');
  const restaurantId = await currentRestaurantId();

  if (input.id) {
    const { error } = await db()
      .from('staff')
      .update({ name: input.name, role: input.role, mobile: input.mobile ?? '' })
      .eq('id', input.id);
    if (error) throw error;
    await audit({ action: 'Staff', detail: `${input.name} updated — ${input.role}`, actor: input.actor });
    return { id: input.id };
  }

  const { data, error } = await db()
    .from('staff')
    .insert({
      restaurant_id: restaurantId,
      name: input.name,
      role: input.role,
      mobile: input.mobile ?? '',
      initials: input.name
        .split(/\s+/)
        .map((p) => p.charAt(0).toUpperCase())
        .join('')
        .slice(0, 2),
    })
    .select('id')
    .single();
  if (error) throw error;

  // Standard 9.1: creating a person APPLIES the role preset, then the owner adjusts. A new
  // captain who can do nothing until someone remembers to tick twenty boxes is a captain who
  // spends their first shift borrowing somebody else's PIN.
  const preset = ROLE_PRESETS[input.role] ?? [];
  if (preset.length) {
    await db()
      .from('staff_permission')
      .insert(
        preset.map((perm_key) => ({
          staff_id: data.id as string,
          perm_key,
          granted: true,
          granted_by: input.actor.label,
        }))
      );
  }

  await audit({
    action: 'Staff',
    detail: `${input.name} added as ${input.role} — ${preset.length} permissions from the role preset`,
    actor: input.actor,
  });
  return { id: data.id as string };
}

/**
 * Issue a PIN.
 *
 * Standard 9.2: credential issuance belongs INSIDE the create flow, and the credential is shown
 * ONCE. Returning it here — rather than storing it anywhere readable — is what makes "show it
 * once, then it is hidden" true rather than a UI convention.
 */
export async function issuePin(input: { staffId: string; actor: Actor }): Promise<{ pin: string }> {
  demand(input.actor, 'staff.pin');

  // Four digits, uniformly drawn, with the trivial ones excluded. 0000 and 1234 are the two
  // PINs a stranger tries first, and a generator that can produce them will.
  const banned = new Set([
    '0000',
    '1111',
    '2222',
    '3333',
    '4444',
    '5555',
    '6666',
    '7777',
    '8888',
    '9999',
    '1234',
    '4321',
  ]);
  /* NOT A PIN SOMEONE ELSE ALREADY HOLDS (24-Sep list, G2). Sign-in looks a person up by PIN
     alone (`verify_staff_pin` ... limit 1), so two people with the same four digits sign in as
     whichever row Postgres returns first - and every round the second one places is recorded
     against the first. The server draws this PIN, so checking it reveals nothing to anyone. */
  const restaurantId = await currentRestaurantId();
  const heldByAnother = async (candidate: string): Promise<boolean> => {
    const { data, error } = await db().rpc('verify_staff_pin', { p_restaurant: restaurantId, p_pin: candidate });
    if (error) throw error;
    // ANY holder - including this person - redraws: `verify_staff_pin` returns one row, so a
    // PIN held by both this person and someone else could come back as this person's own row.
    return ((data as Array<{ id: string }> | null) ?? []).length > 0;
  };
  let pin = '';
  for (let tries = 0; ; tries += 1) {
    // A credential, so the CSPRNG (26-Oct-2026 audit, SEC-05) - `randomInt` is uniform, no modulo bias.
    pin = String(randomInt(10000)).padStart(4, '0');
    if (banned.has(pin)) continue;
    if (!(await heldByAnother(pin))) break;
    if (tries > 50) throw new Error('A free PIN could not be drawn. Try again.');
  }

  /* `p_provisional: true` (24-Sep list, F1). Without it the call named two arguments, which
     matched BOTH `set_staff_pin(uuid,text)` and `set_staff_pin(uuid,text,boolean)` on any
     database where 20260917120000 had not been applied - PostgREST refused it as ambiguous and
     Reissue PIN failed every time. Naming the third argument resolves to the one function that
     has it, and makes the issued PIN provisional: it opens "choose your own PIN" and nothing
     else (guardrail 5), as that migration's own note intended. */
  const { error } = await db().rpc('set_staff_pin', { p_staff: input.staffId, p_pin: pin, p_provisional: true });
  if (error) throw error;

  const { data: person } = await db().from('staff').select('name').eq('id', input.staffId).maybeSingle();
  await audit({
    action: 'Permission',
    detail: `A new sign-in PIN was issued to ${person?.name ?? 'a member of staff'}`,
    actor: input.actor,
    confidential: true,
  });
  return { pin };
}

export async function setPermissions(input: { staffId: string; granted: string[]; actor: Actor }): Promise<void> {
  demand(input.actor, 'staff.perms');

  const { data: person } = await db().from('staff').select('name').eq('id', input.staffId).maybeSingle();
  const { data: before } = await db()
    .from('staff_permission')
    .select('perm_key')
    .eq('staff_id', input.staffId)
    .eq('granted', true);
  const had = new Set((before ?? []).map((r) => r.perm_key as string));
  const now = new Set(input.granted);

  const added = [...now].filter((k) => !had.has(k));
  const removed = [...had].filter((k) => !now.has(k));

  await db().from('staff_permission').delete().eq('staff_id', input.staffId);
  if (input.granted.length) {
    const { error } = await db()
      .from('staff_permission')
      .insert(
        input.granted.map((perm_key) => ({
          staff_id: input.staffId,
          perm_key,
          granted: true,
          granted_by: input.actor.label,
        }))
      );
    if (error) throw error;
  }

  // The audit says WHAT CHANGED, not "permissions saved". A log that cannot answer "when did
  // Karthik get discounts?" is a log nobody consults twice.
  await audit({
    action: 'Permission',
    detail: [
      person?.name ?? 'A member of staff',
      added.length ? `granted: ${added.join(', ')}` : '',
      removed.length ? `revoked: ${removed.join(', ')}` : '',
    ]
      .filter(Boolean)
      .join(' — '),
    actor: input.actor,
    confidential: true,
  });
}

export async function removeStaff(input: { staffId: string; reason: string; actor: Actor }): Promise<void> {
  demand(input.actor, 'staff.create');
  const { data: person } = await db().from('staff').select('name').eq('id', input.staffId).maybeSingle();

  // Soft removal, always. A person's name has to stay resolvable on every bill they closed and
  // every ticket they sent — deleting the row would blank the attribution on months of history.
  const { error } = await db()
    .from('staff')
    .update({ removed_at: new Date().toISOString(), removed_reason: input.reason, active: false, pin_hash: null })
    .eq('id', input.staffId);
  if (error) throw error;

  await audit({
    action: 'Staff',
    detail: `${person?.name ?? 'A member of staff'} removed — ${input.reason}. Their name stays on everything they did.`,
    actor: input.actor,
    confidential: true,
  });
}

export async function setOnDuty(input: { staffId: string; onDuty: boolean; actor: Actor }): Promise<void> {
  demand(input.actor, 'day.setup');
  const { data: person } = await db().from('staff').select('name').eq('id', input.staffId).maybeSingle();
  const { error } = await db().from('staff').update({ on_duty: input.onDuty }).eq('id', input.staffId);
  if (error) throw error;
  await audit({
    action: 'Day setup',
    detail: `${person?.name ?? 'Someone'} marked ${input.onDuty ? 'in' : 'out'} for today`,
    actor: input.actor,
  });
}

/* ── Settings ──────────────────────────────────────────────────────────── */

const SETTING_PERMISSION: Record<string, string> = {
  hours: 'set.hours',
  tax: 'set.tax',
  invoice: 'set.invoice',
  engagement: 'set.review',
  rescan: 'set.tables',
  tips: 'set.features',
  customerFeatures: 'set.features',
  copy: 'set.copy',
  replies: 'set.copy',
  day: 'day.setup',
  // Opening and closing the door queue is its own verb in the matrix, and it is not a
  // settings-page act: it is done at the door, mid-service, by whoever is standing there.
  queue: 'queue.close',
  employment: 'set.identity',
  // The two print templates, the food-type split and the fallback note. Everything on the
  // Print Setup surface that is not a machine is one key, because it is one screen's worth of
  // decisions and splitting it would mean four writes for one Save.
  print: 'set.printer',
  // Which menu items are the welcome drinks, and whether they are offered (24-Sep list, D1):
  // a guest-facing switch like the ones under customerFeatures.
  welcomeDrinks: 'set.features',
  // The default station (item 30, 25-Sep-2026): part of routing, so the printer grant.
  routing: 'set.printer',
};

export async function writeSetting(input: {
  key: string;
  value: Record<string, unknown>;
  actor: Actor;
}): Promise<void> {
  const permission = SETTING_PERMISSION[input.key] ?? 'set.identity';
  demand(input.actor, permission);
  // The review link (item 40) is checked here too - the screen's word is not a check.
  if (input.key === 'engagement' && 'reviewUrl' in input.value) {
    const review = checkReviewLink(String(input.value.reviewUrl ?? ''));
    if (review.state === 'invalid') throw new Error(review.reason);
  }
  const restaurantId = await currentRestaurantId();

  const { data: before } = await db()
    .from('setting')
    .select('value')
    .eq('restaurant_id', restaurantId)
    .eq('key', input.key)
    .maybeSingle();

  const merged = { ...((before?.value as Record<string, unknown>) ?? {}), ...input.value };
  const { error } = await db().from('setting').upsert(
    {
      restaurant_id: restaurantId,
      key: input.key,
      value: merged,
      updated_at: new Date().toISOString(),
      updated_by: input.actor.label,
    },
    { onConflict: 'restaurant_id,key' }
  );
  if (error) throw error;

  const changed = Object.keys(input.value)
    .filter(
      (k) => JSON.stringify(((before?.value as Record<string, unknown>) ?? {})[k]) !== JSON.stringify(input.value[k])
    )
    .slice(0, 6);

  await audit({
    action: 'Settings',
    detail: changed.length ? `${input.key}: ${changed.join(', ')} changed` : `${input.key} saved with no change`,
    actor: input.actor,
    confidential: input.key === 'tax',
  });
}

export async function writeIdentity(input: { patch: Record<string, unknown>; actor: Actor }): Promise<void> {
  demand(input.actor, 'set.identity');
  const restaurantId = await currentRestaurantId();
  // The logo (item 32) is a URL this app stored, or nothing - never an address somebody typed.
  if ('logo_url' in input.patch) {
    const logo = input.patch.logo_url;
    // '' and the column's own default (the Jalsa badge) mean "no uploaded logo".
    if (logo !== '' && logo !== '/brand/jalsa-badge.png' && !(typeof logo === 'string' && isMediaUrl(logo))) {
      throw new Error('That logo was not uploaded here. Choose the image again.');
    }
  }
  const { error } = await db().from('restaurant').update(input.patch).eq('id', restaurantId);
  if (error) throw error;
  await audit({
    action: 'Settings',
    detail: `Restaurant details updated: ${Object.keys(input.patch).join(', ')}`,
    actor: input.actor,
  });
}

/* ── Expenses ──────────────────────────────────────────────────────────── */

export async function upsertExpense(input: {
  id?: string;
  spentOn: string;
  category: string;
  note: string;
  amount: number;
  reason?: string;
  actor: Actor;
}): Promise<void> {
  demand(input.actor, 'expense.manage');
  const restaurantId = await currentRestaurantId();

  if (input.id) {
    const { data: before } = await db().from('expense').select('amount,category').eq('id', input.id).maybeSingle();
    const { error } = await db()
      .from('expense')
      .update({
        spent_on: input.spentOn,
        category: input.category,
        note: input.note,
        amount: input.amount,
        change_reason: input.reason ?? '',
      })
      .eq('id', input.id);
    if (error) throw error;
    await audit({
      action: 'Expense',
      detail: `${input.category}: ${rupees(Number(before?.amount ?? 0))} → ${rupees(input.amount)}${input.reason ? ` — ${input.reason}` : ''}`,
      actor: input.actor,
    });
    return;
  }

  const { error } = await db().from('expense').insert({
    restaurant_id: restaurantId,
    spent_on: input.spentOn,
    category: input.category,
    note: input.note,
    amount: input.amount,
    entered_by: input.actor.label,
  });
  if (error) throw error;
  await audit({
    action: 'Expense',
    detail: `${input.category} ${rupees(input.amount)} — ${input.note}`,
    actor: input.actor,
  });
}

export async function deleteExpense(input: { id: string; reason: string; actor: Actor }): Promise<void> {
  demand(input.actor, 'expense.manage');
  const { data: before } = await db().from('expense').select('category,amount').eq('id', input.id).maybeSingle();
  const { error } = await db()
    .from('expense')
    .update({ deleted_at: new Date().toISOString(), change_reason: input.reason })
    .eq('id', input.id);
  if (error) throw error;
  await audit({
    action: 'Expense',
    detail: `${before?.category ?? 'An entry'} ${rupees(Number(before?.amount ?? 0))} removed — ${input.reason}`,
    actor: input.actor,
  });
}

/* ── Tips ──────────────────────────────────────────────────────────────── */

export async function settleTips(input: { staffId: string; actor: Actor }): Promise<{ settled: number }> {
  demand(input.actor, 'tips.settle');
  const now = new Date().toISOString();
  const { data, error } = await db()
    .from('tip')
    .update({ settled_at: now, settled_by: input.actor.label })
    .eq('staff_id', input.staffId)
    .is('settled_at', null)
    .select('amount');
  if (error) throw error;

  const total = (data ?? []).reduce((a, t) => a + Number(t.amount), 0);
  const { data: person } = await db().from('staff').select('name').eq('id', input.staffId).maybeSingle();
  await audit({
    action: 'Tip settlement',
    detail: `${rupees(total)} settled to ${person?.name ?? 'a member of staff'} — staff money, never restaurant income`,
    actor: input.actor,
  });
  return { settled: total };
}

/* ── The entrance queue ────────────────────────────────────────────────── */

/**
 * A party joins the queue.
 *
 * THE TOKEN COMES FROM THE DATABASE, NOT FROM HERE
 *   `nextNumber('waitlist')` takes a row lock inside `next_number`, so two hosts adding a
 *   walk-in at the same moment cannot be handed the same W-. Generating it in TypeScript — a
 *   count, a timestamp, a max()+1 — is the version that works until the evening it matters.
 *
 * THE CODE IS FOUR DIGITS AND IT IS NOT A SECRET
 *   It exists so a party can claim their turn without spelling a surname across a busy room.
 *   Anyone standing at the door can hear it, which is fine: it buys nothing on its own. It is
 *   deliberately NOT derived from the id, so it cannot be guessed from a URL, and it is stored
 *   rather than recomputed, so the digits a guest was told are the digits they read back.
 */
export async function joinWaitlist(input: {
  partySize: number;
  pair: string;
  phone?: string;
  source?: 'scanned' | 'walk_in';
  actor: Actor;
}): Promise<{ token: string; code: string }> {
  demand(input.actor, 'queue.walkin');
  if (!Number.isInteger(input.partySize) || input.partySize < 1) {
    throw new Error('A party has at least one person in it.');
  }
  const restaurantId = await currentRestaurantId();
  const token = await nextNumber('waitlist');
  const code = String(Math.floor(1000 + Math.random() * 9000));

  const { error } = await db().from('waitlist_entry').insert({
    restaurant_id: restaurantId,
    token,
    code,
    pair: input.pair,
    party_size: input.partySize,
    phone: input.phone ?? '',
    source: input.source ?? 'walk_in',
    actor_label: input.actor.label,
  });
  if (error) throw error;

  await audit({
    action: 'Waitlist',
    detail: `${token} joined — ${input.partySize} ${input.partySize === 1 ? 'guest' : 'guests'}${
      input.pair ? ` · ${input.pair}` : ''
    }`,
    actor: input.actor,
  });
  return { token, code };
}

/**
 * The party has been called. Recorded rather than assumed: "we told them" is the fact a dispute
 * at the door turns on, and it is also what stops a second person calling them again.
 */
export async function notifyWaitlist(input: { id: string; actor: Actor }): Promise<void> {
  demand(input.actor, 'queue.notify');
  const { data: row } = await db()
    .from('waitlist_entry')
    .select('token,party_size')
    .eq('id', input.id)
    .maybeSingle();

  const { error } = await db()
    .from('waitlist_entry')
    .update({ notified_at: new Date().toISOString(), actor_label: input.actor.label })
    .eq('id', input.id)
    .is('seated_at', null)
    .is('removed_at', null);
  if (error) throw error;

  await audit({
    action: 'Waitlist',
    detail: `${(row?.token as string) ?? 'A party'} called to the door`,
    actor: input.actor,
  });
}

/**
 * Seated: the party is at a table, and the table has their bill (24-Sep list, F2).
 *
 * WHAT CHANGED AND WHY
 *   This used to stamp the queue row and nothing else, on the reasoning that seating and opening
 *   a bill are two acts. In service they were not: the floor reads occupancy from an open bill,
 *   so a seated party's table still showed FREE on every screen, was offered again to the next
 *   party in this very sheet, and "the table is not actually assigned" was the report. W-1 on
 *   19-Sep was seated at A2 with no bill ever opened there. Seating now opens the bill, through
 *   `ensureOpenBill` - still the ONE way a bill is opened, so the one-open-bill-per-table rule
 *   has one owner - with the party's size as its guests.
 *
 * ORDER, SO A FAILURE LEAVES NOTHING HALF-DONE
 *   1. The table is checked here, not only in the sheet: in service, no bill on it, not waiting
 *      to be cleared. A table taken between render and tap is refused, not double-seated.
 *   2. The queue row is CLAIMED with a guarded update that must match exactly one row. Seated or
 *      removed already (two hosts, one party) is refused before any bill exists.
 *   3. The bill is opened. If that fails, the claim is released, so the party is back in the
 *      queue rather than seated at a table that has no bill.
 */
export async function seatWaitlist(input: { id: string; tableId: string; actor: Actor }): Promise<void> {
  demand(input.actor, 'queue.seat');
  const restaurantId = await currentRestaurantId();

  const [{ data: table, error: tableErr }, openBill, { data: clearing, error: clearingErr }] = await Promise.all([
    db()
      .from('dining_table')
      .select('id,name,active')
      .eq('id', input.tableId)
      .eq('restaurant_id', restaurantId)
      .maybeSingle(),
    openBillForTable(input.tableId),
    db()
      .from('bill_table')
      .select('table_id')
      .eq('table_id', input.tableId)
      .not('released_at', 'is', null)
      .is('cleared_at', null)
      .limit(1),
  ]);
  if (tableErr) throw tableErr;
  if (clearingErr) throw clearingErr;
  if (!table) throw new Error('That table is not on the floor plan.');
  const tableName = table.name as string;
  if (table.active !== true) throw new Error(`${tableName} is not in service tonight.`);
  if (openBill) throw new Error(`${tableName} already has a party on it. Choose another table.`);
  if ((clearing ?? []).length > 0) throw new Error(`${tableName} is waiting to be cleared. Clear it first.`);

  const { data: claimed, error } = await db()
    .from('waitlist_entry')
    .update({
      seated_at: new Date().toISOString(),
      actor_label: input.actor.label,
      seated_table_id: input.tableId,
    })
    .eq('id', input.id)
    .eq('restaurant_id', restaurantId)
    .is('seated_at', null)
    .is('removed_at', null)
    .select('token,party_size');
  if (error) throw error;
  const row = (claimed ?? [])[0];
  if (!row) throw new Error('That party is no longer waiting - someone may have seated or removed them already.');

  try {
    await ensureOpenBill(input.tableId, {
      guests: (row.party_size as number) || 2,
      actor: input.actor,
      mustBeNew: true,
    });
  } catch (err) {
    await db()
      .from('waitlist_entry')
      .update({ seated_at: null, seated_table_id: null, actor_label: '' })
      .eq('id', input.id)
      .eq('seated_table_id', input.tableId);
    throw err;
  }

  await audit({
    action: 'Waitlist',
    detail: `${(row.token as string) ?? 'A party'} seated at ${tableName} by ${input.actor.label}`,
    tableId: input.tableId,
    actor: input.actor,
  });
}

/** They left, or they were a duplicate. Kept and marked, never deleted — see the register rule. */
export async function removeFromWaitlist(input: { id: string; reason: string; actor: Actor }): Promise<void> {
  demand(input.actor, 'queue.clear');
  const { data: row } = await db().from('waitlist_entry').select('token').eq('id', input.id).maybeSingle();

  const { error } = await db()
    .from('waitlist_entry')
    .update({
      removed_at: new Date().toISOString(),
      removed_reason: input.reason,
      actor_label: input.actor.label,
    })
    .eq('id', input.id)
    .is('seated_at', null)
    .is('removed_at', null);
  if (error) throw error;

  await audit({
    action: 'Waitlist',
    detail: `${(row?.token as string) ?? 'A party'} left the queue — ${input.reason}`,
    actor: input.actor,
  });
}

/* ── Printers ──────────────────────────────────────────────────────────── */

/**
 * Add or reconfigure one machine.
 *
 * WHY THE ROUTES ARE WRITTEN HERE AND NOT BY A SEPARATE "ROUTING" WRITE
 *   The design draws Printers and Routing as two sections, and they ARE two screens — but they
 *   edit one fact: which categories a machine claims. A second write path for the same column
 *   is the "two ways to do one thing" this repository treats as a defect, and the drifted one is
 *   always the one somebody finds first. The Routing section calls this with the categories
 *   changed and everything else unchanged.
 *
 * A DISABLED MACHINE IS NOT AN OFFLINE ONE. `enabled` is the owner's decision and is written
 * here; `online` is whether it answered and is never set from a form.
 */
export async function upsertPrinter(input: {
  id?: string;
  machineId: string;
  name: string;
  purpose: string;
  /** What it prints (02-Oct-2026). Absent: `[purpose]`, as every caller before roles sent. */
  roles?: string[];
  /** The kinds it is the default printer for. Absent: unchanged on an update, none on an insert. */
  defaultFor?: string[];
  station: string;
  paperMm: number;
  /** Absent preserves the stored value on updates and uses the database default on inserts. */
  autoCut?: boolean;
  connection: string;
  address: string;
  port: number;
  routes: string[];
  enabled: boolean;
  actor: Actor;
}): Promise<{ id: string }> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();
  const { roles, defaultFor, problem } = normalizeRoles({
    roles: input.roles ?? [input.purpose],
    defaultFor: input.defaultFor,
  });
  if (problem) throw new Error(problem);

  if (!input.name.trim()) throw new Error('Give the machine a name first — somebody has to find it in a kitchen.');
  /* A printer reached THROUGH A PRINTING COMPUTER has no address of its own - the computer is
     how it is reached (24-Sep list, B1). `savePrinterMapping` creates those with no address, so
     this rule refused every save on them: switching one off and pressing Save did nothing. The
     same exemption `testPrintBlocker` already makes for them.
     A machine SWITCHED OFF needs no address either (30-Sep): nothing reaches it, and an
     unaddressed network printer could not otherwise be switched off at all. Switching it back on
     asks for one. `printer_address_when_networked` already allows it (`online = false`). */
  const { data: mapping, error: mappingErr } = input.id
    ? await db()
        .from('bridge_printer')
        .select('printer_id')
        .eq('printer_id', input.id)
        .eq('restaurant_id', restaurantId)
        .maybeSingle()
    : { data: null, error: null };
  if (mappingErr) throw mappingErr;
  // `!== false`, not truthiness: a request with no `enabled` at all inserts an ENABLED printer
  // (the column defaults to true), so it must meet the rule an enabled one meets.
  if (input.enabled !== false && input.connection !== 'USB' && !input.address.trim() && !mapping) {
    throw new Error('A network machine needs an address, or nothing can reach it.');
  }

  const patch: Record<string, unknown> = {
    machine_id: input.machineId.trim(),
    name: input.name.trim(),
    // `purpose` follows the roles (the database trigger enforces the same rule).
    purpose: roles.includes('KOT') ? 'KOT' : 'Invoice',
    roles,
    // On an update this is replaced below by what the machine keeps; on an insert it is the choice.
    default_roles: (defaultFor ?? []) as string[],
    station: input.station.trim() || 'Main Kitchen',
    paper_mm: input.paperMm,
    connection: input.connection,
    address: input.connection === 'USB' ? '' : input.address.trim(),
    port: input.connection === 'USB' ? 0 : input.port,
    routes: input.routes,
    enabled: input.enabled,
  };
  if (input.autoCut !== undefined) patch.auto_cut = input.autoCut;

  if (input.id) {
    const { data: before, error: beforeErr } = await db()
      .from('printer')
      .select('name,station,routes,enabled,default_roles')
      .eq('id', input.id)
      .eq('restaurant_id', restaurantId)
      .maybeSingle();
    if (beforeErr) throw beforeErr;
    // Before any write (review, 02-Oct-2026): an unknown id must not take another printer's
    // default away on its way to being refused.
    if (!before) throw new Error('That printer is no longer configured. Reload the page.');

    /* A default it no longer prints is dropped with the role (`printer_default_roles_held`). A
       caller that sent no defaults - the Routing screen, older clients - keeps the ones it had. */
    const keptDefaults = (defaultFor ?? ((before?.default_roles as string[] | null) ?? [])).filter((r) =>
      (roles as string[]).includes(r)
    );
    await releaseDefaults(restaurantId, input.id, keptDefaults);
    patch.default_roles = keptDefaults;

    // Scoped to this restaurant, and it must actually change one row: a save that touched
    // nothing is not reported as saved (B1).
    const { data: saved, error } = await db()
      .from('printer')
      .update(patch)
      .eq('id', input.id)
      .eq('restaurant_id', restaurantId)
      .select('id');
    if (error) throw error;
    if ((saved ?? []).length !== 1) throw new Error('That printer is no longer configured. Reload the page.');

    const wasEnabled = (before?.enabled as boolean | null) ?? true;
    const routesChanged = JSON.stringify((before?.routes as string[]) ?? []) !== JSON.stringify(input.routes);
    await audit({
      action: 'Settings',
      detail: routesChanged
        ? `${input.name} routing: ${((before?.routes as string[]) ?? []).join(', ') || 'nothing'} → ${
            input.routes.join(', ') || 'nothing'
          }`
        : wasEnabled !== input.enabled
          ? `${input.name} ${input.enabled ? 'enabled' : 'switched off — its tickets fall back to the main kitchen'}`
          : `${input.name} reconfigured`,
      actor: input.actor,
    });
    return { id: input.id };
  }

  await releaseDefaults(restaurantId, null, defaultFor ?? []);
  const { data, error } = await db()
    .from('printer')
    .insert({ restaurant_id: restaurantId, online: false, ...patch })
    .select('id')
    .single();
  if (error) throw error;

  await audit({
    action: 'Settings',
    detail: `${input.name} added — ${input.paperMm} mm, ${input.station}, ${rolesLabel(roles)}`,
    actor: input.actor,
  });
  return { id: data.id as string };
}

/**
 * Take each of `kinds` away from whichever OTHER machine is its default, before `printerId`
 * claims it. The database allows one default per kind per restaurant (`printer_one_default_*`);
 * clearing first is what lets "make this the default" move the default rather than fail.
 */
async function releaseDefaults(restaurantId: string, printerId: string | null, kinds: readonly string[]): Promise<void> {
  for (const kind of kinds) {
    const { data, error } = await db()
      .from('printer')
      .select('id,default_roles')
      .eq('restaurant_id', restaurantId)
      .contains('default_roles', [kind]);
    if (error) throw error;
    for (const other of data ?? []) {
      if (other.id === printerId) continue;
      const { error: clearErr } = await db()
        .from('printer')
        .update({ default_roles: ((other.default_roles as string[]) ?? []).filter((r) => r !== kind) })
        .eq('id', other.id as string)
        .eq('restaurant_id', restaurantId);
      if (clearErr) throw clearErr;
    }
  }
}

/* ── The employment record ─────────────────────────────────────────────── */

/**
 * The fields the HR documents merge from.
 *
 * SEPARATE FROM `upsertStaff`, AND SEPARATELY PERMISSIONED
 *   `upsertStaff` edits who somebody is on the floor — name, role, mobile. This edits what they
 *   are paid, their PAN and the last four digits of their bank account. `staff.create` is held
 *   by anybody who may add a waiter; `staff.paperwork` is not, and the split is the whole reason
 *   this is a second function rather than six more arguments on the first.
 *
 * WHAT IS AUDITED, AND WHAT IS NOT PRINTED IN THE AUDIT
 *   A salary change is recorded with its before and after, because that is precisely the dispute
 *   an audit log exists to settle. PAN and the bank fragment are recorded as CHANGED and never
 *   quoted: an audit log that reprints an identity number is a second place that number lives,
 *   readable by everyone who can read the log.
 */
export async function writeEmployment(input: {
  staffId: string;
  patch: {
    employeeCode?: string;
    designation?: string;
    department?: string;
    joinedOn?: string | null;
    lastWorkingDay?: string | null;
    gender?: string;
    employmentType?: string;
    monthlySalary?: number | null;
    reportsTo?: string;
    shift?: string;
    email?: string;
    homeAddress?: string;
    pan?: string;
    uan?: string;
    bankLast4?: string;
  };
  actor: Actor;
}): Promise<void> {
  demand(input.actor, 'staff.paperwork');

  const p = input.patch;
  if (p.bankLast4 !== undefined && p.bankLast4 !== '' && !/^\d{4}$/.test(p.bankLast4)) {
    throw new Error('The bank field holds the last four digits only — never the whole number.');
  }

  const { data: before } = await db()
    .from('staff')
    .select('name,monthly_salary,designation,pan,bank_last4')
    .eq('id', input.staffId)
    .maybeSingle();

  const COLUMN: Record<string, string> = {
    employeeCode: 'employee_code',
    designation: 'designation',
    department: 'department',
    joinedOn: 'joined_on',
    lastWorkingDay: 'last_working_day',
    gender: 'gender',
    employmentType: 'employment_type',
    monthlySalary: 'monthly_salary',
    reportsTo: 'reports_to',
    shift: 'shift',
    email: 'email',
    homeAddress: 'home_address',
    pan: 'pan',
    uan: 'uan',
    bankLast4: 'bank_last4',
  };

  const row: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(p)) {
    const column = COLUMN[key];
    if (!column || value === undefined) continue;
    // An empty date is NULL, not ''. A date column will not take a blank string, and a
    // last working day of '' would be a person recorded as having left on no day.
    row[column] = (key === 'joinedOn' || key === 'lastWorkingDay') && !value ? null : value;
  }
  if (Object.keys(row).length === 0) return;

  const { error } = await db().from('staff').update(row).eq('id', input.staffId);
  if (error) throw error;

  const who = (before?.name as string) ?? 'This employee';
  const salaryChanged =
    p.monthlySalary !== undefined && Number(before?.monthly_salary ?? -1) !== Number(p.monthlySalary ?? -1);
  const identityChanged =
    (p.pan !== undefined && p.pan !== ((before?.pan as string) ?? '')) ||
    (p.bankLast4 !== undefined && p.bankLast4 !== ((before?.bank_last4 as string) ?? ''));

  await audit({
    action: 'Staff',
    detail: salaryChanged
      ? `${who}: monthly salary ${rupees(Number(before?.monthly_salary ?? 0))} → ${rupees(Number(p.monthlySalary ?? 0))}`
      : identityChanged
        // Named, never quoted. The log records that it changed and who changed it; an audit
        // entry carrying a PAN is a second copy of it, readable by everyone who can read logs.
        ? `${who}: identity or bank details changed`
        : `${who}: employment record updated — ${Object.keys(p).join(', ')}`,
    actor: input.actor,
    confidential: true,
  });
}

/* ── Gate 6 · The printing system's own operations ─────────────────────── */

/**
 * Queue a test ticket for ONE machine.
 *
 * MERGED 22-Sep-2026. Two branches built this at once — `main` as a diagnostic for a deployment
 * with no print service, and Gate 6 as a job the bridge actually carries. What survives is the
 * union: `main`'s shared pre-flight and its non-throwing return shape, Gate 6's snapshot columns
 * and the audit line, and one function rather than two.
 *
 * IT IS AN ORDINARY PRINT JOB, AND THAT IS THE WHOLE DESIGN.
 *   The tempting shape is a small function that opens the printer and writes "Hello". It would
 *   work, and it would prove almost nothing: not the claim, not the composition, not the encoder,
 *   not the transport, not the report. Then a real ticket would fail later and the successful test
 *   would be evidence for the wrong thing.
 *
 *   So this inserts a row into `print_job` and stops. Everything after it — the bridge listing it,
 *   claiming it, composing it through `buildTicket`, encoding it through `escpos.ts`, carrying it
 *   through whichever transport that PC has, and reporting the outcome — is the path a real
 *   kitchen ticket takes, unchanged. The payload is the only difference (`test-ticket.ts`).
 *
 * WHY IT DOES NOT CALL `queuePrint` (kept from `main`, and still exactly right)
 *   `queuePrint` is the ROUTING path: it asks which machine should receive a round's ticket given
 *   its categories. That is the wrong question here. A test is aimed at a machine the owner has
 *   pointed at — routing must not be consulted, must not be able to redirect it, and must not be
 *   changed by it. The printer id travels from the button to this row with nothing in between
 *   able to reinterpret it.
 *
 * WHY THERE IS NO FAKE BILL (kept from `main`)
 *   `print_job.bill_id` and `print_job.kot_id` are both nullable. A test job belongs to neither,
 *   and the schema has always allowed that — so "do not create a fake order" is not a constraint
 *   to work around, it is the natural shape of the row.
 *
 * WHY THE STATUS IS `queued` AND NEVER `printed`
 *   The same rule the whole of Phase 1 turned on: `printed` is a claim about paper, and only a
 *   bridge that carried the bytes may make it. This function writes `queued`, which is what
 *   actually happened — a job exists, against this machine, waiting to be collected.
 *
 * `routing_rule: 'chosen'` because a person picked the machine. That is not a routing outcome and
 * must not be mistakable for one — the same reasoning `printElsewhere` already records.
 */
export async function testPrint(input: {
  printerId: string;
  actor: Actor;
  /** Which ticket to put on paper (item 9, 25-Sep-2026). Omitted: the kitchen ticket, as before. */
  ticket?: 'kot' | 'bill';
}): Promise<{
  queued: boolean;
  /** Null when nothing was queued. */
  jobId: string | null;
  printerName: string;
  station: string;
  /** Empty when it was queued; otherwise why it was not. */
  reason: string;
}> {
  // The same grant that gates Configure and Add a printer on the tab this button lives on.
  // Nothing is broadened: an actor who may not configure printers may not test them.
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();

  /* Scoped by restaurant AND by id. The id alone would let a crafted request test a machine in
     another restaurant, which is the one thing a diagnostic must never do. */
  const { data: printer, error } = await db()
    .from('printer')
    .select('id,machine_id,name,station,paper_mm,connection,address,enabled')
    .eq('restaurant_id', restaurantId)
    .eq('id', input.printerId)
    .maybeSingle();
  if (error) throw error;
  if (!printer) throw new Error('That printer is no longer configured. Reload the page.');

  const name = printer.name as string;
  const station = (printer.station as string) ?? '';

  /* ONE definition of "is this machine testable", shared with the button. Two copies would
     eventually disagree, and the disagreement would be a button that does nothing. Returned
     rather than thrown, so the screen can say WHICH machine and WHY without parsing an error. */
  const { data: viaComputer } = await db()
    .from('bridge_printer')
    .select('printer_id')
    .eq('printer_id', printer.id as string)
    .eq('restaurant_id', restaurantId)
    .maybeSingle();
  const blocker = testPrintBlocker({
    enabled: (printer.enabled as boolean | null) ?? true,
    connection: (printer.connection as string) ?? '',
    address: (printer.address as string) ?? '',
    throughComputer: !!viaComputer,
  });
  if (blocker) return { queued: false, jobId: null, printerName: name, station, reason: blocker };

  /* ONE row, against ONE printer, with no bill and no round. Nothing else in the database is
     touched: not the printer row, not its routes, not a kot, not a bill. */
  const { data: job, error: jobErr } = await db()
    .from('print_job')
    .insert({
      restaurant_id: restaurantId,
      printer_id: printer.id as string,
      // Snapshots, in the idiom every other job uses. `station` is load-bearing here and not
      // decoration: `bridge-payload` matches a test job to its machine by it, and a row without
      // one composes to nothing at all.
      printer_name: name,
      station,
      routing_rule: 'chosen',
      food_side: 'all',
      // 'TestBill' composes the sample invoice; 'Test' the kitchen test ticket (item 9).
      kind: input.ticket === 'bill' ? 'TestBill' : 'Test',
      kot_id: null,
      bill_id: null,
      status: 'queued',
      attempts: 0,
      is_reprint: false,
      requested_by: input.actor.label,
      last_error: '',
      completed_at: null,
    })
    .select('id')
    .single();
  if (jobErr) throw jobErr;

  /* Audited as an ADMINISTRATIVE act, with no bill and no table — because a test print is not a
     business transaction and must not appear as one. */
  await audit({
    // `Printer`, not `Reprint` — kept from `main` at the merge, and it is the better call: a
    // diagnostic filed among the night's reprints would read as trade that never happened.
    action: 'Printer',
    detail: `Test ${input.ticket === 'bill' ? 'bill' : 'ticket'} queued for ${name} (${printer.machine_id as string})`,
    actor: input.actor,
  });

  return { queued: true, jobId: job.id as string, printerName: name, station, reason: '' };
}


/**
 * Issue a bridge token, and hand it back exactly once.
 *
 * WHAT IS STORED IS A HASH, AND THAT IS NOT A DETAIL
 *   `bridge_token.token_hash` is the SHA-256; the token itself is never written anywhere. A dump
 *   of the table yields no working credential, and revocation is a timestamp rather than a
 *   redeploy. The cost is that a lost token cannot be recovered — only replaced — and that is the
 *   right trade for a credential that lives in a text file on a PC in a kitchen.
 *
 * THE RETURN VALUE IS THE ONLY TIME IT EXISTS. Callers must show it and move on; it is never read
 * back, never logged, and never in an audit line.
 */
export async function issueBridgeToken(input: { label: string; actor: Actor }): Promise<{
  id: string;
  label: string;
  /** Shown once. There is no second chance to read this. */
  token: string;
}> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();

  const label = input.label.trim();
  if (!label) throw new Error('Give the PC a name first — it is what appears on the job history.');
  if (label.length > 60) throw new Error('That name is too long for the job history. Keep it under 60 characters.');

  // 32 bytes of CSPRNG. The `jbt_` prefix is so a token found in a file is recognisable for what
  // it is, the way Supabase's own key prefixes work.
  const token = `jbt_${randomBytes(32).toString('hex')}`;

  const { data, error } = await db()
    .from('bridge_token')
    .insert({ restaurant_id: restaurantId, label, token_hash: hashToken(token) })
    .select('id,label')
    .single();
  if (error) throw error;

  await audit({
    action: 'Set permissions',
    // The label, never the token, and never a prefix of it.
    detail: `Bridge token issued for ${label}`,
    actor: input.actor,
    confidential: true,
  });

  return { id: data.id as string, label: data.label as string, token };
}

/**
 * Delete a printer (24-Sep list, B2).
 *
 * WHAT GOES WITH IT, AND WHAT STAYS
 *   - Its mapping to a printing computer goes with it (`bridge_printer` cascades).
 *   - Its category routes go with it - they are a column on the row - so those categories print
 *     at the main kitchen's fallback, exactly as if it had been switched off. The confirmation
 *     says so before anyone presses Delete.
 *   - Its HISTORY stays: every print job snapshots the printer's name and station, and the job's
 *     link becomes empty (`on delete set null`) rather than the job disappearing.
 *
 * REFUSED WHILE TICKETS ARE WAITING ON IT. A queued or printing job whose printer vanished is a
 * ticket no computer will ever claim - a kitchen order lost silently. The owner is told how many
 * and where, and can reprint them to another machine first.
 */
export async function deletePrinter(input: { printerId: string; actor: Actor }): Promise<{ name: string }> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();

  const { data: printer, error: readErr } = await db()
    .from('printer')
    .select('id,name')
    .eq('id', input.printerId)
    .eq('restaurant_id', restaurantId)
    .maybeSingle();
  if (readErr) throw readErr;
  if (!printer) throw new Error('That printer is no longer configured. Reload the page.');
  const name = printer.name as string;

  const { count, error: jobsErr } = await db()
    .from('print_job')
    .select('id', { count: 'exact', head: true })
    .eq('printer_id', input.printerId)
    .eq('restaurant_id', restaurantId)
    .in('status', ['queued', 'processing']);
  if (jobsErr) throw jobsErr;
  if ((count ?? 0) > 0) {
    throw new Error(
      `${name} still has ${count} ${count === 1 ? 'ticket' : 'tickets'} waiting to print. Reprint ${
        count === 1 ? 'it' : 'them'
      } to another printer from History, then delete it.`
    );
  }

  const { data: gone, error } = await db()
    .from('printer')
    .delete()
    .eq('id', input.printerId)
    .eq('restaurant_id', restaurantId)
    .select('id');
  if (error) throw error;
  if ((gone ?? []).length !== 1) throw new Error('That printer is no longer configured. Reload the page.');

  await audit({ action: 'Printer', detail: `${name} deleted`, actor: input.actor });
  return { name };
}

/**
 * Stop a bridge token working.
 *
 * A timestamp, not a delete: the job history says which PC carried which ticket, and a revoked
 * token's label still has to resolve. Registers are append-only and this is one.
 */
export async function revokeBridgeToken(input: { tokenId: string; actor: Actor }): Promise<{ label: string }> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();

  const { data, error } = await db()
    .from('bridge_token')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', input.tokenId)
    .eq('restaurant_id', restaurantId)
    .is('revoked_at', null)
    .select('label')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('That bridge token is already revoked, or is not one of this restaurant’s.');

  /* A disconnected computer prints nothing, so it is no longer where any printer is (B3). Left
     in place, its mappings kept those printers "on a computer" that no longer exists: hidden
     from the chooser, and stuck until someone knew to press Remove on each first. */
  const { error: unmapErr } = await db()
    .from('bridge_printer')
    .delete()
    .eq('bridge_token_id', input.tokenId)
    .eq('restaurant_id', restaurantId);
  if (unmapErr) throw unmapErr;

  await audit({
    action: 'Set permissions',
    detail: `Bridge token revoked for ${data.label as string}`,
    actor: input.actor,
    confidential: true,
  });

  return { label: data.label as string };
}

/* ── Printing computers: pairing and printer mapping (20260923090000) ─── */

/**
 * A pairing code for the computer the owner is about to set up.
 *
 * THE CODE, LIKE THE TOKEN, EXISTS ONCE. Only its hash is stored; the return value is the only
 * copy, shown in the sheet that asked for it. Asking again spends every unused code this
 * restaurant still has, so at most one code is ever live — a photographed code is useless once
 * the owner has moved on, and an attacker gets exactly one ten-minute target, not a pile of them.
 */
export async function issuePairingCode(input: { label: string; actor: Actor }): Promise<{
  code: string;
  label: string;
  expiresAt: string;
}> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();

  const label = input.label.trim();
  if (!label) throw new Error('Give the computer a name first — it is how you will find it in Jalsa.');
  if (label.length > 60) throw new Error('That name is too long. Keep it under 60 characters.');

  // A HAND-ISSUED token under the same name would share `claimed_by` with the new computer, and a
  // report is matched on it. A PAIRED one is replaced on redemption (the reinstall case).
  const { data: clash } = await db()
    .from('bridge_token')
    .select('id')
    .eq('restaurant_id', restaurantId)
    .eq('label', label)
    .eq('source', 'manual')
    .is('revoked_at', null)
    .limit(1);
  if ((clash ?? []).length) {
    throw new Error(`A computer called ${label} is already set up by hand. Use a different name, or revoke it under Print setup → Bridges.`);
  }

  const now = new Date();
  // Spend, never delete: the history of who asked for a code, and when, survives.
  await db()
    .from('bridge_pairing_code')
    .update({ used_at: now.toISOString() })
    .eq('restaurant_id', restaurantId)
    .is('used_at', null);

  const code = newPairingCode();
  const expiresAt = pairingExpiry(now);
  const { error } = await db().from('bridge_pairing_code').insert({
    restaurant_id: restaurantId,
    code_hash: hashPairingCode(code),
    label,
    created_by: input.actor.label,
    expires_at: expiresAt,
  });
  if (error) throw error;

  await audit({
    action: 'Printer',
    // The name, never the code.
    detail: `Pairing code issued for ${label}`,
    actor: input.actor,
    confidential: true,
  });

  return { code: formatPairingCode(code), label, expiresAt };
}

/** A new Jalsa printer's machine id, from the name the owner gave it. Unique per restaurant. */
function machineIdFor(name: string, taken: ReadonlySet<string>): string {
  const base = `PC-${name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20) || 'PRINTER'}`;
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

/**
 * The owner chose a printer this computer found, and said what Jalsa should use it for.
 *
 * WHAT THE OWNER NEVER TYPES: the Windows queue name. `queueName` must be one the bridge itself
 * reported in `bridge_discovered_printer` for THIS computer — the screen offers only those, and
 * this function refuses anything else, so a crafted request cannot point a printer at a string
 * nobody's Windows produced.
 *
 * WHAT STAYS JALSA'S: the printer's identity, its station and its routes. Mapping to an existing
 * Jalsa printer keeps every one of them; creating one uses the station chosen here. The only
 * PC-specific fact — the queue — goes in `bridge_printer`, never on `printer`.
 *
 * Restaurant-scoped on every read: the computer, the discovered queue and the printer must all be
 * this restaurant's, so Restaurant A cannot map a printer onto Restaurant B's computer.
 */
export async function savePrinterMapping(input: {
  computerId: string;
  queueName: string;
  target:
    | { printerId: string; roles?: string[]; autoCut?: boolean }
    | { name: string; station: string; paperMm: number; purpose: string; roles?: string[]; autoCut?: boolean };
  /**
   * The Jalsa printer this queue printed as BEFORE, when the owner pressed Change on that row
   * (02-Oct-2026). Only then is an existing mapping on the queue replaced; otherwise nothing is.
   */
  replacePrinterId?: string;
  actor: Actor;
}): Promise<{ printerId: string }> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();

  const { data: computer } = await db()
    .from('bridge_token')
    .select('id,label')
    .eq('id', input.computerId)
    .eq('restaurant_id', restaurantId)
    .is('revoked_at', null)
    .maybeSingle();
  if (!computer) throw new Error('That computer is no longer connected to this restaurant. Reload the page.');

  const { data: found } = await db()
    .from('bridge_discovered_printer')
    .select('queue_name,port_name')
    .eq('bridge_token_id', input.computerId)
    .eq('restaurant_id', restaurantId)
    .eq('queue_name', input.queueName)
    .maybeSingle();
  if (!found) throw new Error('That printer is no longer on this computer. Check it is plugged in, then look again.');

  const viaUsb = ((found.port_name as string) ?? '').toUpperCase().startsWith('USB');
  let printerId: string;
  let printerName: string;

  /* What this Windows printer already prints as, on this computer. Read BEFORE anything is
     written: a "new printer" on a queue that already has one is the SAME physical machine taking
     another kind of ticket, so it becomes another role on that printer - never a second printer
     and never a silent replacement (02-Oct-2026). */
  const { data: onQueue, error: onQueueErr } = await db()
    .from('bridge_printer')
    .select('printer_id')
    .eq('bridge_token_id', input.computerId)
    .eq('restaurant_id', restaurantId)
    .eq('queue_name', input.queueName);
  if (onQueueErr) throw onQueueErr;
  const sharing = (onQueue ?? []).map((m) => m.printer_id as string).filter((id) => id !== input.replacePrinterId);

  if (!('printerId' in input.target) && sharing.length > 0) {
    const requested = normalizeRoles({ roles: input.target.roles ?? [input.target.purpose] });
    if (requested.problem) throw new Error(requested.problem);
    const { data: same, error: sameErr } = await db()
      .from('printer')
      .select('id,name,purpose,roles')
      .eq('id', sharing[0]!)
      .eq('restaurant_id', restaurantId)
      .maybeSingle();
    if (sameErr) throw sameErr;
    if (same) {
      const had = (same.roles as string[] | null) ?? [same.purpose as string];
      const merged = normalizeRoles({ roles: [...had, ...requested.roles] }).roles;
      const { error: mergeErr } = await db()
        .from('printer')
        .update({ roles: merged, purpose: merged.includes('KOT') ? 'KOT' : 'Invoice' })
        .eq('id', same.id as string)
        .eq('restaurant_id', restaurantId);
      if (mergeErr) throw mergeErr;
      await audit({
        action: 'Printer',
        detail: `${same.name as string} (${input.queueName}) now prints ${rolesLabel(merged).toLowerCase()}`,
        actor: input.actor,
      });
      return { printerId: same.id as string };
    }
  }

  if ('printerId' in input.target) {
    const { data: printer } = await db()
      .from('printer')
      .select('id,name')
      .eq('id', input.target.printerId)
      .eq('restaurant_id', restaurantId)
      .maybeSingle();
    if (!printer) throw new Error('That printer is no longer configured. Reload the page.');
    printerId = printer.id as string;
    printerName = printer.name as string;
    // What it prints, when the owner changed it while connecting it (02-Oct-2026). A default for a
    // kind it no longer prints goes with the kind.
    if (input.target.roles) {
      const { roles, problem } = normalizeRoles({ roles: input.target.roles });
      if (problem) throw new Error(problem);
      const { data: held } = await db().from('printer').select('default_roles').eq('id', printerId).maybeSingle();
      const { error: rolesErr } = await db()
        .from('printer')
        .update({
          roles,
          purpose: roles.includes('KOT') ? 'KOT' : 'Invoice',
          default_roles: ((held?.default_roles as string[] | null) ?? []).filter((r) => (roles as string[]).includes(r)),
        })
        .eq('id', printerId)
        .eq('restaurant_id', restaurantId);
      if (rolesErr) throw rolesErr;
    }
    if (input.target.autoCut !== undefined) {
      const { error: cutErr } = await db()
        .from('printer')
        .update({ auto_cut: input.target.autoCut })
        .eq('id', printerId)
        .eq('restaurant_id', restaurantId);
      if (cutErr) throw cutErr;
    }
    // Its routes, station and paper stay exactly as the owner configured them. Only how it is
    // reached changes, and only when Windows says it is on USB.
    if (viaUsb) {
      const { error: usbErr } = await db()
        .from('printer')
        .update({ connection: 'USB', address: '', port: 0 })
        .eq('id', printerId)
        .eq('restaurant_id', restaurantId);
      if (usbErr) throw usbErr;
    }
  } else {
    const name = input.target.name.trim();
    if (!name) throw new Error('Give the printer a name first — somebody has to find it in a kitchen.');
    const { data: existing } = await db().from('printer').select('machine_id').eq('restaurant_id', restaurantId);
    const taken = new Set((existing ?? []).map((p) => p.machine_id as string));
    const { roles, problem } = normalizeRoles({ roles: input.target.roles ?? [input.target.purpose] });
    if (problem) throw new Error(problem);
    const { data: created, error } = await db()
      .from('printer')
      .insert({
        restaurant_id: restaurantId,
        machine_id: machineIdFor(name, taken),
        name,
        purpose: roles.includes('KOT') ? 'KOT' : 'Invoice',
        roles,
        station: input.target.station.trim() || 'Main Kitchen',
        paper_mm: input.target.paperMm === 58 ? 58 : 80,
        // Reached through this computer, whatever the cable: no address of its own, and no
        // network port — `online: false` is what satisfies `printer_address_when_networked`.
        connection: viaUsb ? 'USB' : 'Ethernet',
        address: '',
        port: 0,
        routes: [],
        enabled: true,
        online: false,
        ...(input.target.autoCut !== undefined ? { auto_cut: input.target.autoCut } : {}),
      })
      .select('id')
      .single();
    if (error) throw error;
    printerId = created.id as string;
    printerName = name;
  }

  /* CHANGE REPLACES; NOTHING ELSE DOES (02-Oct-2026, superseding B3's "one Jalsa printer per
     Windows printer"). B3 removed every other mapping on this queue so that two Jalsa printers
     would not "print every ticket twice" - but every print job names ONE printer, so two Jalsa
     printers on one paper roll never print the same ticket twice. What the deletion did do was
     silently unmap the kitchen printer the moment the same machine was set up for bills. Now the
     only mapping removed is the one the owner pressed Change on. */
  if (input.replacePrinterId && input.replacePrinterId !== printerId) {
    const { error: clearErr } = await db()
      .from('bridge_printer')
      .delete()
      .eq('bridge_token_id', input.computerId)
      .eq('restaurant_id', restaurantId)
      .eq('queue_name', input.queueName)
      .eq('printer_id', input.replacePrinterId);
    if (clearErr) throw clearErr;
  }

  // ONE COMPUTER PER PRINTER. Moving it to this computer replaces the old mapping.
  const { error: mapErr } = await db()
    .from('bridge_printer')
    .upsert(
      {
        bridge_token_id: input.computerId,
        printer_id: printerId,
        restaurant_id: restaurantId,
        queue_name: input.queueName,
        created_by: input.actor.label,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'printer_id' }
    );
  if (mapErr) throw mapErr;

  await audit({
    action: 'Printer',
    detail: `${printerName} connected through ${computer.label as string}`,
    actor: input.actor,
  });

  return { printerId };
}

/** Take a printer off its computer. The Jalsa printer, its routes and its history stay. */
export async function removePrinterMapping(input: { printerId: string; actor: Actor }): Promise<{ done: true }> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();
  const { data, error } = await db()
    .from('bridge_printer')
    .delete()
    .eq('printer_id', input.printerId)
    .eq('restaurant_id', restaurantId)
    .select('printer_id');
  if (error) throw error;
  if (!(data ?? []).length) throw new Error('That printer was not connected to a computer.');

  await audit({ action: 'Printer', detail: 'A printer was disconnected from its computer', actor: input.actor });
  return { done: true };
}

/* ── Routing: a dish's printer and station; a category's printer (items 25-30, 25-Sep-2026) ── */

/** The printer, if it belongs to this restaurant - or a sentence saying it does not. */
async function ownPrinter(printerId: string, restaurantId: string): Promise<{ id: string; name: string; routes: string[] }> {
  const { data, error } = await db()
    .from('printer')
    .select('id,name,routes,purpose,roles')
    .eq('id', printerId)
    .eq('restaurant_id', restaurantId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('That printer is no longer configured. Reload the page.');
  // Dishes print kitchen tickets: a bill printer is never a routing target (routeItem would not
  // find it and the dish would fall back silently).
  // A machine that prints kitchen tickets AND bills is a kitchen printer too (02-Oct-2026).
  if (!printsKind({ purpose: data.purpose as string, roles: data.roles as string[] | undefined }, 'KOT'))
    throw new Error(`${data.name as string} prints bills, not kitchen tickets. Choose a kitchen printer.`);
  return { id: data.id as string, name: data.name as string, routes: (data.routes as string[]) ?? [] };
}

/**
 * Point a category at one printer (item 29) - through the ONE place category routing lives,
 * `printer.routes`, and exactly as the Routing screen already moves a category: taken off
 * whichever machine held it first, then added to the new one. Removal first, so a failure
 * between the two leaves it unrouted (the default printer takes it), never on two machines.
 */
async function routeCategoryTo(category: string, printerId: string, restaurantId: string, actor: Actor): Promise<void> {
  // Routing is the printer grant's to change, whoever may add a category.
  demand(actor, 'set.printer');
  const target = await ownPrinter(printerId, restaurantId);
  const key = category.trim().toLowerCase();
  const { data: holders, error } = await db().from('printer').select('id,routes').eq('restaurant_id', restaurantId);
  if (error) throw error;
  for (const h of holders ?? []) {
    const routes = ((h.routes as string[]) ?? []);
    if (h.id !== target.id && routes.some((r) => r.trim().toLowerCase() === key)) {
      const { error: e } = await db()
        .from('printer')
        .update({ routes: routes.filter((r) => r.trim().toLowerCase() !== key) })
        .eq('id', h.id as string)
        .eq('restaurant_id', restaurantId);
      if (e) throw e;
    }
  }
  if (!target.routes.some((r) => r.trim().toLowerCase() === key)) {
    const { error: e } = await db()
      .from('printer')
      .update({ routes: [...target.routes, category.trim()] })
      .eq('id', target.id)
      .eq('restaurant_id', restaurantId);
    if (e) throw e;
  }
  await audit({ action: 'Printer', detail: `${category.trim()} now prints at ${target.name}`, actor });
}

/**
 * Set the station and/or printer of several dishes at once (items 26, 27): one row's dropdown
 * sends one id, the column header sends every row's. `undefined` leaves that column alone, so
 * changing the Station column never touches anybody's printer (item 27: "do not modify
 * unrelated columns"). `null` clears it back to the category / default.
 */
export async function setItemRouting(input: {
  itemIds: string[];
  /** Every dish of the restaurant (the column header): filtered by restaurant, not by an id list. */
  all?: boolean;
  station?: string | null;
  printerId?: string | null;
  actor: Actor;
}): Promise<{ updated: number }> {
  demand(input.actor, 'set.printer');
  const restaurantId = await currentRestaurantId();
  const ids = [...new Set(input.itemIds)].filter((x) => typeof x === 'string' && x);
  if (!input.all && ids.length === 0) return { updated: 0 };
  const patch: Record<string, unknown> = {};
  if (input.station !== undefined) {
    if (input.station !== null && typeof input.station !== 'string') throw new Error('A station is a name.');
    const station = input.station === null ? null : input.station.trim();
    if (station !== null && (station.length < 1 || station.length > 40)) throw new Error('A station name is between 1 and 40 characters.');
    patch.station = station;
  }
  if (input.printerId !== undefined) {
    if (input.printerId) await ownPrinter(input.printerId, restaurantId);
    patch.printer_id = input.printerId;
  }
  if (Object.keys(patch).length === 0) return { updated: 0 };
  // "All" is one update by restaurant; a list is sent in chunks, so neither ever becomes a URL
  // too long for the gateway on a big menu (review, 25-Sep-2026).
  let updated = 0;
  const chunks = input.all ? [null] : Array.from({ length: Math.ceil(ids.length / 100) }, (_, i) => ids.slice(i * 100, i * 100 + 100));
  for (const chunk of chunks) {
    let q = db().from('menu_item').update(patch).eq('restaurant_id', restaurantId);
    if (chunk) q = q.in('id', chunk);
    const { data, error } = await q.select('id');
    if (error) throw error;
    updated += (data ?? []).length;
  }
  await audit({
    action: 'Printer',
    detail: `Routing of ${updated} ${updated === 1 ? 'dish' : 'dishes'}: ${[
      input.station !== undefined ? `station ${input.station ?? 'default'}` : '',
      input.printerId !== undefined ? `printer ${input.printerId ? 'chosen' : 'default'}` : '',
    ]
      .filter(Boolean)
      .join(', ')}`,
    actor: input.actor,
  });
  return { updated };
}

/* ── Images (items 23, 32) ─────────────────────────────────────────────────────────────── */

/**
 * Store one PNG or JPEG of at most 1 MB and hand back the URL this app serves it at.
 *
 * The bytes are checked HERE, whatever the phone checked: the signature decides the type, the
 * length the size. Stored under a fresh uuid, so a replaced photo is a new file and the old URL
 * never starts showing a different picture. A dish photo needs `menu.item_edit`; the logo is
 * restaurant identity (`set.identity`).
 */
export async function uploadImage(input: { folder: MediaFolder; base64: string; actor: Actor }): Promise<{ url: string }> {
  demand(input.actor, input.folder === 'brand' ? 'set.identity' : 'menu.item_edit');
  // Refused before decoding: not text, or longer than 1 MB of base64 could ever be.
  if (typeof input.base64 !== 'string' || input.base64.length > Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4) {
    throw new Error(IMAGE_MESSAGES.tooBig(Math.floor(((typeof input.base64 === 'string' ? input.base64.length : 0) * 3) / 4)));
  }
  const bytes = new Uint8Array(Buffer.from(input.base64, 'base64'));
  const problem = imageProblem(bytes);
  if (problem) throw new Error(problem);
  const kind = sniffImage(bytes)!;
  const key = `${input.folder}/${randomUUID()}.${kind === 'png' ? 'png' : 'jpg'}`;
  const { error } = await db().storage.from('media').upload(key, bytes, { contentType: IMAGE_CONTENT_TYPE[kind], upsert: false });
  if (error) throw new Error(`The image could not be stored: ${error.message}`);
  return { url: `/api/media/${key}` };
}

/** A takeaway photo that cannot be taken - said in words, as a 409 (07-Oct-2026). */
export class PhotoRefused extends Error {}

/**
 * Add, replace or remove a takeaway order's photo (07-Oct-2026).
 *
 * The bill id is the screen's, so it is checked, never trusted: this restaurant's, a takeaway,
 * and still running (open or asked to pay) - a settled or cancelled order's photo is history and
 * stays as it was. The bytes are checked HERE whatever the phone checked (`imageProblem`: the file's
 * own signature, 1 MB), and stored in the existing private `media` bucket under a key this
 * function makes - `takeaway/<bill>/<uuid>` - so no path from the screen is ever used. A replaced
 * or removed photo's file is deleted, best effort: the order no longer points at it either way.
 * Same grant as placing a takeaway (`orders.create`).
 */
export async function setTakeawayPhoto(input: {
  billId: string;
  /** The new photo, base64; null removes the current one. */
  base64: string | null;
  actor: Actor;
}): Promise<{ photoUrl: string }> {
  demand(input.actor, 'orders.create');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(input.billId ?? ''))) throw new PhotoRefused('That order could not be found. Reload and try again.');

  let bytes: Uint8Array | null = null;
  if (input.base64 !== null) {
    if (typeof input.base64 !== 'string' || input.base64.length > Math.ceil((MAX_IMAGE_BYTES * 4) / 3) + 4) {
      throw new PhotoRefused(IMAGE_MESSAGES.tooBig(Math.floor(((typeof input.base64 === 'string' ? input.base64.length : 0) * 3) / 4)));
    }
    bytes = new Uint8Array(Buffer.from(input.base64, 'base64'));
    const problem = imageProblem(bytes);
    if (problem) throw new PhotoRefused(problem);
  }

  const restaurantId = await currentRestaurantId();
  const { data: row, error: readErr } = await db()
    .from('bill')
    .select('id, code, order_type, status, photo_url')
    .eq('id', input.billId)
    .eq('restaurant_id', restaurantId)
    .maybeSingle();
  if (readErr) throw readErr;
  if (!row || row.order_type !== 'takeaway') throw new PhotoRefused('Only a takeaway order carries a photo.');
  if (row.status !== 'open' && row.status !== 'payment_requested') {
    throw new PhotoRefused(`${row.code as string} is already settled or cancelled, so its photo can no longer be changed.`);
  }
  const before = (row.photo_url as string) ?? '';
  if (bytes === null && !before) return { photoUrl: '' };

  let photoUrl = '';
  let key: string | null = null;
  if (bytes) {
    const kind = sniffImage(bytes)!;
    key = `takeaway/${row.id as string}/${randomUUID()}.${kind === 'png' ? 'png' : 'jpg'}`;
    const { error: upErr } = await db().storage.from('media').upload(key, bytes, { contentType: IMAGE_CONTENT_TYPE[kind], upsert: false });
    if (upErr) {
      console.warn('[takeaway-photo] the photo could not be stored', input.billId, upErr.message);
      throw new PhotoRefused('The photo could not be saved. Try again.');
    }
    photoUrl = `/api/media/${key}`;
  }

  const { data: changed, error } = await db()
    .from('bill')
    .update({ photo_url: photoUrl })
    .eq('id', input.billId)
    .eq('restaurant_id', restaurantId)
    .in('status', ['open', 'payment_requested'])
    .eq('photo_url', before)
    .select('id');
  if (error) throw error;
  if ((changed ?? []).length !== 1) {
    // Someone else changed it, or the order closed, in between: this photo is not used.
    if (key) await db().storage.from('media').remove([key]);
    throw new PhotoRefused(`${row.code as string} changed while you were adding the photo. Reload and try again.`);
  }
  const oldKey = before.startsWith('/api/media/takeaway/') ? before.slice('/api/media/'.length) : null;
  if (oldKey) {
    const { error: rmErr } = await db().storage.from('media').remove([oldKey]);
    if (rmErr) console.warn('[takeaway-photo] an old photo could not be deleted', oldKey, rmErr.message);
  }

  await audit({
    action: 'Bill',
    detail: `${row.code as string} takeaway photo ${!before ? 'added' : photoUrl ? 'replaced' : 'removed'}`,
    actor: input.actor,
    billId: input.billId,
  });
  return { photoUrl };
}
