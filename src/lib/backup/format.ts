import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";
import { gunzipSync, gzipSync } from "node:zlib";

/**
 * Il backup completo del sito: tutte le righe di tutte le tabelle e le foto dei certificati, in un solo file.
 *
 * Contenuto: un JSON compresso (gzip) e, di norma, cifrato con una password (AES-256-GCM, chiave da scrypt). Il file ha una
 * piccola intestazione: «VLBK1E» (cifrato) oppure «VLBK1P» (in chiaro); se cifrato seguono sale (16 B), IV (12 B), i dati cifrati e
 * il tag di controllo (16 B). Lo stesso formato lo legge `scripts/backup/restore.mjs` (la prova `unit/backup.spec.ts` controlla
 * che i due restino d'accordo). Dentro ci sono dati personali e gli hash delle password dello staff, mai i segreti d'ambiente.
 */

export const BACKUP_FORMAT = "volley-lignano-backup";
export const BACKUP_VERSION = 1;
export const BACKUP_PHOTO_BUCKET = "medical-certificates";
export const MIN_BACKUP_PASSPHRASE = 10;

const MAGIC_ENCRYPTED = "VLBK1E";
const MAGIC_PLAIN = "VLBK1P";
const SALT_BYTES = 16;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const SCRYPT = { N: 1 << 15, r: 8, p: 1, maxmem: 128 * 1024 * 1024 } as const;
const PAGE_SIZE = 1000;

/**
 * Le tabelle del database, nell'ordine in cui si possono rimettere (prima i genitori, poi le figlie), con la loro chiave primaria.
 * Se si aggiunge una tabella a supabase/schema.sql va aggiunta anche qui: la prova «backup» lo controlla.
 */
export const BACKUP_TABLES: readonly { name: string; key: readonly string[] }[] = [
  { name: "staff", key: ["id"] },
  { name: "staff_permissions", key: ["staff_id", "resource", "action", "scope"] },
  { name: "permission_audit_log", key: ["id"] },
  { name: "athletes", key: ["id"] },
  { name: "matches", key: ["id"] },
  { name: "training_sessions", key: ["id"] },
  { name: "training_plans", key: ["id"] },
  { name: "training_occurrence_plans", key: ["id"] },
  { name: "attendance_sessions", key: ["id"] },
  { name: "athlete_contacts", key: ["athlete_id"] },
  { name: "athlete_family_links", key: ["athlete_id"] },
  { name: "physical_tests", key: ["id"] },
  { name: "match_lineups", key: ["match_id"] },
  { name: "match_scouts", key: ["match_id"] },
  { name: "match_trips", key: ["match_id"] },
  { name: "match_availability", key: ["match_id", "athlete_id"] },
  { name: "match_predictions", key: ["id"] },
  { name: "push_subscriptions", key: ["id"] },
  { name: "federation_sources", key: ["category"] },
  { name: "federation_snapshots", key: ["category"] },
  { name: "federation_decisions", key: ["category", "external_id"] },
  { name: "app_settings", key: ["key"] },
  { name: "test_mode_store", key: ["id"] },
  { name: "live_score_state", key: ["id"] },
  { name: "site_editor_log", key: ["id"] },
];

export type BackupRow = Record<string, unknown>;

export interface BackupPhoto {
  /** Il nome nel contenitore: l'id dell'atleta. */
  path: string;
  contentType: string;
  base64: string;
}

export interface BackupDocument {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  createdAt: string;
  app: { commit: string | null; tables: string[] };
  tables: Record<string, BackupRow[]>;
  storage: Record<string, BackupPhoto[]>;
}

/** Da dove si leggono i dati (Supabase nel sito, un finto nelle prove). */
export interface BackupReader {
  /** Una pagina di righe di una tabella (da `from` compreso, al massimo `limit`), in ordine di chiave. */
  selectPage(table: string, key: readonly string[], from: number, limit: number): Promise<BackupRow[]>;
  /** I nomi dei file nel contenitore delle foto. */
  listFiles(bucket: string): Promise<string[]>;
  download(bucket: string, path: string): Promise<{ data: Uint8Array; contentType: string } | null>;
}

/** Legge tutto: ogni tabella a pagine, poi le foto. Un errore su una tabella ferma tutto (meglio nessun file di uno incompleto). */
export async function collectBackup(
  reader: BackupReader,
  options: { commit?: string | null; now?: Date; pageSize?: number } = {},
): Promise<BackupDocument> {
  const pageSize = options.pageSize ?? PAGE_SIZE;
  const tables: Record<string, BackupRow[]> = {};
  for (const table of BACKUP_TABLES) {
    const rows: BackupRow[] = [];
    for (let from = 0; ; from += pageSize) {
      const page = await reader.selectPage(table.name, table.key, from, pageSize);
      rows.push(...page);
      if (page.length < pageSize) break;
    }
    tables[table.name] = rows;
  }
  const photos: BackupPhoto[] = [];
  for (const path of await reader.listFiles(BACKUP_PHOTO_BUCKET)) {
    const file = await reader.download(BACKUP_PHOTO_BUCKET, path);
    if (!file) throw new Error(`Foto non leggibile: ${path}`);
    photos.push({ path, contentType: file.contentType, base64: Buffer.from(file.data).toString("base64") });
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: (options.now ?? new Date()).toISOString(),
    app: { commit: options.commit ?? null, tables: BACKUP_TABLES.map((table) => table.name) },
    tables,
    storage: { [BACKUP_PHOTO_BUCKET]: photos },
  };
}

/** Il file: JSON compresso, cifrato con la password se c'è. */
export function packBackup(doc: BackupDocument, passphrase?: string): Buffer {
  const compressed = gzipSync(Buffer.from(JSON.stringify(doc), "utf8"));
  if (!passphrase) return Buffer.concat([Buffer.from(MAGIC_PLAIN, "latin1"), compressed]);
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const key = scryptSync(passphrase, salt, 32, SCRYPT);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(compressed), cipher.final()]);
  return Buffer.concat([Buffer.from(MAGIC_ENCRYPTED, "latin1"), salt, iv, data, cipher.getAuthTag()]);
}

/** Il contrario di packBackup. Una password sbagliata o un file rovinato danno un errore chiaro. */
export function unpackBackup(buffer: Buffer, passphrase?: string): BackupDocument {
  const magic = buffer.subarray(0, 6).toString("latin1");
  let compressed: Buffer;
  if (magic === MAGIC_PLAIN) {
    compressed = buffer.subarray(6);
  } else if (magic === MAGIC_ENCRYPTED) {
    if (!passphrase) throw new Error("Il file è cifrato: serve la password.");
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
  const doc = JSON.parse(gunzipSync(compressed).toString("utf8")) as BackupDocument;
  if (doc.format !== BACKUP_FORMAT || doc.version !== BACKUP_VERSION) throw new Error("Versione del backup non riconosciuta.");
  return doc;
}

/** «volley-lignano-backup-2026-12-04.vlbackup» (la data è quella italiana). */
export function backupFileName(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return `volley-lignano-backup-${parts}.vlbackup`;
}

/** Un riassunto breve per chi guarda il file: righe per tabella e numero di foto. */
export function summarizeBackup(doc: BackupDocument): { rows: number; photos: number; perTable: Record<string, number> } {
  const perTable = Object.fromEntries(Object.entries(doc.tables).map(([name, rows]) => [name, rows.length]));
  return {
    rows: Object.values(perTable).reduce((sum, n) => sum + n, 0),
    photos: doc.storage[BACKUP_PHOTO_BUCKET]?.length ?? 0,
    perTable,
  };
}
