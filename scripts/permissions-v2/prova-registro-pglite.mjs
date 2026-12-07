// PROVA LOCALE (non fa parte del sito né delle prove automatiche): verifica su un Postgres IN MEMORIA (PGlite) che
//  A) un registro immutabile con chiavi esterne `ON DELETE SET NULL` verso `staff` BLOCCA l'eliminazione di un account;
//  B) lo schema proposto (nessuna FK, trigger di istantanea alla cancellazione, blocco di UPDATE/DELETE/TRUNCATE) funziona.
// Non si collega a Supabase. Per eseguirla: in una cartella VUOTA e temporanea `npm init -y && npm i @electric-sql/pglite`,
// copiare qui questo file e lanciare `node prova-registro-pglite.mjs`. PGlite NON è una dipendenza del progetto.
import { PGlite } from "@electric-sql/pglite";
const run = async (label, f) => { try { await f(); console.log(label, "-> OK"); } catch (e) { console.log(label, "-> ERRORE:", e.message); } };

// A) schema PROPOSTO ieri: FK ON DELETE SET NULL + trigger che vieta UPDATE/DELETE
{
  const db = new PGlite();
  await db.exec(`
    create table staff (id uuid primary key default gen_random_uuid(), full_name text);
    create table permission_audit_log (
      id bigint generated always as identity primary key, at timestamptz default now(),
      actor_id uuid references staff(id) on delete set null,
      subject_staff_id uuid references staff(id) on delete set null,
      kind text not null, before_snapshot jsonb, after_snapshot jsonb);
    create function immut() returns trigger language plpgsql as $$ begin raise exception 'permission_audit_log è in sola aggiunta'; end $$;
    create trigger no_change before update or delete on permission_audit_log for each row execute function immut();
  `);
  await db.exec(`insert into staff(full_name) values ('dev'),('admin1');`);
  await db.exec(`insert into permission_audit_log(actor_id, subject_staff_id, kind, after_snapshot)
                 select d.id, a.id, 'permissions.saved', '{"grants":["partite:view:u14u15"]}' from staff d, staff a where d.full_name='dev' and a.full_name='admin1';`);
  await run("A) eliminare un account con righe di cronologia (FK SET NULL + trigger)", () => db.exec(`delete from staff where full_name='admin1';`));
  console.log("   account ancora presente?", (await db.query(`select count(*)::int n from staff where full_name='admin1'`)).rows[0].n === 1);
}

// B) schema CORRETTO: nessuna FK sul registro, istantanea dell'account alla cancellazione (trigger su staff), blocco anche di TRUNCATE
{
  const db = new PGlite();
  await db.exec(`
    create table staff (id uuid primary key default gen_random_uuid(), full_name text, role text default 'admin', allowed_pages text[] default '{}', allowed_teams text[] default '{u14u15}');
    create table staff_permissions (staff_id uuid not null references staff(id) on delete cascade, resource text, action text, scope text,
      primary key (staff_id, resource, action, scope));
    create table permission_audit_log (
      id bigint generated always as identity primary key, at timestamptz default now(),
      actor_id uuid, subject_staff_id uuid, subject_label text,
      kind text not null, before_snapshot jsonb, after_snapshot jsonb);
    create function immut() returns trigger language plpgsql as $$ begin raise exception 'permission_audit_log è in sola aggiunta'; end $$;
    create trigger no_change before update or delete on permission_audit_log for each row execute function immut();
    create trigger no_truncate before truncate on permission_audit_log for each statement execute function immut();
    -- alla cancellazione di un account: istantanea finale PRIMA che le righe di permesso spariscano (cascade)
    create function log_staff_delete() returns trigger language plpgsql as $$
    begin
      insert into permission_audit_log(subject_staff_id, subject_label, kind, before_snapshot)
      values (old.id, old.full_name, 'account.deleted',
        jsonb_build_object('role', old.role, 'legacy', jsonb_build_object('pages', to_jsonb(old.allowed_pages), 'teams', to_jsonb(old.allowed_teams)), 'grants', coalesce((select jsonb_agg(resource||':'||action||':'||scope order by resource, action, scope) from staff_permissions where staff_id = old.id), '[]'::jsonb)));
      return old;
    end $$;
    create trigger staff_delete_log before delete on staff for each row execute function log_staff_delete();
  `);
  await db.exec(`insert into staff(full_name) values ('dev'),('admin1');`);
  await db.exec(`insert into staff_permissions select id,'partite','view','U15' from staff where full_name='admin1';`);
  await db.exec(`insert into staff_permissions select id,'presenze','update','u14u15' from staff where full_name='admin1';`);
  await db.exec(`insert into permission_audit_log(actor_id, subject_staff_id, subject_label, kind, after_snapshot)
                 select d.id, a.id, a.full_name, 'permissions.saved', '{"grants":["partite:view:U15"]}' from staff d, staff a where d.full_name='dev' and a.full_name='admin1';`);
  await run("B) eliminare lo stesso account", () => db.exec(`delete from staff where full_name='admin1';`));
  const rows = (await db.query(`select kind, subject_label, before_snapshot from permission_audit_log order by id`)).rows;
  console.log("   righe di cronologia:", JSON.stringify(rows));
  console.log("   permessi rimasti per l'account:", (await db.query(`select count(*)::int n from staff_permissions`)).rows[0].n);
  await run("B) UPDATE sul registro (deve fallire)", () => db.exec(`update permission_audit_log set kind='x'`));
  await run("B) DELETE sul registro (deve fallire)", () => db.exec(`delete from permission_audit_log`));
  await run("B) TRUNCATE sul registro (deve fallire)", () => db.exec(`truncate permission_audit_log`));
}

// C) ORDINE DELL'ANNULLAMENTO: se si eliminano le tabelle ma il trigger su `staff` resta, OGNI eliminazione di account fallisce
{
  const mk = async () => {
    const db = new PGlite();
    await db.exec(`
      create table staff (id uuid primary key default gen_random_uuid(), full_name text, role text default 'admin', allowed_pages text[] default '{}', allowed_teams text[] default '{u14u15}');
      create table staff_permissions (staff_id uuid not null references staff(id) on delete cascade, resource text, action text, scope text, primary key (staff_id, resource, action, scope));
      create table permission_audit_log (id bigint generated always as identity primary key, subject_staff_id uuid, subject_label text, kind text, before_snapshot jsonb);
      create function log_staff_delete() returns trigger language plpgsql as $$
      begin insert into permission_audit_log(subject_staff_id, subject_label, kind) values (old.id, old.full_name, 'account.deleted'); return old; end $$;
      create trigger staff_delete_log before delete on staff for each row execute function log_staff_delete();
      insert into staff(full_name) values ('admin1');`);
    return db;
  };
  const wrong = await mk();
  await wrong.exec(`drop table staff_permissions; drop table permission_audit_log;`);
  await run("C) annullamento SBAGLIATO (tabelle eliminate, trigger rimasto): eliminare un account", () => wrong.exec(`delete from staff where full_name='admin1';`));
  const right = await mk();
  await right.exec(`drop trigger staff_delete_log on staff; drop function log_staff_delete(); drop table staff_permissions; drop table permission_audit_log;`);
  await run("C) annullamento CORRETTO (prima trigger e funzione, poi le tabelle): eliminare un account", () => right.exec(`delete from staff where full_name='admin1';`));
}
