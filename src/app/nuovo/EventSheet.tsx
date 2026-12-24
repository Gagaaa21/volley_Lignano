import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarClock, Home, MapPin, Plane, X } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/category";
import type { CalendarEvent } from "@/lib/types";
import type { MonthData } from "./data";
import { CatPill, eventKind, eventTitle } from "./Parts";
import { TeamBadge } from "./TeamBadge";
import { EventCalendarButton } from "./EventCalendarButton";
import { logoKey, type LogoMap } from "./logoKey";
import { DirectionsLink, SheetEscape, ShareButton } from "./Extras";
import { PosterButton, SheetDrag } from "./Mobile";

const STATUS: Record<string, string> = { present: "Presente", absent_justified: "Assente giustificata", absent_unjustified: "Assente", absent: "Assente" };

/** Il dettaglio di un evento come foglio che sale dal basso: le stesse informazioni pubbliche del calendario di oggi (nessuna nuova). */
export function EventSheet({ event, data, closeHref, logos }: { event: CalendarEvent; data: MonthData; closeHref: string; logos?: LogoMap }) {
  const isMatch = event.kind === "match";
  const plan = event.kind === "training" ? data.plans[event.id] : undefined;
  const att = event.kind === "training" ? data.attendance[event.id] : undefined;
  const callUps = isMatch ? data.callUps[event.id] : undefined;
  const when = `${format(parseISO(event.date), "EEEE d MMMM", { locale: it })} · ${isMatch ? event.time : `${event.startTime}–${event.endTime}`}`;
  return (
    <div className="lg-sheet-wrap" role="dialog" aria-modal="true" aria-label={eventTitle(event)} data-nuovo-sheet>
      <Link href={closeHref} scroll={false} prefetch={false} className="lg-sheet-close" aria-label="Chiudi" />
      <SheetEscape closeHref={closeHref} />
      <SheetDrag closeHref={closeHref} />
      <div className="lg-sheet">
        <div className="lg-grabber" aria-hidden />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", gap: 12 }}>
          <div style={{ minWidth: 0 }}>
            <div className="lg-chips" style={{ marginBottom: 8 }}>
              <span className="lg-cap lg-cap--blue">{eventKind(event)}</span>
              {isMatch && <CatPill category={event.category} />}
            </div>
            {isMatch && !event.isTournament ? (
              <div className="lgt-vs" data-cat={event.category ?? undefined}>
                <TeamBadge name={event.isHome ? "Volley Lignano" : event.opponent} ours={event.isHome} src={event.isHome ? null : logos?.[logoKey(event.category, event.opponent)]} size="lg" />
                <span aria-hidden>vs</span>
                <TeamBadge name={event.isHome ? event.opponent : "Volley Lignano"} ours={!event.isHome} src={event.isHome ? logos?.[logoKey(event.category, event.opponent)] : null} size="lg" />
              </div>
            ) : null}
            <h2>{eventTitle(event)}</h2>
          </div>
          <Link href={closeHref} scroll={false} prefetch={false} className="lg-iconbtn" aria-label="Chiudi">
            <X size={20} aria-hidden />
          </Link>
        </div>
        <div className="lg-list" style={{ marginTop: 16 }}>
          <div className="lg-row">
            <span className="lg-body"><b style={{ display: "flex", gap: 8, alignItems: "center" }}><CalendarClock size={16} aria-hidden /> <span className="lg-first">{when}</span></b></span>
          </div>
          {event.location && (
            <div className="lg-row">
              <span className="lg-body"><b style={{ display: "flex", gap: 8, alignItems: "center" }}><MapPin size={16} aria-hidden /> {event.location}</b></span>
            </div>
          )}
          {isMatch && (
            <div className="lg-row">
              <span className="lg-body">
                <b style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  {event.isHome ? <Home size={16} aria-hidden /> : <Plane size={16} aria-hidden />} {event.isHome ? "In casa" : "In trasferta"}
                  {event.category ? ` · ${CATEGORY_LABELS[event.category]}` : ""}
                </b>
                {event.meetingTime && <span>Ritrovo alle {event.meetingTime}{event.meetingLocation ? ` · ${event.meetingLocation}` : ""}</span>}
              </span>
            </div>
          )}
        </div>
        {event.kind === "training" && event.usual && (
          <p className="lg-note" style={{ marginTop: 12 }} data-training-changed>
            Orario e luogo cambiati solo per questo giorno. Di solito: {event.usual.startTime}–{event.usual.endTime} · {event.usual.location}
          </p>
        )}
        {/* Arrivare e far sapere: le mappe per il luogo, il foglio di condivisione del telefono per l'appuntamento. */}
        <div className="lgx-sheet-actions">
          {event.location && (
            <DirectionsLink location={event.location} className="lg-btn lg-btn--tinted">
              Indicazioni
            </DirectionsLink>
          )}
          <ShareButton title={eventTitle(event)} text={`${eventTitle(event)} — ${when}${event.location ? ` · ${event.location}` : ""}`} className="lg-btn lg-btn--tinted">
            Condividi
          </ShareButton>
          <EventCalendarButton event={event} className="lg-btn lg-btn--tinted" />
          {/* L'immagine della partita da mandare nei gruppi: la locandina prima, il risultato dopo. */}
          {isMatch && !event.isTournament && (
            <PosterButton eventId={event.id} date={event.date} name={`${eventTitle(event)} ${event.date}`}>
              {event.resultSetsWon !== null ? "Immagine" : "Locandina"}
            </PosterButton>
          )}
        </div>
        {isMatch && event.resultSetsWon !== null && event.resultSetsLost !== null && (
          <section className="lg-sec">
            <div className="lg-sec-head"><h2>Risultato</h2></div>
            <div className="lg-list"><div className="lg-row"><span className="lg-body" data-won={event.resultSetsWon > event.resultSetsLost}><b>{event.resultSetsWon > event.resultSetsLost ? "Vinta" : "Persa"} {event.resultSetsWon}–{event.resultSetsLost}</b>{event.setScores && <span>{event.setScores.map((s) => `${s.us}-${s.them}`).join(" · ")}</span>}</span></div></div>
          </section>
        )}
        {event.notes && (
          <section className="lg-sec">
            <div className="lg-sec-head"><h2>Note</h2></div>
            <div className="lg-block"><p>{event.notes}</p></div>
          </section>
        )}
        {callUps && (
          <section className="lg-sec">
            <div className="lg-sec-head"><h2>Convocate · {callUps.length}</h2></div>
            <div className="lg-names">{callUps.map((n) => <span key={n} className="lg-chip">{n}</span>)}</div>
          </section>
        )}
        {plan && (
          <section className="lg-sec">
            <div className="lg-sec-head"><h2>Scheda · {plan.title}</h2></div>
            <div style={{ display: "grid", gap: 8 }}>
              {plan.blocks.map((b) => (
                <div key={b.id} className="lg-block"><b>{b.title} · {b.durationMinutes}′</b><p>{b.content}</p></div>
              ))}
            </div>
          </section>
        )}
        {att && att.length > 0 && (
          <section className="lg-sec">
            <div className="lg-sec-head"><h2>Presenze · {att.filter((r) => r.status === "present").length}/{att.length}</h2></div>
            <div className="lg-list">
              {att.map((r) => (
                <div key={r.fullName} className="lg-row"><span className="lg-body"><b>{r.fullName}</b></span><span className="lg-trail"><span className={`lg-cap ${r.status === "present" ? "lg-cap--win" : "lg-cap--warn"}`}>{STATUS[r.status] ?? r.status}</span></span></div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
