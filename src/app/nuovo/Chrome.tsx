"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CalendarDays, House, Trophy, UserRound, ClipboardList, Bell } from "lucide-react";
import { ThemePopover } from "@/components/theme/ThemeSwitcher";
import crest from "@/assets/lignano-crest.png";
import crestMini from "@/assets/minivolley-crest.png";
import { lg } from "./base";
import { markTabNav, useSwipeTabs } from "@/components/layout/useSwipeTabs";
import { PageExtras } from "./Extras";

interface Tab {
  href: string;
  label: string;
  icon: typeof House;
  live?: boolean;
}

const TABS: Tab[] = [
  { href: lg(), label: "Oggi", icon: House },
  { href: lg("/calendario"), label: "Calendario", icon: CalendarDays },
  { href: lg("/classifica"), label: "Classifica", icon: Trophy },
];
const MINI_TABS: Tab[] = [
  { href: lg("/minivolley"), label: "Oggi", icon: House },
  { href: lg("/minivolley/calendario"), label: "Calendario", icon: CalendarDays },
  { href: lg("/minivolley/presenze"), label: "Presenze", icon: ClipboardList },
];

/** Barra compatta in alto (vetro) con il titolo che compare quando il titolo grande esce dallo schermo. */
export function Bar({ brand, mini = false, home, tabs = [], right }: { brand: string; mini?: boolean; home: string; tabs?: Tab[]; right?: ReactNode }) {
  const path = usePathname();
  const current = (href: string) => (href === lg() || href === lg("/minivolley") ? path === href : path.startsWith(href));
  const hrefs = tabs.map((t) => t.href);
  return (
    <header className="lg-bar">
      <div className="lg-col lg-bar-in">
        <Link href={home} className="lg-brand" aria-label={`${brand} — home`}>
          <span className="lg-brand-mark">
            <Image src={mini ? crestMini : crest} alt="" width={24} height={24} className="h-6 w-6 object-contain" />
          </span>
          <span className="lg-brand-name">{brand}</span>
        </Link>
        <span id="lg-bar-title" className="lg-bar-title" aria-hidden />
        {tabs.length > 0 && (
          <nav className="lg-links" aria-label="Principale">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={current(t.href) ? "page" : undefined} onClick={() => markTabNav(hrefs, path, t.href)}>
                {t.label}
              </Link>
            ))}
          </nav>
        )}
        {right}
      </div>
    </header>
  );
}

export function TabBar({ tabs }: { tabs: Tab[] }) {
  const path = usePathname();
  const current = (href: string) => (href === lg() || href === lg("/minivolley") ? path === href : path.startsWith(href));
  const hrefs = tabs.map((t) => t.href);
  // Scorrere di lato sulla pagina porta alla scheda accanto (Oggi · Calendario · Classifica).
  useSwipeTabs(hrefs, path);
  return (
    <nav className="lg-tabbar" aria-label="Sezioni" style={{ ["--lg-tabs" as string]: tabs.length }}>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={current(t.href) ? "page" : undefined} onClick={() => markTabNav(hrefs, path, t.href)}>
          <span className="lg-tab-ico">
            <t.icon size={22} aria-hidden />
            {t.live && <i className="lg-dot-live" aria-label="In diretta" />}
          </span>
          <span className="lg-tab-label">{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Sito pubblico: barra in alto + barra in basso. Il Minivolley ha le sue schede, il suo stemma e le sue notifiche. */
export function PublicChrome({ mini = false }: { mini?: boolean }) {
  const tabs = mini ? MINI_TABS : TABS;
  return (
    <>
      {/* Marcatore dello stile: «Mosaico» per il Minivolley, «Tribuna» (forme nuove, stessi colori blu e viola: lgc--tribuna) per U14/U15. */}
      <span className={mini ? "lgc lgc--mini" : "lgc lgc--tribuna"} hidden />
      <Bar
        brand={mini ? "Minivolley" : "Volley Lignano"}
        mini={mini}
        home={mini ? lg("/minivolley") : lg()}
        tabs={tabs}
        right={
          <>
            {mini && (
              <Link href="/minivolley/notifiche" className="lg-iconbtn" aria-label="Notifiche">
                <Bell size={20} aria-hidden />
              </Link>
            )}
            {/* Chiaro / Scuro / Automatico: chi visita il sito sceglie qui, come nel sito di prima. */}
            <ThemePopover className="lg-theme" />
            <Link href="/login" className="lg-iconbtn" aria-label="Area tecnici">
              <UserRound size={20} aria-hidden />
            </Link>
          </>
        }
      />
      <TabBar tabs={tabs} />
      <PageExtras />
    </>
  );
}
