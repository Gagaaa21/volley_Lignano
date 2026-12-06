import Link from "next/link";
import type { ReactNode } from "react";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { GradeBar, GradeLegend } from "@/components/scout/GradeChart";
import { TOUCH_SKILLS } from "@/lib/scout/touches";
import { athleteRates, type AthleteMatchPoint, type AthleteProfile } from "@/lib/scout/athleteStats";

/**
 * I pezzi della schermata «Statistiche atlete» (solo Developer): una scheda per tema, e in ogni scheda tutti i numeri affini.
 * Tutto lato server, senza JavaScript nel browser.
 */

const TONES = {
  primary: { chip: "bg-primary-soft text-primary", bar: "bg-primary" },
  gold: { chip: "bg-accent text-accent-foreground", bar: "bg-[var(--color-sand-400)]" },
  success: { chip: "bg-success-soft text-success", bar: "bg-success" },
  warning: { chip: "bg-warning-soft text-warning", bar: "bg-warning" },
  danger: { chip: "bg-destructive/10 text-destructive", bar: "bg-destructive" },
  u14: { chip: "bg-[var(--color-u14-soft)] text-[var(--color-u14-strong)]", bar: "bg-[var(--color-u14-strong)]" },
  u15: { chip: "bg-[var(--color-u15-soft)] text-[var(--color-u15-strong)]", bar: "bg-[var(--color-u15-strong)]" },
} as const;
export type Tone = keyof typeof TONES;

/** Il numero di maglia in un tondo: il «volto» dell'atleta nelle schede. */
export function NumberBadge({ number, size = "md" }: { number: string | null; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "display-wide tabular grid shrink-0 place-items-center rounded-full bg-primary-soft text-primary ring-1 ring-primary/15",
        size === "lg" ? "h-16 w-16 text-[1.75rem]" : "h-11 w-11 text-lg",
      )}
      aria-hidden
    >
      {number ?? "–"}
    </span>
  );
}

/** Una scheda di un tema: icona colorata, titolo e, dentro, tutte le cose analoghe. Vuota (spenta) se non c'è niente da dire. */
export function ThemeCard({
  title,
  subtitle,
  icon: Icon,
  tone = "primary",
  empty,
  children,
  id,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  tone?: Tone;
  /** Il motivo per cui la scheda è vuota: la scheda si mostra spenta con questa frase. */
  empty?: string;
  children?: ReactNode;
  id?: string;
}) {
  return (
    <section
      className={cn("stat-card", empty ? "p-3.5 opacity-75 sm:p-4" : "p-4 sm:p-5")}
      data-stat-card={id ?? title}
      data-stat-empty={empty ? "true" : undefined}
    >
      <span className={cn("absolute inset-x-0 top-0 h-[3px]", TONES[tone].bar)} aria-hidden />
      <header className="flex items-center gap-3">
        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", TONES[tone].chip)}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-[17px] font-bold leading-tight text-foreground">{title}</h2>
          {/* Una scheda vuota resta piccola: il motivo prende il posto del sottotitolo, senza corpo. */}
          {(empty ?? subtitle) && <p className="text-[13px] text-muted-foreground">{empty ?? subtitle}</p>}
        </div>
      </header>
      {!empty && <div className="mt-4">{children}</div>}
    </section>
  );
}

