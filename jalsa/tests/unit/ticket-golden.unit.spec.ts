/**
 * Ticket golden bytes — the paper, pinned.
 *
 * WHY THIS FILE EXISTS SEPARATELY FROM `escpos.unit.spec.ts`
 *   That file pins the ENCODER: given these lines, these bytes. This one pins the whole
 *   composition — routing decision, template, item selection, encoder — for one fixed round, so a
 *   change anywhere in that chain shows up as a diff in a byte string rather than as nothing.
 *
 * GOLDEN A AND GOLDEN B, AND WHY BOTH ARE HERE
 *   A is the ticket as it was BEFORE the 22-Sep-2026 remediation, captured from the pre-change
 *   tree and reproduced here with the station field switched off. It is the executable form of
 *   the promise that R4-1 changed no output: `food_side` records which half of a round a ticket
 *   is, and for a round that was never split it must change nothing at all, byte for byte.
 *
 *   B is the ticket as it is now, with the station line printing by default. The difference
 *   between A and B is the ENTIRE visible effect of R4-2, and it is recorded as bytes rather than
 *   described in a sentence — 39 bytes at 58 mm, 55 at 80 mm, one line of paper each.
 *
 * IF ONE OF THESE FAILS
 *   A failing A means something changed the ticket that was not supposed to. A failing B means
 *   the station line moved, changed weight, or stopped printing. Neither is a test to update
 *   until the change has been looked at.
 *
 * FAIL-FIRST EVIDENCE (22-Sep-2026): recorded in TEST_SUMMARY.md.
 */
import { test, expect } from '@playwright/test';
import { DEFAULT_ENCODER, encodeTicket, hex } from '../../src/lib/escpos';
import { PAPER, defaultTemplate, type PaperWidth, type TicketLine } from '../../src/lib/print-template';
import type { RoutablePrinter } from '../../src/lib/print-routing';
import { composeTicket, type ComposeItem } from '../../src/lib/ticket-compose';

const mk = (o: Partial<RoutablePrinter> & { id: string; machineId: string }): RoutablePrinter => ({
  name: `TVS RP 3160 — ${o.machineId}`,
  purpose: 'KOT',
  station: 'Main Kitchen',
  routes: [],
  online: false,
  enabled: true,
  ...o,
});

const VEG = mk({ id: 'p1', machineId: 'KOT-VEG-01', station: 'Main Kitchen' });
const TANDOOR = mk({ id: 'p3', machineId: 'KOT-TANDOOR', station: 'Tandoor', routes: ['Tandoor'] });
const PRINTERS = [VEG, TANDOOR];

/** Both food types, so the fixture would notice a split it was not asked for. */
const ITEMS: ComposeItem[] = [
  { name: 'Paneer Tikka', qty: 2, foodType: 'veg', rate: 0, category: 'Tandoor', instruction: '' },
  { name: 'Chicken Tikka', qty: 1, foodType: 'non_veg', rate: 0, category: 'Tandoor', instruction: '' },
];

const HEADER = {
  restaurant: 'JALSA',
  branch: 'Hosur',
  phone: '04344 000000',
  gstin: '—',
  kotCode: 'KOT-113',
  roundCode: 'R-1',
  billCode: 'B-0007',
  table: 'T12',
  customer: '',
  captain: 'Guest phone',
  date: '21 Sep 2026',
  time: '7:40 PM',
  source: 'Guest phone',
  note: 'No onion in the paneer',
};

function compose(width: PaperWidth, station: boolean): TicketLine[] {
  const base = defaultTemplate('kot', width);
  const result = composeTicket({
    job: { id: 'g', kind: 'kot', printerId: 'p3', station: 'Tandoor', foodSide: 'all', isReprint: false },
    width,
    template: station ? base : { ...base, on: { ...base.on, station: false } },
    printers: PRINTERS,
    splitByFoodType: false,
    header: HEADER,
    items: ITEMS,
  });
  if (!result.ok) throw new Error(`the golden fixture must compose: ${result.blocked}`);
  return result.lines;
}

const ticket = (width: PaperWidth, station: boolean): string =>
  hex(encodeTicket(compose(width, station), { ...DEFAULT_ENCODER, width }));

