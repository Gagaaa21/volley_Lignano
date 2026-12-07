import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getActiveRepo } from "@/lib/db";
import { getSession, type SessionPayload } from "@/lib/auth/session";
import {
  OWNER_PAGE,
  PRIMARY_RESOURCE,
  canDeveloper,
  canWithGrants,
  canWithGrantsAnyScope,
  parseMode,
  type Action,
  type PermissionMode,
  type Resource,
} from "@/lib/auth/permissions";
import {
  ADMIN_PAGES,
  TEAMS,
  isPageAvailableForTeam,
  type AdminPage,
  type StaffMember,
  type TrainingTeam,
} from "@/lib/types";

export async function requireStaff(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  // Una sessione dura 14 giorni: se nel frattempo il Developer ha tolto l'account, o gli ha rimesso la password (l'account
  // aspetta il cambio, ma questa sessione è nata prima), non vale più e si esce. Per un Admin il record si legge comunque
  // (permessi): nessuna lettura in più. Un Developer non si può togliere dal sito.
  if (session.role !== "dev") {
    const staff = await getOwnStaff(session.sub);
    if (!staff || (staff.mustChangePassword && !session.mustChangePassword)) redirect("/esci");
  }
  return session;
}

/**
 * Il record staff dell'account collegato alla sessione, memoizzato per la
 * durata della richiesta. Il layout dell'area riservata, requireStaffPage()
 * e resolveActiveTeam() lo rileggono tutti per lo stesso account nella
 * stessa richiesta (permessi pagine, permessi squadre, dati per la
 * dashboard): senza questa memoizzazione ognuno rifarebbe da capo la stessa
 * query a Supabase in sequenza, un rallentamento che un Developer non nota
 * mai (per lui questi controlli non toccano il database) ma che un account
 * Admin sente su ogni pagina.
 */
export const getOwnStaff = cache(
  async (id: string): Promise<StaffMember | null> => {
    const repo = await getActiveRepo();
    return repo.getStaffById(id);
  },
);

export async function requireDev(): Promise<SessionPayload> {
  const session = await requireStaff();
  if (session.role !== "dev") redirect("/admin");
  return session;
}

/**
 * Come requireStaff(), ma per una sezione specifica dell'area riservata: un
 * Developer vede sempre tutto, un Admin solo le pagine che gli sono state
 * assegnate dal Centro di controllo. Legge sempre lo stato più recente da
 * repo (mai dalla sessione JWT, valida fino a 14 giorni) così una modifica
 * ai permessi ha effetto immediato, senza dover attendere un nuovo login.
 */
export async function requireStaffPage(page: AdminPage): Promise<SessionPayload> {
  const session = await requireStaff();

  // Non è un permesso dell'account: alcune pagine non esistono affatto per
  // una squadra (es. "Partite" su Minivolley), quindi vale anche per un
  // Developer, che altrimenti vedrebbe sempre tutto.
  const team = await resolveActiveTeam(session);
  if (!isPageAvailableForTeam(page, team)) redirect("/admin");

  // Permessi individuali (V2): con la modalità accesa per questa persona decidono loro («vedere» la funzione principale della pagina);
  // altrimenti, e con la modalità «off» o «ombra», decide il sistema di oggi, identico a prima.
  const mode = await getPermissionMode();
  if (await v2DecidesFor(session, mode)) {
    if (!(await v2Allows(session, PRIMARY_RESOURCE[page], "view", { team }))) redirect("/admin");
    return session;
  }

  if (session.role === "dev") return session;

  const staff = await getOwnStaff(session.sub);
  if (!staff || !staff.allowedPages.includes(page)) redirect("/admin");

  if (mode === "shadow") await shadowCompare(session, PRIMARY_RESOURCE[page], "view", { team }, true);
  return session;
}

// ---------------------------------------------------------------------------------------------------------------------------
// Permessi individuali (Volley Lignano 2.0). Con la modalità «off» (predefinita) NIENTE di ciò che segue cambia il comportamento
// del sito: requirePermission() si appoggia a requireStaffPage() della pagina di oggi. Vedi docs/volley-2.0/PERMESSI-V2-PROPOSTA-TECNICA.md.
// ---------------------------------------------------------------------------------------------------------------------------

