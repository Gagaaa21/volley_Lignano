import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { ChevronRight } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/category";
import type { CalendarEvent, Category } from "@/lib/types";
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
  return e.isHome ? `Lignano – ${e.opponent}` : `${e.opponent} – Lignano`;
}

export function eventKind(e: CalendarEvent) {
  if (e.kind === "training") return e.isTournament ? "Torneo" : "Allenamento";
  return e.isTournament ? "Torneo" : e.isFriendly ? "Amichevole" : "Partita";
}

/** Una riga di calendario: giorno a sinistra, titolo e luogo, ora a destra. Con `href` tutta la riga si tocca. */
export function EventRow({ e, href }: { e: CalendarEvent; href?: string }) {
  const d = parseISO(e.date);
  const isMatch = e.kind === "match";
  const cat = isMatch ? e.category : null;
  const inner = (
    <>
      <span className={`lg-lead ${isMatch ? "lg-lead--match" : ""}`}>
        <div>
          <b>{format(d, "d")}</b>
          <span>{format(d, "EEE", { locale: it })}</span>
        </div>
      </span>
      <span className="lg-body">
        <b>{eventTitle(e)}</b>
        <span>
          {[!eventTitle(e).toLowerCase().includes(eventKind(e).toLowerCase()) ? eventKind(e) : null, cat ? CATEGORY_LABELS[cat] : null, e.location].filter(Boolean).join(" · ")}
        </span>
      </span>
      <span className="lg-trail">
        <strong>{isMatch ? e.time : e.startTime}</strong>
        {href && <Chevron />}
      </span>
    </>
  );
  return href ? (
    <Link href={href} scroll={false} prefetch={false} className="lg-row" data-nuovo-event data-cat={cat ?? undefined}>
      {inner}
    </Link>
  ) : (
    <li className="lg-row" data-nuovo-event data-cat={cat ?? undefined}>
      {inner}
    </li>
  );
}

export function Chevron() {
  return <ChevronRight size={18} aria-hidden />;
}
