-- Per-printer auto-cut control.
--
-- A printer with a cutter (the Retsol RTP82 in the kitchen) should sever each ticket
-- automatically. A printer without one (a billing slip printer, say) should leave the paper
-- attached so the operator tears it. `auto_cut` defaults true so existing cutters keep working
-- unchanged; an owner can flip it off per machine on the Printers screen.
alter table public.printer
  add column if not exists auto_cut boolean not null default true;

-- Backfill every existing printer so a deployed instance gets the new default without a row
-- touch per machine.
update public.printer set auto_cut = true where auto_cut is null;

comment on column public.printer.auto_cut is 'When true, the bridge ends each ticket with a partial cut (GS V 66 0).';