/**
 * Modalità di attivazione: «off» (solo il sistema di oggi) · «shadow» (decide quello di oggi, il nuovo si calcola e si registra la
 * differenza) · «canary» (decide il nuovo solo per le persone elencate in `permissions_v2_staff`) · «on» (decide il nuovo per tutti).
 * La variabile VL_PERMISSIONS_V2_MODE serve SOLO alle prove locali. Assente o sconosciuta = «off».
 */
export const getPermissionMode = cache(async (): Promise<PermissionMode> => {
  const forced = process.env.VL_PERMISSIONS_V2_MODE;
  if (forced) return parseMode(forced);
  return (await readSetting("permissions_v2_mode")) as PermissionMode;
});

const getCanaryStaff = cache(async (): Promise<Set<string>> => {
  const forced = process.env.VL_PERMISSIONS_V2_STAFF;
  const raw = forced ?? (await readSetting("permissions_v2_staff", false)) ?? "";
  return new Set(raw.split(",").map((value) => value.trim()).filter(Boolean));
});

// Le due impostazioni si leggono dal database al massimo ogni 10 secondi per ogni istanza del server (non a ogni richiesta): una
// modifica vale entro pochi secondi, e con la modalità «off» le pagine non fanno una lettura in più ogni volta.
const SETTING_TTL_MS = 10_000;
const settingCache = new Map<string, { value: string | null; at: number }>();
async function readSetting(key: string, asMode = true): Promise<string | null> {
  const hit = settingCache.get(key);
  if (hit && Date.now() - hit.at < SETTING_TTL_MS) return asMode ? parseMode(hit.value) : hit.value;
  const repo = await getActiveRepo();
  const value = await repo.getAppSetting(key);
  settingCache.set(key, { value, at: Date.now() });
  return asMode ? parseMode(value) : value;
}

/** I permessi individuali di una persona (una lettura per richiesta, come getOwnStaff). */
export const getOwnGrants = cache(async (id: string): Promise<Set<string>> => {
  const repo = await getActiveRepo();
  return new Set(await repo.getStaffGrants(id));
});

async function v2DecidesFor(session: SessionPayload, mode: PermissionMode): Promise<boolean> {
  if (mode === "on") return true;
  if (mode === "canary") return (await getCanaryStaff()).has(session.sub);
  return false;
}

export interface PermissionRecord {
  /** Squadra e categoria del DATO richiesto, ricavate dal record sul server (mai dal client o dal cookie). */
  team?: TrainingTeam;
  category?: string | null;
}

/** La decisione del sistema nuovo. Un Developer: sempre sì dove la funzione esiste per la squadra; un Admin: serve una riga che copra il dato. */
async function v2Allows(session: SessionPayload, resource: Resource, action: Action, record: PermissionRecord): Promise<boolean> {
  const team = record.team ?? (await resolveActiveTeam(session));
  if (session.role === "dev") return canDeveloper(resource, action, team);
  const staff = await getOwnStaff(session.sub);
  if (!staff || !staff.allowedTeams.includes(team)) return false;
  const grants = await getOwnGrants(session.sub);
  return record.category === undefined
    ? canWithGrantsAnyScope(grants, resource, action, team)
    : canWithGrants(grants, resource, action, team, record.category);
}

/** La decisione del sistema di oggi per (funzione, azione): la pagina «proprietaria» della funzione, come requireStaffPage(). */
async function legacyAllows(session: SessionPayload, resource: Resource, record: PermissionRecord): Promise<boolean> {
  const page = OWNER_PAGE[resource];
  const team = record.team ?? (await resolveActiveTeam(session));
  if (!isPageAvailableForTeam(page, team)) return false;
  if (session.role === "dev") return true;
  const staff = await getOwnStaff(session.sub);
  return !!staff && staff.allowedPages.includes(page);
}

