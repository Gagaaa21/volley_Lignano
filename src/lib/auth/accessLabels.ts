/**
 * Nomi in italiano e raggruppamento delle funzioni per la pagina «Gestione accessi» (docs/volley-2.0/GESTIONE-ACCESSI-PAGINA-E-MATRICE.md §3).
 * Solo testi e ordine: i permessi veri sono in permissions.ts.
 */
import type { Action, Resource, Scope } from "./permissions";

export const RESOURCE_LABEL: Record<Resource, string> = {
  partite: "Partite", convocazioni: "Convocazioni", formazioni: "Formazioni", scout: "Scout", live_score: "Live Score", pronostici: "Pronostici",
  allenamenti: "Allenamenti", presenze: "Presenze", atlete: "Atlete (anagrafica)", schede: "Schede allenamento", test_fisici: "Test fisici", certificati: "Certificati medici",
  assenze: "Assenze", link_famiglia: "Link famiglia", trasferte: "Trasferte", rubrica: "Rubrica genitori",
  staff: "Staff (elenco)", guida: "Guida",
};

export const RESOURCE_GROUPS: { title: string; resources: Resource[] }[] = [
  { title: "Gare", resources: ["partite", "convocazioni", "formazioni", "scout", "live_score", "pronostici"] },
  { title: "Allenamenti e squadra", resources: ["allenamenti", "presenze", "atlete", "schede", "test_fisici", "certificati"] },
  { title: "Famiglie", resources: ["assenze", "link_famiglia", "trasferte", "rubrica"] },
  { title: "Società", resources: ["staff", "guida"] },
];

export const ACTION_LABEL: Record<Action, string> = {
  view: "Vedere", create: "Creare", update: "Modificare", delete: "Eliminare", export: "Esportare", notify: "Notificare",
};
/** Forma all'infinito per le frasi del riepilogo («Presenze — Eliminare — …»). */
export const SCOPE_LABEL: Record<Scope, string> = {
  u14u15: "tutta U14·U15", U14: "solo U14", U15: "solo U15", minivolley: "Minivolley",
};

/** «Presenze — Eliminare — tutta U14·U15». */
export function describeGrant(value: string): string {
  const [resource, action, scope] = value.split(":");
  const r = RESOURCE_LABEL[resource as Resource] ?? resource;
  const a = ACTION_LABEL[action as Action] ?? action;
  const s = SCOPE_LABEL[scope as Scope] ?? scope;
  return `${r} — ${a} — ${s}`;
}