/**
 * The ticket with its SOURCE line taken out (24-Sep-2026, C3).
 *
 * The order source became a LOCKED field - every KOT now says Captain, Owner or Guest phone,
 * whatever a stored template says. That adds one line to every KOT, so goldens A and B, captured
 * before it, can no longer be produced directly. They are kept byte for byte, and compared with
 * today's ticket minus exactly that one line: if ANYTHING else on the paper moved, these fail.
 */
const withoutSource = (width: PaperWidth, station: boolean): string =>
  hex(
    encodeTicket(
      compose(width, station).filter((l) => !l.text.startsWith('SOURCE ')),
      { ...DEFAULT_ENCODER, width }
    )
  );

/* ── GOLDEN A — captured from the tree BEFORE the 22-Sep-2026 remediation ── */

const GOLDEN_A_58 =
    '1B 40 1B 74 00 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 20 4A 41 4C ' +
    '53 41 0A 1D 21 00 20 20 20 20 20 20 20 20 20 20 20 20 20 48 6F 73 75 72 ' +
    '0A 20 20 20 20 20 20 20 20 20 20 30 34 33 34 34 20 30 30 30 30 30 30 0A ' +
    '20 0A 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 4B 4F 54 2D 31 31 33 ' +
    '0A 1D 21 00 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 54 41 42 4C 45 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 54 31 32 0A 42 49 ' +
    '4C 4C 20 4E 4F 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '42 2D 30 30 30 37 0A 43 41 50 54 41 49 4E 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 47 75 65 73 74 20 70 68 6F 6E 65 0A 44 41 54 45 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 32 31 20 53 65 70 20 32 30 32 36 ' +
    '0A 54 49 4D 45 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 37 3A 34 30 20 50 4D 0A 1B 45 01 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 20 56 45 47 20 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 ' +
    '00 50 61 6E 65 65 72 20 54 69 6B 6B 61 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 32 0A 1B 45 01 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '20 4E 4F 4E 2D 56 45 47 20 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 ' +
    '00 43 68 69 63 6B 65 6E 20 54 69 6B 6B 61 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 31 0A 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 4E 4F 54 45 53 ' +
    '3A 0A 4E 6F 20 6F 6E 69 6F 6E 20 69 6E 20 74 68 65 20 70 61 6E 65 65 72 ' +
    '0A 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 20 20 20 20 20 20 20 20 2D 2D 20 45 4E 44 ' +
    '20 4F 46 20 4B 4F 54 20 2D 2D 0A 20 0A 20 0A 20 0A 1B 64 04';

const GOLDEN_A_80 =
    '1B 40 1B 74 00 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 4A 41 4C 53 41 0A 1D 21 00 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 48 6F 73 75 72 0A 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 30 34 33 34 34 20 30 30 30 30 30 30 0A ' +
    '20 0A 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 4B 4F 54 2D 31 31 33 0A 1D 21 00 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 54 41 42 4C 45 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 54 31 32 0A 42 49 4C 4C 20 4E 4F 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 42 2D 30 30 30 37 0A 43 41 50 54 41 49 4E 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 47 75 65 73 74 20 70 68 6F 6E 65 0A 44 41 54 45 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 32 31 20 53 65 70 20 32 30 32 36 0A 54 49 4D 45 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 37 3A 34 30 20 50 4D 0A 1B 45 01 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 20 56 45 47 20 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 ' +
    '00 50 61 6E 65 65 72 20 54 69 6B 6B 61 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '32 0A 1B 45 01 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '20 4E 4F 4E 2D 56 45 47 20 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 0A 1B 45 00 43 68 69 63 6B 65 6E 20 54 69 6B 6B 61 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 31 0A 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 4E 4F 54 45 53 3A 0A 4E 6F 20 6F 6E 69 ' +
    '6F 6E 20 69 6E 20 74 68 65 20 70 61 6E 65 65 72 0A 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 2D 2D 20 45 4E 44 20 4F 46 20 4B 4F 54 20 ' +
    '2D 2D 0A 20 0A 20 0A 20 0A 1B 64 04';

/* ── GOLDEN B — the same round with the station line, which is the change ── */