/** Modalità «ombra»: decide il sistema di oggi; se il nuovo avrebbe deciso diversamente si registra SOLO funzione e azione (nessun dato personale). */
async function shadowCompare(session: SessionPayload, resource: Resource, action: Action, record: PermissionRecord, legacy: boolean): Promise<void> {
  try {
    const v2 = await v2Allows(session, resource, action, record);
    if (v2 !== legacy) console.warn(`[permessi-v2] differenza in ombra: ${resource}:${action} oggi=${legacy ? "sì" : "no"} nuovo=${v2 ? "sì" : "no"}`);
  } catch (error) {
    console.error("[permessi-v2] confronto in ombra fallito:", error);
  }
}

/** Questa persona può fare `action` su `resource`? (booleano: per API e pulsanti; per pagine e azioni usa requirePermission). */
export async function canDo(session: SessionPayload, resource: Resource, action: Action, record: PermissionRecord = {}): Promise<boolean> {
  const mode = await getPermissionMode();
  if (await v2DecidesFor(session, mode)) return v2Allows(session, resource, action, record);
  const legacy = await legacyAllows(session, resource, record);
  if (mode === "shadow") await shadowCompare(session, resource, action, record, legacy);
  return legacy;
}

/**
 * La persona può usare questa funzione (per questa azione) in qualche squadra? Serve alle API per rifiutare subito chi non ha affatto il
 * permesso (senza rivelare se un identificativo esiste); il controllo sul dato, con squadra e categoria del record, è canDoOnRecord().
 * Con la modalità «off»: la pagina «proprietaria» in allowed_pages, come il controllo che le API facevano da sole.
 */
export async function canDoFunction(session: SessionPayload, resource: Resource, action: Action): Promise<boolean> {
  const mode = await getPermissionMode();
  if (session.role === "dev") return true;
  if (await v2DecidesFor(session, mode)) {
    const grants = await getOwnGrants(session.sub);
    return TEAMS.some((team) => canWithGrantsAnyScope(grants, resource, action, team));
  }
  const staff = await getOwnStaff(session.sub);
  return !!staff && staff.allowedPages.includes(OWNER_PAGE[resource]);
}

/**
 * Il controllo sul DATO richiesto: squadra e categoria si leggono dal record (mai dal client o dal cookie); la squadra del record deve
 * essere tra quelle dell'account e la funzione deve esistere per quella squadra.
 */
export async function canDoOnRecord(session: SessionPayload, resource: Resource, action: Action, record: { team: TrainingTeam; category: string | null }): Promise<boolean> {
  if (!(await canUseTeam(session, record.team))) return false;
  return canDo(session, resource, action, record);
}

/**
 * Tiene solo i record che la persona può trattare (squadra e categoria di OGNI record). Con la modalità «off» non filtra: come oggi.
 * Serve agli elenchi esportati (CSV delle atlete) per rispettare l'ambito U14/U15.
 */
export async function filterByRecordPermission<T>(
  session: SessionPayload,
  resource: Resource,
  action: Action,
  items: readonly T[],
  recordOf: (item: T) => { team: TrainingTeam; category: string | null },
): Promise<T[]> {
  const mode = await getPermissionMode();
  if (!(await v2DecidesFor(session, mode))) return [...items];
  const out: T[] = [];
  for (const item of items) if (await canDoOnRecord(session, resource, action, recordOf(item))) out.push(item);
  return out;
}

/**
 * Come requireStaffPage(), ma per (funzione, azione) e, dove serve, per il record: chi non può torna alla dashboard.
 * Con la modalità «off» equivale ESATTAMENTE a requireStaffPage(pagina della funzione).
 * Va chiamata PRIMA di qualunque scrittura; per le azioni che cambiano comportamento secondo i dati (crea o modifica, avviso richiesto)
 * si chiama dopo aver letto l'input e prima di scrivere.
 */
export async function requirePermission(resource: Resource, action: Action, record: PermissionRecord = {}): Promise<SessionPayload> {
  const mode = await getPermissionMode();
  if (mode === "off") return requireStaffPage(OWNER_PAGE[resource]);
  const session = await requireStaff();
  if (!(await canDo(session, resource, action, record))) redirect("/admin");
  return session;
}

