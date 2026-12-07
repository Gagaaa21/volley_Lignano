-- Annullamento di M1b (non applicato): prima il trigger, poi la funzione.
begin;
drop trigger if exists staff_delete_audit_trg on public.staff;
drop function if exists public.staff_delete_audit();
commit;
