/**
 * SOLO ANTEPRIMA GRAFICA. Un modello di prova dei ruoli e dei permessi V2 (vedi docs/volley-2.0/PERMESSI-V2-PROPOSTA-TECNICA.md)
 * per far vedere come cambiano navigazione e dashboard. Non è collegato al sistema vero dei permessi, non legge né scrive niente.
 */
export type Res =
  | "allenamenti" | "partite" | "convocazioni" | "formazioni" | "assenze" | "linkfamiglia" | "presenze" | "atlete" | "schede"
  | "testfisici" | "certificati" | "scout" | "livescore" | "pronostici" | "trasferte" | "rubrica" | "persone" | "sistema";

/** v vedere · c creare · m modificare · e eliminare · x esportare · n notificare */
export type Act = "v" | "c" | "m" | "e" | "x" | "n";
export const ACTS: { key: Act; label: string }[] = [
  { key: "v", label: "Vedere" },
  { key: "c", label: "Creare" },
  { key: "m", label: "Modificare" },
  { key: "e", label: "Eliminare" },
  { key: "x", label: "Esportare" },
  { key: "n", label: "Notificare" },
];

export const RES_LABEL: Record<Res, string> = {
  allenamenti: "Allenamenti", partite: "Partite", convocazioni: "Convocazioni", formazioni: "Formazioni", assenze: "Assenze",
  linkfamiglia: "Link famiglia", presenze: "Presenze", atlete: "Atlete (anagrafica)", schede: "Schede allenamento",
  testfisici: "Test fisici", certificati: "Certificati medici", scout: "Scout", livescore: "Live score", pronostici: "Pronostici",
  trasferte: "Trasferte", rubrica: "Rubrica genitori", persone: "Persone e ruoli", sistema: "Sistema",
};
export const RES_GROUPS: { title: string; items: Res[] }[] = [
  { title: "Gare", items: ["partite", "convocazioni", "formazioni", "scout", "livescore", "pronostici", "trasferte"] },
  { title: "Allenamenti e squadra", items: ["allenamenti", "presenze", "schede", "testfisici", "atlete", "certificati"] },
  { title: "Famiglie", items: ["assenze", "linkfamiglia", "rubrica"] },
  { title: "Società e sistema", items: ["persone", "sistema"] },
];
/** Risorse che per il Minivolley non esistono (regola attuale del sito, vale anche per il Developer). */
export const NOT_FOR_MINI: Res[] = ["partite", "convocazioni", "formazioni", "pronostici", "testfisici", "scout", "trasferte", "certificati", "livescore"];

export interface Role {
  id: string;
  name: string;
  desc: string;
  scope: string;
  teams: ("u14u15" | "minivolley")[];
  perms: Partial<Record<Res, string>>;
  /** Le voci che stanno sempre nella barra in basso (dopo «Oggi»), in ordine. */
  bar: Res[];
  /** Un modello è un punto di partenza modificabile, mai assegnato da solo. */
  template: boolean;
}

