import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarPlus, MapPin } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { PublicChrome } from "../Chrome";
import { eventStart, loadUpcoming } from "../data";
import { EventRow, rise, Section } from "../Parts";

export const maxDuration = 60;

export default async function OggiMinivolley() {
  const events = await loadUpcoming("all", "minivolley");
  const hero = events[0];
  return (
    <div className="lg-mini">
      <PublicChrome mini />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <div className="lg-title">
          <small>{format(new Date(), "EEEE d MMMM", { locale: it })}</small>
          <h1>Minivolley</h1>
        </div>
        {hero ? (
          <article className="lg-widget lg-rise" style={rise(0)} aria-label="Prossimo appuntamento" data-nuovo-next>
            <div className="lg-widget-top">
              <span className="lg-cap lg-cap--glass">{hero.kind === "training" && hero.isTournament ? "Prossimo torneo" : "Prossimo allenamento"}</span>
              <Countdown at={eventStart(hero)} className="lg-widget-count" />
            </div>
            <h2>{hero.kind === "match" ? hero.opponent : hero.title}</h2>
            <p className="lg-widget-meta">
              {format(parseISO(hero.date), "EEEE d MMMM", { locale: it })} · {hero.kind === "match" ? hero.time : `${hero.startTime}–${hero.endTime}`}
            </p>
            {hero.location && (
              <p className="lg-widget-meta" style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 4 }}>
                <MapPin size={14} aria-hidden /> {hero.location}
              </p>
            )}
            <div className="lg-widget-actions">
              <Link href="/minivolley/presenze" className="lg-btn lg-btn--white">
                Presenze
              </Link>
              <Link href="/minivolley/calendario.ics" className="lg-btn lg-btn--glass">
                <CalendarPlus size={18} aria-hidden /> Aggiungi
              </Link>
            </div>
          </article>
        ) : null}
        <Section title="Prossimi impegni">
          {events.length === 0 ? (
            <div className="lg-list">
              <p className="lg-empty">Nessun impegno in programma.</p>
            </div>
          ) : (
            <ul className="lg-list">
              {events.slice(0, 8).map((e) => (
                <EventRow key={e.id + e.date} e={e} />
              ))}
            </ul>
          )}
        </Section>
      </main>
    </div>
  );
}
