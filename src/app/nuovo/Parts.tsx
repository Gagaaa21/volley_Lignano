import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { ChevronRight } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/category";
import { eventHasPassed } from "@/lib/calendar";
export { relativeDay } from "@/lib/relativeDay";
import type { CalendarEvent, Category } from "@/lib/types";
import type { Cat } from "./data";
import { TeamBadge } from "./TeamBadge";
import { logoKey, type LogoMap } from "./logoKey";

export const rise = (i: number) => ({ "--i": i }) as CSSProperties;

export function Section({ title, href, more, children }: { title: string; href?: string; more?: string; children: ReactNode }) {
  return (
    <section className="lg-sec">
      <div className="lg-sec-head">
        <h2>{title}</h2>
        {href && <Link href={href}>{more ?? "Vedi tutto"}</Link>}
      </div>
      {children}
    </section>
  );
}

export interface SegItem { key: string; label: string; href: string }
export function Seg({ items, current, label }: { items: SegItem[]; current: string; label: string }) {
  return (
    <nav className="lg-seg" aria-label={label}>
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={current === i.key} scroll={false} prefetch={false}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function CatSeg({ base, cat, extra = "" }: { base: string; cat: Cat; extra?: string }) {
  const q = (c: string) => `${base}?${[extra, c === "all" ? "" : `cat=${c}`].filter(Boolean).join("&")}`.replace(/\?$/, "");
  return (
    <Seg
      label="Categoria"
      current={cat}
      items={[
        { key: "all", label: "Tutte", href: q("all") },
        { key: "U14", label: "Under 14", href: q("U14") },
        { key: "U15", label: "Under 15", href: q("U15") },
      ]}
    />
  );
}

export function CatPill({ category }: { category: Category | null }) {
  if (!category) return null;
  return <span className={`lg-cat lg-cat--${category}`}>{category}</span>;
}

export function eventTitle(e: CalendarEvent) {
  if (e.kind === "training") return e.title;
  // Un torneo non ha un'avversaria: «opponent» è la sua descrizione («Triangolare con Latisana e Concordia»).
  if (e.isTournament) return e.opponent;
  return e.isHome ? `Lignano – ${e.opponent}` : `${e.opponent} – Lignano`;
}

export function eventKind(e: CalendarEvent) {
  if (e.kind === "training") return e.isTournament ? "Torneo" : "Allenamento";
  return e.isTournament ? "Torneo" : e.isFriendly ? "Amichevole" : "Partita";
}

/** Una riga di calendario: logo dell'avversaria (o giorno, per gli allenamenti), titolo e luogo, ora o risultato a destra. Con `href` tutta la riga si tocca. */
export function EventRow({ e, href, logos }: { e: CalendarEvent; href?: string; logos?: LogoMap }) {
  const d = parseISO(e.date);
  const isMatch = e.kind === "match";
  const cat = isMatch ? e.category : null;
  const played = isMatch && e.resultSetsWon !== null && e.resultSetsLost !== null;
  const won = played && e.resultSetsWon! > e.resultSetsLost!;
  const inner = (
    <>
      {isMatch && !e.isTournament ? (
        <TeamBadge name={e.opponent} src={logos?.[logoKey(e.category, e.opponent)]} size="md" />
      ) : (
        <span className="lg-lead lg-lead--day">
          <div>
            <b>{format(d, "d")}</b>
            <span>{format(d, "EEE", { locale: it })}</span>
          </div>
        </span>
      )}
      <span className="lg-body">
        <b>{eventTitle(e)}</b>
        <span>
          {[!eventTitle(e).toLowerCase().includes(eventKind(e).toLowerCase()) ? eventKind(e) : null, cat ? CATEGORY_LABELS[cat] : null, e.location].filter(Boolean).join(" · ")}
          {e.kind === "training" && e.usual && <span className="lg-cap lg-cap--warn" style={{ marginLeft: 6 }}>Cambiato</span>}
        </span>
      </span>
      <span className="lg-trail">
        {played ? (
          <span className="lgt-res" data-won={won} aria-label={`${won ? "Vinta" : "Persa"} ${e.resultSetsWon} a ${e.resultSetsLost}`}>
            {won ? "V" : "P"} {e.resultSetsWon}–{e.resultSetsLost}
          </span>
        ) : (
          <strong>{isMatch ? e.time : e.startTime}</strong>
        )}
        {href && <Chevron />}
      </span>
    </>
  );
  const cls = `lg-row${isMatch ? " lg-row--logo" : ""}`;
  // Gli appuntamenti già passati restano, ma attenuati: a colpo d'occhio si vede dov'è «oggi».
  const past = eventHasPassed(e, new Date()) ? "" : undefined;
  return href ? (
    <Link href={href} scroll={false} prefetch={false} className={cls} data-nuovo-event data-cat={cat ?? undefined} data-past={past}>
      {inner}
    </Link>
  ) : (
    <li className={cls} data-nuovo-event data-cat={cat ?? undefined} data-past={past}>
      {inner}
    </li>
  );
}

export function Chevron() {
  return <ChevronRight size={18} aria-hidden />;
}
