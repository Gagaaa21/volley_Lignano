-- ANNULLAMENTO DI M1 (solo le due tabelle e i trigger del registro). Se M1b è stato applicato, eseguire PRIMA M1b-annulla.sql:
-- con l'ordine inverso OGNI eliminazione di account fallisce (provato su Postgres in memoria).
-- Elimina solo oggetti creati da M1: nessun dato preesistente. Il registro è perso: esportarlo prima se serve.
begin;
drop table if exists public.permission_audit_log;   -- elimina anche i suoi trigger
drop function if exists public.permission_audit_log_immutable();
drop table if exists public.staff_permissions;
commit;
