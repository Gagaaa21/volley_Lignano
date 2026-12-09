import "server-only";
import { BACKUP_TABLES } from "@/lib/backup/format";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  READ_ONLY_TABLES,
  VALID_NAME,
  changedColumns,
  isHiddenColumn,
  kindFromDbType,
  previewValue,
  rowKey,
  sameValue,
  stripHidden,
  type ColumnMeta,
  type TableMeta,
} from "@/lib/siteEditor/values";

/**
 * Editor del sito, scheda «Dati» e «Storico»: legge e scrive qualunque tabella di Supabase con la chiave di servizio (solo dal
 * server, solo per il Developer: il controllo del ruolo lo fanno le azioni prima di chiamare queste funzioni). Ogni scrittura
 * finisce in `site_editor_log` con la riga com'era prima e com'è dopo, così si può annullare. Le colonne segrete (password…)
 * non si leggono e non si scrivono mai.
 */

export const LOG_TABLE = "site_editor_log";
export const PAGE_SIZE = 50;

type Row = Record<string, unknown>;
export type RowKey = Record<string, string | number>;

export interface Actor {
  id: string;
  label: string;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Struttura delle tabelle: dallo schema che Supabase pubblica (OpenAPI) — così una tabella nuova compare da sola —, altrimenti
// dall'elenco del backup con le colonne ricavate dalla prima riga.
// ---------------------------------------------------------------------------------------------------------------------------

interface OpenApiProperty {
  type?: string;
  format?: string;
  description?: string;
  default?: unknown;
}
interface OpenApiSpec {
  definitions?: Record<string, { properties?: Record<string, OpenApiProperty>; required?: string[] }>;
  paths?: Record<string, Record<string, unknown>>;
}

let tablesCache: { value: TableMeta[]; at: number } | null = null;
const TABLES_TTL_MS = 60_000;

async function readOpenApi(): Promise<OpenApiSpec | null> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/`, {
      // Le chiavi nuove di Supabase («sb_secret_…») vanno solo in «apikey»; quelle vecchie (JWT) anche in Authorization.
      headers: { apikey: key, ...(key.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` }), Accept: "application/openapi+json" },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    return (await response.json()) as OpenApiSpec;
  } catch {
    return null;
  }
}

function tablesFromSpec(spec: OpenApiSpec): TableMeta[] {
  const out: TableMeta[] = [];
  for (const [name, definition] of Object.entries(spec.definitions ?? {})) {
    if (!VALID_NAME.test(name)) continue;
    // Solo ciò che si può leggere come tabella (non le funzioni).
    const path = spec.paths?.[`/${name}`];
    if (!path || !("get" in path)) continue;
    const required = new Set(definition.required ?? []);
    const columns: ColumnMeta[] = Object.entries(definition.properties ?? {})
      .filter(([column]) => VALID_NAME.test(column) && !isHiddenColumn(column))
      .map(([column, prop]) => ({
        name: column,
        kind: kindFromDbType(prop.format, prop.type),
        dbType: prop.format ?? prop.type ?? "",
        pk: (prop.description ?? "").includes("<pk/>"),
        optional: !required.has(column) || prop.default !== undefined,
        nullable: !required.has(column),
      }));
    const key = columns.filter((column) => column.pk).map((column) => column.name);
    // Per le tabelle note la chiave è quella del backup (vale anche se lo schema non la segna).
    const known = BACKUP_TABLES.find((table) => table.name === name)?.key;
    const finalKey = key.length > 0 ? key : known ? [...known] : [];
    out.push({ name, columns, key: finalKey, readOnly: READ_ONLY_TABLES.has(name) || finalKey.length === 0 || !("patch" in path), rowCount: null });
  }
  return out;
}

async function tablesFromRows(): Promise<TableMeta[]> {
  const db = getSupabaseAdmin();
  const known = [...BACKUP_TABLES, { name: LOG_TABLE, key: ["id"] as const }];
  return Promise.all(
    known.map(async ({ name, key }) => {
      const { data } = await db.from(name).select("*").limit(1);
      const sample = (data?.[0] ?? {}) as Row;
      const names = new Set([...key, ...Object.keys(sample)]);
      const columns: ColumnMeta[] = [...names]
        .filter((column) => !isHiddenColumn(column))
        .map((column) => {
          const value = sample[column];
          const kind =
            typeof value === "boolean" ? "boolean" : typeof value === "number" ? "number" : Array.isArray(value) ? "array" : value && typeof value === "object" ? "json" : "text";
          return { name: column, kind, dbType: "", pk: key.includes(column), optional: true, nullable: !key.includes(column) };
        });
      return { name, columns, key: [...key], readOnly: READ_ONLY_TABLES.has(name), rowCount: null } satisfies TableMeta;
    }),
  );
}

