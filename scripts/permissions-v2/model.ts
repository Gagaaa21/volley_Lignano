/**
 * PROTOTIPO (solo per le prove, NON usato dal sito): il modello dei permessi INDIVIDUALI descritto in
 * docs/volley-2.0/PERMESSI-V2-PROPOSTA-TECNICA.md — Persona × Funzione × Azione × Ambito, senza ruoli fissi e senza gruppi.
 * Togliere un permesso significa NON concederlo (nessuna tabella di divieti).
 * Funzioni pure per poter dimostrare con prove automatiche che (1) la traduzione dei permessi di oggi (pagine + squadre) dà ESATTAMENTE
 * le stesse decisioni, (2) copiare, confrontare e limitare per categoria si comportano come descritto.
 * Non legge né scrive il database; non tocca `requireStaffPage` né lo schema.
 */
import { ADMIN_PAGES, isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "../../src/lib/types";
import { MANIFEST } from "./manifest";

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
  convocazioni: ["view", "update", "export", "notify"],
  formazioni: ["view", "update", "export"],
  assenze: ["view", "update"],
  link_famiglia: ["view", "create", "update"],
  presenze: ["view", "create", "update", "delete", "export"],
  atlete: ["view", "create", "update", "delete", "export"],
  schede: ["view", "create", "update", "delete"],
  test_fisici: ["view", "create", "update", "delete", "export"],
  certificati: ["view", "update", "delete"],
  scout: ["view", "update", "export"],
  live_score: ["view", "update"],
  pronostici: ["view", "create", "update"],
  trasferte: ["view", "create", "update", "delete", "export"],
  rubrica: ["view", "create", "update"],
  staff: ["view"],
  guida: ["view"],
};
/**
 * MAPPA delle azioni reali del sito sul catalogo (documento tecnico §9): per ogni gruppo di azioni del server, pagine e API di oggi, quali
 * coppie (funzione, azione) servono. Una prova controlla che ogni coppia richiesta sia nel catalogo (altrimenti la migrazione toglierebbe
 * una capacità che oggi esiste) e che ogni voce del catalogo sia richiesta da qualcosa (nessun interruttore finto).
 */
export const ACTION_REQUIREMENTS: { source: string; needs: [Resource, Action][] }[] = [
  { source: "layout/pagine di ogni sezione (accesso)", needs: (Object.keys(OWNER_PAGE) as Resource[]).map((r): [Resource, Action] => [r, "view"]) },
  { source: "allenamenti: saveTraining, setOccurrencePlan, removeOccurrencePlan, skip/restore/saveOccurrenceOverride", needs: [["allenamenti", "create"], ["allenamenti", "update"], ["allenamenti", "notify"]] },
  { source: "allenamenti: deleteTraining (oggi avvisa SEMPRE le famiglie, senza interruttore: vedi decisioni)", needs: [["allenamenti", "delete"], ["allenamenti", "notify"]] },
  { source: "partite: saveMatch, saveMatchResult, official-actions (apply/confirm/dismiss/restore/refresh/link/update/markFriendly), importOfficialCalendar; avviso alle famiglie con l'interruttore «notify»", needs: [["partite", "create"], ["partite", "update"], ["partite", "notify"]] },
  { source: "partite: deleteMatch (avviso con l'interruttore)", needs: [["partite", "delete"], ["partite", "notify"]] },
  { source: "partite: saveCallUpsAndLineup (convocate e formazioni insieme; avviso sulle convocate)", needs: [["convocazioni", "update"], ["formazioni", "update"], ["convocazioni", "notify"]] },
  { source: "API partite csv/pdf", needs: [["partite", "export"]] },
  { source: "API convocazioni/formazioni pdf", needs: [["convocazioni", "export"], ["formazioni", "export"]] },
  { source: "presenze: saveAttendance, saveMiniAttendance, deleteAttendanceSession", needs: [["presenze", "create"], ["presenze", "update"], ["presenze", "delete"]] },
  { source: "API presenze csv/pdf (riepilogo, storico, atlete)", needs: [["presenze", "export"]] },
  { source: "presenze/atlete: saveAthlete, setAthleteJersey, bulkCreate, deleteAthlete", needs: [["atlete", "create"], ["atlete", "update"], ["atlete", "delete"]] },
  { source: "schede: createPlan, updateDetails, reorder, removeBlock, resplit, deletePlan", needs: [["schede", "create"], ["schede", "update"], ["schede", "delete"]] },
  { source: "test-fisici: savePhysicalTest, saveTestBatch, updateTestSession, deletePhysicalTest, deleteSquatJumpSession", needs: [["test_fisici", "create"], ["test_fisici", "update"], ["test_fisici", "delete"]] },
  { source: "API test-fisici riepilogo pdf", needs: [["test_fisici", "export"]] },
  { source: "certificati: saveStaffCertificate, removePhoto (la scheda dell'atleta esiste già: si aggiorna)", needs: [["certificati", "update"]] },
  { source: "certificati: clearStaffCertificate", needs: [["certificati", "delete"]] },
  { source: "API trasferte/[matchId]/pdf (PDF della trasferta)", needs: [["trasferte", "export"]] },
  { source: "API presenze/atlete/csv (CSV dell'anagrafica atlete)", needs: [["atlete", "export"]] },
  { source: "trasferte: vehicles, seats, moveAthlete, tripNotes, removeVehicle", needs: [["trasferte", "create"], ["trasferte", "update"], ["trasferte", "delete"]] },
  { source: "trasferte/rubrica: saveContacts", needs: [["rubrica", "create"], ["rubrica", "update"]] },
  { source: "pronostici: savePrediction", needs: [["pronostici", "create"], ["pronostici", "update"]] },
  { source: "assenze: setStaffAbsence, updateMatchReporting, saveReportingRules", needs: [["assenze", "update"]] },
  { source: "assenze/link: createFamilyLink, createMissing, rotate", needs: [["link_famiglia", "create"], ["link_famiglia", "update"]] },
  { source: "scout: pulsantiera, diretta, scritture; API scout (lettura, scrittura, PDF)", needs: [["scout", "update"], ["scout", "export"]] },
  { source: "API livescore (lettura e scrittura dello stato)", needs: [["live_score", "update"]] },
];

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