const GOLDEN_B_58 =
    '1B 40 1B 74 00 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 20 4A 41 4C ' +
    '53 41 0A 1D 21 00 20 20 20 20 20 20 20 20 20 20 20 20 20 48 6F 73 75 72 ' +
    '0A 20 20 20 20 20 20 20 20 20 20 30 34 33 34 34 20 30 30 30 30 30 30 0A ' +
    '20 0A 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 4B 4F 54 2D 31 31 33 ' +
    '0A 1D 21 00 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 01 53 54 41 54 49 4F 4E 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 54 61 6E 64 6F 6F 72 ' +
    '0A 1B 45 00 54 41 42 4C 45 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 54 31 32 0A 42 49 4C 4C 20 4E 4F 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 42 2D 30 30 30 37 0A 43 41 ' +
    '50 54 41 49 4E 20 20 20 20 20 20 20 20 20 20 20 20 20 20 47 75 65 73 74 ' +
    '20 70 68 6F 6E 65 0A 44 41 54 45 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 32 31 20 53 65 70 20 32 30 32 36 0A 54 49 4D 45 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 37 3A 34 30 20 50 4D ' +
    '0A 1B 45 01 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 20 56 45 47 20 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 00 50 61 6E 65 65 72 20 54 ' +
    '69 6B 6B 61 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 32 ' +
    '0A 1B 45 01 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 20 4E 4F 4E 2D 56 45 47 20 ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 00 43 68 69 63 6B 65 6E 20 ' +
    '54 69 6B 6B 61 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 31 ' +
    '0A 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 4E 4F 54 45 53 3A 0A 4E 6F 20 6F 6E 69 6F ' +
    '6E 20 69 6E 20 74 68 65 20 70 61 6E 65 65 72 0A 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '0A 20 20 20 20 20 20 20 20 2D 2D 20 45 4E 44 20 4F 46 20 4B 4F 54 20 2D ' +
    '2D 0A 20 0A 20 0A 20 0A 1B 64 04';

const GOLDEN_B_80 =
    '1B 40 1B 74 00 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 4A 41 4C 53 41 0A 1D 21 00 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 48 6F 73 75 72 0A 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 30 34 33 34 34 20 30 30 30 30 30 30 0A ' +
    '20 0A 1D 21 11 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 4B 4F 54 2D 31 31 33 0A 1D 21 00 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 01 53 54 41 54 49 4F 4E 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 54 61 6E 64 6F 6F 72 0A 1B 45 00 54 41 42 4C ' +
    '45 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 54 31 32 0A 42 49 4C ' +
    '4C 20 4E 4F 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 42 2D 30 30 30 37 0A 43 41 ' +
    '50 54 41 49 4E 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 47 75 65 73 74 20 70 68 6F 6E 65 0A 44 ' +
    '41 54 45 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 32 31 20 53 65 70 20 32 30 32 36 0A ' +
    '54 49 4D 45 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 37 3A 34 30 20 50 4D ' +
    '0A 1B 45 01 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 20 56 45 47 20 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 0A 1B 45 00 50 61 6E 65 65 72 20 54 69 6B 6B 61 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 32 0A 1B 45 01 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 20 4E 4F 4E 2D 56 45 47 20 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 1B 45 00 43 68 69 63 6B 65 6E 20 ' +
    '54 69 6B 6B 61 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 ' +
    '20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 31 0A 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 0A 4E 4F 54 45 53 3A ' +
    '0A 4E 6F 20 6F 6E 69 6F 6E 20 69 6E 20 74 68 65 20 70 61 6E 65 65 72 0A ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D 2D ' +
    '0A 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 20 2D 2D 20 45 4E 44 20 ' +
    '4F 46 20 4B 4F 54 20 2D 2D 0A 20 0A 20 0A 20 0A 1B 64 04';

/* ── R4-1: the un-split path did not move ──────────────────────────────── */

/*
 * SUPERSEDED ASSERTIONS - 25-Sep-2026 (25-Sep correction list, items 5 and 13).
 *
 * What the four cases below asserted until today: `withoutSource(width, station)` - the composed
 * KOT with its SOURCE line taken out - equals GOLDEN_A / GOLDEN_B byte for byte.
 *
 * Why they cannot any more, and what replaces them. Two deliberate contract changes:
 *   - item 5: every BIG line (restaurant name, KOT number) is laid out on the half-width grid a
 *     doubled character really has. The goldens pin the defect: "JALSA" centred with 13 doubled
 *     spaces on 58 mm is 36 positions on a 32-position roll, and it wrapped on paper.
 *   - item 13: the restaurant's address and phone are off by default on a KOT.
 * The goldens are KEPT, byte for byte, and compared with today's ticket composed with address
 * and phone switched back on, and with every big-mode segment taken out of BOTH streams. If
 * anything other than the big lines moved, these fail exactly as they did before.
 */
