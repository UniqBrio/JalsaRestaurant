'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { IconAction } from '@/components/ui/icon-action';
import { CHIP_NAV_WRAP } from '@/lib/chip-nav';
import { Card, Chip, Pill, SectionLabel } from '@/components/ui/atoms';
import { Combobox } from '@/components/ui/combobox';
import { Field, Input, Select, Toggle } from '@/components/ui/field';
import { ConfirmDialog, Sheet } from '@/components/ui/sheet';
import { FirstRunState } from '@/components/ui/states';
import { PRINT_STATUS, TicketPaper } from '@/components/ui/print';
import { TAKEAWAY_LABEL } from '@/lib/takeaway';
import { useToast } from '@/components/ui/toast';
import { TEST_PRINT_NOTE, TEST_PRINT_QUEUED } from '@/lib/test-print';
import { previewBillData, previewIdentity, previewKotData, previewRound, previewTaxRate } from '@/lib/ticket-preview';
import { addedOnLabel, bridgeActivityLabel } from '@/lib/print-computer';
import { timeLabelIn } from '@/lib/restaurant-time';
import {
  PAPER,
  autoFit,
  buildTicket,
  columnsFor,
  defaultTemplate,
  fieldsFor,
  LOCKED_FIELDS,
  printOrder,
  ROW_MODE_LABEL,
  ROW_MODES,
  rowMode,
  type RowMode,
  validateTemplate,
  type FontSize,
  type ItemLayout,
  type PaperWidth,
  type Separator,
  type TemplateConfig,
  type TicketData,
  type TicketKind,
} from '@/lib/print-template';
import {
  mainPrinter,
  printerShortName,
  printsKind,
  resolvePrinter,
  routeItem,
  stationOptions,
  type RoutablePrinter,
} from '@/lib/print-routing';
import { rolesLabel, type PrinterRole } from '@/lib/printer-roles';
import { printsAutomatically, SWITCH_LABEL } from '@/lib/print-choice';
import { DefaultRolesField, PrinterRolesField } from '@/components/ui/printer-roles-field';
import type { PrintJobRow, PrinterRow } from '@/lib/db/types';
import { PrinterPreviewSheet } from '../PrinterPreviewSheet';
import type { OwnerSectionProps } from '../OwnerConsole';
import { MetricTile } from '../OwnerConsole';

/**
 * Print setup — Overview · Printers · Templates · Routing · History.
 *
 * `Jalsa Navigation Flowchart.dc.html`, section six: *"Print setup — five sections."* Until now
 * this console had a Printers list and an honest paragraph saying the rest was not built. The
 * paragraph was true and is now obsolete; what replaces it is the five sections, the character
 * grid they configure, and the routing the order path actually reads.
 *
 * WHY THE PREVIEW IS BUILT BY `print-template`, NOT DRAWN IN CSS
 *   A CSS preview wraps on word boundaries no thermal printer has ever heard of. It looks right
 *   at every width and clips in the kitchen. Every line below comes from the module that a print
 *   worker would call, so what the owner reads here is character-for-character the ticket — which
 *   is the only thing that makes the validation worth blocking a save over.
 *
 * WHAT IS STILL NOT TRUE, AND IS SAID ON THE SCREEN
 *   The TVS machines remain an unvalidated dependency. "Check connection" records an attempt and
 *   its result; it does not open a socket, because there is nothing in this deployment that can.
 *   Test print queues a job exactly as a round does and shows what came back. Both say so where
 *   they are used rather than in a note somebody has to go and find.
 */

type Tab = 'overview' | 'printers' | 'bridges' | 'templates' | 'routing' | 'history';

const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'overview', label: 'Overview' },
  { key: 'printers', label: 'Printers' },
  { key: 'bridges', label: 'Bridges' },
  { key: 'templates', label: 'Templates' },
  { key: 'routing', label: 'Routing' },
  { key: 'history', label: 'History' },
];

/* The round the preview is drawn with lives in `@/lib/ticket-preview` (`previewRound`) since
   25-Sep-2026, so the Printers screen's Preview draws the same round from the same menu. */

const toRoutable = (p: OwnerSectionProps['data']['printers'][number]): RoutablePrinter => ({
  id: p.id,
  // The tie-break, carried so this preview resolves a contested category exactly the way the
  // order path does. Without it the screen could promise one machine and the kitchen get another.
  machineId: p.machineId,
  name: p.name,
  purpose: p.purpose,
  roles: p.roles,
  defaultFor: p.defaultFor,
  station: p.station,
  routes: p.routes,
  online: p.online,
  enabled: p.enabled,
});

export function PrintSetupSection(props: OwnerSectionProps) {
  const { data } = props;
  const [tab, setTab] = React.useState<Tab>('overview');

  // A "kitchen tickets and bills" machine is in both lists (02-Oct-2026).
  const kot = data.printers.filter((p) => printsKind(p, 'KOT'));
  const bills = data.printers.filter((p) => printsKind(p, 'Invoice'));
  const failedToday = data.printJobs.filter((j) => j.status === 'failed').length;
  // Assigned and undelivered. Without it the tile below reads "Nothing outstanding" over a
  // history in which nothing has printed at all.
  const waitingToday = data.printJobs.filter((j) => j.status === 'queued').length;

  return (
    <div className="flex flex-col gap-4" data-testid="owner-print-setup">
      <nav className={CHIP_NAV_WRAP} aria-label="Print setup sections">
        {TABS.map((t) => (
          <Chip key={t.key} on={tab === t.key} onClick={() => setTab(t.key)} data-testid={`owner-print-${t.key}`}>
            {t.label}
          </Chip>
        ))}
      </nav>

      {tab === 'overview' ? (
        <OverviewPanel
          {...props}
          kotCount={kot.length}
          billCount={bills.length}
          failed={failedToday}
          waiting={waitingToday}
          openTab={setTab}
        />
      ) : null}
      {tab === 'printers' ? <PrintersPanel {...props} /> : null}
      {tab === 'bridges' ? <BridgesPanel {...props} /> : null}
      {tab === 'templates' ? <TemplatesPanel {...props} /> : null}
      {tab === 'routing' ? <RoutingPanel {...props} /> : null}
      {tab === 'history' ? <HistoryPanel {...props} /> : null}
    </div>
  );
}

/* ── Overview ──────────────────────────────────────────────────────────── */

