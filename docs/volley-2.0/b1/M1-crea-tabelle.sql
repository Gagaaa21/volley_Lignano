-- BOZZA DI M1 — NON ESEGUIRE (B1: nulla è stato eseguito né creato).
-- M1 = SOLO le due tabelle e i trigger DEL REGISTRO (non toccano altre tabelle). Il trigger su `staff` è separato (M1b-trigger-staff.sql),
-- come consigliato dal consulente (N-3): non cambia il comportamento delle eliminazioni degli account finché non serve.
-- Richiede prima: approvazione, backup verificato,
-- esecuzione della prova di conservazione dei dati (conservazione-dati.sql) PRIMA e DOPO.
-- Solo oggetti nuovi: nessuna riga esistente viene letta o riscritta. I nomi delle colonne di `staff` (full_name, role,
-- allowed_pages, allowed_teams) sono stati controllati su supabase/schema.sql e vanno riconfermati sullo schema reale.
-- Da riportare in supabase/schema.sql SOLO dopo l'approvazione.

begin;

create table if not exists public.staff_permissions (
  staff_id uuid not null references public.staff(id) on delete cascade,
  resource text not null check (resource in (
    'allenamenti','partite','convocazioni','formazioni','assenze','link_famiglia','presenze','atlete','schede',
    'test_fisici','certificati','scout','live_score','pronostici','trasferte','rubrica','staff','guida')),
  action text not null check (action in ('view','create','update','delete','export','notify')),
  scope text not null check (scope in ('u14u15','U14','U15','minivolley')),
  created_by uuid,
  created_at timestamptz not null default now(),
  primary key (staff_id, resource, action, scope),
  constraint staff_permissions_category_ok check (
    scope not in ('U14','U15') or resource in (
      'partite','convocazioni','formazioni','scout','pronostici','trasferte',
      'atlete','test_fisici','certificati','link_famiglia','rubrica'))
);

create table if not exists public.permission_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  actor_label text,
  subject_staff_id uuid,
  subject_label text,
  kind text not null check (kind in (
    'permissions.saved','permissions.copied','permissions.restored','migration.generated',
    'account.created','account.delete_requested','account.deleted','mode.changed','rollback.prepared','rollback.executed')),
  correlation_id uuid,           -- collega «richiesta» ed eventuale «completamento» (account.delete_requested → account.deleted)
  copied_from uuid,
  before_snapshot jsonb,
  after_snapshot jsonb
);

create or replace function public.permission_audit_log_immutable() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin raise exception 'permission_audit_log è in sola aggiunta'; end $$;

create trigger permission_audit_log_no_change before update or delete on public.permission_audit_log
  for each row execute function public.permission_audit_log_immutable();
create trigger permission_audit_log_no_truncate before truncate on public.permission_audit_log
  for each statement execute function public.permission_audit_log_immutable();

create index if not exists permission_audit_log_subject_idx on public.permission_audit_log(subject_staff_id, at desc);

alter table public.staff_permissions enable row level security;
alter table public.permission_audit_log enable row level security;
-- Come per le altre tabelle (schema.sql): chiusa alla chiave pubblica.
revoke all on public.staff_permissions from anon, authenticated;
revoke all on public.permission_audit_log from anon, authenticated;
revoke all on function public.permission_audit_log_immutable() from public, anon, authenticated;

commit;
