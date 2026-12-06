import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { ChevronRight } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/category";
import type { CalendarEvent } from "@/lib/types";
import type { Cat } from "./data";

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

export function Segmented({ base, cat }: { base: string; cat: Cat }) {
  const items: { key: Cat; label: string }[] = [
    { key: "all", label: "Tutte" },
    { key: "U14", label: "Under 14" },
    { key: "U15", label: "Under 15" },
  ];
  return (
    <nav className="lg-seg" aria-label="Categoria">
      {items.map((i) => (
        <Link key={i.key} href={i.key === "all" ? base : `${base}?cat=${i.key}`} aria-current={cat === i.key} scroll={false}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function eventTitle(e: CalendarEvent) {
  if (e.kind === "training") return e.title;
  return e.isHome ? `Lignano – ${e.opponent}` : `${e.opponent} – Lignano`;
}

export function eventKind(e: CalendarEvent) {
  if (e.kind === "training") return e.isTournament ? "Torneo" : "Allenamento";
  return e.isTournament ? "Torneo" : e.isFriendly ? "Amichevole" : "Partita";
}

/** Una riga di calendario: giorno a sinistra, titolo e luogo, ora a destra. */
export function EventRow({ e }: { e: CalendarEvent }) {
  const d = parseISO(e.date);
  const isMatch = e.kind === "match";
  return (
    <li className="lg-row" data-nuovo-event>
      <span className={`lg-lead ${isMatch ? "lg-lead--match" : ""}`}>
        <div>
          <b>{format(d, "d")}</b>
          <span>{format(d, "EEE", { locale: it })}</span>
        </div>
      </span>
      <span className="lg-body">
        <b>{eventTitle(e)}</b>
        <span>
          {[eventKind(e) !== eventTitle(e) ? eventKind(e) : null, isMatch && e.category ? CATEGORY_LABELS[e.category] : null, e.location]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <span className="lg-trail">
        <strong>{isMatch ? e.time : e.startTime}</strong>
      </span>
    </li>
  );
}

export function Chevron() {
  return <ChevronRight size={18} aria-hidden />;
}
