import { CATEGORY_DOT, CATEGORY_LABELS } from "@/lib/category";
import { cn } from "@/lib/cn";
import type { SeasonRecord } from "@/lib/publicCalendarData";

/**
 * Bilancio stagione (vinte-perse) per categoria, solo partite di
 * campionato con un risultato registrato: amichevoli e tornei non hanno
 * un vinta/persa ufficiale, quindi restano fuori (vedi
 * getPublicSeasonRecord). Nessuna card per una categoria senza ancora
 * partite giocate, e l'intera sezione sparisce se non ce n'è nessuna.
 */
export function SeasonRecordSection({ records }: { records: SeasonRecord[] }) {
  const withGames = records.filter((r) => r.played > 0);
  if (withGames.length === 0) return null;

  return (
    <section>
      {withGames.length === 2 && <Comparison records={withGames} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {withGames.map((r) => {
          const winPct = Math.round((r.wins / r.played) * 100);
          return (
            <div key={r.category} className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
              <span className={cn("absolute inset-x-0 top-0 h-1", CATEGORY_DOT[r.category])} aria-hidden />
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <span className={cn("h-2.5 w-2.5 rounded-full", CATEGORY_DOT[r.category])} aria-hidden />
                  {CATEGORY_LABELS[r.category]}
                </p>
                <p className="text-[13px] font-medium text-muted-foreground">
                  {r.played} {r.played === 1 ? "partita giocata" : "partite giocate"}
                </p>
              </div>

              <div className="mt-5 flex items-end gap-7">
                <div>
                  <p className="display-wide tabular text-[2.75rem] leading-none text-success">{r.wins}</p>
                  <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    {r.wins === 1 ? "Vinta" : "Vinte"}
                  </p>
                </div>
                <div>
                  <p className="display-wide tabular text-[2.75rem] leading-none text-foreground/75">{r.losses}</p>
                  <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    {r.losses === 1 ? "Persa" : "Perse"}
                  </p>
                </div>
                <div className="ml-auto text-right">
                  <p className="tabular text-lg font-bold leading-none text-foreground">
                    {r.setsWon}–{r.setsLost}
                  </p>
                  <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">Set</p>
                </div>
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${winPct}% di vittorie`}>
                <div className="bar-grow h-full rounded-full bg-success" style={{ width: `${winPct}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{winPct}% di vittorie</p>

              {/* I set: la parte vinta e la parte persa dello stesso totale. */}
              {r.setsWon + r.setsLost > 0 && (
                <div className="mt-4" data-record-sets={r.category}>
                  <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`Set vinti ${r.setsWon}, persi ${r.setsLost}`}>
                    <div className="bar-grow h-full rounded-l-full bg-primary" style={{ flexGrow: r.setsWon, flexBasis: 0 }} />
                    <div className="bar-grow h-full rounded-r-full bg-foreground/25" style={{ flexGrow: r.setsLost, flexBasis: 0 }} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Set vinti <b className="tabular text-foreground">{r.setsWon}</b> · persi <b className="tabular text-foreground">{r.setsLost}</b> ·{" "}
                    {Math.round((r.setsWon / (r.setsWon + r.setsLost)) * 100)}% dei set vinti
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Under 14 e Under 15 una accanto all'altra, sulle stesse misure (percentuali): informativo e neutro, senza giudizi. */
function Comparison({ records }: { records: SeasonRecord[] }) {
  const rows = [
    { label: "Partite vinte", value: (r: SeasonRecord) => (r.played > 0 ? Math.round((r.wins / r.played) * 100) : 0), detail: (r: SeasonRecord) => `${r.wins} su ${r.played}` },
    {
      label: "Set vinti",
      value: (r: SeasonRecord) => (r.setsWon + r.setsLost > 0 ? Math.round((r.setsWon / (r.setsWon + r.setsLost)) * 100) : 0),
      detail: (r: SeasonRecord) => `${r.setsWon} su ${r.setsWon + r.setsLost}`,
    },
  ];
  return (
    <div className="mb-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6" data-record-comparison>
      <p className="font-display text-base font-bold text-foreground">Under 14 e Under 15 a confronto</p>
      <div className="mt-4 space-y-5">
        {rows.map((row) => (
          <div key={row.label}>
            <p className="text-[13px] font-semibold text-muted-foreground">{row.label}</p>
            <div className="mt-2 space-y-2">
              {records.map((r) => (
                <div key={r.category} className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <span className={cn("h-2.5 w-2.5 rounded-full", CATEGORY_DOT[r.category])} aria-hidden />
                    {r.category}
                  </span>
                  <span className="h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${CATEGORY_LABELS[r.category]}: ${row.value(r)}% (${row.detail(r)})`}>
                    <span className={cn("bar-grow block h-full rounded-full", CATEGORY_DOT[r.category])} style={{ width: `${row.value(r)}%` }} />
                  </span>
                  <span className="tabular w-[6.5rem] text-right text-sm text-muted-foreground">
                    <b className="text-foreground">{row.value(r)}%</b> · {row.detail(r)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
