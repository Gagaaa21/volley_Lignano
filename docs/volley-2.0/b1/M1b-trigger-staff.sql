-- M1b — NON APPLICATO. Trigger sulla tabella `staff`: scrive l'ultima istantanea nel registro PRIMA della cancellazione di un account.
-- Cambia il comportamento delle eliminazioni degli account (scrive nel registro), quindi si applica solo quando il registro diventa operativo
-- e dopo una prova su un Postgres reale (N-3, N-4). Richiede M1.
begin;
-- DECISIONE N-3 (non presa): questo trigger agisce da subito, anche con permissions_v2_mode = 'off'.
-- Valutare di crearlo solo quando il registro diventa operativo (consiglio del consulente).
create or replace function public.staff_delete_audit() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  insert into public.permission_audit_log(subject_staff_id, subject_label, kind, before_snapshot)
  values (old.id, old.full_name, 'account.deleted', jsonb_build_object(
    'role', old.role,
    'grants', coalesce((select jsonb_agg(resource||':'||action||':'||scope order by resource, action, scope)
                        from public.staff_permissions where staff_id = old.id), '[]'::jsonb),
    'legacy', jsonb_build_object('pages', to_jsonb(old.allowed_pages), 'teams', to_jsonb(old.allowed_teams))));
  return old;
end $$;
create trigger staff_delete_audit_trg before delete on public.staff
  for each row execute function public.staff_delete_audit();


revoke all on function public.staff_delete_audit() from public, anon, authenticated;
commit;
