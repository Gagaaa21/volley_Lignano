import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { cn } from "@/lib/cn";
import type { PublicRecentResult } from "@/lib/publicCalendarData";

/**
 * «Ultimi risultati»: una striscia di bollini V/P con i set e l'avversaria, per capire a colpo d'occhio come sta andando. Solo
 * risultati di squadra (set vinti e persi), mai niente delle singole atlete.
 */
export function RecentResults({ results }: { results: PublicRecentResult[] }) {
  if (results.length === 0) return null;
  return (
    <section className="mb-6 sm:mb-8" data-recent-results aria-label="Ultimi risultati">
      <p className="eyebrow mb-2.5">Ultimi risultati</p>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {results.map((match, index) => {
          const won = match.resultSetsWon! > match.resultSetsLost!;
          return (
            <li
              key={match.id}
              className={cn(
                "rise relative overflow-hidden rounded-2xl border p-3 pl-4 shadow-card",
                won ? "border-success/25 bg-success-soft" : "border-destructive/20 bg-destructive/8",
              )}
              style={{ "--i": index } as React.CSSProperties}
              data-recent-result={won ? "won" : "lost"}
            >
              <span className={cn("absolute inset-y-0 left-0 w-1.5", won ? "bg-success" : "bg-destructive")} aria-hidden />
              <p className="flex items-center justify-between gap-2">
                <span className={cn("text-[11px] font-extrabold uppercase tracking-[0.1em]", won ? "text-success" : "text-destructive")}>{won ? "Vinta" : "Persa"}</span>
                <span className="text-[11px] font-semibold text-muted-foreground">{format(parseISO(match.date), "d MMM", { locale: it })}</span>
              </p>
              <p className="display-wide tabular mt-0.5 text-[1.75rem] leading-none text-foreground">
                {match.resultSetsWon}–{match.resultSetsLost}
              </p>
              <p className="mt-1 truncate text-[13px] font-semibold text-foreground/80">{match.isHome ? "vs" : "@"} {match.opponent}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