/** Un numero con la sua etichetta: la riga base di ogni scheda. */
export function Metric({ label, value, hint, strong = false }: { label: string; value: ReactNode; hint?: ReactNode; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <p className={cn("display-wide tabular leading-none text-foreground", strong ? "text-[2.4rem]" : "text-[1.6rem]")}>{value}</p>
      <p className="mt-1.5 text-[13px] font-semibold leading-snug text-muted-foreground">{label}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function MetricGrid({ children, columns = 3 }: { children: ReactNode; columns?: 2 | 3 }) {
  return <div className={cn("grid gap-x-4 gap-y-5", columns === 2 ? "grid-cols-2" : "grid-cols-3")}>{children}</div>;
}

/** Una percentuale come barra: sottile, con il valore a destra (il testo non porta mai il colore della barra). */
export function RateBar({ label, value, hint, tone = "primary" }: { label: string; value: number | null; hint?: string; tone?: Tone }) {
  return (
    <div data-stat-rate={label}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-foreground">{label}</span>
        <span className="tabular font-bold text-foreground">{value === null ? "–" : `${value}%`}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${label}: ${value === null ? "non disponibile" : `${value}%`}`}>
        {value !== null && <span className={cn("block h-full rounded-full", TONES[tone].bar)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />}
      </div>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Una barra a segmenti per i punti (attacchi, muri, ace) o per gli errori: ogni parte col suo colore e il suo numero. */
export function SplitBar({ parts, total }: { parts: { label: string; value: number; tone: Tone }[]; total: number }) {
  const shown = parts.filter((part) => part.value > 0);
  return (
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={parts.map((part) => `${part.label} ${part.value}`).join(", ")}>
        {total > 0 &&
          shown.map((part) => (
            <span key={part.label} className={cn("block h-full first:rounded-l-full last:rounded-r-full", TONES[part.tone].bar)} style={{ flexGrow: part.value, flexBasis: 0 }} title={`${part.label}: ${part.value}`} />
          ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {parts.map((part) => (
          <li key={part.label} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", TONES[part.tone].bar)} aria-hidden />
            {part.label} <b className="tabular text-foreground">{part.value}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** La scheda dell'atleta nell'elenco: numero, nome e i tre numeri che contano. */
export function AthleteTile({ athlete, href }: { athlete: AthleteProfile; href: string }) {
  const rates = athleteRates(athlete);
  return (
    <Link
      prefetch={false}
      href={href}
      data-athlete-tile={athlete.key}
      className="stat-card press group flex items-center gap-3.5 p-4 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-raised"
    >
      <NumberBadge number={athlete.number} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-foreground group-hover:text-primary">{athlete.name}</span>
        <span className="text-[13px] text-muted-foreground">
          {athlete.libero ? "Libero · " : ""}
          {athlete.matches} {athlete.matches === 1 ? "partita" : "partite"}
          {rates.pointsPerMatch !== null ? ` · ${String(rates.pointsPerMatch).replace(".", ",")} punti a partita` : ""}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="display-wide tabular block text-[1.5rem] leading-none text-foreground">{athlete.all.points}</span>
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">punti</span>
      </span>
    </Link>
  );
}

/** I punti di ogni partita: una barra sottile per partita, con il numero sopra e l'avversaria sotto; la tabella è nel dettaglio. */
export function MatchBars({ points }: { points: AthleteMatchPoint[] }) {
  const max = Math.max(1, ...points.map((point) => point.points));
  return (
    <div data-athlete-trend>
      <div className="flex h-32 items-end gap-1.5 sm:gap-2" role="img" aria-label={`Punti partita per partita: ${points.map((point) => `${point.opponent} ${point.points}`).join(", ")}`}>
        {points.map((point) => (
          <div key={point.matchId} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${point.opponent}: ${point.points} punti, ${point.errors} errori`}>
            <span className="tabular text-xs font-bold text-foreground">{point.points}</span>
            <span className="w-full max-w-[2.25rem] rounded-t-md bg-primary" style={{ height: `${Math.max(4, (point.points / max) * 84)}px` }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 sm:gap-2" aria-hidden>
        {points.map((point) => (
          <span key={point.matchId} className="min-w-0 flex-1 truncate text-center text-[10px] font-semibold text-muted-foreground">
            {format(parseISO(point.date), "d MMM", { locale: it })}
          </span>
        ))}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-primary">Vedi la tabella</summary>
        <div className="mt-2 divide-y divide-border overflow-hidden rounded-xl border border-border">
          {[...points].reverse().map((point) => (
            <p key={point.matchId} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0 truncate">
                <span className="text-muted-foreground">{format(parseISO(point.date), "d MMM", { locale: it })}</span> · {point.isHome ? "vs" : "@"} {point.opponent}
              </span>
              <span className="tabular shrink-0 text-xs text-muted-foreground">
                <b className="text-foreground">{point.points}</b> punti · {point.errors} errori · V-P {point.balance > 0 ? `+${point.balance}` : point.balance}
              </span>
            </p>
          ))}
        </div>
      </details>
    </div>
  );
}

/** La ricezione di un'atleta: barra dei voti con la legenda, e le tre percentuali. */
export function ReceptionBlock({ athlete }: { athlete: AthleteProfile }) {
  const rates = athleteRates(athlete);
  return (
    <div className="space-y-4">
      <GradeBar counts={athlete.detail.reception} label={`Ricezione di ${athlete.name}`} size="lg" />
      <GradeLegend names={TOUCH_SKILLS.reception.gradeLabels} />
      <div className="space-y-3">
        <RateBar label="Positiva (# e +)" value={rates.receptionPositivePct} tone="success" />
        <RateBar label="Perfetta (#)" value={rates.receptionPerfectPct} tone="primary" />
        <RateBar label="Errori" value={rates.receptionErrorPct} tone="danger" />
      </div>
    </div>
  );
}
