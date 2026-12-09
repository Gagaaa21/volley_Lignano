// Ripristino da un file di backup del sito (.vlbackup), prodotto dal pulsante «Backup completo» della pagina Manutenzione.
//
// Uso (vedi docs/HANDOVER.md §6.4):
//   node scripts/backup/restore.mjs inspect FILE            conta e controlla il file, non scrive niente
//   node scripts/backup/restore.mjs restore FILE --yes      scrive nel progetto Supabase indicato dalle variabili d'ambiente
//
// Variabili d'ambiente (mai scritte in un file):
//   BACKUP_PASSPHRASE            la password del file (se il file è cifrato)
//   SUPABASE_URL                 solo per «restore»: il progetto in cui scrivere
//   SUPABASE_SERVICE_ROLE_KEY    solo per «restore»
//
// Il formato è lo stesso di src/lib/backup/format.ts (provato in unit/backup.spec.ts): 6 byte di intestazione
// («VLBK1E» cifrato, «VLBK1P» in chiaro), poi, se cifrato: sale 16 B, IV 12 B, dati cifrati, tag 16 B; il contenuto è un JSON
// compresso con gzip. Importare solo in un database vuoto o che si vuole sovrascrivere.

import { createCipheriv, createDecipheriv, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

const MAGIC_ENCRYPTED = "VLBK1E";
const MAGIC_PLAIN = "VLBK1P";
const SALT_BYTES = 16;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const PHOTO_BUCKET = "medical-certificates";

/** Le tabelle nell'ordine in cui si possono scrivere (prima i genitori, poi le figlie). */
export const RESTORE_ORDER = [
  "staff",
  "staff_permissions",
  "permission_audit_log",
  "athletes",
  "matches",
  "training_sessions",
  "training_plans",
  "training_occurrence_plans",
  "attendance_sessions",
  "athlete_contacts",
  "athlete_family_links",
  "physical_tests",
  "match_lineups",
  "match_scouts",
  "match_trips",
  "match_availability",
  "match_predictions",
  "push_subscriptions",
  "federation_sources",
  "federation_snapshots",
  "federation_decisions",
  "app_settings",
  "test_mode_store",
  "live_score_state",
  "site_editor_log",
];

/** La chiave primaria di ogni tabella (per l'upsert). */
const CONFLICT = {
  staff: "id",
  staff_permissions: "staff_id,resource,action,scope",
  permission_audit_log: "id",
  athletes: "id",
  matches: "id",
  training_sessions: "id",
  training_plans: "id",
  training_occurrence_plans: "id",
  attendance_sessions: "id",
  athlete_contacts: "athlete_id",
  athlete_family_links: "athlete_id",
  physical_tests: "id",
  match_lineups: "match_id",
  match_scouts: "match_id",
  match_trips: "match_id",
  match_availability: "match_id,athlete_id",
  match_predictions: "id",
  push_subscriptions: "id",
  federation_sources: "category",
  federation_snapshots: "category",
  federation_decisions: "category,external_id",
  app_settings: "key",
  test_mode_store: "id",
  live_score_state: "id",
  site_editor_log: "id",
};

/** Apre il contenuto di un file di backup (cifrato o no) e restituisce il documento. */
export function unpack(buffer, passphrase) {
  const magic = buffer.subarray(0, 6).toString("latin1");
  let compressed;
  if (magic === MAGIC_PLAIN) {
    compressed = buffer.subarray(6);
  } else if (magic === MAGIC_ENCRYPTED) {
    if (!passphrase) throw new Error("Il file è cifrato: serve la password (variabile BACKUP_PASSPHRASE).");
    const salt = buffer.subarray(6, 6 + SALT_BYTES);
    const iv = buffer.subarray(6 + SALT_BYTES, 6 + SALT_BYTES + IV_BYTES);
    const tag = buffer.subarray(buffer.length - TAG_BYTES);
    const data = buffer.subarray(6 + SALT_BYTES + IV_BYTES, buffer.length - TAG_BYTES);
    const key = scryptSync(passphrase, salt, 32, SCRYPT);
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    try {
      compressed = Buffer.concat([decipher.update(data), decipher.final()]);
    } catch {
      throw new Error("Password sbagliata o file rovinato.");
    }
  } else {
    throw new Error("Questo non sembra un file di backup di Volley Lignano.");
  }
  const doc = JSON.parse(gunzipSync(compressed).toString("utf8"));
  if (doc.format !== "volley-lignano-backup" || doc.version !== 1) throw new Error("Versione del backup non riconosciuta.");
  return doc;
}

/** Il contrario di unpack: serve alle prove (e a chi vuole fare un file di prova). */
export function pack(doc, passphrase) {
  const compressed = gzipSync(Buffer.from(JSON.stringify(doc), "utf8"));
  if (!passphrase) return Buffer.concat([Buffer.from(MAGIC_PLAIN, "latin1"), compressed]);
  const salt = Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES)));
  const iv = Buffer.from(globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTES)));
  const key = scryptSync(passphrase, salt, 32, SCRYPT);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(compressed), cipher.final()]);
  return Buffer.concat([Buffer.from(MAGIC_ENCRYPTED, "latin1"), salt, iv, data, cipher.getAuthTag()]);
}

