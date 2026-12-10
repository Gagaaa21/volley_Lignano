import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { ChevronRight, MapPin } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/category";
import { eventHasPassed } from "@/lib/calendar";
import type { CalendarEvent } from "@/lib/types";
import { logoKey, type LogoMap } from "./logoKey";
import { eventKind, eventTitle, relativeDay } from "./Parts";
import { TeamBadge } from "./TeamBadge";

/**
 * L'agenda come un palinsesto: a sinistra il giorno (resta in vista mentre si scorre quel giorno), a destra gli impegni.
 * Le partite sono biglietti nel colore della squadra, gli allenamenti righe leggere.
 */
export function AgendaDay({
  day,
  events,
  hrefOf,
  logos,
  today,
}: {
  day: string;
  events: CalendarEvent[];
  hrefOf: (e: CalendarEvent) => string;
  logos: LogoMap;
  today: Date;
}) {
  const d = parseISO(day);
  const near = relativeDay(day, today);
  return (
    <div className="lgk-day" data-day={day} data-near={near === "Oggi" || near === "Domani" ? near : undefined}>
      <h2 className="lgk-date">
        <span className="sr-only">{format(d, "EEEE d MMMM", { locale: it })}</span>
        <b aria-hidden>{format(d, "d")}</b>
        <span aria-hidden>{near === "Oggi" || near === "Domani" ? near : format(d, "EEE", { locale: it })}</span>
        <small aria-hidden>{format(d, "MMM", { locale: it })}</small>
      </h2>
      <ul className="lgk-events">
        {events.map((e) => (
          <li key={e.id + e.date}>
            <AgendaItem e={e} href={hrefOf(e)} logos={logos} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function AgendaItem({ e, href, logos }: { e: CalendarEvent; href: string; logos: LogoMap }) {
  const past = eventHasPassed(e, new Date()) ? "" : undefined;
  if (e.kind === "training") {
    return (
      <Link href={href} scroll={false} prefetch={false} className="lgk-ev" data-kind="training" data-past={past} data-nuovo-event>
        <span className="lgk-ev-time">
          <b>{e.startTime}</b>
          <small>{e.endTime}</small>
        </span>
        <span className="lgk-ev-body">
          <b>{e.title}</b>
          <small>{e.location}</small>
        </span>
        <ChevronRight size={18} aria-hidden />
      </Link>
    );
  }
  const played = e.resultSetsWon !== null && e.resultSetsLost !== null;
  const won = played && e.resultSetsWon! > e.resultSetsLost!;
  return (
    <Link
      href={href}
      scroll={false}
      prefetch={false}
      className="lgk-ev"
      data-kind="match"
      data-cat={e.category ?? undefined}
      data-past={past}
      data-nuovo-event
    >
      <span className="lgk-ev-top">
        <span>
          {eventKind(e)}
          {e.category ? ` · ${CATEGORY_LABELS[e.category]}` : ""}
          {!e.isTournament ? ` · ${e.isHome ? "in casa" : "in trasferta"}` : ""}
        </span>
        {played ? (
          <span className="lgk-ev-res" data-won={won} aria-label={`${won ? "Vinta" : "Persa"} ${e.resultSetsWon} a ${e.resultSetsLost}`}>
            {won ? "Vinta" : "Persa"} {e.resultSetsWon}–{e.resultSetsLost}
          </span>
        ) : (
          <b className="lgk-ev-clock">{e.time}</b>
        )}
      </span>
      <span className="lgk-ev-match">
        {!e.isTournament && <TeamBadge name={e.opponent} src={logos[logoKey(e.category, e.opponent)]} size="md" />}
        <b>{eventTitle(e)}</b>
      </span>
      {e.location && (
        <span className="lgk-ev-where">
          <MapPin size={14} aria-hidden /> {e.location}
        </span>
      )}
    </Link>
  );
}