/** Una persona = i suoi permessi individuali (nessun ruolo, nessun gruppo). */
export interface Person {
  grants: Set<string>;
  /** Attributo della persona, NON un permesso: la migrazione lo lascia com'è e «Copia permessi» non lo copia. */
  hiddenFromAdmins: boolean;
}
export const key = (resource: Resource, action: Action, scope: Scope) => `${resource}:${action}:${scope}`;
export const emptyPerson = (hiddenFromAdmins = false): Person => ({ grants: new Set(), hiddenFromAdmins });

/** Controllo di validità prima di salvare (regole del modello). Restituisce l'elenco degli errori (vuoto = valido). */
export function validatePerson(person: Person, allowedTeams?: TrainingTeam[]): string[] {
  const errors: string[] = [];
  for (const g of person.grants) {
    const [resource, action, scope] = g.split(":") as [Resource, Action, Scope];
    if (!(resource in OWNER_PAGE)) errors.push(`funzione sconosciuta: ${g}`);
    else if (!ACTIONS.includes(action) || !isMeaningful(resource, action)) errors.push(`azione non applicabile: ${g}`);
    else if (!SCOPES.includes(scope)) errors.push(`ambito sconosciuto: ${g}`);
    else if ((scope === "U14" || scope === "U15") && !CATEGORY_CAPABLE.includes(resource)) errors.push(`categoria non verificabile per ${resource}: ${g}`);
    else if (scope === "minivolley" && !isPageAvailableForTeam(OWNER_PAGE[resource], "minivolley")) errors.push(`funzione inesistente per il Minivolley: ${g}`);
    else if (allowedTeams && !allowedTeams.includes(scope === "minivolley" ? "minivolley" : "u14u15")) errors.push(`ambito fuori da allowed_teams: ${g}`);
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
  return { grants: new Set(source.grants), hiddenFromAdmins: target.hiddenFromAdmins };
}

/** Che cosa cambia tra due configurazioni (per «mostra chiaramente quali permessi stanno cambiando»). */
export function diffPermissions(before: Person, after: Person): { added: string[]; removed: string[] } {
  return {
    added: [...after.grants].filter((g) => !before.grants.has(g)).sort(),
    removed: [...before.grants].filter((g) => !after.grants.has(g)).sort(),
  };
}

/** Snapshot per il registro (anche per «Ripristina configurazione precedente»): contenuto completo, ordinato, serializzabile. */
export function snapshot(person: Person): { grants: string[] } {
  return { grants: [...person.grants].sort() };
}
export function restore(snap: { grants: string[] }, hiddenFromAdmins: boolean): Person {
  return { grants: new Set(snap.grants), hiddenFromAdmins };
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

// ---------- Rollback che non può ampliare gli accessi ----------

/** Le funzioni collegate a una pagina di oggi. */
const RESOURCES_OF_PAGE = (page: AdminPage): Resource[] => RESOURCES.filter((r) => OWNER_PAGE[r] === page);
const TEAM_SCOPE: Record<TrainingTeam, Scope> = { u14u15: "u14u15", minivolley: "minivolley" };

/**
 * Capacità REALI del vecchio sistema, per pagina: le coppie richieste dal manifesto per tutte le pagine/API/azioni che oggi dipendono da quella
 * pagina, più le coppie del catalogo delle sue funzioni. `reserved` = la pagina vecchia dà anche una capacità che il nuovo modello riserva al
 * Developer (oggi: la creazione di account con la pagina «staff»): quella pagina NON si proietta mai.
 */
export function legacyPageCapabilities(page: AdminPage): { pairs: [Resource, Action][]; reserved: boolean } {
  const pairs = new Map<string, [Resource, Action]>();
  for (const resource of RESOURCES_OF_PAGE(page)) for (const action of CATALOG[resource]) pairs.set(`${resource}:${action}`, [resource, action]);
  let reserved = false;
  for (const entry of MANIFEST) {
    if (entry.legacy !== page) continue;
    if (entry.rule === "developer") reserved = true;
    for (const pair of entry.rule.split("+")) {
      const [resource, action] = pair.split(":") as [Resource, Action];
      if (action && resource in OWNER_PAGE) pairs.set(pair, [resource, action]);
    }
  }
  return { pairs: [...pairs.values()], reserved };
}

/**
 * PROIEZIONE sul vecchio sistema: calcola `allowed_pages` dai permessi ATTUALI della persona, mai da una copia vecchia.
 * Si scrive SOLO `allowed_pages`: `allowed_teams` resta quello della persona (in uso anche dal nuovo sistema) e viene restituito invariato.
 * Una pagina si concede solo se la persona ha **tutte** le capacità reali di quella pagina (`legacyPageCapabilities`) su **tutta** la squadra,
 * per **ogni squadra di `allowed_teams`** su cui la pagina esiste (il vecchio sistema è «tutto o niente» su tutte le squadre e categorie), e
 * solo se la pagina non dà capacità riservate al Developer. Nel dubbio la pagina NON si concede.
 */
export function projectToLegacy(person: Person, allowedTeams: TrainingTeam[]): { allowedPages: AdminPage[]; allowedTeams: TrainingTeam[] } {
  if (allowedTeams.length === 0) return { allowedPages: [], allowedTeams };
  const allowedPages = ADMIN_PAGES.filter((page) => {
    const { pairs, reserved } = legacyPageCapabilities(page);
    if (reserved) return false;
    return allowedTeams.every((team) => {
      if (!isPageAvailableForTeam(page, team)) return true; // la pagina non esiste per quella squadra: non concede nulla
      return pairs.every(([resource, action]) => person.grants.has(key(resource, action, TEAM_SCOPE[team])));
    });
  });
  return { allowedPages: [...allowedPages], allowedTeams };
}

/** Per ogni persona: le pagine vecchie che il rientro NON può rappresentare o che perderebbe (rapporto; nessuna riabilitazione automatica). */
export function rollbackLosses(person: Person, currentAllowedPages: AdminPage[], allowedTeams: TrainingTeam[]): { page: AdminPage; reason: "riservata al Developer" | "permessi non completi" }[] {
  const projected = projectToLegacy(person, allowedTeams).allowedPages;
  return currentAllowedPages
    .filter((page) => !projected.includes(page))
    .map((page) => ({ page, reason: legacyPageCapabilities(page).reserved ? ("riservata al Developer" as const) : ("permessi non completi" as const) }));
}

/** Confronto di completezza: punti trovati nel codice ma non censiti nel manifesto, e voci del manifesto senza più un punto nel codice. */
export function manifestGaps(foundInCode: string[], manifestIds: string[]): { unmapped: string[]; stale: string[] } {
  const found = new Set(foundInCode);
  const known = new Set(manifestIds);
  return { unmapped: [...found].filter((id) => !known.has(id)).sort(), stale: [...known].filter((id) => !found.has(id)).sort() };
}

// ---------- Esportazioni: filtro di categoria e controlli specifici ----------

/** Intestazione del CSV dell'anagrafica atlete DI OGGI (`/api/presenze/atlete/csv`): non si aggiungono né si tolgono colonne. */
export const ATHLETE_CSV_HEADER = ["Nome e cognome", "Numero di maglia", "Categoria", "Gruppo", "Attiva", "Note"];

export interface ExportableAthlete { id: string; team: TrainingTeam; category: string | null }
/**
 * CSV Atlete: serve «Atlete · esportare». Il filtro si applica **per record** (squadra e categoria dell'atleta, mai quelle del cookie né del client):
 * una persona limitata a U14 non riceve U15; i record senza categoria sono inclusi solo con l'ambito «tutta U14·U15» (o Minivolley per il
 * Minivolley). Senza alcun permesso di esportazione: rifiuto, non un file vuoto.
 */
export function filterAthletesForExport(person: Person | "developer", athletes: ExportableAthlete[]): { ok: false } | { ok: true; rows: ExportableAthlete[] } {
  const allowed = (a: ExportableAthlete) => (person === "developer" ? canV2Developer("atlete", a.team) : canV2(person, "atlete", "export", a.team, a.category));
  if (person !== "developer" && !(["u14u15", "U14", "U15", "minivolley"] as Scope[]).some((scope) => person.grants.has(key("atlete", "export", scope)))) return { ok: false };
  return { ok: true, rows: athletes.filter(allowed) };
}

/**
 * PDF della trasferta: serve «Trasferte · esportare» sulla squadra E SULLA CATEGORIA DELLA PARTITA, la funzione deve esistere per la squadra
 * (le trasferte sono solo U14·U15, anche per il Developer) e la squadra deve essere in `allowed_teams`. Il contenuto resta quello della
 * singola partita (mezzi, passeggere di quella trasferta, convocate non collocate); i numeri degli autisti restano un'opzione di oggi.
 */
export function authorizeTripPdf(person: Person | "developer", allowedTeams: TrainingTeam[], match: { team: TrainingTeam; category: string | null }): boolean {
  if (!isPageAvailableForTeam(OWNER_PAGE.trasferte, match.team)) return false;
  if (person === "developer") return true;
  if (!allowedTeams.includes(match.team)) return false;
  return canV2(person, "trasferte", "export", match.team, match.category);
}

// ---------- Salvataggio combinato Convocazioni + Formazioni: tutto o niente ----------

export interface CombinedSaveRequest {
  callUpsChanged: boolean;
  lineupChanged: boolean;
  notifyRequested: boolean;
  canCallUps: boolean;
  canLineup: boolean;
  canNotifyCallUps: boolean;
}
export type CombinedSaveDecision = { ok: true; write: { callUps: boolean; lineup: boolean; notify: boolean } } | { ok: false; missing: string[] };

/**
 * Si verifica TUTTO prima di scrivere. Serve il permesso solo per le parti che cambiano davvero; se ne manca anche uno si rifiuta l'intera
 * operazione, dicendo quale autorizzazione manca; nessuna parte viene scritta. Un avviso richiesto senza «notificare» è rifiutato, non ignorato.
 */
export function authorizeCombinedSave(req: CombinedSaveRequest): CombinedSaveDecision {
  const missing: string[] = [];
  if (req.callUpsChanged && !req.canCallUps) missing.push("Convocazioni: modificare");
  if (req.lineupChanged && !req.canLineup) missing.push("Formazioni: modificare");
  if (req.notifyRequested && !req.canNotifyCallUps) missing.push("Convocazioni: notificare");
  if (missing.length > 0) return { ok: false, missing };
  return { ok: true, write: { callUps: req.callUpsChanged, lineup: req.lineupChanged, notify: req.notifyRequested && req.callUpsChanged } };
}

// ---------- Navigazione: dalle funzioni DISPONIBILI, non dalla qualifica ----------

/** Funzione principale che dà accesso alla voce di menu di ogni pagina. */
const PRIMARY_RESOURCE: Record<AdminPage, Resource> = {
  allenamenti: "allenamenti", partite: "partite", schede: "schede", presenze: "presenze", testfisici: "test_fisici", livescore: "live_score",
  scout: "scout", pronostici: "pronostici", trasferte: "trasferte", certificati: "certificati", staff: "staff", guida: "guida",
};
/** Ordine FISSO e uguale per tutti (proposto, da confermare). */
export const NAV_ORDER: AdminPage[] = [
  "partite", "presenze", "allenamenti", "trasferte", "livescore", "schede", "testfisici", "certificati", "pronostici", "scout", "guida", "staff",
];
/** Posti della barra in basso, compresa «Oggi» (come `TAB_BAR_FIT` del sito). */
export const BAR_SLOTS = 5;

/** Voci di menu disponibili per una persona e una squadra: esistono per la squadra e la persona può «vedere» (in qualunque ambito di quella squadra). */
export function availableVoices(person: Person | "developer", team: TrainingTeam): AdminPage[] {
  return NAV_ORDER.filter((page) => {
    if (!isPageAvailableForTeam(page, team)) return false;
    if (person === "developer") return true;
    const resource = PRIMARY_RESOURCE[page];
    return (team === "minivolley" ? ["minivolley"] : ["u14u15", "U14", "U15"]).some((scope) => person.grants.has(key(resource, "view", scope as Scope)));
  });
}
export function barFor(voices: AdminPage[]): { bar: AdminPage[]; more: AdminPage[] } {
  if (voices.length + 1 <= BAR_SLOTS) return { bar: voices, more: [] };
  return { bar: voices.slice(0, BAR_SLOTS - 2), more: voices.slice(BAR_SLOTS - 2) };
}

export { ADMIN_PAGES };
