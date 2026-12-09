import "server-only";
import { RULES_SETTING_KEY, applyRules, parseRules, setRuleReadHook } from "@/lib/rules";

/**
 * Tiene aggiornate sul server le regole scelte nell'Editor del sito: si rileggono dal database al massimo ogni 30 secondi per
 * istanza. getRepo() aspetta la prima lettura (quindi ogni pagina e azione ha già i valori giusti); dopo, una lettura vecchia fa
 * partire la rilettura in secondo piano. Se il database non risponde restano gli ultimi valori (o quelli di serie).
 */
const TTL_MS = 30_000;
let loadedAt = 0;
let loading: Promise<void> | null = null;

type SettingReader = { getAppSetting(key: string): Promise<string | null> };

let reader: SettingReader | null = null;

async function refresh(): Promise<void> {
  if (!reader) return;
  try {
    applyRules(parseRules(await reader.getAppSetting(RULES_SETTING_KEY)));
  } catch (error) {
    console.error("[regole] lettura non riuscita:", error);
  } finally {
    loadedAt = Date.now();
    loading = null;
  }
}

/** Da getRepo(): la prima volta aspetta la lettura, poi la rinnova in secondo piano quando è vecchia. */
export async function ensureRules(repo: SettingReader): Promise<void> {
  reader = repo;
  if (loadedAt === 0) {
    loading ??= refresh();
    await loading;
    return;
  }
  if (Date.now() - loadedAt > TTL_MS && !loading) loading = refresh();
}

/** Dopo un salvataggio dall'editor: questa istanza usa subito i valori nuovi. */
export function setRulesNow(raw: string): void {
  applyRules(parseRules(raw));
  loadedAt = Date.now();
}

setRuleReadHook(() => {
  if (loadedAt !== 0 && Date.now() - loadedAt > TTL_MS && !loading && reader) loading = refresh();
});
