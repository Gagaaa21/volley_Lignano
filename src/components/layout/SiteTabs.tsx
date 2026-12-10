import Link from "next/link";
import { BarChart3, CalendarDays, Radio, Trophy, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Le schede del sito pubblico (Under 14 e Under 15): Calendario, Classifica, Bilancio e la pagina della Diretta. La scheda è
 * nell'indirizzo (`?vista=`), quindi si può condividere e funziona senza JavaScript. Da computer stanno nell'intestazione, da
 * telefono in una barra fissa in basso, a portata di pollice. Il filtro Under 14 / Under 15 resta quando si cambia scheda.
 */
export type SiteTab = "calendario" | "classifica" | "bilancio";

export const SITE_TABS: readonly SiteTab[] = ["calendario", "classifica", "bilancio"];

export function parseSiteTab(value: string | undefined): SiteTab {
  return SITE_TABS.includes(value as SiteTab) ? (value as SiteTab) : "calendario";
}

const ITEMS: { id: SiteTab | "diretta"; label: string; icon: LucideIcon }[] = [
  { id: "calendario", label: "Calendario", icon: CalendarDays },
  { id: "classifica", label: "Classifica", icon: Trophy },
  { id: "bilancio", label: "Bilancio", icon: BarChart3 },
  { id: "diretta", label: "Diretta", icon: Radio },
];

/** L'indirizzo di una scheda: il calendario è la pagina di partenza (niente parametro), le altre portano `vista`. */
export function siteTabHref(tab: SiteTab, options: { cat?: string } = {}): string {
  const params = new URLSearchParams();
  if (tab !== "calendario") params.set("vista", tab);
  if (options.cat) params.set("cat", options.cat);
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

export function SiteTabs({
  active,
  cat,
  variant,
  hidden = [],
}: {
  active: SiteTab;
  cat?: string;
  variant: "header" | "bar";
  /** Schede nascoste dal Developer nell'Editor del sito (Classifica, Bilancio, Diretta): il Calendario c'è sempre. */
  hidden?: readonly string[];
}) {
  const label = "Sezioni del sito";
  const items = ITEMS.filter((item) => item.id === "calendario" || !hidden.includes(item.id));
  if (variant === "header") {
    return (
      <nav aria-label={label} data-site-tabs="header" className="hidden items-center gap-0.5 rounded-full bg-muted/80 p-1 shadow-[inset_0_1px_3px_rgba(15,35,70,0.14)] ring-1 ring-black/[0.04] md:flex">
        {items.map((item) => {
          const Icon = item.icon;
          const current = item.id === active;
          return (
            <Link
              prefetch={false}
              key={item.id}
              href={item.id === "diretta" ? "/diretta" : siteTabHref(item.id, { cat })}
              aria-current={current ? "page" : undefined}
              className={cn(
                "press inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors",
                current
                  ? "bg-white text-foreground shadow-[inset_0_1px_0_#fff,0_3px_8px_-2px_rgba(15,35,70,0.3),0_0_0_0.5px_rgba(15,35,70,0.08)] [:root[data-color-scheme='dark']_&]:bg-white/20 [:root[data-color-scheme='dark']_&]:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_8px_-2px_rgba(0,0,0,0.6)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }
  return (
    <>
      {/* Lo spazio sotto la pagina, perché la barra fissa non copra il fondo. */}
      <div aria-hidden className="h-[calc(5.6rem+env(safe-area-inset-bottom,0px))] md:hidden" />
      <nav
        aria-label={label}
        data-site-tabs="bar"
        className="glass fixed inset-x-3 bottom-[calc(0.65rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto max-w-md rounded-[2rem] md:hidden"
      >
        <ul className="grid gap-1 p-1.5" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map((item) => {
            const Icon = item.icon;
            const current = item.id === active;
            return (
              <li key={item.id}>
                <Link
                  prefetch={false}
                  href={item.id === "diretta" ? "/diretta" : siteTabHref(item.id, { cat })}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "press flex flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold tracking-[0.01em] transition-colors",
                    current ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-8 w-14 place-items-center rounded-full transition-[background-color,transform] duration-300",
                      current ? "scale-100 bg-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_5px_12px_-5px_rgba(15,35,70,0.35)] [:root[data-color-scheme='dark']_&]:bg-white/16 [:root[data-color-scheme='dark']_&]:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_5px_12px_-5px_rgba(0,0,0,0.6)]" : "bg-transparent scale-95",
                    )}
                  >
                    <Icon className={cn("h-[22px] w-[22px] transition-transform duration-300", current && "-translate-y-px scale-110")} aria-hidden strokeWidth={current ? 2.4 : 2} />
                  </span>
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