const ALL = "vcmexn";
export const ROLES: Role[] = [
  {
    id: "developer", name: "Developer", desc: "Tutto, sempre. Non si può togliere né limitare.", scope: "Tutte le squadre e categorie",
    teams: ["u14u15", "minivolley"], template: false, bar: ["partite", "presenze", "allenamenti"],
    perms: Object.fromEntries((["allenamenti","partite","convocazioni","formazioni","assenze","linkfamiglia","presenze","atlete","schede","testfisici","certificati","scout","livescore","pronostici","trasferte","rubrica","persone","sistema"] as Res[]).map((r) => [r, ALL])),
  },
  {
    id: "presidente", name: "Presidente", desc: "Vede tutto e può esportare; non modifica il lavoro tecnico.", scope: "Tutte le squadre e categorie",
    teams: ["u14u15", "minivolley"], template: true, bar: ["partite", "allenamenti", "presenze"],
    perms: { allenamenti: "vx", partite: "vx", convocazioni: "vx", formazioni: "v", assenze: "vx", presenze: "vx", atlete: "vx", schede: "v", testfisici: "v", certificati: "v", scout: "v", livescore: "v", pronostici: "vc", trasferte: "vx" },
  },
  {
    id: "dirigente", name: "Dirigente", desc: "Gestione organizzativa: calendario, trasferte, famiglie.", scope: "Tutte le squadre e categorie",
    teams: ["u14u15", "minivolley"], template: true, bar: ["partite", "trasferte", "allenamenti"],
    perms: { allenamenti: "vcmxn", partite: "vcmxn", convocazioni: "v", formazioni: "v", assenze: "vm", linkfamiglia: "vc", presenze: "vx", atlete: "vcm", schede: "v", certificati: "v", pronostici: "vc", trasferte: "vcmx", rubrica: "v" },
  },
  {
    id: "allenatore", name: "Allenatore", desc: "Convocazioni, formazioni, presenze e Scout della propria squadra.", scope: "Under 15 (esempio: una squadra e una categoria)",
    teams: ["u14u15"], template: true, bar: ["partite", "presenze", "allenamenti"],
    perms: { allenamenti: "vcmn", partite: "vm", convocazioni: "vmx", formazioni: "vcmx", assenze: "vm", linkfamiglia: "v", presenze: "vcmx", atlete: "v", schede: "vcm", testfisici: "v", scout: "vcmx", livescore: "vcm", pronostici: "vc", trasferte: "v" },
  },
  {
    id: "viceallenatore", name: "Viceallenatore", desc: "Come l'allenatore, ma senza eliminare né notificare.", scope: "Under 15 (esempio)",
    teams: ["u14u15"], template: true, bar: ["partite", "presenze", "allenamenti"],
    perms: { allenamenti: "vcm", partite: "v", convocazioni: "vm", formazioni: "vm", assenze: "vm", presenze: "vcm", atlete: "v", schede: "vc", scout: "vcm", livescore: "vcm", pronostici: "vc" },
  },
  {
    id: "preparatore", name: "Preparatore atletico", desc: "Test fisici e presenze; niente partite né Scout.", scope: "Under 14 e Under 15",
    teams: ["u14u15"], template: true, bar: ["testfisici", "presenze", "schede"],
    perms: { allenamenti: "v", presenze: "v", atlete: "v", schede: "vcm", testfisici: "vcmex", pronostici: "vc" },
  },
  {
    id: "respmini", name: "Responsabile Minivolley", desc: "Tutto il Minivolley, niente U14/U15.", scope: "Solo Minivolley",
    teams: ["minivolley"], template: true, bar: ["allenamenti", "presenze", "atlete"],
    perms: { allenamenti: "vcmexn", presenze: "vcmx", atlete: "vcm", schede: "vcm", assenze: "v", linkfamiglia: "vc" },
  },
  {
    id: "segreteria", name: "Segreteria", desc: "Anagrafica, link famiglia, assenze, certificati, trasferte.", scope: "Tutte le squadre e categorie",
    teams: ["u14u15", "minivolley"], template: true, bar: ["atlete", "assenze", "certificati"],
    perms: { allenamenti: "v", partite: "vx", convocazioni: "vx", assenze: "vmx", linkfamiglia: "vcmx", presenze: "vx", atlete: "vcmx", certificati: "vcmx", trasferte: "vcmx", rubrica: "vcm" },
  },
  {
    id: "collaboratore", name: "Collaboratore", desc: "Vede il calendario e registra le presenze.", scope: "Under 15 (esempio)",
    teams: ["u14u15"], template: true, bar: ["allenamenti", "presenze"],
    perms: { allenamenti: "v", partite: "v", convocazioni: "v", assenze: "v", presenze: "vcm", atlete: "v", schede: "v", pronostici: "vc" },
  },
];

export const DEFAULT_ROLE = "allenatore";
export function roleOf(id: string | string[] | undefined): Role {
  const value = Array.isArray(id) ? id[0] : id;
  return ROLES.find((r) => r.id === value) ?? ROLES.find((r) => r.id === DEFAULT_ROLE)!;
}
export function can(role: Role, res: Res, act: Act = "v", team: "u14u15" | "minivolley" = role.teams[0]): boolean {
  if (!role.teams.includes(team)) return false;
  if (team === "minivolley" && NOT_FOR_MINI.includes(res)) return false;
  return (role.perms[res] ?? "").includes(act);
}
