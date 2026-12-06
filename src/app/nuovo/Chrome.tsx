"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, House, Radio, Trophy, UserRound } from "lucide-react";
import crest from "@/assets/lignano-crest.png";
import crestMini from "@/assets/minivolley-crest.png";

const TABS = [
  { href: "/nuovo", label: "Oggi", icon: House },
  { href: "/nuovo/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/nuovo/classifica", label: "Classifica", icon: Trophy },
  { href: "/diretta", label: "Diretta", icon: Radio },
];

/** Barra compatta in alto (vetro) e, su telefono, la barra in basso. Su computer le schede stanno in alto. */
export function PublicChrome({ mini = false }: { mini?: boolean }) {
  const path = usePathname();
  const tabs = mini ? [{ href: "/nuovo/minivolley", label: "Oggi", icon: House }, { href: "/minivolley/presenze", label: "Presenze", icon: Trophy }] : TABS;
  const current = (href: string) => (href === "/nuovo" || href === "/nuovo/minivolley" ? path === href : path.startsWith(href));
  return (
    <>
      <header className="lg-bar">
        <div className="lg-col lg-bar-in">
          <Link href={mini ? "/nuovo/minivolley" : "/nuovo"} className="lg-brand" aria-label="Volley Lignano — home">
            <span className="lg-brand-mark">
              <Image src={mini ? crestMini : crest} alt="" width={24} height={24} className="h-6 w-6 object-contain" />
            </span>
            {mini ? "Minivolley" : "Volley Lignano"}
          </Link>
          <nav className="lg-links" aria-label="Principale">
            {tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={current(t.href) ? "page" : undefined}>
                {t.label}
              </Link>
            ))}
          </nav>
          <Link href="/login" className="lg-iconbtn" aria-label="Area tecnici">
            <UserRound size={20} aria-hidden />
          </Link>
        </div>
      </header>
      <nav className="lg-tabbar" aria-label="Sezioni">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} aria-current={current(t.href) ? "page" : undefined}>
            <t.icon size={22} aria-hidden />
            {t.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
