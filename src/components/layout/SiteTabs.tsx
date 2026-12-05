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

export function SiteTabs({ active, cat, variant }: { active: SiteTab; cat?: string; variant: "header" | "bar" }) {
  const label = "Sezioni del sito";
  if (variant === "header") {
    return (
      <nav aria-label={label} data-site-tabs="header" className="hidden items-center gap-1 rounded-2xl bg-white/12 p-1 ring-1 ring-white/15 md:flex">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const current = item.id === active;
          return (
            <Link
              prefetch={false}
              key={item.id}
              href={item.id === "diretta" ? "/diretta" : siteTabHref(item.id, { cat })}
              aria-current={current ? "page" : undefined}
              className={cn(
                "press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-sm font-semibold transition-colors",
                current ? "bg-white text-sea-700 shadow-[0_2px_8px_rgba(12,29,54,0.25)]" : "text-white/85 hover:bg-white/15 hover:text-white",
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
      <div aria-hidden className="h-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:hidden" />
      <nav
        aria-label={label}
        data-site-tabs="bar"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/92 pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-10px_30px_-14px_rgba(12,29,54,0.35)] backdrop-blur-[16px] backdrop-saturate-150 md:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-4 gap-1 px-2 pt-1.5 pb-1.5">
          {ITEMS.map((item) => {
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
                      current ? "bg-primary-soft scale-100" : "bg-transparent scale-95",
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
