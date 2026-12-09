"use server";

import { revalidatePath, updateTag } from "next/cache";
import { requireDev } from "@/lib/auth/guard";
import { getRepo, isDemoMode } from "@/lib/db";
import { PUBLIC_CALENDAR_TAG } from "@/lib/publicCalendarData";
import {
  BANNER_TONES,
  HIDEABLE_KEYS,
  SITE_CONTENT_KEY,
  TEXT_KEYS,
  parseSiteContent,
  serializeSiteContent,
  type BannerTone,
  type HideablePart,
  type SiteContent,
} from "@/lib/siteEditor/content";
import { forgetSiteContent } from "@/lib/siteEditor/content.server";
import { RULES, RULES_SETTING_KEY, RULE_KEYS, cleanRules, type RuleValues } from "@/lib/rules";
import { setRulesNow } from "@/lib/rules.server";
import {
  checkKey,
  deleteRow,
  getTable,
  insertRow,
  readRow,
  saveSetting,
  undoEntry,
  updateRow,
  type Actor,
  type RowKey,
} from "@/lib/siteEditor/db.server";
import { coerceValue, valueToField, type FieldInput } from "@/lib/siteEditor/values";

/**
 * Azioni dell'Editor del sito. OGNUNA comincia con requireDev(): il pulsante nascosto non basta, è il server che controlla che
 * chi scrive sia il Developer (un Admin, o chi non è collegato, torna indietro senza aver scritto niente).
 */

export interface EditorState {
  error?: string;
  success?: string;
  /** Lo storico non è stato scritto (la modifica sì): si avvisa, perché quella modifica non si potrà annullare dal tasto. */
  warning?: string;
}

async function actor(): Promise<Actor> {
  const session = await requireDev();
  return { id: session.sub, label: session.fullName || session.username };
}

/** Dopo una modifica: il sito pubblico e l'area riservata rileggono i dati (niente copie vecchie). */
function refreshEverything() {
  forgetSiteContent();
  updateTag(PUBLIC_CALENDAR_TAG);
  revalidatePath("/", "layout");
}

function notLogged(logged: boolean): string | undefined {
  return logged ? undefined : "Salvato, ma lo storico non è stato scritto: questa modifica non si potrà annullare con il tasto.";
}

// ---------------------------------------------------------------------------------------------------------------------------
// Testi, avviso e aspetto
// ---------------------------------------------------------------------------------------------------------------------------

async function readContent(): Promise<SiteContent> {
  return parseSiteContent(await (await getRepo()).getAppSetting(SITE_CONTENT_KEY));
}

async function writeContent(content: SiteContent, who: Actor): Promise<EditorState> {
  const value = serializeSiteContent(content);
  if (isDemoMode()) {
    await (await getRepo()).setAppSetting(SITE_CONTENT_KEY, value);
    refreshEverything();
    return { success: "Salvato." };
  }
  const result = await saveSetting(SITE_CONTENT_KEY, value, who);
  if (!result.ok) return { error: result.error };
  refreshEverything();
  return { success: "Salvato: il sito pubblico si aggiorna entro pochi secondi.", warning: notLogged(result.logged) };
}

const str = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

export async function saveTextsAction(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const who = await actor();
  const content = await readContent();
  const tone = str(formData, "bannerTone");
  const texts: SiteContent["texts"] = {};
  for (const key of TEXT_KEYS) {
    const value = str(formData, `text_${key}`).trim();
    if (value.length > 400) return { error: "Un testo è troppo lungo (al massimo 400 caratteri)." };
    if (value) texts[key] = value;
  }
  const bannerText = str(formData, "bannerText").trim();
  const enabled = formData.get("bannerEnabled") === "on";
  if (enabled && !bannerText) return { error: "Per accendere l'avviso scrivi il suo testo." };
  if (bannerText.length > 300) return { error: "L'avviso è troppo lungo (al massimo 300 caratteri)." };
  const next: SiteContent = {
    ...content,
    texts,
    banner: {
      enabled,
      text: bannerText,
      tone: (BANNER_TONES as readonly string[]).includes(tone) ? (tone as BannerTone) : "info",
      linkLabel: str(formData, "bannerLinkLabel").slice(0, 60),
      linkHref: str(formData, "bannerLinkHref").slice(0, 500),
      until: str(formData, "bannerUntil"),
    },
  };
  return writeContent(next, who);
}

