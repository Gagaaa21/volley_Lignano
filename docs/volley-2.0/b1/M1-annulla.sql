-- ANNULLAMENTO DI M1 — NON ESEGUIRE (B1). ORDINE OBBLIGATORIO: prima il trigger e la funzione su `staff`, poi le tabelle.
-- Con l'ordine inverso OGNI eliminazione di account fallisce (provato su Postgres in memoria).
-- Elimina solo oggetti creati da M1: nessun dato preesistente. Il registro (permission_audit_log) è perso: esportarlo prima se serve.
begin;
drop trigger if exists staff_delete_audit_trg on public.staff;
drop function if exists public.staff_delete_audit();
drop table if exists public.permission_audit_log;   -- elimina anche i suoi trigger
drop function if exists public.permission_audit_log_immutable();
drop table if exists public.staff_permissions;
commit;
