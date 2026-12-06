import type { CSSProperties } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarPlus, MapPin } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { PublicFooter, PublicNav } from "../Chrome";
import { eventHasPassed, expandTrainings, getUpcomingAgendaRange, sortEvents } from "@/lib/calendar";
import { getPublicCalendarData } from "@/lib/publicCalendarData";

export const maxDuration = 60;
const rise = (i: number) => ({ "--i": i }) as CSSProperties;

export default async function NuovoMinivolley() {
  const { start, end } = getUpcomingAgendaRange();
  const { trainings } = await getPublicCalendarData(format(start, "yyyy-MM-dd"), format(end, "yyyy-MM-dd"), undefined, "minivolley");
  const now = new Date();
  const events = sortEvents(expandTrainings(trainings, start, end, new Map())).filter((e) => !eventHasPassed(e, now));
  const hero = events[0];
  const agenda = events.slice(0, 8);

  return (
    <div className="lg-mini">
      <PublicNav mini />
      <section className="lg-hero">
        <div className="lg-wrap lg-hero-grid">
          <div>
            <p className="lg-eyebrow lg-rise" style={rise(0)}>
              Per le più piccole · Lignano Sabbiadoro
            </p>
            <h1 className="lg-display lg-rise" style={rise(1)}>
              Mini
              <br />
              <em>Volley</em>
            </h1>
            <p className="lg-hero-lead lg-rise" style={rise(2)}>
              Allenamenti, tornei e presenze del Minivolley: tutto quello che serve alle famiglie, in un posto solo.
            </p>
            <div className="lg-rise" style={{ ...rise(3), display: "flex", flexWrap: "wrap", gap: 10, marginTop: 24 }}>
              <Link href="/minivolley/presenze" className="lg-btn lg-btn--volt">
                Vedi le presenze
              </Link>
              <Link href="/minivolley/calendario.ics" className="lg-btn lg-btn--ghost">
                <CalendarPlus size={18} aria-hidden /> Aggiungi al calendario
              </Link>
            </div>
          </div>
          {hero ? (
            <article className="lg-board lg-rise" style={rise(4)} aria-label="Prossimo appuntamento" data-nuovo-next>
              <div className="lg-board-top">
                <span className="lg-pill lg-pill--volt">{hero.kind === "training" && hero.isTournament ? "Prossimo torneo" : "Prossimo allenamento"}</span>
                <Countdown at={`${hero.date}T${hero.kind === "match" ? hero.time : hero.startTime}`} className="lg-eyebrow" />
              </div>
              <div className="lg-board-teams" style={{ gridTemplateColumns: "1fr" }}>
                <span className="lg-board-team">{hero.kind === "match" ? hero.opponent : hero.title}</span>
              </div>
              <div className="lg-board-meta">
                <span>
                  <strong>{format(parseISO(hero.date), "EEEE d MMMM", { locale: it })}</strong> · {hero.kind === "match" ? hero.time : `${hero.startTime}–${hero.endTime}`}
                </span>
                {hero.location && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <MapPin size={14} aria-hidden /> {hero.location}
                  </span>
                )}
              </div>
            </article>
          ) : null}
        </div>
      </section>

      <section id="calendario" className="lg-section" style={{ paddingTop: 8 }}>
        <div className="lg-wrap">
          <div className="lg-section-head">
            <div>
              <p className="lg-eyebrow" style={{ color: "var(--lg-ink-3)" }}>
                Prossimi 30 giorni
              </p>
              <h2>Calendario</h2>
            </div>
          </div>
          {agenda.length === 0 ? (
            <p className="lg-card" style={{ padding: 22, color: "var(--lg-ink-2)" }}>
              Nessun impegno in programma.
            </p>
          ) : (
            <ul className="lg-agenda">
              {agenda.map((e) => {
                const d = parseISO(e.date);
                return (
                  <li key={e.id + e.date} className="lg-card lg-event" data-nuovo-event>
                    <div className={`lg-date ${e.kind === "training" && e.isTournament ? "lg-date--match" : ""}`}>
                      <div>
                        <b>{format(d, "d")}</b>
                        <br />
                        <span>{format(d, "EEE MMM", { locale: it })}</span>
                      </div>
                    </div>
                    <div>
                      <span className={`lg-pill ${e.kind === "training" && e.isTournament ? "lg-pill--volt" : ""}`}>
                        {e.kind === "training" && e.isTournament ? "Torneo" : "Allenamento"}
                      </span>
                      <h3 style={{ marginTop: 6 }}>{e.kind === "match" ? e.opponent : e.title}</h3>
                      <p>{e.location}</p>
                    </div>
                    <div className="lg-event-time">{e.kind === "match" ? e.time : e.startTime}</div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
      <PublicFooter mini />
    </div>
  );
}
