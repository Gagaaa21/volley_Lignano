"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CalendarDays, House, Trophy, UserRound, ClipboardList, Bell, Shirt } from "lucide-react";
import { ThemePopover } from "@/components/theme/ThemeSwitcher";
import crest from "@/assets/lignano-crest.png";
import crestMini from "@/assets/minivolley-crest.png";
import { lg } from "./base";
import { markTabNav, useSwipeTabs } from "@/components/layout/useSwipeTabs";
import { PageExtras } from "./Extras";
import { PullToRefresh, haptic } from "./Mobile";

// La scheda attiva della volta prima: la pillola colorata parte da lì e scivola sulla nuova (ogni pagina ha la sua barra).
let lastTab = -1;
// Prima della prima pittura nel browser; sul server non serve (e non esiste).
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

interface Tab {
  href: string;
  label: string;
  icon: typeof House;
  live?: boolean;
  /** Scheda attiva per tutti gli indirizzi che iniziano così (es. le due pagine delle squadre). */
  match?: string;
}

const TABS: Tab[] = [
  { href: lg(), label: "Oggi", icon: House },
  { href: lg("/calendario"), label: "Calendario", icon: CalendarDays },
  { href: lg("/squadra/U14"), label: "Squadre", icon: Shirt, match: lg("/squadra/") },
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
  const current = (t: Tab) => (t.match ? path.startsWith(t.match) : t.href === lg() || t.href === lg("/minivolley") ? path === t.href : path.startsWith(t.href));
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
              <Link key={t.href} href={t.href} aria-current={current(t) ? "page" : undefined} onClick={() => markTabNav(hrefs, path, t.href)}>
                {/* L'icona si vede solo nella barra laterale del computer (palazzetto.css); su telefono resta nascosta. */}
                <t.icon className="lg-link-ico" size={20} aria-hidden />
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
  const current = (t: Tab) => (t.match ? path.startsWith(t.match) : t.href === lg() || t.href === lg("/minivolley") ? path === t.href : path.startsWith(t.href));
  // Sulla pagina di una squadra la scheda «Squadre» è quella pagina (così lo scorrimento di lato parte anche da lì).
  const hrefs = tabs.map((t) => (t.match && path.startsWith(t.match) ? path : t.href));
  const index = tabs.findIndex((t) => current(t));
  // Al tocco la pillola si sposta subito sulla scheda scelta, senza aspettare la pagina nuova.
  const [picked, setPicked] = useState<number | null>(null);
  const [from, setFrom] = useState<number | null>(null);
  const nav = useRef<HTMLElement>(null);
  const cur = picked ?? index;
  // Scorrere di lato sulla pagina porta alla scheda accanto (Oggi · Calendario · Classifica).
  useSwipeTabs(hrefs, path);

  useBeforePaint(() => {
    if (lastTab >= 0 && lastTab !== index && index >= 0) setFrom(lastTab);
    lastTab = index;
  }, [index]);

  // Scorrendo verso il basso la barra si fa da parte (più spazio per leggere); torna appena si risale, in cima e in fondo.
  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    let last = window.scrollY;
    let run = 0;
    const set = (hide: boolean) => el.toggleAttribute("data-away", hide);
    const onScroll = () => {
      const y = window.scrollY;
      const d = y - last;
      last = y;
      const atEnd = window.innerHeight + y >= document.documentElement.scrollHeight - 24;
      if (y < 60 || atEnd) {
        run = 0;
        set(false);
        return;
      }
      run = Math.sign(d) === Math.sign(run) ? run + d : d;
      if (run > 36) set(true);
      else if (run < -16) set(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav
      ref={nav}
      className="lg-tabbar"
      aria-label="Sezioni"
      data-slide={from !== null && picked === null ? "" : undefined}
      style={{ ["--lg-tabs" as string]: tabs.length, ["--lg-cur" as string]: Math.max(0, cur), ["--lg-from" as string]: from ?? Math.max(0, cur) }}
    >
      {cur >= 0 && <i className="lg-tab-pill" aria-hidden />}
      {tabs.map((t, i) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={current(t) ? "page" : undefined}
          data-picked={picked === i ? "" : undefined}
          onClick={() => {
            markTabNav(hrefs, path, t.href);
            if (i !== index) {
              haptic();
              setPicked(i);
            }
          }}
        >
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
export function PublicChrome({ mini = false, hidden = [] }: { mini?: boolean; /** Parti nascoste nell'Editor del sito. */ hidden?: readonly string[] }) {
  const tabs = mini ? MINI_TABS : TABS.filter((t) => !(hidden.includes("classifica") && t.href === lg("/classifica")));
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
            <Link href="/login" className="lg-iconbtn lg-staff" aria-label="Area tecnici">
              <UserRound size={18} aria-hidden />
              <span>Area tecnici</span>
            </Link>
          </>
        }
      />
      <TabBar tabs={tabs} />
      <PageExtras />
      {!mini && <PullToRefresh />}
    </>
  );
}
