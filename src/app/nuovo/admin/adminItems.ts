import {
  Activity,
  BarChart3,
  Bus,
  CalendarDays,
  ClipboardCheck,
  KeyRound,
  NotebookText,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCog,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export interface AdminItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Permesso necessario (come ADMIN_PAGES): senza, la voce non compare, come oggi. */
  page?: string;
  color: string;
  group: "Squadra" | "Gare" | "Sistema";
}

export const ADMIN_ITEMS: AdminItem[] = [
  { href: "/nuovo/admin/partite", label: "Partite", icon: Trophy, page: "partite", color: "lg-bg-blue", group: "Gare" },
  { href: "/nuovo/admin/calendario", label: "Allenamenti", icon: CalendarDays, page: "allenamenti", color: "lg-bg-orange", group: "Gare" },
  { href: "/nuovo/admin/presenze", label: "Presenze", icon: ClipboardCheck, page: "presenze", color: "lg-bg-green", group: "Squadra" },
  { href: "/nuovo/admin/scout", label: "Scout", icon: BarChart3, page: "scout", color: "lg-bg-navy", group: "Gare" },
  { href: "/nuovo/admin/diretta", label: "Live score", icon: Radio, page: "livescore", color: "lg-bg-red", group: "Gare" },
  { href: "/nuovo/admin/schede", label: "Schede", icon: NotebookText, page: "schede", color: "lg-bg-teal", group: "Squadra" },
  { href: "/nuovo/admin/test", label: "Test fisici", icon: Activity, page: "testfisici", color: "lg-bg-violet", group: "Squadra" },
  { href: "/nuovo/admin/certificati", label: "Certificati medici", icon: ShieldCheck, page: "certificati", color: "lg-bg-red", group: "Squadra" },
  { href: "/nuovo/admin/trasferte", label: "Trasferte", icon: Bus, page: "trasferte", color: "lg-bg-gray", group: "Gare" },
  { href: "/nuovo/admin/pronostici", label: "Pronostici", icon: Sparkles, page: "pronostici", color: "lg-bg-violet", group: "Gare" },
  { href: "/nuovo/admin/staff", label: "Staff e permessi", icon: UserCog, page: "staff", color: "lg-bg-gray", group: "Sistema" },
  { href: "/nuovo/admin/utenti", label: "Utenti e ruoli", icon: KeyRound, page: "staff", color: "lg-bg-navy", group: "Sistema" },
  { href: "/nuovo/admin/manutenzione", label: "Manutenzione", icon: Wrench, color: "lg-bg-gray", group: "Sistema" },
];

// Anteprima: un Admin con questi permessi (come un account vero: senza test fisici, trasferte e certificati).
const MOCK_ALLOWED = new Set(["allenamenti", "partite", "schede", "presenze", "livescore", "scout", "pronostici", "guida"]);
export const visibleItems = () => ADMIN_ITEMS.filter((i) => !i.page || MOCK_ALLOWED.has(i.page));

/** Come l'attuale barra adattiva: poche voci → tutte in barra; molte → le prime e «Altro». */
export const BAR_FIT = 5;