/**
 * Le pagine dell'area riservata che questa persona vede (voci di menu, scorciatoie della dashboard, guida, giro guidato): il Developer tutte;
 * un Admin, con i permessi individuali accesi per lui, le pagine di cui ha «vedere» sulla funzione principale in una squadra dell'account;
 * altrimenti `allowed_pages` come oggi. Con la modalità «off» è ESATTAMENTE la lettura di allowed_pages di prima.
 */
export async function getVisiblePages(session: SessionPayload): Promise<AdminPage[]> {
  if (session.role === "dev") return [...ADMIN_PAGES];
  const staff = await getOwnStaff(session.sub);
  if (!staff) return [];
  const mode = await getPermissionMode();
  if (!(await v2DecidesFor(session, mode))) return [...staff.allowedPages];
  const grants = await getOwnGrants(session.sub);
  return ADMIN_PAGES.filter((page) => staff.allowedTeams.some((team) => canWithGrantsAnyScope(grants, PRIMARY_RESOURCE[page], "view", team)));
}

/** Questa persona può usare la funzione `resource` per `action` in qualche squadra? (collegamenti e scorciatoie; la verifica vera resta nella pagina). */
export async function canSeeFunction(session: SessionPayload, resource: Resource, action: Action = "view"): Promise<boolean> {
  return canDoFunction(session, resource, action);
}

/** Un altro account (non chi sta facendo la richiesta) vede questa pagina? Serve ai destinatari degli avvisi allo staff. */
export async function staffMemberSeesPage(member: StaffMember, page: AdminPage): Promise<boolean> {
  if (member.role === "dev") return true;
  const mode = await getPermissionMode();
  const decides = mode === "on" || (mode === "canary" && (await getCanaryStaff()).has(member.id));
  if (!decides) return member.allowedPages.includes(page);
  const repo = await getActiveRepo();
  const grants = new Set(await repo.getStaffGrants(member.id));
  return member.allowedTeams.some((team) => canWithGrantsAnyScope(grants, PRIMARY_RESOURCE[page], "view", team));
}

/** Squadra attiva nella sessione (switcher nell'header): default "u14u15"
 * quando assente (login precedenti a questa funzione, o sessione appena
 * creata). Unico punto che legge session.activeTeam, per tenere lo stesso
 * default ovunque nell'area riservata. */
export function activeTeam(session: SessionPayload): TrainingTeam {
  return session.activeTeam ?? "u14u15";
}

/** Come activeTeam(), ma convalidata contro le squadre che l'account può
 * gestire (staff.allowedTeams): se la squadra scelta nello switcher non è
 * (più) permessa — es. il Developer ha appena tolto l'accesso al
 * Minivolley a questo Admin, ma il cookie di sessione (valido fino a 14
 * giorni) la ricorda ancora — ricade sulla prima squadra ancora permessa
 * invece di restituire dati non autorizzati. Un Developer non è mai
 * limitato. Legge sempre lo stato più recente da repo, come
 * requireStaffPage(), così una modifica ai permessi ha effetto immediato. */
export async function resolveActiveTeam(session: SessionPayload): Promise<TrainingTeam> {
  const requested = activeTeam(session);
  if (session.role === "dev") return requested;

  const staff = await getOwnStaff(session.sub);
  const allowed = staff?.allowedTeams ?? TEAMS;
  return allowed.includes(requested) ? requested : (allowed[0] ?? "u14u15");
}

/** Questo account può lavorare su questa squadra? Un Developer sempre; un Admin solo sulle squadre che gli sono state date
 * (staff.allowedTeams), lette sempre dallo stato più recente come requireStaffPage(). */
export async function canUseTeam(session: SessionPayload, team: TrainingTeam): Promise<boolean> {
  if (session.role === "dev") return true;
  const staff = await getOwnStaff(session.sub);
  return (staff?.allowedTeams ?? TEAMS).includes(team);
}

/** Come canUseTeam(), ma per pagine e azioni: chi non può lavorare su quella squadra torna alla dashboard. */
export async function requireTeam(session: SessionPayload, team: TrainingTeam): Promise<void> {
  if (!(await canUseTeam(session, team))) redirect("/admin");
}
