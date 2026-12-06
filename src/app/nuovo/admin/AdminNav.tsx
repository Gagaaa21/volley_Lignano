"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Bus,
  CalendarDays,
  ClipboardCheck,
  Dumbbell,
  Grid2x2,
  Images,
  KeyRound,
  LayoutDashboard,
  Newspaper,
  NotebookText,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCog,
  Users,
  Wrench,
} from "lucide-react";

const GROUPS = [
  {
    title: "Panoramica",
    items: [{ href: "/nuovo/admin", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Squadra",
    items: [
      { href: "/nuovo/admin/atlete", label: "Atlete", icon: Users },
      { href: "/nuovo/admin/presenze", label: "Presenze", icon: ClipboardCheck },
      { href: "/nuovo/admin/schede", label: "Schede", icon: NotebookText },
      { href: "/nuovo/admin/test", label: "Test fisici", icon: Activity },
      { href: "/nuovo/admin/certificati", label: "Certificati", icon: ShieldCheck },
      { href: "/nuovo/admin/staff", label: "Staff", icon: UserCog },
    ],
  },
  {
    title: "Gare",
    items: [
      { href: "/nuovo/admin/calendario", label: "Calendario", icon: CalendarDays },
      { href: "/nuovo/admin/allenamenti", label: "Allenamenti", icon: Dumbbell },
      { href: "/nuovo/admin/partite", label: "Partite", icon: Trophy },
      { href: "/nuovo/admin/scout", label: "Scout", icon: BarChart3 },
      { href: "/nuovo/admin/diretta", label: "Diretta", icon: Radio },
      { href: "/nuovo/admin/trasferte", label: "Trasferte", icon: Bus },
      { href: "/nuovo/admin/pronostici", label: "Pronostici", icon: Sparkles },
    ],
  },
  {
    title: "Contenuti",
    items: [
      { href: "/nuovo/admin/news", label: "News", icon: Newspaper },
      { href: "/nuovo/admin/galleria", label: "Galleria e immagini", icon: Images },
    ],
  },
  {
    title: "Sistema",
    items: [
      { href: "/nuovo/admin/utenti", label: "Utenti e ruoli", icon: KeyRound },
      { href: "/nuovo/admin/manutenzione", label: "Manutenzione", icon: Wrench },
    ],
  },
];

const TABS = [
  { href: "/nuovo/admin", label: "Home", icon: LayoutDashboard },
  { href: "/nuovo/admin/partite", label: "Partite", icon: Trophy },
  { href: "/nuovo/admin/calendario", label: "Agenda", icon: CalendarDays },
  { href: "/nuovo/admin/atlete", label: "Atlete", icon: Users },
];

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/nuovo/admin" ? path === href : path === href || path.startsWith(href + "/"));
}

export function SideNav() {
  const active = useActive();
  return (
    <>
      {GROUPS.map((g) => (
        <div key={g.title} className="lg-side-group">
          <h4>{g.title}</h4>
          {g.items.map((i) => (
            <Link key={i.href} href={i.href} className="lg-navitem" aria-current={active(i.href) ? "page" : undefined}>
              <i.icon size={18} aria-hidden />
              {i.label}
            </Link>
          ))}
        </div>
      ))}
    </>
  );
}

export function TabBar() {
  const active = useActive();
  return (
    <nav className="lg-tabbar" aria-label="Sezioni">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined}>
          <t.icon size={20} aria-hidden />
          {t.label}
        </Link>
      ))}
      <details className="lg-more">
        <summary>
          <Grid2x2 size={20} aria-hidden />
          Altro
        </summary>
        <div className="lg-more-panel">
          {GROUPS.flatMap((g) => g.items).map((i) => (
            <Link key={i.href} href={i.href}>
              <i.icon size={18} aria-hidden /> {i.label}
            </Link>
          ))}
        </div>
      </details>
    </nav>
  );
}