export async function saveLookAction(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const who = await actor();
  const content = await readContent();
  const useColor = formData.get("useColor") === "on";
  const color = str(formData, "primaryColor");
  if (useColor && !/^#[0-9a-f]{6}$/i.test(color)) return { error: "Scegli un colore valido." };
  const hidden = HIDEABLE_KEYS.filter((key) => formData.get(`hide_${key}`) === "on") as HideablePart[];
  return writeContent({ ...content, look: { primaryColor: useColor ? color : "", hidden } }, who);
}

// ---------------------------------------------------------------------------------------------------------------------------
// Modifica sul sito (anteprima con i testi da toccare)
// ---------------------------------------------------------------------------------------------------------------------------

/** Un testo toccato nell'anteprima: vuoto = torna quello di serie. «banner» è il testo dell'avviso in cima. */
export async function saveTextAction(key: string, value: string): Promise<EditorState> {
  const who = await actor();
  const text = String(value ?? "").trim();
  const content = await readContent();
  if (key === "banner") {
    if (text.length > 300) return { error: "L'avviso è troppo lungo (al massimo 300 caratteri)." };
    return writeContent({ ...content, banner: { ...content.banner, text, enabled: Boolean(text) } }, who);
  }
  if (!(TEXT_KEYS as readonly string[]).includes(key)) return { error: "Questo testo non si può cambiare da qui." };
  if (text.length > 400) return { error: "Il testo è troppo lungo (al massimo 400 caratteri)." };
  const texts = { ...content.texts };
  if (text) texts[key as (typeof TEXT_KEYS)[number]] = text;
  else delete texts[key as (typeof TEXT_KEYS)[number]];
  return writeContent({ ...content, texts }, who);
}

/** Nasconde o rimette una parte del sito toccata nell'anteprima. */
export async function setPartHiddenAction(part: string, hidden: boolean): Promise<EditorState> {
  const who = await actor();
  if (!(HIDEABLE_KEYS as readonly string[]).includes(part)) return { error: "Questa parte non si può nascondere." };
  const content = await readContent();
  const set = new Set(content.look.hidden);
  if (hidden) set.add(part as HideablePart);
  else set.delete(part as HideablePart);
  return writeContent({ ...content, look: { ...content.look, hidden: [...set] } }, who);
}

// ---------------------------------------------------------------------------------------------------------------------------
// Regole del sito
// ---------------------------------------------------------------------------------------------------------------------------

export async function saveRulesAction(_prev: EditorState, formData: FormData): Promise<EditorState> {
  const who = await actor();
  const values: RuleValues = {};
  for (const key of RULE_KEYS) {
    const raw = str(formData, `rule_${key}`).trim();
    if (!raw) continue; // vuoto = valore di serie
    const def = RULES[key];
    const value = Number(raw);
    if (!Number.isInteger(value) || value < def.min || value > def.max) {
      return { error: `«${def.label}»: scrivi un numero intero tra ${def.min} e ${def.max}.` };
    }
    values[key] = value;
  }
  const value = JSON.stringify(cleanRules(values));
  if (isDemoMode()) {
    await (await getRepo()).setAppSetting(RULES_SETTING_KEY, value);
    setRulesNow(value);
    refreshEverything();
    return { success: "Regole salvate." };
  }
  const result = await saveSetting(RULES_SETTING_KEY, value, who);
  if (!result.ok) return { error: result.error };
  setRulesNow(value);
  refreshEverything();
  return { success: "Regole salvate: valgono da subito (sugli altri server entro mezzo minuto).", warning: notLogged(result.logged) };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Dati: una riga di una tabella
// ---------------------------------------------------------------------------------------------------------------------------

export async function loadRowAction(tableName: string, key: unknown): Promise<{ error?: string; fields?: Record<string, FieldInput> }> {
  await requireDev();
  const table = await getTable(tableName);
  if (!table) return { error: "Tabella sconosciuta." };
  const checked = checkKey(table, key);
  if (!checked) return { error: "Riga non valida." };
  const row = await readRow(table, checked);
  if (!row) return { error: "La riga non esiste più." };
  return { fields: Object.fromEntries(table.columns.map((column) => [column.name, valueToField(column.kind, row[column.name])])) };
}

export async function saveRowAction(
  tableName: string,
  key: unknown | null,
  fields: Record<string, FieldInput & { skip?: boolean }>,
): Promise<EditorState & { key?: RowKey }> {
  const who = await actor();
  const table = await getTable(tableName);
  if (!table) return { error: "Tabella sconosciuta." };
  if (table.readOnly) return { error: "Questa tabella si può solo guardare." };

  const values: Record<string, unknown> = {};
  for (const column of table.columns) {
    const input = fields[column.name];
    // Alla creazione un campo lasciato «di serie» non si manda: ci pensa il database (id, date di creazione…).
    if (!input || input.skip) continue;
    const coerced = coerceValue(column, { value: String(input.value ?? ""), isNull: Boolean(input.isNull) });
    if (!coerced.ok) return { error: coerced.error };
    values[column.name] = coerced.value;
  }

  let result;
  if (key === null) {
    result = await insertRow(table, values, who);
  } else {
    const checked = checkKey(table, key);
    if (!checked) return { error: "Riga non valida." };
    result = await updateRow(table, checked, values, who);
  }
  if (!result.ok) return { error: result.error };
  refreshEverything();
  return { success: key === null ? "Riga aggiunta." : "Riga salvata.", warning: notLogged(result.logged), key: result.key };
}

export async function deleteRowAction(tableName: string, key: unknown): Promise<EditorState> {
  const who = await actor();
  const table = await getTable(tableName);
  if (!table) return { error: "Tabella sconosciuta." };
  const checked = checkKey(table, key);
  if (!checked) return { error: "Riga non valida." };
  const result = await deleteRow(table, checked, who);
  if (!result.ok) return { error: result.error };
  refreshEverything();
  return { success: "Riga eliminata. Si può rimettere dallo Storico.", warning: notLogged(result.logged) };
}

// ---------------------------------------------------------------------------------------------------------------------------
// Storico
// ---------------------------------------------------------------------------------------------------------------------------

export async function undoAction(id: number, force: boolean): Promise<EditorState & { conflict?: boolean }> {
  const who = await actor();
  if (!Number.isSafeInteger(id) || id <= 0) return { error: "Voce non valida." };
  const result = await undoEntry(id, who, force);
  if (!result.ok) return { error: result.error, conflict: result.conflict };
  refreshEverything();
  return { success: "Modifica annullata." };
}