const bigRemoved = (hexStream: string): string =>
  hexStream.replace(/1D 21 11 (?:(?!1D 21 00).)*1D 21 00 /g, '');

const legacyHeader = (width: PaperWidth, station: boolean): string => {
  const base = defaultTemplate('kot', width);
  const template = { ...base, on: { ...base.on, branch: true, phone: true, station } };
  const result = composeTicket({
    job: { id: 'g', kind: 'kot', printerId: 'p3', station: 'Tandoor', foodSide: 'all', isReprint: false },
    width,
    template,
    printers: PRINTERS,
    splitByFoodType: false,
    header: HEADER,
    items: ITEMS,
  });
  if (!result.ok) throw new Error(result.blocked);
  return hex(encodeTicket(result.lines.filter((l) => !l.text.startsWith('SOURCE ')), { ...DEFAULT_ENCODER, width }));
};

test('58 mm: a round that was never split encodes exactly as it did before R4-1', () => {
  // SUPERSEDED 25-Sep-2026 (items 5, 13): see the note above. Previously `withoutSource('58', false)`.
  expect(bigRemoved(legacyHeader('58', false))).toBe(bigRemoved(GOLDEN_A_58));
});

test('80 mm: a round that was never split encodes exactly as it did before R4-1', () => {
  // SUPERSEDED 25-Sep-2026 (items 5, 13): previously `withoutSource('80', false)`.
  expect(bigRemoved(legacyHeader('80', false))).toBe(bigRemoved(GOLDEN_A_80));
});

/* ── R4-2: the station line, recorded as the deliberate change ─────────── */

test('58 mm: the ticket as it prints today, station line included', () => {
  // SUPERSEDED 25-Sep-2026 (items 5, 13): previously `withoutSource('58', true)`.
  expect(bigRemoved(legacyHeader('58', true))).toBe(bigRemoved(GOLDEN_B_58));
});

test('80 mm: the ticket as it prints today, station line included', () => {
  // SUPERSEDED 25-Sep-2026 (items 5, 13): previously `withoutSource('80', true)`.
  expect(bigRemoved(legacyHeader('80', true))).toBe(bigRemoved(GOLDEN_B_80));
});

test('item 5: every big line fits the half-width grid a doubled character prints on', () => {
  for (const width of ['58', '80'] as PaperWidth[]) {
    const big = compose(width, true).filter((l) => l.weight === 'big');
    expect(big.length, `${width} mm: the name and the KOT number are big`).toBeGreaterThanOrEqual(2);
    for (const l of big) expect(l.text.length * 2, `${width} mm: "${l.text}"`).toBeLessThanOrEqual(PAPER[width].cols.normal);
  }
});

test('item 13: a default KOT carries neither the restaurant address nor its phone', () => {
  for (const width of ['58', '80'] as PaperWidth[]) {
    const texts = compose(width, true).map((l) => l.text.trim());
    expect(texts, `${width} mm`).not.toContain(HEADER.branch);
    expect(texts, `${width} mm`).not.toContain(HEADER.phone);
  }
});

test('the ONLY difference between A and B is the station line', () => {
  // DIFFED AS LINES, NOT AS BYTES, AND DELIBERATELY SO.
  //   The first version of this rung decoded the golden hex back to text by keeping printable
  //   bytes. That leaks the `E` out of `ESC E 01` — the bold-on the station line introduced — and
  //   reported two added lines instead of one. Decoding it properly would mean an ESC/POS parser
  //   inside a test, which is the thing `file.ts` refuses to grow for the same reason: a second
  //   implementation that can disagree with the encoder.
  //
  //   The BYTES are already pinned exactly, four rungs above. What this one adds is the shape of
  //   the change, and the composer's own `TicketLine[]` is where that lives.
  for (const width of ['58', '80'] as PaperWidth[]) {
    const a = compose(width, false).map((l) => `${l.weight}:${l.text}`);
    const b = compose(width, true).map((l) => `${l.weight}:${l.text}`);

    expect(b.length - a.length, `${width} mm: exactly one line added`).toBe(1);

    const added = b.filter((l, i) => a[i] !== l && !a.includes(l));
    expect(added.length, `${width} mm: and only one line is new`).toBe(1);
    expect(added[0], `${width} mm: it is the station, and it is bold`).toContain('bold:STATION');
    expect(added[0]).toContain('Tandoor');

    // Nothing was removed, and everything else kept its weight.
    expect(a.filter((l) => !b.includes(l)), `${width} mm: nothing was lost`).toEqual([]);
  }
});

