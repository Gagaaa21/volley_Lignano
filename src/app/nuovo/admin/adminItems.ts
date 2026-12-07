import {
  Activity, BarChart3, Bus, CalendarDays, CalendarX2, ClipboardCheck, KeyRound, NotebookText, Radio, ShieldCheck, Sparkles,
  Trophy, Users, Wrench, BookOpen, Contact, type LucideIcon,
} from "lucide-react";
import { can, type Role, type Res } from "./roles";

export interface AdminItem {
  href: string;
  label: string;
  /** Etichetta corta per la barra in basso (le schermate strette). */
  short: string;
  /** Una riga per «Altro». */
  desc: string;
  icon: LucideIcon;
  res: Res | null;
  color: string;
  group: "Gare" | "Squadra" | "Famiglie" | "Società" | "Sistema";
  /** Dati delicati: indicato con un lucchetto. */
  sensitive?: boolean;
}

export const ADMIN_ITEMS: AdminItem[] = [
  { href: "/nuovo/admin/partite", label: "Partite", short: "Partite", desc: "Calendario gare, convocazioni, formazioni e risultati", icon: Trophy, res: "partite", color: "lg-bg-blue", group: "Gare" },
  { href: "/nuovo/admin/scout", label: "Scout", short: "Scout", desc: "Segna la partita scambio per scambio", icon: BarChart3, res: "scout", color: "lg-bg-navy", group: "Gare" },
  { href: "/nuovo/admin/diretta", label: "Live score", short: "Live", desc: "Tabellone punteggio per allenamenti e partite", icon: Radio, res: "livescore", color: "lg-bg-red", group: "Gare" },
  { href: "/nuovo/admin/trasferte", label: "Trasferte", short: "Trasf.", desc: "Mezzi, posti e chi va con chi", icon: Bus, res: "trasferte", color: "lg-bg-gray", group: "Gare", sensitive: true },
  { href: "/nuovo/admin/pronostici", label: "Pronostici", short: "Pronos.", desc: "Il gioco dello staff sui set", icon: Sparkles, res: "pronostici", color: "lg-bg-violet", group: "Gare" },
  { href: "/nuovo/admin/allenamenti", label: "Allenamenti", short: "Allenam.", desc: "Orari, luoghi e tornei del calendario", icon: CalendarDays, res: "allenamenti", color: "lg-bg-orange", group: "Squadra" },
  { href: "/nuovo/admin/presenze", label: "Presenze", short: "Presenze", desc: "Registro e storico degli allenamenti", icon: ClipboardCheck, res: "presenze", color: "lg-bg-green", group: "Squadra" },
  { href: "/nuovo/admin/atlete", label: "Atlete", short: "Atlete", desc: "Scheda unica: presenze, test, certificato, famiglia", icon: Users, res: "atlete", color: "lg-bg-teal", group: "Squadra" },
  { href: "/nuovo/admin/schede", label: "Schede allenamento", short: "Schede", desc: "Piani divisi in blocchi, anche con l'IA", icon: NotebookText, res: "schede", color: "lg-bg-teal", group: "Squadra" },
  { href: "/nuovo/admin/test", label: "Test fisici", short: "Test", desc: "Salti e misure nel tempo", icon: Activity, res: "testfisici", color: "lg-bg-violet", group: "Squadra", sensitive: true },
  { href: "/nuovo/admin/certificati", label: "Certificati medici", short: "Certif.", desc: "Validità, scadenze e foto", icon: ShieldCheck, res: "certificati", color: "lg-bg-red", group: "Squadra", sensitive: true },
  { href: "/nuovo/admin/assenze", label: "Assenze", short: "Assenze", desc: "Chi non ci sarà alle partite", icon: CalendarX2, res: "assenze", color: "lg-bg-orange", group: "Famiglie" },
  { href: "/nuovo/admin/rubrica", label: "Rubrica genitori", short: "Rubrica", desc: "Telefoni dei genitori per le trasferte", icon: Contact, res: "rubrica", color: "lg-bg-gray", group: "Famiglie", sensitive: true },
  { href: "/nuovo/admin/persone", label: "Persone e ruoli", short: "Persone", desc: "Chi può fare cosa nella società", icon: KeyRound, res: "persone", color: "lg-bg-navy", group: "Società", sensitive: true },
  { href: "/nuovo/admin/guida", label: "Guida", short: "Guida", desc: "Come si usa il sito, con i tour guidati", icon: BookOpen, res: null, color: "lg-bg-blue", group: "Società" },
  { href: "/nuovo/admin/manutenzione", label: "Sistema", short: "Sistema", desc: "Centro di controllo, backup, modalità prova", icon: Wrench, res: "sistema", color: "lg-bg-gray", group: "Sistema", sensitive: true },
];

export const GROUPS: AdminItem["group"][] = ["Gare", "Squadra", "Famiglie", "Società", "Sistema"];

/** Le voci che un ruolo può usare (stessa regola che avrà il server: nessuna voce vuota, nessun pulsante inutilizzabile). */
export function visibleFor(role: Role, team: "u14u15" | "minivolley" = role.teams[0]): AdminItem[] {
  return ADMIN_ITEMS.filter((i) => i.res === null || can(role, i.res, "v", team));
}

export const BAR_FIT = 5;

/** Barra in basso: ≤ 5 voci tutte; altrimenti Oggi + le 3 frequenti del ruolo + Altro (stessa regola di oggi, TAB_BAR_FIT = 5). */
export function barFor(role: Role, team: "u14u15" | "minivolley" = role.teams[0]): { items: AdminItem[]; more: boolean } {
  const visible = visibleFor(role, team).filter((i) => i.res !== null && i.href !== "/nuovo/admin/guida");
  const fits = visible.length + 1 <= BAR_FIT;
  if (fits) return { items: visible, more: false };
  const ordered = [
    ...role.bar.map((res) => visible.find((i) => i.res === res)).filter((i): i is AdminItem => Boolean(i)),
    ...visible,
  ].filter((item, index, all) => all.indexOf(item) === index);
  return { items: ordered.slice(0, BAR_FIT - 2), more: true };
}
