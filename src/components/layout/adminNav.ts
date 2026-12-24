import {
  Activity,
  Binoculars,
  BookOpen,
  CalendarClock,
  CalendarX2,
  Car,
  ClipboardCheck,
  Contact,
  FileClock,
  Gauge,
  House,
  IdCard,
  KeyRound,
  Link2,
  PanelsTopLeft,
  PencilRuler,
  Puzzle,
  Scale,
  Shield,
  Stethoscope,
  Swords,
  Table2,
  Target,
  Trophy,
  UserRound,
  Users,
  Volleyball,
  type LucideIcon,
} from "lucide-react";
import { isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "@/lib/types";

/**
 * L'elenco UNICO delle pagine dell'area riservata: barra in basso, menu laterale, «Tutte le pagine», ricerca e nome in alto leggono
 * tutti da qui, così una pagina ha lo stesso nome dappertutto e nessuna resta senza un collegamento.
 * Lo controlla unit/admin-nav.spec.ts, che confronta l'elenco con le pagine che esistono davvero in src/app/admin.
 *
 * I permessi qui decidono solo che cosa si VEDE nel menu: ogni pagina li ricontrolla da sé sul server (requireStaffPage…).
 */
export type NavGroup = "Oggi" | "Allenamenti" | "Partite" | "Atlete" | "Sito e account" | "Solo Developer";

export interface NavEntry {
  href: string;
  /** Nome della pagina, uguale in ogni menu. */
  label: string;
  /** Nome corto, dove lo spazio è poco (barra in basso, colonna stretta del tablet): sempre l'inizio di `label`. */
  short?: string;
  /** Una riga: che cosa si trova lì. */
  desc: string;
  /** Altre parole con cui la si potrebbe cercare. */
  words?: string;
  icon: LucideIcon;
  group: NavGroup;
  /** Permesso della pagina; null = tutto lo staff. */
  page: AdminPage | null;
  tourId?: string;
  /** Per tutto lo staff della squadra, anche senza il permesso della pagina (la pagina controlla da sé). */
  allStaff?: boolean;
  /** Solo per il Developer. */
  dev?: boolean;
  /** Si apre da un'altra sezione: nel menu sta sotto di lei. */
  parent?: string;
}

export const NAV_ENTRIES: NavEntry[] = [
  { href: "/admin", label: "Oggi", desc: "Prossima partita, impegni e cose da fare", words: "dashboard home inizio bacheca riepilogo", icon: House, group: "Oggi", page: null },

  { href: "/admin/allenamenti", label: "Allenamenti", desc: "Giorni, orari, palestra e tornei", words: "calendario orario luogo torneo convocate u12 u13", icon: CalendarClock, group: "Allenamenti", page: "allenamenti", tourId: "nav-allenamenti" },
  { href: "/admin/allenamenti/elenco", label: "Elenco regole", desc: "Gli allenamenti che si ripetono ogni settimana", words: "ricorrenti settimana ripetizione", icon: Table2, group: "Allenamenti", page: "allenamenti", parent: "/admin/allenamenti" },
  { href: "/admin/presenze", label: "Presenze", desc: "Chi c'era: registra ogni allenamento", words: "registro appello assenti", icon: ClipboardCheck, group: "Allenamenti", page: "presenze", tourId: "nav-presenze" },
  { href: "/admin/presenze/storico", label: "Storico presenze", desc: "Tutti i registri già salvati", words: "percentuali passato registri", icon: FileClock, group: "Allenamenti", page: "presenze", parent: "/admin/presenze" },
  { href: "/admin/schede", label: "Schede allenamento", short: "Schede", desc: "Gli esercizi di ogni seduta", words: "esercizi piano programma", icon: Puzzle, group: "Allenamenti", page: "schede", tourId: "nav-schede" },

  { href: "/admin/partite", label: "Partite", desc: "Calendario, convocazioni, formazioni e risultati", words: "gara campionato amichevole convocate formazione risultato", icon: Swords, group: "Partite", page: "partite", tourId: "nav-partite" },
  { href: "/admin/partite/portale", label: "Portale FIPAV", desc: "Date e risultati letti dalla federazione", words: "federazione girone classifica ufficiale", icon: Trophy, group: "Partite", page: "partite", parent: "/admin/partite" },
  { href: "/admin/assenze", label: "Assenze", desc: "Chi non ci sarà alle prossime partite", words: "disponibilità indisponibili genitori", icon: CalendarX2, group: "Partite", page: "partite", tourId: "nav-assenze" },
  { href: "/admin/assenze/link", label: "Link per i genitori", desc: "Il link personale da mandare a ogni famiglia", words: "whatsapp famiglie invito", icon: Link2, group: "Partite", page: "partite", parent: "/admin/assenze" },
  { href: "/admin/assenze/regole", label: "Regole delle assenze", desc: "Fino a quando si può segnalare", words: "scadenza termine", icon: Scale, group: "Partite", page: "partite", parent: "/admin/assenze" },
  { href: "/admin/scout", label: "Scout", desc: "Segna la partita punto per punto e fai il tabellino", words: "statistiche punti tabellino ricezione stagione", icon: Binoculars, group: "Partite", page: "scout", tourId: "nav-scout" },
  { href: "/admin/scout/pulsantiera", label: "Pulsantiera della diretta", desc: "I pulsanti per la grafica durante la diretta", words: "streaming video youtube streamlabs grafica", icon: PanelsTopLeft, group: "Partite", page: "scout", parent: "/admin/scout" },
  { href: "/admin/livescore", label: "Live score", desc: "Tabellone e rotazioni, anche in allenamento", words: "punteggio segnapunti rotazione libero", icon: Volleyball, group: "Partite", page: "livescore", tourId: "nav-livescore" },
  { href: "/admin/trasferte", label: "Trasferte", desc: "Mezzi, posti e chi viaggia con chi", words: "auto pulmino viaggio passaggio macchina", icon: Car, group: "Partite", page: "trasferte", tourId: "nav-trasferte" },
  { href: "/admin/trasferte/rubrica", label: "Rubrica genitori", desc: "I numeri di telefono delle famiglie", words: "telefono contatti autisti", icon: Contact, group: "Partite", page: "trasferte", parent: "/admin/trasferte" },
  { href: "/admin/pronostici", label: "Pronostici", desc: "Il gioco dello staff sul punteggio dei set", words: "scommessa gioco classifica staff", icon: Target, group: "Partite", page: "pronostici", tourId: "nav-pronostici" },

  { href: "/admin/atlete", label: "Atlete", desc: "La scheda di ognuna: partite, test, presenze, certificato", words: "squadra giocatrici statistiche scheda atleta", icon: UserRound, group: "Atlete", page: "scout", tourId: "nav-atlete", allStaff: true },
  { href: "/admin/presenze/atlete", label: "Elenco e maglie", desc: "Aggiungi atlete, cambia nome o numero", words: "anagrafica numero maglia nuova atleta modifica categoria", icon: IdCard, group: "Atlete", page: "presenze" },
  { href: "/admin/certificati", label: "Certificati medici", short: "Certificati", desc: "Scadenze, foto e avvisi ai genitori", words: "visita medica scadenza idoneità", icon: Stethoscope, group: "Atlete", page: "certificati", tourId: "nav-certificati" },
  { href: "/admin/test-fisici", label: "Test fisici", desc: "Salti e misure nel tempo", words: "squat jump altezza peso misure", icon: Activity, group: "Atlete", page: "testfisici", tourId: "nav-test-fisici" },
  { href: "/admin/test-fisici/riepilogo", label: "Riepilogo test fisici", desc: "Tutte le atlete a confronto", words: "tabella confronto", icon: Table2, group: "Atlete", page: "testfisici", parent: "/admin/test-fisici" },

  { href: "/admin/staff", label: "Staff", desc: "Gli account che entrano nell'area tecnici", words: "utenti account password allenatori", icon: Users, group: "Sito e account", page: "staff", tourId: "nav-staff" },
  { href: "/admin/guida", label: "Guida", desc: "Come funziona ogni pagina", words: "aiuto istruzioni manuale tour", icon: BookOpen, group: "Sito e account", page: "guida", tourId: "nav-guida" },

  { href: "/admin/centro-controllo", label: "Centro di controllo", desc: "Stato del sito, notifiche, permessi e attività", words: "permessi notifiche novità classifiche", icon: Shield, group: "Solo Developer", page: null, dev: true, tourId: "nav-centro-controllo" },
  { href: "/admin/editor", label: "Editor del sito", desc: "Testi, avviso in cima e colore del sito pubblico", words: "avviso colori testi banner", icon: PencilRuler, group: "Solo Developer", page: null, dev: true },
  { href: "/admin/accessi", label: "Gestione accessi", desc: "Chi può fare che cosa, persona per persona", words: "permessi ruoli", icon: KeyRound, group: "Solo Developer", page: null, dev: true },
  { href: "/admin/manutenzione", label: "Manutenzione", desc: "Backup e spazio occupato", words: "backup supabase copia dati spazio", icon: Gauge, group: "Solo Developer", page: null, dev: true, tourId: "nav-manutenzione" },
];

/**
 * Per il Developer i Pronostici stanno con le sue pagine (e nel menu dell'account), non tra quelle delle partite: così ha chiesto il
 * proprietario. Gli Admin li hanno tra le Partite.
 */
const DEV_GROUP_HREFS = ["/admin/pronostici"];

const GROUP_ORDER: NavGroup[] = ["Oggi", "Allenamenti", "Partite", "Atlete", "Sito e account", "Solo Developer"];

/** Le pagine che questo account può aprire con la squadra attiva, nell'ordine del menu. */
export function visibleEntries({ isDev, allowedPages, team }: { isDev: boolean; allowedPages: readonly AdminPage[]; team: TrainingTeam }): NavEntry[] {
  return NAV_ENTRIES.filter((entry) => {
    if (entry.page && !isPageAvailableForTeam(entry.page, team)) return false;
    if (isDev) return true;
    if (entry.dev) return false;
    return !entry.page || entry.allStaff || allowedPages.includes(entry.page);
  }).map((entry) => (isDev && DEV_GROUP_HREFS.includes(entry.href) ? { ...entry, group: "Solo Developer" as const } : entry));
}

export interface NavSection {
  title: NavGroup;
  items: { entry: NavEntry; children: NavEntry[] }[];
}

/** Le pagine raggruppate per argomento, ognuna con le sue pagine interne. */
export function navSections(entries: NavEntry[]): NavSection[] {
  return GROUP_ORDER.map((title) => ({
    title,
    items: entries
      .filter((entry) => entry.group === title && !entry.parent)
      .map((entry) => ({ entry, children: entries.filter((child) => child.parent === entry.href) })),
  })).filter((section) => section.items.length > 0);
}

/** La pagina del menu in cui ci si trova: quella con l'indirizzo più preciso (anche dentro le sue pagine interne). */
export function currentEntry(entries: NavEntry[], pathname: string): NavEntry | undefined {
  return entries
    .filter((entry) => pathname === entry.href || (entry.href !== "/admin" && pathname.startsWith(`${entry.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** La voce principale da tenere accesa: la pagina stessa o la sezione a cui appartiene. */
export function currentTopHref(entries: NavEntry[], pathname: string): string | undefined {
  const entry = currentEntry(entries, pathname);
  return entry?.parent ?? entry?.href;
}

/** Senza accenti né maiuscole: «disponibilita» trova «disponibilità». */
export function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ");
}

/** Cerca una pagina per nome, per quello che contiene o per parole vicine: prima quelle in cui la parola è nel nome. */
export function searchEntries(entries: NavEntry[], query: string): NavEntry[] {
  const tokens = plain(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const rank = (entry: NavEntry): number => {
    const label = plain(entry.label);
    const all = `${label} ${plain(entry.desc)} ${plain(entry.words ?? "")}`;
    if (!tokens.every((token) => all.includes(token))) return -1;
    if (label.startsWith(tokens[0])) return 3;
    return tokens.every((token) => label.includes(token)) ? 2 : 1;
  };
  return entries
    .map((entry, index) => ({ entry, index, score: rank(entry) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ entry }) => entry);
}

/** Quante schede stanno nella barra in basso del telefono, «＋» e «Menu» compresi. */
export const DOCK_FIT = 5;
/** Con tante sezioni, quelle che restano sempre nella barra (le prime due che l'account può aprire); le altre sono nel «Menu». */
const DOCK_FIRST = ["/admin/partite", "/admin/atlete", "/admin/presenze", "/admin/allenamenti"];

/**
 * La barra in basso: se le pagine di questa persona ci stanno tutte, ci sono tutte (e «Menu» non serve); altrimenti Oggi, due sezioni
 * e «Menu» con l'elenco completo (tre senza il «＋»).
 */
export function dockEntries(entries: NavEntry[], hasCreate: boolean): { slots: NavEntry[]; more: boolean } {
  const top = entries.filter((entry) => !entry.parent);
  const room = DOCK_FIT - (hasCreate ? 1 : 0);
  // Le pagine interne si aprono anche dalla loro sezione: «Menu» si aggiunge solo se nella barra c'è ancora posto.
  if (top.length <= room) return { slots: top, more: top.length < room && entries.length > top.length };
  const home = top.filter((entry) => entry.href === "/admin");
  const first = DOCK_FIRST.flatMap((href) => top.filter((entry) => entry.href === href));
  const rest = top.filter((entry) => entry.href !== "/admin" && !first.includes(entry));
  return { slots: [...home, ...[...first, ...rest].slice(0, room - 1 - home.length)], more: true };
}
