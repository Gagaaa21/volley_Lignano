/**
 * Permessi individuali (Volley Lignano 2.0): catalogo, disponibilità delle funzioni per squadra e calcolo di «can».
 * FONTE UNICA: la usano il server, la pagina Gestione accessi, il prototipo (scripts/permissions-v2) e le prove.
 * Funzioni pure, senza accesso al database: i permessi di una persona sono un insieme di stringhe «funzione:azione:ambito».
 *
 * Modello: Persona × Funzione × Azione × Ambito. Togliere un permesso significa non concederlo (nessun «nega vince», nessun gruppo).
 * Ambito: `u14u15` = tutta la squadra (anche i dati senza categoria); `U14`/`U15` = solo quella categoria; `minivolley`.
 */
import { TEAMS, type AdminPage, type TrainingTeam } from "@/lib/types";

export type Resource =
  | "allenamenti" | "partite" | "convocazioni" | "formazioni" | "assenze" | "link_famiglia" | "presenze" | "atlete" | "schede"
  | "test_fisici" | "certificati" | "scout" | "live_score" | "pronostici" | "trasferte" | "rubrica" | "staff" | "guida";
export type Action = "view" | "create" | "update" | "delete" | "export" | "notify";
export type Scope = "u14u15" | "U14" | "U15" | "minivolley";

export const ACTIONS: Action[] = ["view", "create", "update", "delete", "export", "notify"];
export const SCOPES: Scope[] = ["u14u15", "U14", "U15", "minivolley"];

/** Pagina del vecchio sistema da cui deriva ogni funzione (serve alla migrazione e al rientro). */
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

/** Funzione principale che dà accesso alla voce di menu/pagina del vecchio sistema. */
export const PRIMARY_RESOURCE: Record<AdminPage, Resource> = {
  allenamenti: "allenamenti", partite: "partite", schede: "schede", presenze: "presenze", testfisici: "test_fisici", livescore: "live_score",
  scout: "scout", pronostici: "pronostici", trasferte: "trasferte", certificati: "certificati", staff: "staff", guida: "guida",
};

/** Catalogo: le azioni che hanno senso per ogni funzione (63 coppie). Le altre non si concedono. */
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
export const isMeaningful = (resource: Resource, action: Action): boolean => CATALOG[resource].includes(action);

/**
 * Disponibilità ESPLICITA di ogni funzione per squadra (non dedotta dalla pagina «proprietaria»): vale anche per il Developer.
 * Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati non esistono per il Minivolley, e con loro ciò che ne dipende
 * (Convocazioni, Formazioni, Assenze, Link famiglia, Rubrica). Una prova la confronta con la regola di oggi (isPageAvailableForTeam).
 */
export const AVAILABLE_TEAMS: Record<Resource, TrainingTeam[]> = {
  allenamenti: ["u14u15", "minivolley"],
  partite: ["u14u15"], convocazioni: ["u14u15"], formazioni: ["u14u15"], assenze: ["u14u15"], link_famiglia: ["u14u15"],
  presenze: ["u14u15", "minivolley"], atlete: ["u14u15", "minivolley"],
  schede: ["u14u15", "minivolley"],
  test_fisici: ["u14u15"],
  certificati: ["u14u15"],
  scout: ["u14u15"],
  live_score: ["u14u15", "minivolley"],
  pronostici: ["u14u15"],
  trasferte: ["u14u15"], rubrica: ["u14u15"],
  staff: ["u14u15", "minivolley"],
  guida: ["u14u15", "minivolley"],
};
export const isAvailableForTeam = (resource: Resource, team: TrainingTeam): boolean => AVAILABLE_TEAMS[resource].includes(team);

/** Funzioni il cui dato ha una categoria verificabile (partita o atleta): le uniche in cui U14/U15 hanno senso. */
export const CATEGORY_CAPABLE: Resource[] = [
  "partite", "convocazioni", "formazioni", "scout", "pronostici", "trasferte", "atlete", "test_fisici", "certificati", "link_famiglia", "rubrica",
];

export const grantKey = (resource: Resource, action: Action, scope: Scope): string => `${resource}:${action}:${scope}`;
export function parseGrant(value: string): { resource: Resource; action: Action; scope: Scope } | null {
  const [resource, action, scope] = value.split(":");
  if (!(resource in OWNER_PAGE) || !ACTIONS.includes(action as Action) || !SCOPES.includes(scope as Scope)) return null;
  return { resource: resource as Resource, action: action as Action, scope: scope as Scope };
}

