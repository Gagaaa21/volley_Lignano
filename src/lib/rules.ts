/**
 * Le regole del sito che il Developer può cambiare dall'Editor del sito (scheda «Regole»), senza toccare il codice: quanto dura un
 * certificato, da quando diventa rosso, quando si chiudono i pronostici… Ogni regola ha un valore di serie (quello che il sito usava
 * prima) e dei limiti, così un numero sbagliato non può rompere niente.
 *
 * Modulo puro, valido sul server e nel browser: `rule()` dà il valore in uso. Sul server lo aggiorna rules.server.ts (letto da
 * app_settings, chiave `site_rules`); nel browser lo imposta <RulesSync> dal layout principale, con gli stessi valori.
 */

export interface RuleDef {
  label: string;
  group: string;
  unit: string;
  default: number;
  min: number;
  max: number;
  help: string;
}

export const RULES = {
  certificateValidityDays: {
    label: "Durata del certificato medico",
    group: "Certificati medici",
    unit: "giorni",
    default: 364,
    min: 30,
    max: 1100,
    help: "Dal giorno della visita. Vale per i certificati salvati da adesso in poi: quelli già inseriti tengono la loro scadenza.",
  },
  certificateWarningDays: {
    label: "Diventa rosso prima della scadenza",
    group: "Certificati medici",
    unit: "giorni",
    default: 30,
    min: 0,
    max: 180,
    help: "30 = un mese di calendario esatto (come prima). 0 = rosso solo quando è scaduto.",
  },
  predictionGraceMinutes: {
    label: "Pronostici aperti dopo l'inizio della partita",
    group: "Pronostici",
    unit: "minuti",
    default: 10,
    min: 0,
    max: 180,
    help: "Fino a quanti minuti dopo l'orario d'inizio lo staff può ancora scrivere il pronostico.",
  },
  notifyPromptCooldownMinutes: {
    label: "Attesa tra due richieste «Attiva le notifiche»",
    group: "Notifiche",
    unit: "minuti",
    default: 60,
    min: 1,
    max: 10080,
    help: "Il pulsante del Centro di controllo che chiede a tutti di attivare le notifiche si può usare al massimo una volta ogni…",
  },
  standingsStaleDays: {
    label: "Classifica «non aggiornata» dopo",
    group: "Classifica e federazione",
    unit: "giorni",
    default: 7,
    min: 1,
    max: 60,
    help: "Se la classifica letta dalla federazione è più vecchia di così, il sito lo scrive sotto la tabella.",
  },
  federationRefreshHours: {
    label: "Rilettura automatica dalla federazione ogni",
    group: "Classifica e federazione",
    unit: "ore",
    default: 2,
    min: 1,
    max: 48,
    help: "Ogni quanto il sito rilegge da solo classifiche e risultati dal portale della federazione.",
  },
  scoutArchiveDays: {
    label: "Scout: archivio delle partite tenuto per",
    group: "Scout",
    unit: "giorni",
    default: 90,
    min: 7,
    max: 730,
    help: "Dopo quanti giorni senza partite nuove l'archivio dello Scout si considera vecchio.",
  },
} as const satisfies Record<string, RuleDef>;

export type RuleKey = keyof typeof RULES;
export const RULE_KEYS = Object.keys(RULES) as RuleKey[];
export type RuleValues = Partial<Record<RuleKey, number>>;

export const RULES_SETTING_KEY = "site_rules";

/** Tiene solo regole note, numeri interi dentro i limiti; il resto torna al valore di serie. */
export function cleanRules(input: unknown): RuleValues {
  if (!input || typeof input !== "object") return {};
  const out: RuleValues = {};
  for (const key of RULE_KEYS) {
    const value = (input as Record<string, unknown>)[key];
    if (typeof value !== "number" || !Number.isInteger(value)) continue;
    const def: RuleDef = RULES[key];
    if (value < def.min || value > def.max || value === def.default) continue;
    out[key] = value;
  }
  return out;
}

export function parseRules(raw: string | null | undefined): RuleValues {
  if (!raw) return {};
  try {
    return cleanRules(JSON.parse(raw));
  } catch {
    return {};
  }
}

let current: RuleValues = {};

/** Il valore in uso di una regola (quello scelto nell'editor, o quello di serie). */
export function rule(key: RuleKey): number {
  onRead?.();
  return current[key] ?? RULES[key].default;
}

/** Le regole cambiate rispetto al sito di serie (per passarle al browser). */
export function currentRules(): RuleValues {
  return { ...current };
}

export function applyRules(values: RuleValues): void {
  current = cleanRules(values);
}

let onRead: (() => void) | null = null;
/** Solo per rules.server.ts: a ogni lettura controlla se i valori vanno riletti dal database (senza aspettare). */
export function setRuleReadHook(hook: (() => void) | null): void {
  onRead = hook;
}
