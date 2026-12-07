/**
 * PROTOTIPO (solo per le prove, NON usato dal sito): il modello dei Permessi V2 descritto in
 * docs/volley-2.0/PERMESSI-V2-PROPOSTA-TECNICA.md, scritto come funzioni pure per poter dimostrare con una prova automatica che la
 * traduzione dei permessi di oggi (pagine + squadre) dà ESATTAMENTE le stesse decisioni, su tutte le combinazioni possibili.
 * Non legge né scrive il database; non tocca `requireStaffPage` né lo schema.
 */
import { ADMIN_PAGES, isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "../../src/lib/types";

export type Resource =
  | "allenamenti" | "partite" | "convocazioni" | "formazioni" | "assenze" | "link_famiglia" | "presenze" | "atlete" | "schede"
  | "test_fisici" | "certificati" | "scout" | "live_score" | "pronostici" | "trasferte" | "rubrica" | "staff" | "guida";
export type Action = "view" | "create" | "update" | "delete" | "export" | "notify";
export const ACTIONS: Action[] = ["view", "create", "update", "delete", "export", "notify"];

/** Da quale pagina di oggi deriva ogni funzione V2 (tabella di traduzione del documento «Persone e ruoli», §5). */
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

/** Le funzioni che per il Minivolley non esistono (regola nel codice, vale anche per il Developer). */
export const MINI_UNAVAILABLE_PAGES: AdminPage[] = ["partite", "pronostici", "testfisici", "scout", "trasferte", "certificati"];

export interface Assignment { teams: TrainingTeam[]; categories: string[]; grants: Set<string> }

/** M2: dai permessi di oggi al «ruolo» equivalente (tutte le azioni sulle funzioni collegate alle pagine concesse). */
export function translateLegacy(allowedPages: AdminPage[], allowedTeams: TrainingTeam[]): Assignment {
  const grants = new Set<string>();
  for (const resource of RESOURCES) {
    if (!allowedPages.includes(OWNER_PAGE[resource])) continue;
    for (const action of ACTIONS) grants.add(`${resource}:${action}`);
  }
  return { teams: allowedTeams, categories: [], grants };
}

/** can() della V2 per un Admin (il Developer è gestito a parte: sempre sì, salvo funzioni inesistenti per il Minivolley). */
export function canV2(assignment: Assignment, resource: Resource, action: Action, team: TrainingTeam, category: string | null = null): boolean {
  if (team === "minivolley" && MINI_UNAVAILABLE_PAGES.includes(OWNER_PAGE[resource])) return false;
  if (!assignment.teams.includes(team)) return false;
  if (assignment.categories.length > 0 && (category === null || !assignment.categories.includes(category))) return false;
  return assignment.grants.has(`${resource}:${action}`);
}
export function canV2Developer(resource: Resource, team: TrainingTeam): boolean {
  return !(team === "minivolley" && MINI_UNAVAILABLE_PAGES.includes(OWNER_PAGE[resource]));
}

/** La decisione di oggi (requireStaffPage per un Admin, dopo aver ristretto la squadra attiva a quelle consentite). */
export function legacyDecision(allowedPages: AdminPage[], allowedTeams: TrainingTeam[], page: AdminPage, team: TrainingTeam): boolean {
  if (!allowedTeams.includes(team)) return false;
  if (!isPageAvailableForTeam(page, team)) return false;
  return allowedPages.includes(page);
}

export { ADMIN_PAGES };
