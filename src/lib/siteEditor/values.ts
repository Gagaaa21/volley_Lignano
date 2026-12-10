/**
 * Editor del sito, scheda «Dati»: tipi delle colonne, conversione di ciò che si scrive nei campi nel valore giusto per il
 * database, colonne che non si mostrano mai. Modulo puro: lo usano il server, la pagina e le prove.
 */

export type ColumnKind = "text" | "uuid" | "integer" | "number" | "boolean" | "json" | "array" | "date" | "timestamp" | "time";

export interface ColumnMeta {
  name: string;
  kind: ColumnKind;
  /** Il nome del tipo nel database (per l'aiuto accanto al campo). */
  dbType: string;
  pk: boolean;
  /** Si può lasciare vuoto alla creazione (ha un valore di serie o accetta il vuoto). */
  optional: boolean;
  nullable: boolean;
}

export interface TableMeta {
  name: string;
  columns: ColumnMeta[];
  key: string[];
  /** Solo lettura (registri in sola aggiunta): si guardano, non si cambiano. */
  readOnly: boolean;
  /** Righe (stima), se nota. */
  rowCount: number | null;
}

/** Il tipo del database (formato dello schema OpenAPI di Supabase) → come si scrive nell'editor. */
export function kindFromDbType(format: string | undefined, type?: string): ColumnKind {
  const f = (format ?? "").toLowerCase();
  if (type === "array" || f.endsWith("[]")) return "array";
  if (f === "uuid") return "uuid";
  if (f === "integer" || f === "bigint" || f === "smallint") return "integer";
  if (f === "numeric" || f === "real" || f === "double precision") return "number";
  if (f === "boolean") return "boolean";
  if (f === "json" || f === "jsonb") return "json";
  if (f === "date") return "date";
  if (f.startsWith("timestamp")) return "timestamp";
  if (f.startsWith("time")) return "time";
  if (type === "integer") return "integer";
  if (type === "number") return "number";
  if (type === "boolean") return "boolean";
  return "text";
}

/** Colonne segrete: non escono mai dal server e l'editor non le scrive (le password si cambiano dalla sezione Staff). */
const HIDDEN = /password|secret|token|^auth$|^p256dh$/i;
export function isHiddenColumn(name: string): boolean {
  return HIDDEN.test(name);
}

/** Tabelle che si guardano soltanto: il registro dei permessi (bloccato dal database) e lo storico dell'editor stesso. */
export const READ_ONLY_TABLES = new Set(["permission_audit_log", "site_editor_log"]);

export const VALID_NAME = /^[a-z_][a-z0-9_]{0,62}$/;

export interface FieldInput {
  value: string;
  isNull: boolean;
}

export type CoerceResult = { ok: true; value: unknown } | { ok: false; error: string };

/** Quello che si è scritto nel campo → il valore da salvare nel database, oppure un errore in italiano semplice. */
export function coerceValue(column: Pick<ColumnMeta, "name" | "kind" | "nullable">, input: FieldInput): CoerceResult {
  if (input.isNull) {
    return column.nullable ? { ok: true, value: null } : { ok: false, error: `«${column.name}» non può restare vuoto.` };
  }
  const raw = input.value;
  const text = raw.trim();
  switch (column.kind) {
    case "integer": {
      if (!/^-?\d+$/.test(text)) return { ok: false, error: `«${column.name}» vuole un numero intero.` };
      return { ok: true, value: Number(text) };
    }
    case "number": {
      const n = Number(text.replace(",", "."));
      if (!text || !Number.isFinite(n)) return { ok: false, error: `«${column.name}» vuole un numero.` };
      return { ok: true, value: n };
    }
    case "boolean": {
      if (text === "true" || text === "false") return { ok: true, value: text === "true" };
      return { ok: false, error: `«${column.name}» vuole sì o no.` };
    }
    case "json":
    case "array": {
      try {
        const value: unknown = JSON.parse(text);
        if (column.kind === "array" && !Array.isArray(value)) return { ok: false, error: `«${column.name}» vuole un elenco tra [ ].` };
        return { ok: true, value };
      } catch {
        return { ok: false, error: `«${column.name}» non è scritto bene (JSON): controlla virgole, virgolette e parentesi.` };
      }
    }
    case "uuid": {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(text)) {
        return { ok: false, error: `«${column.name}» vuole un identificativo (uuid).` };
      }
      return { ok: true, value: text.toLowerCase() };
    }
    case "date": {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return { ok: false, error: `«${column.name}» vuole una data AAAA-MM-GG.` };
      return { ok: true, value: text };
    }
    case "timestamp": {
      if (!text || Number.isNaN(Date.parse(text))) return { ok: false, error: `«${column.name}» vuole data e ora.` };
      return { ok: true, value: text };
    }
    case "time": {
      if (!/^\d{2}:\d{2}(:\d{2})?$/.test(text)) return { ok: false, error: `«${column.name}» vuole un orario HH:MM.` };
      return { ok: true, value: text };
    }
    default:
      // Il testo si salva così com'è (spazi compresi): è quello che si è scritto.
      return { ok: true, value: raw };
  }
}

/** Il valore del database → il testo da mettere nel campo. */
export function valueToField(kind: ColumnKind, value: unknown): FieldInput {
  if (value === null || value === undefined) return { value: "", isNull: true };
  if (kind === "json" || kind === "array") return { value: JSON.stringify(value, null, 2), isNull: false };
  return { value: String(value), isNull: false };
}

/** Breve anteprima per la tabella (i valori lunghi si accorciano). */
export function previewValue(value: unknown, max = 60): string {
  if (value === null || value === undefined) return "—";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** Due valori sono uguali? (oggetti confrontati senza badare all'ordine delle chiavi). */
export function sameValue(a: unknown, b: unknown): boolean {
  return stableStringify(a) === stableStringify(b);
}

export function stableStringify(value: unknown): string {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(",")}}`;
}

/** Toglie le colonne segrete da una riga (prima di mandarla alla pagina o di scriverla nello storico). */
export function stripHidden(row: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!row) return row;
  return Object.fromEntries(Object.entries(row).filter(([name]) => !isHiddenColumn(name)));
}

/** La chiave di una riga (le colonne della chiave primaria con il loro valore). */
export function rowKey(key: readonly string[], row: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(key.map((column) => [column, row[column]]));
}

/** Le sole colonne cambiate tra prima e dopo (per lo storico, «cosa è cambiato»). */
export function changedColumns(before: Record<string, unknown> | null, after: Record<string, unknown> | null): string[] {
  const names = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...names].filter((name) => !sameValue(before?.[name], after?.[name])).sort();
}
