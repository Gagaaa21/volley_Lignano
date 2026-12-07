/**
 * PROTOTIPO (solo per le prove, NON usato dal sito): il modello dei permessi INDIVIDUALI descritto in
 * docs/volley-2.0/PERMESSI-V2-PROPOSTA-TECNICA.md — Persona × Funzione × Azione × Ambito, senza ruoli fissi.
 * Funzioni pure per poter dimostrare con prove automatiche che (1) la traduzione dei permessi di oggi (pagine + squadre) dà ESATTAMENTE
 * le stesse decisioni, (2) copiare, confrontare e limitare per categoria si comportano come descritto.
 * Non legge né scrive il database; non tocca `requireStaffPage` né lo schema.
 */
import { ADMIN_PAGES, isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "../../src/lib/types";

export type Resource =
  | "allenamenti" | "partite" | "convocazioni" | "formazioni" | "assenze" | "link_famiglia" | "presenze" | "atlete" | "schede"
  | "test_fisici" | "certificati" | "scout" | "live_score" | "pronostici" | "trasferte" | "rubrica" | "staff" | "guida";
export type Action = "view" | "create" | "update" | "delete" | "export" | "notify";
export const ACTIONS: Action[] = ["view", "create", "update", "delete", "export", "notify"];

/** Ambito di un singolo permesso. `u14u15` = TUTTA la squadra (anche i dati senza categoria); `U14`/`U15` = solo quella categoria. */
export type Scope = "u14u15" | "U14" | "U15" | "minivolley";
export const SCOPES: Scope[] = ["u14u15", "U14", "U15", "minivolley"];

/** Da quale pagina di oggi deriva ogni funzione (tabella di traduzione, documento «Gestione accessi»). */
export const OWNER_PAGE: Record<Resource, AdminPage> = {
  allenamenti: "allenamenti",
  partite: "partite", convocazioni: "partite", formazioni: "partite", assenze: "partite", link_famiglia: "partite",
  presenze: "presenze", atlete: "presenze",
  schede: "schede",
  test_fisici: "testfisici",
  certificati: "certificati",
  scout: "scout",
  live_score: "livescore",
  pronostici: "pronostici",
  trasferte: "trasferte", rubrica: "trasferte",
  staff: "staff",
  guida: "guida",
};
export const RESOURCES = Object.keys(OWNER_PAGE) as Resource[];

/**
 * CATALOGO delle azioni che hanno senso per ogni funzione (le altre sono «non applicabile»: nessun interruttore finto nella pagina).
 * Ricavato dalle azioni del server e dalle API di oggi (documento tecnico §9): `export` = PDF/CSV (partite, presenze, test fisici);
 * `notify` = notifiche push partite/allenamenti.
 */
export const CATALOG: Record<Resource, Action[]> = {
  allenamenti: ["view", "create", "update", "delete", "notify"],
  partite: ["view", "create", "update", "delete", "export", "notify"],
  convocazioni: ["view", "update", "export"],
  formazioni: ["view", "update", "export"],
  assenze: ["view", "update"],
  link_famiglia: ["view", "create", "update"],
  presenze: ["view", "create", "update", "delete", "export"],
  atlete: ["view", "create", "update", "delete"],
  schede: ["view", "create", "update", "delete"],
  test_fisici: ["view", "create", "update", "delete", "export"],
  certificati: ["view", "update", "delete"],
  scout: ["view", "update", "export"],
  live_score: ["view", "update"],
  pronostici: ["view", "create", "update"],
  trasferte: ["view", "create", "update", "delete"],
  rubrica: ["view", "create", "update"],
  staff: ["view"],
  guida: ["view"],
};
export const isMeaningful = (resource: Resource, action: Action) => CATALOG[resource].includes(action);

/**
 * Funzioni il cui dato ha una categoria VERIFICABILE: per partita (`matches.category`) o per atleta (`athletes.category`).
 * Allenamenti, Schede, Presenze (sessioni), Live score e Assenze (miste) non hanno una colonna categoria: ammettono solo l'ambito di squadra.
 */
export const CATEGORY_CAPABLE: Resource[] = [
  "partite", "convocazioni", "formazioni", "scout", "pronostici", "trasferte", "atlete", "test_fisici", "certificati", "link_famiglia", "rubrica",
];

/** Le funzioni che per il Minivolley non esistono (regola nel codice, vale anche per il Developer). */
export const MINI_UNAVAILABLE_PAGES: AdminPage[] = ["partite", "pronostici", "testfisici", "scout", "trasferte", "certificati"];

/** Una persona = i suoi permessi individuali (nessun ruolo). `denies` = «nega» (vince sempre); è inerte se non si usa. */
export interface Person {
  grants: Set<string>;
  denies: Set<string>;
  /** Attributo della persona, NON un permesso: la migrazione lo lascia com'è e «Copia permessi» non lo copia. */
  hiddenFromAdmins: boolean;
}
export const key = (resource: Resource, action: Action, scope: Scope) => `${resource}:${action}:${scope}`;
export const emptyPerson = (hiddenFromAdmins = false): Person => ({ grants: new Set(), denies: new Set(), hiddenFromAdmins });

/** Controllo di validità prima di salvare (regole del modello). Restituisce l'elenco degli errori (vuoto = valido). */
export function validatePerson(person: Person): string[] {
  const errors: string[] = [];
  for (const g of person.grants) {
    const [resource, action, scope] = g.split(":") as [Resource, Action, Scope];
    if (!(resource in OWNER_PAGE)) errors.push(`funzione sconosciuta: ${g}`);
    else if (!ACTIONS.includes(action) || !isMeaningful(resource, action)) errors.push(`azione non applicabile: ${g}`);
    else if (!SCOPES.includes(scope)) errors.push(`ambito sconosciuto: ${g}`);
    else if ((scope === "U14" || scope === "U15") && !CATEGORY_CAPABLE.includes(resource)) errors.push(`categoria non verificabile per ${resource}: ${g}`);
    else if (scope === "minivolley" && !isPageAvailableForTeam(OWNER_PAGE[resource], "minivolley")) errors.push(`funzione inesistente per il Minivolley: ${g}`);
  }
  return errors;
}

/** M2: dai permessi di oggi alle righe individuali equivalenti (le azioni sensate di ogni funzione collegata alle pagine concesse). */
export function translateLegacy(allowedPages: AdminPage[], allowedTeams: TrainingTeam[], hiddenFromAdmins = false): Person {
  const person = emptyPerson(hiddenFromAdmins);
  for (const resource of RESOURCES) {
    if (!allowedPages.includes(OWNER_PAGE[resource])) continue;
    for (const team of allowedTeams) {
      // oggi una pagina non utilizzabile per la squadra (Minivolley) non dà nulla: non si crea la riga
      if (!isPageAvailableForTeam(OWNER_PAGE[resource], team)) continue;
      for (const action of CATALOG[resource]) person.grants.add(key(resource, action, team));
    }
  }
  return person;
}

/** can() per un Admin. `category` = categoria verificabile del dato; `null` = dato senza categoria o non verificabile (mai accessibile a chi è limitato). */
export function canV2(person: Person, resource: Resource, action: Action, team: TrainingTeam, category: string | null = null): boolean {
  if (!isPageAvailableForTeam(OWNER_PAGE[resource], team)) return false;
  if (!isMeaningful(resource, action)) return false;
  const scopes: Scope[] = team === "minivolley" ? ["minivolley"] : category === "U14" || category === "U15" ? ["u14u15", category] : ["u14u15"];
  if (scopes.some((s) => person.denies.has(key(resource, action, s)))) return false;
  return scopes.some((s) => person.grants.has(key(resource, action, s)));
}
/** Il Developer: sempre sì (non dipende da alcuna riga), salvo le funzioni inesistenti per il Minivolley. */
export function canV2Developer(resource: Resource, team: TrainingTeam): boolean {
  return isPageAvailableForTeam(OWNER_PAGE[resource], team);
}

/** La decisione di oggi (requireStaffPage per un Admin, dopo aver ristretto la squadra attiva a quelle consentite). */
export function legacyDecision(allowedPages: AdminPage[], allowedTeams: TrainingTeam[], page: AdminPage, team: TrainingTeam): boolean {
  if (!allowedTeams.includes(team)) return false;
  if (!isPageAvailableForTeam(page, team)) return false;
  return allowedPages.includes(page);
}

/** «Copia permessi»: restituisce una NUOVA persona con i permessi della sorgente; non modifica la sorgente e non copia attributi della persona. */
export function copyPermissions(source: Person, target: Person): Person {
  return { grants: new Set(source.grants), denies: new Set(source.denies), hiddenFromAdmins: target.hiddenFromAdmins };
}

/** Che cosa cambia tra due configurazioni (per «mostra chiaramente quali permessi stanno cambiando»). */
export function diffPermissions(before: Person, after: Person): { added: string[]; removed: string[] } {
  return {
    added: [...after.grants].filter((g) => !before.grants.has(g)).sort(),
    removed: [...before.grants].filter((g) => !after.grants.has(g)).sort(),
  };
}

/** Snapshot per il registro (anche per «Ripristina configurazione precedente»): contenuto completo, ordinato, serializzabile. */
export function snapshot(person: Person): { grants: string[]; denies: string[] } {
  return { grants: [...person.grants].sort(), denies: [...person.denies].sort() };
}
export function restore(snap: { grants: string[]; denies: string[] }, hiddenFromAdmins: boolean): Person {
  return { grants: new Set(snap.grants), denies: new Set(snap.denies), hiddenFromAdmins };
}

/** Invarianti: un Developer non si declassa dalla pagina normale; l'ultimo Developer non si elimina. */
export function canChangeRole(staff: { id: string; role: "dev" | "admin" }[], id: string, newRole: "dev" | "admin"): boolean {
  const target = staff.find((s) => s.id === id);
  if (!target) return false;
  return !(target.role === "dev" && newRole !== "dev");
}
export function canDeleteStaff(staff: { id: string; role: "dev" | "admin" }[], id: string): boolean {
  const target = staff.find((s) => s.id === id);
  if (!target) return false;
  return target.role !== "dev" || staff.some((s) => s.role === "dev" && s.id !== id);
}

export { ADMIN_PAGES };