test('the station line fits the paper at both widths', () => {
  for (const width of ['58', '80'] as PaperWidth[]) {
    const station = compose(width, true).filter((l) => l.text.startsWith('STATION'));
    expect(station.length, `${width} mm: the station prints`).toBe(1);
    // The encoder never wraps, so a line wider than the roll is lost on the paper rather than
    // rejected. This is the only place that is caught.
    expect(station[0]?.text.length, `${width} mm`).toBe(PAPER[width].cols.normal);
  }
});

test('a long KOT keeps every wrapped instruction and note before the final feed and cut', () => {
  for (const width of ['58', '80'] as PaperWidth[]) {
    const base = defaultTemplate('kot', width);
    const items: ComposeItem[] = Array.from({ length: 12 }, (_, i) => ({
      name: `Item ${i + 1} with a deliberately long dish name`,
      qty: i + 1,
      foodType: i % 2 ? 'non_veg' : 'veg',
      rate: 0,
      category: 'Tandoor',
      instruction: i === 0 ? 'less spicy, no onion, sauce on the side' : '',
    }));
    const result = composeTicket({
      job: { id: 'long', kind: 'kot', printerId: 'p3', station: 'Tandoor', foodSide: 'all', isReprint: false },
      width,
      template: base,
      printers: PRINTERS,
      splitByFoodType: false,
      header: { ...HEADER, note: 'Please prepare all dishes together and keep the sauces separate' },
      items,
    });
    expect(result.ok, `${width} mm: ${result.ok ? 'the ticket composes' : result.blocked}`).toBe(true);
    if (!result.ok) return;

    const texts = result.lines.map((line) => line.text);
    expect(texts.some((text) => text.includes('less spicy')), `${width} mm: instruction survives`).toBe(true);
    expect(texts.some((text) => text.includes('Please prepare')), `${width} mm: note survives`).toBe(true);
    expect(result.lines.length, `${width} mm: every item and wrapped line is present`).toBeGreaterThan(30);

    const cut = hex(encodeTicket(result.lines, { ...DEFAULT_ENCODER, width, area: true, cut: 'partial' }));
    const noCut = hex(encodeTicket(result.lines, { ...DEFAULT_ENCODER, width, area: true, cut: 'none' }));
    expect(cut.endsWith('1B 64 04 1D 56 42 00'), `${width} mm: feed before cut`).toBe(true);
    expect(noCut.endsWith('1B 64 04'), `${width} mm: disabled cut emits no cut bytes`).toBe(true);
  }
});

/* ── C3: every KOT names its source (24-Sep-2026) ──────────────────────── */

test('every KOT prints its order source, right after the captain, whatever the template says', () => {
  for (const width of ['58', '80'] as PaperWidth[]) {
    const base = defaultTemplate('kot', width);
    // The live template had `source: false` saved. Locked now: it prints anyway.
    const stored = { ...base, on: { ...base.on, source: false } };
    const result = composeTicket({
      job: { id: 'g', kind: 'kot', printerId: 'p3', station: 'Tandoor', foodSide: 'all', isReprint: false },
      width,
      template: stored,
      printers: PRINTERS,
      splitByFoodType: false,
      header: HEADER,
      items: ITEMS,
    });
    if (!result.ok) throw new Error(result.blocked);
    const texts = result.lines.map((l) => l.text);
    const at = texts.findIndex((t) => t.startsWith('SOURCE '));
    expect(at, `${width} mm: the source prints`).toBeGreaterThan(-1);
    expect(texts[at]).toContain('Guest phone');
    expect(texts[at - 1]?.startsWith('CAPTAIN '), `${width} mm: after the captain`).toBe(true);
    expect(texts[at]?.length, `${width} mm: it fits the paper`).toBe(PAPER[width].cols.normal);
  }
});