/** Gli ambiti che coprono un dato: la squadra intera copre tutto; una categoria solo il dato con quella categoria; mai quello senza. */
function scopesCovering(team: TrainingTeam, category: string | null): Scope[] {
  if (team === "minivolley") return ["minivolley"];
  return category === "U14" || category === "U15" ? ["u14u15", category] : ["u14u15"];
}

/**
 * Un Admin può fare `action` su `resource` per un dato di `team` e `category` (null = senza categoria o non verificabile)?
 * Non conosce il Developer (sempre sì, tranne dove la funzione non esiste per la squadra: vedi `canDeveloper`).
 */
export function canWithGrants(grants: ReadonlySet<string>, resource: Resource, action: Action, team: TrainingTeam, category: string | null = null): boolean {
  if (!isAvailableForTeam(resource, team)) return false;
  if (!isMeaningful(resource, action)) return false;
  return scopesCovering(team, category).some((scope) => grants.has(grantKey(resource, action, scope)));
}
/** Come canWithGrants, ma senza sapere la categoria: basta un ambito qualsiasi di quella squadra (voci di menu, pagine d'elenco). */
export function canWithGrantsAnyScope(grants: ReadonlySet<string>, resource: Resource, action: Action, team: TrainingTeam): boolean {
  if (!isAvailableForTeam(resource, team) || !isMeaningful(resource, action)) return false;
  const scopes: Scope[] = team === "minivolley" ? ["minivolley"] : ["u14u15", "U14", "U15"];
  return scopes.some((scope) => grants.has(grantKey(resource, action, scope)));
}
export function canDeveloper(resource: Resource, action: Action, team: TrainingTeam): boolean {
  return isAvailableForTeam(resource, team) && isMeaningful(resource, action);
}

/** Controllo di validità prima di salvare. Restituisce gli errori (vuoto = valido). `allowedTeams` = squadre dell'account. */
export function validateGrants(grants: Iterable<string>, allowedTeams: readonly TrainingTeam[]): string[] {
  const errors: string[] = [];
  for (const g of grants) {
    const p = parseGrant(g);
    if (!p) { errors.push(`permesso sconosciuto: ${g}`); continue; }
    if (!isMeaningful(p.resource, p.action)) errors.push(`azione non applicabile: ${g}`);
    else if ((p.scope === "U14" || p.scope === "U15") && !CATEGORY_CAPABLE.includes(p.resource)) errors.push(`categoria non verificabile: ${g}`);
    else if (p.scope === "minivolley" && !isAvailableForTeam(p.resource, "minivolley")) errors.push(`funzione inesistente per il Minivolley: ${g}`);
    else if (!allowedTeams.includes(p.scope === "minivolley" ? "minivolley" : "u14u15")) errors.push(`ambito fuori da allowed_teams: ${g}`);
  }
  return errors;
}

/** Che cosa cambia tra due configurazioni (per il riepilogo prima del salvataggio). */
export function diffGrants(before: Iterable<string>, after: Iterable<string>): { added: string[]; removed: string[] } {
  const b = new Set(before);
  const a = new Set(after);
  return { added: [...a].filter((g) => !b.has(g)).sort(), removed: [...b].filter((g) => !a.has(g)).sort() };
}

// ---------- Registro delle modifiche ----------
export type PermissionLogKind = "permissions.saved" | "permissions.copied" | "permissions.restored";
export interface PermissionLogEntry {
  id: number;
  at: string;
  actorId: string | null;
  actorLabel: string | null;
  subjectStaffId: string | null;
  subjectLabel: string | null;
  kind: string;
  copiedFrom: string | null;
  /** Istantanee COMPLETE dei permessi della persona prima e dopo (null per le righe di migrazione senza «prima»). */
  before: string[] | null;
  after: string[] | null;
}
export interface ReplaceGrantsInput {
  staffId: string;
  grants: string[];
  actorId: string;
  actorLabel: string;
  subjectLabel: string;
  kind: PermissionLogKind;
  copiedFrom?: string | null;
}

// ---------- Modalità di attivazione ----------
export type PermissionMode = "off" | "shadow" | "canary" | "on";
/** Valore sconosciuto o assente = «off» (comportamento di oggi). */
export function parseMode(raw: string | null | undefined): PermissionMode {
  return raw === "shadow" || raw === "canary" || raw === "on" ? raw : "off";
}

export { TEAMS };