/** Un riassunto leggibile: righe per tabella e foto. */
export function summarize(doc) {
  const lines = [`Backup del ${doc.createdAt} (commit ${doc.app?.commit ?? "sconosciuto"})`];
  let total = 0;
  for (const name of RESTORE_ORDER) {
    const rows = doc.tables?.[name];
    const n = Array.isArray(rows) ? rows.length : 0;
    total += n;
    lines.push(`  ${name.padEnd(28)} ${String(n).padStart(6)} righe`);
  }
  const extra = Object.keys(doc.tables ?? {}).filter((name) => !RESTORE_ORDER.includes(name));
  if (extra.length > 0) lines.push(`  ATTENZIONE: tabelle nel file ma non nell'elenco del ripristino: ${extra.join(", ")}`);
  if ((doc.tables?.permission_audit_log ?? []).length > 0) {
    console.log("\nDa fare nell'editor SQL dopo il ripristino (il contatore del registro dei permessi riparte da 1):");
    console.log("  select setval(pg_get_serial_sequence('public.permission_audit_log','id'), (select coalesce(max(id), 1) from public.permission_audit_log));");
  }

  const photos = doc.storage?.[PHOTO_BUCKET] ?? [];
  lines.push(`  ${"foto dei certificati".padEnd(28)} ${String(photos.length).padStart(6)} file`);
  lines.push(`Totale: ${total} righe.`);
  return lines.join("\n");
}

async function restore(doc) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Imposta SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (del progetto in cui ripristinare).");
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  for (const name of RESTORE_ORDER) {
    const rows = doc.tables?.[name] ?? [];
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200);
      // Il registro dei permessi è in sola aggiunta (un trigger blocca ogni UPDATE): si inseriscono solo le righe che mancano.
      const options = name === "permission_audit_log" ? { onConflict: CONFLICT[name], ignoreDuplicates: true } : { onConflict: CONFLICT[name] };
      const { error } = await db.from(name).upsert(chunk, options);
      if (error) throw new Error(`${name}: ${error.message}`);
    }
    const { count, error } = await db.from(name).select("*", { count: "exact", head: true });
    if (error) throw new Error(`${name}: ${error.message}`);
    console.log(`${name.padEnd(28)} scritte ${String(rows.length).padStart(6)}, nel database ${String(count).padStart(6)}`);
  }

  const photos = doc.storage?.[PHOTO_BUCKET] ?? [];
  if (photos.length > 0) {
    const created = await db.storage.createBucket(PHOTO_BUCKET, {
      public: false,
      fileSizeLimit: 2_500_000,
      allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
    });
    if (created.error && !/already exists|duplicate/i.test(created.error.message)) throw new Error(`contenitore foto: ${created.error.message}`);
    for (const photo of photos) {
      const bytes = Buffer.from(photo.base64, "base64");
      const { error } = await db.storage.from(PHOTO_BUCKET).upload(photo.path, bytes, { contentType: photo.contentType, upsert: true, cacheControl: "0" });
      if (error) throw new Error(`foto ${photo.path}: ${error.message}`);
    }
    console.log(`foto dei certificati        scritte ${String(photos.length).padStart(6)}`);
  }
}

async function main() {
  const [command, file, flag] = process.argv.slice(2);
  if (!["inspect", "restore"].includes(command ?? "") || !file) {
    console.error("Uso: node scripts/backup/restore.mjs inspect|restore FILE [--yes]");
    process.exit(2);
  }
  const doc = unpack(readFileSync(file), process.env.BACKUP_PASSPHRASE);
  console.log(summarize(doc));
  if (command === "inspect") return;
  if (flag !== "--yes") {
    console.error("\nPer scrivere davvero aggiungi --yes (importa solo in un database vuoto o da sovrascrivere).");
    process.exit(2);
  }
  await restore(doc);
  console.log("\nFatto. Ora controlla le impronte della struttura (docs/HANDOVER.md §6.4) e le verifiche finali (§9).");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(`\nErrore: ${error.message}`);
    process.exit(1);
  });
}