function OverviewPanel({
  data,
  send,
  runBusy,
  busy,
  kotCount,
  billCount,
  failed,
  waiting,
  openTab,
}: OwnerSectionProps & {
  kotCount: number;
  billCount: number;
  failed: number;
  waiting: number;
  openTab: (t: Tab) => void;
}) {
  const down = data.printers.filter((p) => p.enabled && !p.online);
  const off = data.printers.filter((p) => !p.enabled);
  const toast = useToast();
  const canEdit = data.grants.includes('set.printer');
  const printCfg = (data.settings.print ?? {}) as Record<string, unknown>;

  /* The two switches (22-Oct-2026). Each Save writes ONE key into the `print` setting, which
     `writeSetting` merges - so turning one on or off never moves the other, or the templates and
     the food-type split stored beside them. Neither chooses a printer: both print where Routing
     already sends kitchen tickets and bills. */
  const saveSwitch = (key: 'kotEnabled' | 'invoiceEnabled', on: boolean): void =>
    runBusy(async () => {
      await send('/api/owner/action', { action: 'write-setting', key: 'print', value: { [key]: on } });
      toast.show(`${key === 'kotEnabled' ? SWITCH_LABEL.kot : SWITCH_LABEL.invoice}: ${on ? 'on' : 'off'}`, {
        tone: 'success',
      });
    });

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
        Two kitchen machines and the counter bill printer. Everything here is about what physically comes out of them.
      </p>

      <Card className="flex flex-col gap-1" data-testid="owner-print-switches">
        <SectionLabel>Automatic printing</SectionLabel>
        <Toggle
          checked={printsAutomatically(printCfg, 'KOT')}
          onCheckedChange={(v) => saveSwitch('kotEnabled', v)}
          label={SWITCH_LABEL.kot}
          consequence="On: every new KOT prints by itself. Off: you are asked for each new KOT, and a round from a guest's phone waits for someone to print it."
          testId="owner-print-kot-enabled"
          disabled={!canEdit || busy}
        />
        <Toggle
          checked={printsAutomatically(printCfg, 'Invoice')}
          onCheckedChange={(v) => saveSwitch('invoiceEnabled', v)}
          label={SWITCH_LABEL.invoice}
          consequence="On: the invoice prints by itself once a payment is recorded. Off: you are asked after each payment."
          testId="owner-print-invoice-enabled"
          disabled={!canEdit || busy}
        />
        <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
          Both use the printers set up here — a printer set to print kitchen tickets and bills prints both.
        </p>
      </Card>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <MetricTile
          label="KOT printing"
          value={String(kotCount)}
          note={down.length ? `${down.length} not answering` : 'All answering'}
          testId="owner-print-kot-count"
          tone={down.length ? 'warning' : 'neutral'}
          onClick={() => openTab('printers')}
        />
        <MetricTile
          label="Bill printing"
          value={String(billCount)}
          note="At the counter"
          testId="owner-print-bill-count"
          onClick={() => openTab('printers')}
        />
        <MetricTile
          label="Failed tickets"
          value={String(failed)}
          note={failed ? 'Each one has a retry' : waiting ? `${waiting} waiting to print` : 'Nothing outstanding'}
          testId="owner-print-failed"
          tone={failed ? 'error' : 'neutral'}
          onClick={() => openTab('history')}
        />
        <MetricTile
          label="Templates"
          value="2"
          note="KOT and bill, per width"
          testId="owner-print-templates"
          onClick={() => openTab('templates')}
        />
      </div>

      <Card className="flex flex-col gap-2">
        <SectionLabel>The machines</SectionLabel>
        {data.printers.length === 0 ? (
          <FirstRunState
            title="No machine is configured"
            note="Add the kitchen and counter printers so a round has somewhere to print. Until then every ticket lands in the history as failed, with the order intact behind it."
            testId="owner-print-no-machines"
          />
        ) : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {data.printers.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-4 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block type-body font-semibold">{p.name}</span>
                  <span className="block type-caption text-[var(--text-muted)]">
                    {rolesLabel(p.roles)} · {p.station} · {p.paperMm} mm · {p.connection}
                  </span>
                </span>
                <Pill tone={!p.enabled ? 'neutral' : p.online ? 'success' : 'error'}>
                  {!p.enabled ? 'Switched off' : p.online ? 'Answering' : 'Not answering'}
                </Pill>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* NEEDS ATTENTION. Only what a person can act on — an empty list here means the kitchen
          is printing, which is a thing worth being able to see at a glance mid-service. */}
      {down.length || off.length || failed ? (
        <Card className="flex flex-col gap-3" data-testid="owner-print-alerts">
          <SectionLabel>Needs attention</SectionLabel>
          {down.map((p) => (
            <div key={p.id} className="rounded-[var(--radius-md)] bg-[var(--error-surface)] px-4 py-3">
              <p className="m-0 type-body font-semibold text-[var(--on-error-surface)]">{p.name} is not answering</p>
              <p className="m-0 type-caption leading-relaxed text-[var(--on-error-surface)]">
                Its tickets fall back to the main kitchen printer with <strong>{p.station}</strong> on the header, so
                nothing is lost — but the {p.station.toLowerCase()} is working from somebody else&rsquo;s paper.
              </p>
            </div>
          ))}
          {off.map((p) => (
            <div key={p.id} className="rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-4 py-3">
              <p className="m-0 type-body font-semibold">{p.name} is switched off</p>
              <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
                Somebody turned it off here, which is different from it failing. Its tickets go to the main kitchen.
              </p>
            </div>
          ))}
          {failed ? (
            <button
              type="button"
              data-testid="owner-print-open-history"
              onClick={() => openTab('history')}
              className="rounded-[var(--radius-md)] bg-[var(--warning-surface)] px-4 py-3 text-left"
            >
              <p className="m-0 type-body font-semibold text-[var(--on-warning-surface)]">
                {failed === 1 ? '1 ticket failed' : `${failed} tickets failed`}
              </p>
              <p className="m-0 type-caption leading-relaxed text-[var(--on-warning-surface)]">
                The rounds exist and are on the captain&rsquo;s screen. Open the history to retry them.
              </p>
            </button>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}

/* ── Printers ──────────────────────────────────────────────────────────── */

interface PrinterForm {
  id?: string;
  machineId: string;
  name: string;
  purpose: string;
  /** What it prints and what it is the default for (02-Oct-2026). */
  roles: string[];
  defaultFor: string[];
  station: string;
  paperMm: number;
  autoCut: boolean;
  connection: string;
  address: string;
  port: number;
  routes: string[];
  enabled: boolean;
}

const blankPrinter = (): PrinterForm => ({
  machineId: '',
  name: '',
  purpose: 'KOT',
  roles: ['KOT'],
  defaultFor: [],
  station: 'Main Kitchen',
  paperMm: 80,
  autoCut: true,
  connection: 'Ethernet',
  address: '',
  port: 9100,
  routes: [],
  enabled: true,
});

function PrintersPanel({ data, send, runBusy, busy }: OwnerSectionProps) {
  const toast = useToast();
  const [form, setForm] = React.useState<PrinterForm | null>(null);
  const [deleting, setDeleting] = React.useState<PrinterForm | null>(null);
  const canEdit = data.grants.includes('set.printer');
  // Reached through a printing computer: it has no address of its own, and needs none (B1).
  const throughComputer = new Set(data.printerMappings.map((m) => m.printerId));
  /* WHICH printer is being tested, not WHETHER one is. Testing the tandoor must not disable the
     counter's button — four machines are usually tested one after another. */
  const [testing, setTesting] = React.useState<string | null>(null);
  const [previewing, setPreviewing] = React.useState<PrinterRow | null>(null);

  /**
   * Queue a test ticket for exactly this machine.
   *
   * IT DOES NOT USE `runBusy`. That flag is the panel's shared "a write is in flight" state and
   * it disables every control on the tab, which would make testing four printers a sequence of
   * waits. A per-printer flag is both kinder and more honest about what is happening.
   *
   * THE RESULT IS REPORTED AS THE SERVER GAVE IT. `queued: false` is not an error — it is a
   * printer that is switched off or has no address, and the sentence says which so the owner
   * goes to Configure rather than to the kitchen.
   */
  const runTest = (p: { id: string; purpose: string }, ticket: TicketKind = p.purpose === 'Invoice' ? 'bill' : 'kot'): void => {
    if (testing) return;
    setTesting(p.id);
    void (async () => {
      try {
        const result = await send<{ queued: boolean; printerName: string; reason: string }>(
          '/api/owner/action',
          { action: 'test-print', printerId: p.id, ticket }
        );
        toast.show(result.queued ? TEST_PRINT_QUEUED(result.printerName) : result.reason, {
          tone: result.queued ? 'success' : 'error',
        });
      } catch (err: unknown) {
        toast.show(err instanceof Error ? err.message : 'That test could not be queued.', { tone: 'error' });
      } finally {
        setTesting(null);
      }
    })();
  };

  const save = (f: PrinterForm): void => {
    void runBusy(async () => {
      await send('/api/owner/action', {
        action: 'upsert-printer',
        ...(f.id ? { id: f.id } : {}),
        machineId: f.machineId || f.name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 20),
        name: f.name,
        purpose: f.roles.includes('KOT') ? 'KOT' : 'Invoice',
        roles: f.roles,
        defaultFor: f.defaultFor,
        station: f.station,
        paperMm: f.paperMm,
        autoCut: f.autoCut,
        connection: f.connection,
        address: f.address,
        port: f.port,
        routes: f.routes,
        enabled: f.enabled,
      });
      setForm(null);
      toast.show(`${f.name} saved · ${f.paperMm} mm · ${rolesLabel(f.roles).toLowerCase()}`, { tone: 'success' });
    });
  };

  /* Delete (B2). Only after the server confirms: the sheet stays open and the toast says why if
     it is refused - tickets still waiting on it, most often. */
  const remove = (f: PrinterForm): void => {
    if (!f.id) return;
    const id = f.id;
    void runBusy(async () => {
      await send('/api/owner/action', { action: 'delete-printer', printerId: id });
      setDeleting(null);
      setForm(null);
      toast.show(`${f.name} deleted`, { tone: 'success' });
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 max-w-prose type-caption leading-relaxed text-[var(--text-muted)]">
          Each machine has its own paper width, so each has its own template. Changing a width re-flows that template
          rather than shrinking it.
        </p>
        {canEdit ? (
          <Button data-testid="owner-print-add" size="sm" onClick={() => setForm(blankPrinter())}>
            Add a printer
          </Button>
        ) : null}
      </div>

      {/* SAID WHERE THE BUTTON IS, which is this file's own stated principle. An owner who
          presses Test print and then walks to the kitchen looking for paper has been misled by
          a screen that knew better. */}
      {canEdit && data.printers.length > 0 ? (
        <p
          data-testid="owner-print-test-note"
          className="m-0 max-w-prose rounded-[var(--radius-md)] bg-[var(--warning-surface)] px-4 py-3 type-caption leading-relaxed text-[var(--on-warning-surface)]"
        >
          {TEST_PRINT_NOTE}
        </p>
      ) : null}

      {data.printers.length === 0 ? (
        <FirstRunState
          title="No machine is configured"
          note="A round still saves without one — it lands in the print history as failed, with a retry beside it. But nobody in the kitchen is told to cook it."
          testId="owner-print-printers-empty"
        />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {data.printers.map((p) => (
            <li key={p.id}>
              <Card className="flex flex-col gap-3" data-testid={`owner-print-printer-${p.id}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="min-w-[10rem] flex-1">
                    <span className="block type-body font-semibold">{p.name}</span>
                    <span className="block type-caption text-[var(--text-muted)]" data-testid={`owner-print-added-${p.id}`}>
                      {addedOnLabel(p.createdAt)}
                    </span>
                    <span className="block type-caption text-[var(--text-muted)]">
                      {rolesLabel(p.roles)} · {p.station}
                    </span>
                    {p.defaultFor.length > 0 ? (
                      <span className="block type-caption font-semibold" data-testid={`owner-print-default-${p.id}`}>
                        Default for {rolesLabel(p.defaultFor).toLowerCase()}
                      </span>
                    ) : null}
                  </span>
                  <Pill tone={!p.enabled ? 'neutral' : p.online ? 'success' : 'error'}>
                    {!p.enabled ? 'Switched off' : p.online ? 'Answering' : 'Not answering'}
                  </Pill>
                  {canEdit ? (
                    <Button
                      data-testid={`owner-print-test-${p.id}`}
                      size="sm"
                      variant="secondary"
                      /* Per-printer, so testing the tandoor never disables the counter's button
                         — the requester asked for exactly that, and it is also what stops a
                         second tap queueing a second job for the same machine. */
                      disabled={testing === p.id}
                      onClick={() => runTest(p)}
                    >
                      {testing === p.id ? 'Queueing…' : 'Test print'}
                    </Button>
                  ) : null}
                  <Button
                    data-testid={`owner-print-preview-${p.id}`}
                    size="sm"
                    variant="ghost"
                    onClick={() => setPreviewing(p)}
                  >
                    Preview
                  </Button>
                  {canEdit ? (
                    <Button
                      data-testid={`owner-print-configure-${p.id}`}
                      size="sm"
                      variant="ghost"
                      onClick={() => setForm({ ...p })}
                    >
                      Configure
                    </Button>
                  ) : null}
                  {/* Against the printer, as the Printers screen has it (30-Sep). The same
                      confirmation as the sheet's Delete, so there is one delete path. */}
                  {canEdit ? (
                    <IconAction
                      kind="delete"
                      label={`Delete ${p.name}`}
                      data-testid={`owner-print-row-delete-${p.id}`}
                      disabled={busy}
                      onClick={() => setDeleting({ ...p })}
                    />
                  ) : null}
                </div>

                <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
                  {[
                    { k: 'Paper', v: `${p.paperMm} mm` },
                    { k: 'Connection', v: p.connection },
                    { k: 'Address', v: p.connection === 'USB' ? 'USB' : p.address || 'Not set' },
                    { k: 'Prints', v: p.routes.length ? p.routes.join(', ') : 'Everything unrouted' },
                  ].map((f) => (
                    <div key={f.k}>
                      <dt className="m-0 type-caption text-[var(--text-muted)]">{f.k}</dt>
                      <dd className="m-0 type-caption font-semibold">{f.v}</dd>
                    </div>
                  ))}
                </dl>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <PrinterPreviewSheet
        data={data}
        printer={previewing}
        kind={previewing?.purpose === 'Invoice' ? 'bill' : 'kot'}
        onClose={() => setPreviewing(null)}
        {...(canEdit ? { onTest: (p: PrinterRow, k: TicketKind) => runTest(p, k) } : {})}
        testing={previewing !== null && testing === previewing.id}
      />

      <p className="m-0 rounded-[var(--radius-md)] bg-[var(--warning-surface)] px-4 py-3 type-caption leading-relaxed text-[var(--on-warning-surface)]">
        <strong>Connectivity is still an unvalidated dependency.</strong> These rows record what each machine
        <em> is</em>, and the order path routes to them. Nothing in this deployment opens a socket to a TVS device, so a
        machine is marked as answering only when something actually answered — which, today, nothing has.
      </p>

      <Sheet
        open={form !== null}
        onOpenChange={(o) => !o && setForm(null)}
        posture="modal"
        title={form?.id ? 'Configure printer' : 'Add a printer'}
        description="Name it for the person who will look for it, not for the network."
        testId="owner-print-form"
        footer={
          <>
            {form?.id && canEdit ? (
              <IconAction
                kind="delete"
                // The saved name, not the field being typed in (copy review, 13-Oct-2026).
                label={`Delete ${data.printers.find((p) => p.id === form.id)?.name ?? form.name}`}
                data-testid="owner-print-delete"
                disabled={busy}
                onClick={() => setDeleting(form)}
                className="mr-auto"
              />
            ) : null}
            <Button data-testid="owner-print-cancel" variant="ghost" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button
              data-testid="owner-print-save"
              disabled={
                busy ||
                !form?.name.trim() ||
                /* An address is what reaches a machine in use; one being switched off needs none. */
                (form.enabled &&
                  form.connection !== 'USB' &&
                  !form.address.trim() && !(form.id && throughComputer.has(form.id)))
              }
              onClick={() => form && save(form)}
            >
              {form?.id ? 'Save changes' : 'Add the printer'}
            </Button>
          </>
        }
      >
        {form ? (
          <div className="flex flex-col gap-3">
            <Field label="Printer name" required htmlFor="owner-print-name">
              <Input
                id="owner-print-name"
                value={form.name}
                placeholder="Main Kitchen Printer"
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                data-testid="owner-print-name"
              />
            </Field>

            {/* What it prints: kitchen tickets, bills, or both (02-Oct-2026). Replaces the single
                "What it prints" select, which could not say "both". */}
            <PrinterRolesField
              roles={form.roles}
              onChange={(roles) =>
                setForm({ ...form, roles, defaultFor: form.defaultFor.filter((r) => roles.includes(r as PrinterRole)) })
              }
              testIdPrefix="owner-print"
            />
            <DefaultRolesField
              roles={form.roles}
              defaultFor={form.defaultFor}
              onChange={(defaultFor) => setForm({ ...form, defaultFor })}
              testIdPrefix="owner-print"
            />

            <div className="flex flex-wrap gap-3">
              <Field label="Station" htmlFor="owner-print-station" className="min-w-[8rem] flex-1">
                <Input
                  id="owner-print-station"
                  value={form.station}
                  onChange={(e) => setForm({ ...form, station: e.target.value })}
                  data-testid="owner-print-station"
                />
              </Field>
              <Field label="Paper" htmlFor="owner-print-paper" className="min-w-[7rem] flex-1">
                <Select
                  id="owner-print-paper"
                  value={String(form.paperMm)}
                  onChange={(e) => setForm({ ...form, paperMm: Number(e.target.value) })}
                  data-testid="owner-print-paper"
                >
                  <option value="80">80 mm</option>
                  <option value="58">58 mm</option>
                </Select>
              </Field>
            </div>

            <Toggle
              checked={form.autoCut}
              onCheckedChange={(v) => setForm({ ...form, autoCut: v })}
              label="Automatic Paper Cutting"
              consequence="Automatically cut the paper after the complete ticket has printed."
              testId="owner-print-auto-cut"
            />

            <div className="flex flex-wrap gap-3">
              <Field label="How it connects" htmlFor="owner-print-conn" className="min-w-[8rem] flex-1">
                <Select
                  id="owner-print-conn"
                  value={form.connection}
                  onChange={(e) => setForm({ ...form, connection: e.target.value })}
                  data-testid="owner-print-conn"
                >
                  <option value="Ethernet">Ethernet</option>
                  <option value="Wi-Fi">Wi-Fi</option>
                  <option value="USB">USB</option>
                </Select>
              </Field>
              {form.connection !== 'USB' ? (
                <>
                  <Field
                    label="IP address"
                    required={form.enabled}
                    htmlFor="owner-print-address"
                    className="min-w-[9rem] flex-1"
                  >
                    <Input
                      id="owner-print-address"
                      value={form.address}
                      placeholder="192.168.1.101"
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      data-testid="owner-print-address"
                    />
                  </Field>
                  <Field label="Port" htmlFor="owner-print-port" className="min-w-[6rem] flex-1">
                    <Input
                      id="owner-print-port"
                      inputMode="numeric"
                      value={String(form.port)}
                      onChange={(e) => setForm({ ...form, port: Number(e.target.value.replace(/\D/g, '')) || 0 })}
                      data-testid="owner-print-port"
                    />
                  </Field>
                </>
              ) : null}
            </div>

            <Toggle
              checked={form.enabled}
              onCheckedChange={(v) => setForm({ ...form, enabled: v })}
              label="Use this machine"
              consequence="Switched off, its tickets go to the main kitchen printer. That is a decision — a machine that simply stops answering is a fault, and the screen says so differently."
              testId="owner-print-enabled"
            />
          </div>
        ) : null}
      </Sheet>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={deleting ? `Delete ${deleting.name}?` : 'Delete printer'}
        consequence={
          deleting
            ? `${deleting.name} is removed from Jalsa${
                deleting.routes.length
                  ? `, and ${deleting.routes.join(', ')} will print at the main kitchen printer instead`
                  : ''
              }. Tickets it has already printed keep its name in History. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete printer"
        onConfirm={() => deleting && remove(deleting)}
        busy={busy}
        testId="owner-print-delete-confirm"
      />
    </div>
  );
}



/* ── Bridges ───────────────────────────────────────────────────────────── */

/**
 * The PCs allowed to carry tickets, and what each one last did.
 *
 * WHY THE TOKEN APPEARS EXACTLY ONCE
 *   `bridge_token` stores the SHA-256 and never the token, so a dump of the table yields no
 *   working credential and revocation is a timestamp rather than a redeploy. The cost is that a
 *   lost token cannot be recovered, only replaced — which is the right trade for a credential that
 *   lives in a text file on a PC in a kitchen. This panel therefore shows the token in the sheet
 *   that issued it and never again, and says so plainly rather than letting somebody close it
 *   expecting to come back.
 *
 * WHY REVOKED ROWS STAY
 *   The job history says which PC carried which ticket. A deleted label makes last Tuesday
 *   unreadable, so revoking is a date in a column and the row remains.
 */
function BridgesPanel({ data, send, runBusy, busy }: OwnerSectionProps) {
  const toast = useToast();
  const canEdit = data.grants.includes('set.printer');
  const [label, setLabel] = React.useState('');
  const [issued, setIssued] = React.useState<{ label: string; token: string } | null>(null);

  const issue = (): void => {
    void runBusy(async () => {
      const res = (await send('/api/owner/action', { action: 'issue-bridge-token', label })) as {
        label: string;
        token: string;
      };
      setLabel('');
      // Held in component state for exactly as long as the sheet is open. Never re-fetched,
      // because nothing can fetch it.
      setIssued({ label: res.label, token: res.token });
    });
  };

  const revoke = (id: string, name: string): void => {
    void runBusy(async () => {
      await send('/api/owner/action', { action: 'revoke-bridge-token', tokenId: id });
      toast.show(`${name} can no longer collect tickets`, { tone: 'success' });
    });
  };

  const live = data.bridges.filter((b) => !b.revokedAt);

  return (
    <div className="flex flex-col gap-4" data-testid="owner-print-bridges">
      <SectionLabel>Print bridges</SectionLabel>

      <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
        A bridge is the small program on the PC a printer is plugged into. It asks what is waiting,
        takes one ticket at a time and says what happened. It cannot choose a printer, and it holds
        no database credential — only the token issued here.
      </p>

      {live.length === 0 ? (
        <FirstRunState
          testId="owner-print-bridges-empty"
          title="No PC is collecting tickets yet"
          note="Issue a token, then paste it into the bridge on the PC the printer is plugged into. Until one connects, tickets wait in the queue."
        />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {data.bridges.map((b) => (
            <li key={b.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="m-0 type-body font-semibold">{b.label}</p>
                  <p className="m-0 type-caption text-[var(--text-muted)]">
                    {b.revokedAt ? 'Revoked — it can no longer collect tickets' : bridgeActivityLabel(b)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Pill tone={b.revokedAt ? 'neutral' : b.lastSeenAt ? 'success' : 'warning'}>
                    {b.revokedAt ? 'Revoked' : b.lastSeenAt ? 'Connected' : 'Waiting'}
                  </Pill>
                  {canEdit && !b.revokedAt ? (
                    <Button
                      data-testid={`owner-bridge-revoke-${b.id}`}
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => revoke(b.id, b.label)}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {canEdit ? (
        <Card className="flex flex-wrap items-end gap-3 p-4">
          <Field label="Name this PC" htmlFor="owner-bridge-label" hint="What somebody standing next to it would call it.">
            <Input
              id="owner-bridge-label"
              data-testid="owner-bridge-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Kitchen PC"
            />
          </Field>
          <Button data-testid="owner-bridge-issue" disabled={busy || !label.trim()} onClick={issue}>
            Issue a token
          </Button>
        </Card>
      ) : null}

      <Sheet
        open={issued !== null}
        onOpenChange={(o) => !o && setIssued(null)}
        posture="modal"
        title="Copy this token now"
        description="It is shown once. Nothing can read it back — if it is lost, issue another and revoke this one."
        testId="owner-bridge-token"
        footer={
          <Button data-testid="owner-bridge-token-done" onClick={() => setIssued(null)}>
            I have copied it
          </Button>
        }
      >
        {issued ? (
          <div className="flex flex-col gap-3">
            <p className="m-0 type-caption text-[var(--text-muted)]">
              Set this as <code>JALSA_BRIDGE_TOKEN</code> on <strong>{issued.label}</strong>.
            </p>
            <code
              data-testid="owner-bridge-token-value"
              className="block break-all rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-3 py-2 type-caption"
            >
              {issued.token}
            </code>
          </div>
        ) : null}
      </Sheet>
    </div>
  );
}

/* ── Templates ─────────────────────────────────────────────────────────── */

function TemplatesPanel({ data, send, runBusy, busy }: OwnerSectionProps) {
  const toast = useToast();
  const stored = (data.settings.print ?? {}) as Record<string, unknown>;
  const [kind, setKind] = React.useState<TicketKind>('kot');

  const initial = React.useCallback(
    (k: TicketKind): TemplateConfig => ({ ...defaultTemplate(k), ...((stored[k] as Partial<TemplateConfig>) ?? {}) }),
    // `stored` is a fresh object on every payload, and re-deriving the draft from it would
    // discard what the owner is halfway through typing. The draft is seeded once per kind.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [config, setConfig] = React.useState<TemplateConfig>(() => initial('kot'));
  const switchKind = (k: TicketKind): void => {
    setKind(k);
    setConfig(initial(k));
  };

  // THE SAME SAMPLE AND THE SAME INVOICE AS PRINTING (item 8/9, 25-Sep-2026). This panel used to
  // build its own sample: `restaurant.name` (a column that does not exist, so the preview always
  // said JALSA RESTAURANT), its own tax rounding and the browser's clock. It now takes the
  // restaurant's identity, the round and the bill from `@/lib/ticket-preview`, which the
  // Printers screen and the printed invoice share.
  const who = previewIdentity(data.restaurant as Record<string, unknown>, data.settings);
  const items = previewRound(data.menu);
  const taxRate = previewTaxRate(data.settings);

  const sample: TicketData = kind === 'kot' ? previewKotData(data.menu, who) : previewBillData(data.menu, who, taxRate);

  const verdict = validateTemplate(kind, sample, config);
  const lines = buildTicket(kind, sample, config);
  const defs = fieldsFor(kind);
  const order = printOrder(config, kind);
  const canEdit = data.grants.includes('set.printer');

  const move = (key: string, dir: -1 | 1): void => {
    const arr = [...order];
    const i = arr.indexOf(key);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    const a = arr[i]!;
    const b = arr[j]!;
    arr[i] = b;
    arr[j] = a;
    setConfig({ ...config, order: arr });
  };

  const setMode = (key: string, label: string, mode: RowMode): void => {
    if ((LOCKED_FIELDS as readonly string[]).includes(key) && mode !== 'always') {
      toast.show(`${label} cannot be switched off — the ticket is useless without it`, { tone: 'error' });
      return;
    }
    // `on` is kept in step, so a template read by code that predates row modes means the same.
    setConfig({ ...config, modes: { ...(config.modes ?? {}), [key]: mode }, on: { ...config.on, [key]: mode !== 'off' } });
  };

  const onCount = order.filter((k) => rowMode(config, k) !== 'off').length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip on={kind === 'kot'} onClick={() => switchKind('kot')} data-testid="owner-print-kind-kot">
          Kitchen ticket
        </Chip>
        <Chip on={kind === 'bill'} onClick={() => switchKind('bill')} data-testid="owner-print-kind-bill">
          Bill
        </Chip>
      </div>

      <p className="m-0 max-w-prose type-caption leading-relaxed text-[var(--text-muted)]">
        {kind === 'kot'
          ? 'What the kitchen holds in their hand. Every control here is a character-grid decision, not a styling one.'
          : 'What the guest takes away. Same grid, same rules, different content.'}
      </p>

      {/* A PREVIEW BUILT FROM NOTHING VALIDATES NOTHING, and an empty ticket passes every check
          there is — which is exactly what a clean codebase and an unparsed one look like to the
          same detector. So the panel says so rather than showing a green verdict. */}
      {items.length === 0 ? (
        <p
          data-testid="owner-print-no-menu"
          className="m-0 rounded-[var(--radius-md)] bg-[var(--warning-surface)] px-4 py-3 type-caption leading-relaxed text-[var(--on-warning-surface)]"
        >
          <strong>Nothing can be validated yet.</strong> The preview is built from this
          restaurant&rsquo;s own menu, because the question a template has to answer is whether{' '}
          <em>your</em> longest dish name fits on the paper. With no menu items there is nothing to
          measure, and a green verdict here would mean only that an empty ticket fits.
        </p>
      ) : null}

      {/* PAPER AND FIT. The width chips are the one control that changes what everything else
          means, so the grid facts sit directly under them rather than in a panel of their own. */}
      <Card className="flex flex-col gap-3">
        <SectionLabel>Paper and fit</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {(['58', '80'] as PaperWidth[]).map((w) => (
            <Chip
              key={w}
              on={config.width === w}
              onClick={() => setConfig({ ...config, width: w, printableMm: PAPER[w].printable })}
              data-testid={`owner-print-width-${w}`}
            >
              {w} mm
            </Chip>
          ))}
          <span className="w-2" />
          {(['small', 'normal', 'large'] as FontSize[]).map((f) => (
            <Chip
              key={f}
              on={config.font === f}
              onClick={() => setConfig({ ...config, font: f })}
              data-testid={`owner-print-font-${f}`}
            >
              {f === 'small' ? 'Small' : f === 'normal' ? 'Normal' : 'Large'}
            </Chip>
          ))}
        </div>

        <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
          {[
            { k: 'Paper width', v: `${PAPER[config.width].mm} mm` },
            { k: 'Printable', v: `${config.printableMm} mm` },
            { k: 'Characters a line', v: String(verdict.cols) },
            { k: 'Ticket length', v: `${verdict.lineCount} lines` },
          ].map((f) => (
            <div key={f.k}>
              <dt className="m-0 type-caption text-[var(--text-muted)]">{f.k}</dt>
              <dd className="m-0 type-caption font-semibold tabular-nums">{f.v}</dd>
            </div>
          ))}
        </dl>

        <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
          A thermal printer has no pixels — it has {verdict.cols} character positions on this paper at this size. Every
          line below is measured against that number, which is why 58 mm is a different layout and not a smaller
          picture.
        </p>
      </Card>

      {/* LINES ON THE TICKET */}
      <Card className="flex flex-col gap-3">
        <SectionLabel>
          Lines on the ticket — {onCount} of {defs.length} on
        </SectionLabel>
        <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
          Switch a line off and it leaves the ticket. Move it and the ticket reorders. Empty lines never print.
        </p>
        <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="owner-print-fields">
          {order.map((key) => {
            const def = defs.find((d) => d.key === key);
            if (!def) return null;
            const on = rowMode(config, key) !== 'off';
            const locked = (LOCKED_FIELDS as readonly string[]).includes(key);
            return (
              <li
                key={key}
                className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-3 py-2"
              >
                <span className="min-w-0 flex-1">
                  <span className={`block type-caption font-semibold ${on ? '' : 'text-[var(--text-muted)]'}`}>
                    {def.label}
                  </span>
                  <span className="block type-caption text-[var(--text-muted)]">
                    {def.band}
                    {def.hint ? ` · ${def.hint}` : ''}
                  </span>
                </span>
                {/* Off | On | Always on, per row (item 14, 25-Sep-2026). Saved in this kind's
                    template only, so a kitchen-ticket row never changes the bill. */}
                <span className="flex gap-1" role="radiogroup" aria-label={`${def.label}: when it prints`} data-testid={`owner-print-field-${key}`}>
                  {ROW_MODES.map((m) => (
                    <Chip
                      key={m}
                      on={rowMode(config, key) === m}
                      disabled={!canEdit || (locked && m !== 'always')}
                      onClick={() => setMode(key, def.label, m)}
                      data-testid={`owner-print-field-${key}-${m}`}
                    >
                      {ROW_MODE_LABEL[m]}
                    </Chip>
                  ))}
                </span>
                <Button
                  data-testid={`owner-print-up-${key}`}
                  size="sm"
                  variant="ghost"
                  disabled={!canEdit}
                  aria-label={`Move ${def.label} up`}
                  onClick={() => move(key, -1)}
                >
                  ↑
                </Button>
                <Button
                  data-testid={`owner-print-down-${key}`}
                  size="sm"
                  variant="ghost"
                  disabled={!canEdit}
                  aria-label={`Move ${def.label} down`}
                  onClick={() => move(key, 1)}
                >
                  ↓
                </Button>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* LAYOUT AND GROUPING */}
      <Card className="flex flex-col gap-3">
        <SectionLabel>How each item line reads</SectionLabel>
        <div className="flex flex-col gap-2">
          {(
            [
              { k: 'A' as ItemLayout, name: 'Name left, quantity right', sample: 'Chicken 65                 2' },
              { k: 'B' as ItemLayout, name: 'Quantity first', sample: '2 x Chicken 65' },
              { k: 'C' as ItemLayout, name: 'Name on its own line', sample: 'Chicken Tandoori Half / x1' },
            ]
          ).map((o) => (
            <Button
              key={o.k}
              data-testid={`owner-print-layout-${o.k}`}
              variant={config.layout === o.k ? 'secondary' : 'ghost'}
              size="sm"
              disabled={!canEdit}
              className="w-full justify-between"
              onClick={() => setConfig({ ...config, layout: o.k })}
            >
              <span>{o.name}</span>
              <span className="font-mono text-[var(--text-muted)]">
                {o.sample}
                {o.k === 'A' && config.width === '58' ? ' · tight at 58 mm' : ''}
              </span>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['dash', '- - - -'],
              ['equals', '= = = ='],
              ['dot', '. . . .'],
            ] as Array<[Separator, string]>
          ).map(([k, label]) => (
            <Chip
              key={k}
              on={config.separator === k}
              onClick={() => setConfig({ ...config, separator: k })}
              data-testid={`owner-print-sep-${k}`}
            >
              {label}
            </Chip>
          ))}
        </div>

        {kind === 'kot' ? (
          <>
            <Toggle
              checked={config.group}
              onCheckedChange={(v) => setConfig({ ...config, group: v })}
              label="Group items under VEG, NON-VEG and EGG"
              consequence="Each group prints its own heading band, so the person on the veg side never reads a chicken line."
              testId="owner-print-group"
              disabled={!canEdit}
            />
            <Toggle
              checked={config.hideEmpty}
              onCheckedChange={(v) => setConfig({ ...config, hideEmpty: v })}
              label="Hide a group when nothing in the round belongs to it"
              testId="owner-print-hide-empty"
              disabled={!canEdit}
            />
          </>
        ) : null}
      </Card>

      {/* PREVIEW — the same strings a printer would be handed. */}
      <Card className="flex flex-col gap-3">
        <SectionLabel>
          Preview · {PAPER[config.width].mm} mm · {verdict.cols} characters
        </SectionLabel>
        <TicketPaper testId="owner-print-preview" lines={lines} cols={verdict.cols} />
        <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
          Every line above was built by the same module a printer would be handed, wrapped on the character grid rather
          than by the browser. What fits here fits on the paper.
        </p>
      </Card>

      {/* VALIDATION — and the save it blocks. */}
      <Card className="flex flex-col gap-3" data-testid="owner-print-validation">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <SectionLabel className="mb-0">Validation</SectionLabel>
          <Pill tone={verdict.canSave ? 'success' : 'error'}>
            {verdict.canSave ? 'Ready to save' : 'Will not save'}
          </Pill>
        </div>

        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {verdict.checks.map((c) => (
            <li key={c.label} className="flex items-start gap-2 type-caption leading-relaxed">
              <span aria-hidden className={c.ok ? 'text-[var(--success)]' : 'text-[var(--error)]'}>
                {c.ok ? '✓' : '⚠'}
              </span>
              <span className={c.ok ? 'text-[var(--text-muted)]' : 'font-semibold text-[var(--error)]'}>{c.label}</span>
            </li>
          ))}
        </ul>

        {verdict.canSave ? null : (
          <p className="m-0 rounded-[var(--radius-md)] bg-[var(--error-surface)] px-4 py-3 type-caption leading-relaxed text-[var(--on-error-surface)]">
            {verdict.failures.join('. ')}. Fix this before saving — an over-width line does not shrink on a thermal
            printer, it disappears.
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {verdict.canSave ? null : (
            <Button
              variant="secondary"
              size="sm"
              disabled={!canEdit}
              data-testid="owner-print-autofit"
              onClick={() => {
                const fixed = autoFit(kind, sample, config);
                setConfig(fixed);
                toast.show(`Adjusted to fit ${PAPER[fixed.width].mm} mm — check the preview before saving`, {
                  tone: 'success',
                });
              }}
            >
              Fix automatically
            </Button>
          )}
          <Button
            size="sm"
            data-testid="owner-print-save-template"
            disabled={busy || !canEdit || !verdict.canSave || items.length === 0}
            onClick={() =>
              runBusy(async () => {
                await send('/api/owner/action', {
                  action: 'write-setting',
                  key: 'print',
                  value: { [kind]: config },
                });
                toast.show(`${kind === 'kot' ? 'Kitchen ticket' : 'Bill'} template saved for ${PAPER[config.width].mm} mm`, {
                  tone: 'success',
                });
              })
            }
          >
            {items.length === 0 ? 'Nothing to validate against' : verdict.canSave ? 'Save template' : 'Cannot save yet'}
          </Button>
        </div>
      </Card>
    </div>
  );
}

/* ── Routing ───────────────────────────────────────────────────────────── */

function RoutingPanel({ data, send, runBusy, busy }: OwnerSectionProps) {
  const toast = useToast();
  const printers = data.printers.map(toRoutable);
  const kotPrinters = data.printers.filter((p) => printsKind(p, 'KOT'));
  const canEdit = data.grants.includes('set.printer');
  const fallback = mainPrinter('KOT', printers);
  const printCfg = (data.settings.print ?? {}) as { splitByFoodType?: boolean };
  const split = printCfg.splitByFoodType === true;
  const routingSettings = (data.settings.routing ?? {}) as { defaultStation?: string };

  /**
   * MOVING A CATEGORY IS TWO WRITES, AND THAT IS DELIBERATE.
   *
   * A category belongs to exactly one machine, so pointing it at a new one means removing it from
   * whichever machine held it. Done as one "routing" blob it would be a third place routing
   * lives; done as two printer writes it stays where `resolvePrinter` reads it. The removal goes
   * first, so a failure between the two leaves a category unrouted — which falls back to the main
   * kitchen — rather than claimed by two machines, which would print it twice.
   */
  const route = (category: string, toPrinterId: string): void => {
    void runBusy(async () => {
      const from = data.printers.find((p) => p.routes.some((r) => r.toLowerCase() === category.toLowerCase()));
      const to = data.printers.find((p) => p.id === toPrinterId) ?? null;

      if (from && from.id !== toPrinterId) {
        await send('/api/owner/action', {
          action: 'upsert-printer',
          id: from.id,
          machineId: from.machineId,
          name: from.name,
          purpose: from.purpose,
          // Its kinds and defaults go with it: a save without them is read as [purpose], and
          // would quietly take "Bills" off a printer that prints both (02-Oct-2026).
          roles: from.roles,
          defaultFor: from.defaultFor,
          station: from.station,
          paperMm: from.paperMm,
          connection: from.connection,
          address: from.address,
          port: from.port,
          routes: from.routes.filter((r) => r.toLowerCase() !== category.toLowerCase()),
          enabled: from.enabled,
        });
      }

      if (to && !to.routes.some((r) => r.toLowerCase() === category.toLowerCase())) {
        await send('/api/owner/action', {
          action: 'upsert-printer',
          id: to.id,
          machineId: to.machineId,
          name: to.name,
          purpose: to.purpose,
          // Its kinds and defaults go with it: a save without them is read as [purpose], and
          // would quietly take "Bills" off a printer that prints both (02-Oct-2026).
          roles: to.roles,
          defaultFor: to.defaultFor,
          station: to.station,
          paperMm: to.paperMm,
          connection: to.connection,
          address: to.address,
          port: to.port,
          routes: [...to.routes, category],
          enabled: to.enabled,
        });
      }

      toast.show(
        to ? `${category} → ${to.station} → ${to.name}` : `${category} unrouted — it falls to the main kitchen`,
        { tone: 'success' }
      );
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 max-w-prose type-caption leading-relaxed text-[var(--text-muted)]">
        Which machine prints which items. A category nobody claims lands on the main kitchen printer — which is what
        makes it the main kitchen printer.
      </p>

      {data.categories.length === 0 ? (
        <FirstRunState
          title="There are no menu categories yet"
          note="Routing runs category → station → printer, so it has nothing to route until the menu has categories."
          testId="owner-print-routing-empty"
        />
      ) : (
        <Card className="flex flex-col gap-2">
          {/* ONE column template for the header and every row (item 28): with an `auto` column the
              width followed each row's own dropdown, so no heading sat over its column. */}
          <div className={`${CATEGORY_GRID} type-caption text-[var(--text-muted)]`}>
            <span>Menu category</span>
            <span className="hidden sm:block">Station</span>
            <span>Printer</span>
          </div>
          <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="owner-print-routes">
            {data.categories.map((c) => {
              // The same decision a round gets, default station included (review, 25-Sep-2026).
              const decision = routeItem({ category: c.name, route: null, printers, defaultStation: routingSettings.defaultStation ?? '' });
              const claimed = data.printers.find((p) =>
                p.routes.some((r) => r.trim().toLowerCase() === c.name.trim().toLowerCase())
              );
              return (
                <li
                  key={c.id}
                  className={`${CATEGORY_GRID} items-center rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-3 py-2`}
                >
                  <span className="min-w-0">
                    <span className="block type-caption font-semibold">{c.name}</span>
                    <span className="block type-caption text-[var(--text-muted)]">
                      {c.count} {c.count === 1 ? 'item' : 'items'}
                    </span>
                  </span>
                  <span className="hidden type-caption sm:block">
                    {decision.station || '—'}
                    {decision.rule === 'fallback' ? (
                      <span className="block type-caption text-[var(--error)]">printing at the main kitchen</span>
                    ) : null}
                  </span>
                  <span className="flex min-w-0 items-center gap-2">
                    {/* SEARCH ONLY — no `allowCreate`. A printer is a machine on a network
                        with an address and a paper width; it is added in the Machines section,
                        not conjured from a routing row. The option list is `kotPrinters`, so it
                        is however many machines exist: nothing here is sized to a count. */}
                    <Combobox
                      ariaLabel={`Printer for ${c.name}`}
                      testId={`owner-print-route-${c.id}`}
                      value={claimed?.id ?? ''}
                      disabled={!canEdit || busy}
                      onValueChange={(printerId) => route(c.name, printerId)}
                      options={[
                        { value: '', label: fallback ? `${fallback.name} (unrouted)` : 'No machine' },
                        ...kotPrinters.map((p) => ({ value: p.id, label: p.name, hint: p.station })),
                      ]}
                      placeholder="Search machines"
                      emptyLabel="No matching machines"
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <ItemRoutingTable data={data} send={send} runBusy={runBusy} busy={busy} canEdit={canEdit} />

      <Card className="flex flex-col gap-3">
        <SectionLabel>Food type splits the kitchen ticket</SectionLabel>
        <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
          Routing decides the machine. Food type decides how many tickets come out of it — one combined, or a veg ticket
          and a non-veg ticket so the two sides of the kitchen never share paper. Egg travels with veg: one fryer, one
          side.
        </p>
        <Toggle
          checked={split}
          onCheckedChange={(v) =>
            runBusy(async () => {
              await send('/api/owner/action', {
                action: 'write-setting',
                key: 'print',
                value: { splitByFoodType: v },
              });
              toast.show(v ? 'Veg and non-veg now print separately' : 'One ticket per station again', {
                tone: 'success',
              });
            })
          }
          label="Print veg and non-veg as separate tickets"
          testId="owner-print-split"
          disabled={!canEdit || busy}
        />
      </Card>

      <p className="m-0 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-4 py-3 type-caption leading-relaxed text-[var(--text-muted)]">
        <strong>Fallback.</strong> When a station printer does not answer, its tickets go to{' '}
        {fallback ? fallback.name : 'the main kitchen printer'} with the station name on the header rather than
        vanishing. A ticket on the wrong machine is a problem somebody can see; a ticket that never printed looks
        exactly like a round that was never placed.
      </p>
    </div>
  );
}

/* ── History ───────────────────────────────────────────────────────────── */

const FILTERS = ['All', 'KOT', 'Invoice', 'Failed'] as const;

function HistoryPanel({ data, send, runBusy, busy }: OwnerSectionProps) {
  const toast = useToast();
  const [filter, setFilter] = React.useState<(typeof FILTERS)[number]>('All');
  const canRetry = data.grants.includes('orders.reprint');

  /**
   * The job an operator is redirecting, and where to. Held here rather than on the row because
   * choosing a machine is a decision with a confirmation, not a click — the whole point of
   * "Print elsewhere" is that nothing sends a ticket to a different machine without somebody
   * saying which machine and meaning it.
   */
  const [redirecting, setRedirecting] = React.useState<PrintJobRow | null>(null);
  const [redirectTo, setRedirectTo] = React.useState('');

  const alternatives = data.printers.filter(
    (p) => !!redirecting && printsKind(p, redirecting.kind) && p.enabled && p.id !== redirecting.printerId
  );

  const jobs = data.printJobs.filter(
    (j) => filter === 'All' || j.kind === filter || (filter === 'Failed' && j.status === 'failed')
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 max-w-prose type-caption leading-relaxed text-[var(--text-muted)]">
        Every ticket the system tried to print tonight, and what happened to it. A failed ticket never means a lost
        round — the order is saved before a machine is asked for anything.
      </p>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Chip key={f} on={filter === f} onClick={() => setFilter(f)} data-testid={`owner-print-filter-${f}`}>
            {f === 'Invoice' ? 'Bills' : f === 'KOT' ? 'Kitchen' : f}
          </Chip>
        ))}
      </div>

      {jobs.length === 0 ? (
        <FirstRunState
          title={filter === 'All' ? 'Nothing has been printed yet' : `No ${filter.toLowerCase()} tickets`}
          note="Tickets appear here the moment a round is placed or a bill is closed, whether or not a machine answered."
          testId="owner-print-history-empty"
        />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0" data-testid="owner-print-history">
          {jobs.map((j) => (
            <li key={j.id}>
              <Card className="flex flex-wrap items-center gap-3">
                <span className="shrink-0 type-caption tabular-nums text-[var(--text-muted)]">
                  {timeLabelIn(j.createdAt)}
                </span>

                <span className="min-w-[10rem] flex-1">
                  <span className="block type-body font-semibold">
                    {j.reference}
                    {j.isReprint ? ' · reprint' : ''}
                  </span>
                  <span className="block type-caption text-[var(--text-muted)]">
                    {j.kind === 'KOT' ? 'Kitchen ticket' : 'Bill'}
                    {j.table === TAKEAWAY_LABEL ? ` · ${TAKEAWAY_LABEL}` : ` · table ${j.table}`}
                    {/* The station AND the machine. Either one alone leaves the question that
                        sends somebody to the wrong room: a fallback ticket is stamped for one
                        station and comes out at another, and only both facts say so. */}
                    {j.station ? ` · ${j.station}` : ''} · {j.printerName}
                    {j.routingRule === 'fallback' ? ' (stand-in)' : ''}
                    {j.routingRule === 'chosen' ? ' (sent here by hand)' : ''}
                    {j.redirectedFromJobId ? ' · redirected' : ''}
                    {j.lastError ? ` · ${j.lastError}` : ''}
                  </span>
                </span>

                <span className="shrink-0 type-caption tabular-nums text-[var(--text-muted)]">
                  {j.attempts} {j.attempts === 1 ? 'try' : 'tries'}
                </span>

                {/* One vocabulary for a print status, shared with every screen that shows a
                    round. "Waiting to print" is what a queued job IS now — assigned, undelivered
                    — and it must not read as "printed". */}
                <Pill tone={PRINT_STATUS[j.status].tone}>{PRINT_STATUS[j.status].word}</Pill>

                {canRetry && j.status !== 'printed' && j.status !== 'cancelled' && j.status !== 'processing' && j.printerId ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    data-testid={`owner-print-retry-${j.id}`}
                    onClick={() =>
                      runBusy(async () => {
                        const res = await send<{ printerName: string; station: string }>('/api/owner/action', {
                          action: 'retry-print',
                          jobId: j.id,
                        });
                        toast.show(`${j.reference} re-sent to ${res.printerName} · ${res.station}`);
                      })
                    }
                  >
                    {/* Names the machine, because the operator's next question after "it failed"
                        is "where", and the button used to answer it with "Try again". */}
                    Retry on {printerShortName(j.printerName)}
                  </Button>
                ) : null}

                {canRetry && j.status !== 'printed' && j.status !== 'cancelled' && j.status !== 'processing' ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    data-testid={`owner-print-elsewhere-${j.id}`}
                    onClick={() => {
                      setRedirecting(j);
                      setRedirectTo('');
                    }}
                  >
                    Print elsewhere
                  </Button>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="m-0 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-4 py-3 type-caption leading-relaxed text-[var(--text-muted)]">
        <strong>Three different things, and they are not interchangeable.</strong> <em>Retry</em> sends a ticket that
        never came out to the same machine again, so the paper carries no mark. <em>Print elsewhere</em> sends it to a
        machine you choose, and only ever one you choose. <em>Reprint</em> — from the round itself, on Live orders —
        re-issues a ticket that <em>did</em> print and stamps <span className="font-mono">*** REPRINT ***</span> across
        the top, because without it a cook reads the same round twice and the table gets two of everything.
      </p>

      <Sheet
        open={redirecting !== null}
        onOpenChange={(open) => {
          if (!open) setRedirecting(null);
        }}
        posture="modal"
        title="Print elsewhere"
        description={
          redirecting
            ? `${redirecting.reference} was assigned to ${redirecting.printerName}${
                redirecting.station ? ` for ${redirecting.station}` : ''
              }. Choose the machine it should come out of instead.`
            : ''
        }
        testId="owner-print-elsewhere-sheet"
        footer={
          <>
            <Button variant="secondary" data-testid="owner-print-elsewhere-cancel" onClick={() => setRedirecting(null)}>
              Cancel
            </Button>
            <Button
              // No default, ever. The whole value of this control is that a ticket reaches a
              // second machine only because a person named it.
              disabled={busy || !redirectTo}
              data-testid="owner-print-elsewhere-confirm"
              onClick={() =>
                runBusy(async () => {
                  const job = redirecting;
                  if (!job) return;
                  const res = await send<{ printerName: string; station: string }>('/api/owner/action', {
                    action: 'print-elsewhere',
                    jobId: job.id,
                    printerId: redirectTo,
                  });
                  setRedirecting(null);
                  toast.show(`${job.reference} sent to ${res.printerName} · ${res.station}`);
                })
              }
            >
              Send it there
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          {alternatives.length === 0 ? (
            <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
              There is no other machine switched on that prints {redirecting?.kind === 'KOT' ? 'kitchen tickets' : 'bills'}.
              Switch one on under Printers first.
            </p>
          ) : (
            <Field label="Machine" htmlFor="owner-print-elsewhere-printer">
              <Combobox
                id="owner-print-elsewhere-printer"
                value={redirectTo}
                onValueChange={setRedirectTo}
                options={alternatives.map((p) => ({ value: p.id, label: `${p.name} · ${p.station}` }))}
                placeholder="Choose a machine"
                testId="owner-print-elsewhere-picker"
                ariaLabel="Machine to print at instead"
              />
            </Field>
          )}

          <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
            This writes a new ticket against the machine you pick and keeps the original on the record, so the history
            still shows where the round was meant to go.
          </p>
        </div>
      </Sheet>
    </div>
  );
}

/* ── Per-dish routing (items 26, 27, 28 - 25-Sep-2026) ──────────────────────────────────── */

const CATEGORY_GRID = 'grid gap-2 grid-cols-[minmax(0,1fr)_minmax(10rem,1fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(12rem,1fr)]';
const ITEM_GRID =
  'grid gap-2 grid-cols-1 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(10rem,1fr)_minmax(10rem,1.2fr)]';

/**
 * Every dish, its station and its printer - each changeable on its own row, and the Station
 * column settable for every dish at once from its header.
 *
 * The header's control changes STATION ONLY and says so before it does anything: a confirmation
 * names how many dishes and which station, and that printers are left as they are. Routing then
 * follows `routeItem`: a dish's printer, else a printer at its station, else its category.
 */
function ItemRoutingTable({
  data,
  send,
  runBusy,
  busy,
  canEdit,
}: Pick<OwnerSectionProps, 'data' | 'send' | 'runBusy' | 'busy'> & { canEdit: boolean }) {
  const toast = useToast();
  const [allTo, setAllTo] = React.useState<string | null>(null);
  const routing = (data.settings.routing ?? {}) as { defaultStation?: string };
  const printers = data.printers.map(toRoutable);
  const kotPrinters = data.printers.filter((p) => printsKind(p, 'KOT'));
  const stations = stationOptions(data.printers, routing.defaultStation);
  const defaultStationLabel = routing.defaultStation ? `Default (${routing.defaultStation})` : 'Default';

  const setRouting = (
    itemIds: string[],
    patch: { station?: string | null; printerId?: string | null; all?: boolean },
    said: string
  ): void => {
    void runBusy(async () => {
      const res = await send<{ updated: number }>('/api/owner/action', { action: 'set-item-routing', itemIds, ...patch });
      toast.show(`${said} · ${res.updated} ${res.updated === 1 ? 'dish' : 'dishes'} updated`, { tone: 'success' });
    });
  };

  if (data.menu.length === 0) return null;

  return (
    <Card className="flex flex-col gap-2" data-testid="owner-print-item-routing">
      <SectionLabel>Each dish · {data.menu.length}</SectionLabel>
      <p className="m-0 type-caption leading-relaxed text-[var(--text-muted)]">
        Leave a dish on Default to follow its category. A station sends it to the printer at that station; a printer
        sends it to that machine.
      </p>
      <div className={`${ITEM_GRID} items-end type-caption text-[var(--text-muted)]`}>
        <span>Dish</span>
        <span className="hidden sm:block">Category</span>
        <span className="flex flex-col gap-1">
          <span>Station</span>
          {canEdit ? (
            <Combobox
              ariaLabel="Set the station of every dish"
              testId="owner-print-station-all"
              // Nothing is "selected" here: the header acts, it does not hold a value. Choosing
              // opens the confirmation below; `__default__` clears every dish to the default.
              value=""
              disabled={busy}
              onValueChange={(v) => setAllTo(v === '__default__' ? '' : v)}
              options={[{ value: '__default__', label: defaultStationLabel }, ...stations.map((st) => ({ value: st, label: st }))]}
              placeholder="Set all dishes to…"
              emptyLabel="No matching station"
            />
          ) : null}
        </span>
        <span className="hidden sm:block">Printer</span>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1 p-0" data-testid="owner-print-item-routes">
        {data.menu.map((m) => {
          const decision = routeItem({
            category: m.category,
            route: { printerId: m.printerId, station: m.station },
            printers,
            ...(routing.defaultStation ? { defaultStation: routing.defaultStation } : {}),
          });
          return (
            <li key={m.id} className={`${ITEM_GRID} items-center rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-3 py-2`}>
              <span className="min-w-0">
                <span className="block truncate type-caption font-semibold">{m.name}</span>
                <span className="block type-caption text-[var(--text-muted)] sm:hidden">{m.category}</span>
                <span className="block type-caption text-[var(--text-muted)]" data-testid={`owner-print-item-decision-${m.id}`}>
                  → {decision.station || '—'} · {decision.printer?.name ?? 'no printer'}
                </span>
              </span>
              <span className="hidden min-w-0 truncate type-caption sm:block">{m.category}</span>
              <span className="min-w-0">
                <Combobox
                  ariaLabel={`Station for ${m.name}`}
                  testId={`owner-print-item-station-${m.id}`}
                  value={m.station ?? ''}
                  disabled={!canEdit || busy}
                  onValueChange={(v) => setRouting([m.id], { station: v || null }, `${m.name} → ${v || defaultStationLabel}`)}
                  options={[{ value: '', label: defaultStationLabel }, ...stations.map((st) => ({ value: st, label: st }))]}
                  placeholder="Search stations"
                  emptyLabel="No matching station"
                />
              </span>
              <span className="min-w-0">
                <Combobox
                  ariaLabel={`Printer for ${m.name}`}
                  testId={`owner-print-item-printer-${m.id}`}
                  value={m.printerId ?? ''}
                  disabled={!canEdit || busy || kotPrinters.length === 0}
                  onValueChange={(v) =>
                    setRouting([m.id], { printerId: v || null }, `${m.name} → ${kotPrinters.find((p) => p.id === v)?.name ?? 'default printer'}`)
                  }
                  options={[{ value: '', label: 'Default' }, ...kotPrinters.map((p) => ({ value: p.id, label: p.name, hint: p.station }))]}
                  placeholder="Search machines"
                  emptyLabel="No matching machines"
                />
              </span>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={allTo !== null}
        onOpenChange={(o) => !o && setAllTo(null)}
        title={allTo ? `Set every dish to ${allTo}?` : 'Set every dish'}
        tone="primary"
        consequence={
          <>
            The Station of all <strong>{data.menu.length}</strong> dishes becomes <strong>{allTo || defaultStationLabel}</strong>. Their
            printers stay as they are. You can change any single dish afterwards.
          </>
        }
        confirmLabel={`Set all ${data.menu.length} dishes`}
        onConfirm={() => {
          const station = allTo;
          setAllTo(null);
          setRouting(
            [],
            { station: station || null, all: true },
            `Every dish → ${station || defaultStationLabel}`
          );
        }}
        testId="owner-print-station-all-confirm"
        busy={busy}
      />
    </Card>
  );
}
