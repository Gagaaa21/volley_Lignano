import "server-only";
import { getRepo } from "@/lib/db";
import { EMPTY_SITE_CONTENT, SITE_CONTENT_KEY, parseSiteContent, type SiteContent } from "@/lib/siteEditor/content";

/**
 * Testi, avviso e aspetto scelti nell'editor, per il sito pubblico. Si rileggono dal database al massimo ogni 15 secondi per
 * istanza del server (non a ogni visita): una modifica si vede entro pochi secondi, e se il database non risponde il sito
 * resta quello di serie.
 */
const TTL_MS = 15_000;
let cached: { value: SiteContent; at: number } | null = null;

export async function getSiteContent(): Promise<SiteContent> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.value;
  try {
    const raw = await (await getRepo()).getAppSetting(SITE_CONTENT_KEY);
    cached = { value: parseSiteContent(raw), at: Date.now() };
  } catch (error) {
    console.error("[editor] lettura dei testi del sito:", error);
    cached = { value: cached?.value ?? EMPTY_SITE_CONTENT, at: Date.now() };
  }
  return cached.value;
}

/** Dopo un salvataggio dall'editor: questa istanza rilegge subito (le altre entro 15 secondi). */
export function forgetSiteContent(): void {
  cached = null;
}