export async function listTables(): Promise<TableMeta[]> {
  if (!isSupabaseConfigured()) return [];
  if (tablesCache && Date.now() - tablesCache.at < TABLES_TTL_MS) return tablesCache.value;
  const spec = await readOpenApi();
  const tables = spec ? tablesFromSpec(spec) : await tablesFromRows();
  const db = getSupabaseAdmin();
  const { data: sizes } = await db.rpc("table_sizes");
  const counts = new Map(((sizes ?? []) as { table_name: string; row_estimate: number }[]).map((row) => [row.table_name, row.row_estimate] as const));
  const value = tables
    .map((table) => ({ ...table, rowCount: counts.get(table.name) ?? null }))
    .sort((a, b) => a.name.localeCompare(b.name));
  tablesCache = { value, at: Date.now() };
  return value;
}

export async function getTable(name: string): Promise<TableMeta | null> {
  if (!VALID_NAME.test(name)) return null;
  return (await listTables()).find((table) => table.name === name) ?? null;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Lettura
// ---------------------------------------------------------------------------------------------------------------------------

export interface RowsPage {
  rows: { key: RowKey; cells: Record<string, string> }[];
  total: number | null;
  page: number;
  pages: number;
}

function selectList(table: TableMeta): string {
  return table.columns.map((column) => column.name).join(",");
}

/** Toglie dalla ricerca i caratteri che hanno un significato per il filtro di Supabase. */
export function cleanSearch(q: string): string {
  return q.replace(/[,()*"\\%:]/g, " ").trim().slice(0, 80);
}

export async function readRows(table: TableMeta, options: { page: number; q: string }): Promise<RowsPage> {
  const db = getSupabaseAdmin();
  const page = Math.max(1, options.page);
  let query = db.from(table.name).select(selectList(table), { count: "exact" });

  const q = cleanSearch(options.q);
  if (q) {
    const searchable = table.columns.filter((column) => column.kind === "text").map((column) => `${column.name}.ilike.*${q}*`);
    if (searchable.length > 0) query = query.or(searchable.join(","));
  }

  const names = new Set(table.columns.map((column) => column.name));
  const order = names.has("updated_at") ? "updated_at" : names.has("created_at") ? "created_at" : names.has("at") ? "at" : null;
  if (order) query = query.order(order, { ascending: false, nullsFirst: false });
  for (const column of table.key) query = query.order(column, { ascending: true });

  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) throw new Error(error.message);
  const rows = ((data ?? []) as unknown as Row[]).map((row) => ({
    key: rowKey(table.key, row) as RowKey,
    cells: Object.fromEntries(table.columns.map((column) => [column.name, previewValue(row[column.name])])),
  }));
  return { rows, total: count ?? null, page, pages: count ? Math.max(1, Math.ceil(count / PAGE_SIZE)) : 1 };
}

/** Controlla che la chiave mandata dalla pagina abbia esattamente le colonne della chiave primaria. */
export function checkKey(table: TableMeta, key: unknown): RowKey | null {
  if (!key || typeof key !== "object" || table.key.length === 0) return null;
  const entries = Object.entries(key as Record<string, unknown>);
  if (entries.length !== table.key.length) return null;
  for (const [column, value] of entries) {
    if (!table.key.includes(column)) return null;
    if (typeof value !== "string" && typeof value !== "number") return null;
  }
  return key as RowKey;
}

export async function readRow(table: TableMeta, key: RowKey): Promise<Row | null> {
  const { data, error } = await getSupabaseAdmin().from(table.name).select(selectList(table)).match(key).maybeSingle();
  if (error) throw new Error(error.message);
  return stripHidden((data as Row | null) ?? null);
}

// ---------------------------------------------------------------------------------------------------------------------------
// Scrittura (sempre con la voce nello storico)
// ---------------------------------------------------------------------------------------------------------------------------

export type WriteResult = { ok: true; key: RowKey; logged: boolean } | { ok: false; error: string };

async function log(entry: {
  actor: Actor;
  action: "insert" | "update" | "delete" | "undo";
  table: string;
  key: RowKey;
  before: Row | null;
  after: Row | null;
  undoOf?: number;
}): Promise<boolean> {
  const { error } = await getSupabaseAdmin()
    .from(LOG_TABLE)
    .insert({
      actor_id: entry.actor.id,
      actor_label: entry.actor.label,
      action: entry.action,
      table_name: entry.table,
      row_key: entry.key,
      before_row: stripHidden(entry.before),
      after_row: stripHidden(entry.after),
      changed: changedColumns(stripHidden(entry.before), stripHidden(entry.after)),
      undo_of: entry.undoOf ?? null,
    });
  if (error) console.error("[editor] storico non scritto:", error.message);
  return !error;
}

function friendly(message: string): string {
  if (/duplicate key/i.test(message)) return "Esiste già una riga con questa chiave.";
  if (/violates foreign key/i.test(message)) return "Questa riga è collegata ad altre (o punta a una che non esiste): il database la blocca.";
  if (/violates check constraint/i.test(message)) return "Un valore non è tra quelli ammessi dal database.";
  if (/violates not-null/i.test(message)) return "Un campo obbligatorio è rimasto vuoto.";
  return `Il database ha rifiutato la modifica: ${message}`;
}

function writable(table: TableMeta, values: Row): string | null {
  if (table.readOnly) return "Questa tabella si può solo guardare.";
  for (const column of Object.keys(values)) {
    if (isHiddenColumn(column) || !table.columns.some((meta) => meta.name === column)) return `Colonna sconosciuta: ${column}.`;
  }
  return null;
}

export async function insertRow(table: TableMeta, values: Row, actor: Actor): Promise<WriteResult> {
  const problem = writable(table, values);
  if (problem) return { ok: false, error: problem };
  const { data, error } = await getSupabaseAdmin().from(table.name).insert(values).select(selectList(table)).single();
  if (error) return { ok: false, error: friendly(error.message) };
  const after = data as unknown as Row;
  const key = rowKey(table.key, after) as RowKey;
  const logged = await log({ actor, action: "insert", table: table.name, key, before: null, after });
  return { ok: true, key, logged };
}

export async function updateRow(table: TableMeta, key: RowKey, values: Row, actor: Actor): Promise<WriteResult> {
  const problem = writable(table, values);
  if (problem) return { ok: false, error: problem };
  const before = await readRow(table, key);
  if (!before) return { ok: false, error: "La riga non esiste più (forse l'ha tolta qualcun altro)." };
  // Si scrivono solo le colonne cambiate: così non si sovrascrive per sbaglio ciò che un altro ha appena salvato.
  const changes = Object.fromEntries(Object.entries(values).filter(([column, value]) => !sameValue(before[column], value)));
  if (Object.keys(changes).length === 0) return { ok: true, key, logged: false };
  const { data, error } = await getSupabaseAdmin().from(table.name).update(changes).match(key).select(selectList(table)).single();
  if (error) return { ok: false, error: friendly(error.message) };
  const after = data as unknown as Row;
  const newKey = rowKey(table.key, after) as RowKey;
  const logged = await log({ actor, action: "update", table: table.name, key: newKey, before, after });
  return { ok: true, key: newKey, logged };
}

export async function deleteRow(table: TableMeta, key: RowKey, actor: Actor): Promise<WriteResult> {
  if (table.readOnly) return { ok: false, error: "Questa tabella si può solo guardare." };
  const before = await readRow(table, key);
  if (!before) return { ok: false, error: "La riga non esiste più." };
  // Le colonne segrete non sono nello storico: per non perderle, una riga che le ha non si elimina da qui.
  const hasHidden = await rowHasHiddenData(table.name, key);
  if (hasHidden) return { ok: false, error: "Questa riga contiene dati segreti (es. una password): si elimina dalla sua sezione del sito." };
  const { error } = await getSupabaseAdmin().from(table.name).delete().match(key);
  if (error) return { ok: false, error: friendly(error.message) };
  const logged = await log({ actor, action: "delete", table: table.name, key, before, after: null });
  return { ok: true, key, logged };
}

async function rowHasHiddenData(table: string, key: RowKey): Promise<boolean> {
  const { data } = await getSupabaseAdmin().from(table).select("*").match(key).maybeSingle();
  if (!data) return false;
  return Object.entries(data as Row).some(([column, value]) => isHiddenColumn(column) && value !== null && value !== "");
}

/** Salva un'impostazione del sito (app_settings) passando dallo storico, come ogni altra modifica dell'editor. */
export async function saveSetting(key: string, value: string, actor: Actor): Promise<WriteResult> {
  const table = await getTable("app_settings");
  if (!table) return { ok: false, error: "Manca la tabella delle impostazioni (app_settings)." };
  const existing = await readRow(table, { key });
  const values: Row = { value, updated_at: new Date().toISOString() };
  return existing ? updateRow(table, { key }, values, actor) : insertRow(table, { key, ...values }, actor);
}

// ---------------------------------------------------------------------------------------------------------------------------
// Storico e annulla
// ---------------------------------------------------------------------------------------------------------------------------

export interface LogEntry {
  id: number;
  at: string;
  actorLabel: string | null;
  action: "insert" | "update" | "delete" | "undo";
  table: string;
  key: RowKey;
  before: Row | null;
  after: Row | null;
  changed: string[];
  undoneAt: string | null;
  undoOf: number | null;
}

export async function listLog(options: { page: number; table?: string }): Promise<{ entries: LogEntry[]; pages: number } | null> {
  const page = Math.max(1, options.page);
  let query = getSupabaseAdmin().from(LOG_TABLE).select("*", { count: "exact" }).order("at", { ascending: false }).order("id", { ascending: false });
  if (options.table && VALID_NAME.test(options.table)) query = query.eq("table_name", options.table);
  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PAGE_SIZE - 1);
  if (error) return null; // tabella non ancora creata
  return {
    entries: ((data ?? []) as Row[]).map((row) => ({
      id: Number(row.id),
      at: String(row.at),
      actorLabel: (row.actor_label as string | null) ?? null,
      action: row.action as LogEntry["action"],
      table: String(row.table_name),
      key: (row.row_key ?? {}) as RowKey,
      before: (row.before_row as Row | null) ?? null,
      after: (row.after_row as Row | null) ?? null,
      changed: (row.changed as string[] | null) ?? [],
      undoneAt: (row.undone_at as string | null) ?? null,
      undoOf: row.undo_of === null || row.undo_of === undefined ? null : Number(row.undo_of),
    })),
    pages: count ? Math.max(1, Math.ceil(count / PAGE_SIZE)) : 1,
  };
}

export type UndoResult = { ok: true } | { ok: false; error: string; conflict?: boolean };

/**
 * Annulla una modifica: una riga creata si toglie, una cambiata torna com'era, una eliminata si rimette. Se nel frattempo la
 * riga è cambiata ancora, si avvisa (con `force` si annulla lo stesso). L'annullamento è a sua volta nello storico.
 */
export async function undoEntry(id: number, actor: Actor, force: boolean): Promise<UndoResult> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from(LOG_TABLE).select("*").eq("id", id).maybeSingle();
  if (error || !data) return { ok: false, error: "Voce dello storico non trovata." };
  const entry = data as Row;
  if (entry.undone_at) return { ok: false, error: "Questa modifica è già stata annullata." };
  if (entry.action === "undo") return { ok: false, error: "Un annullamento non si annulla: rifai la modifica a mano." };

  const table = await getTable(String(entry.table_name));
  if (!table || table.readOnly) return { ok: false, error: "La tabella non esiste più o si può solo guardare." };
  const key = checkKey(table, entry.row_key);
  if (!key) return { ok: false, error: "La chiave della riga non è più valida." };
  const before = (entry.before_row as Row | null) ?? null;
  const after = (entry.after_row as Row | null) ?? null;
  const current = await readRow(table, key);

  if (!force) {
    const expected = after;
    const unchanged = expected === null ? current === null : current !== null && changedColumns(pick(current, expected), expected).length === 0;
    if (!unchanged) {
      return { ok: false, conflict: true, error: "Dopo questa modifica la riga è cambiata ancora: annullando si perde anche il cambio successivo." };
    }
  }

  const columns = new Set(table.columns.map((column) => column.name));
  const known = (row: Row) => Object.fromEntries(Object.entries(row).filter(([column]) => columns.has(column)));
  let result: { error: { message: string } | null };
  if (entry.action === "insert") {
    result = await db.from(table.name).delete().match(key);
  } else if (entry.action === "update") {
    if (!before) return { ok: false, error: "Manca com'era la riga prima." };
    result = current ? await db.from(table.name).update(known(before)).match(key) : await db.from(table.name).insert(known(before));
  } else {
    if (!before) return { ok: false, error: "Manca com'era la riga prima." };
    result = current ? await db.from(table.name).update(known(before)).match(key) : await db.from(table.name).insert(known(before));
  }
  if (result.error) return { ok: false, error: friendly(result.error.message) };

  const restored = entry.action === "insert" ? null : await readRow(table, rowKey(table.key, before ?? {}) as RowKey);
  await db.from(LOG_TABLE).update({ undone_at: new Date().toISOString(), undone_by: actor.label }).eq("id", id);
  await log({ actor, action: "undo", table: table.name, key, before: current, after: restored, undoOf: id });
  return { ok: true };
}

function pick(row: Row, like: Row): Row {
  return Object.fromEntries(Object.keys(like).map((column) => [column, row[column]]));
}
