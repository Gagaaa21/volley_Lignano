import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarDays, CalendarPlus, ClipboardList, MapPin } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { todaysGreeting } from "@/lib/holidays.server";
import { getPublicAttendanceTally } from "@/lib/publicCalendarData";
import { PublicChrome } from "../Chrome";
import { HolidayStage } from "../Holidays";
import { LargeTitle } from "../LargeTitle";
import { RingCountdown } from "../RingCountdown";
import { eventStart, loadUpcoming } from "../data";
import { eventKind, eventTitle, rise } from "../Parts";
import { lg } from "../base";

export const maxDuration = 60;
// Come la home: rifatta a ogni visita, altrimenti la data, il prossimo impegno e gli auguri restano quelli dell'ultima volta.
export const dynamic = "force-dynamic";

/** Pallone stilizzato sullo sfondo dell'appuntamento in evidenza (solo decorazione). */
function Ball() {
  return (
    <span className="lgc-ball-wrap" aria-hidden>
      <svg className="lgc-ball" viewBox="0 0 100 100" fill="none" stroke="#fff" strokeWidth="3">
        <circle cx="50" cy="50" r="46" />
        <path d="M50 4c-14 16-14 76 0 92M50 4c14 16 14 76 0 92M6 38c30 10 58 10 88 0M6 62c30-10 58-10 88 0" />
      </svg>
    </span>
  );
}

export default async function OggiMinivolley() {
  const [events, tally, greeting] = await Promise.all([
    loadUpcoming("all", "minivolley"),
    getPublicAttendanceTally("minivolley").catch(() => []),
    todaysGreeting(),
  ]);
  const hero = events[0];
  const sheet = (e: (typeof events)[number]) => `${lg("/minivolley/calendario")}?month=${e.date.slice(0, 7)}&day=${e.date}&e=${encodeURIComponent(`${e.id}|${e.date}`)}`;
  const best = tally.reduce((m, r) => Math.max(m, r.count), 0);
  return (
    <div className="lg-mini">
      <PublicChrome mini />
      <main className="lg-col lg-page" style={{ paddingTop: 12 }}>
        <LargeTitle title="Minivolley" eyebrow={format(new Date(), "EEEE d MMMM", { locale: it })} />
        {greeting && (
          <section className="lgn-card" aria-label="Auguri">
            <HolidayStage greeting={greeting} />
          </section>
        )}
        <div className="lgc-grid">
          {hero ? (
            <article className="lg-widget lgc-hero lg-rise" style={rise(0)} aria-label="Prossimo appuntamento" data-nuovo-next>
              <Ball />
              <div className="lg-widget-top">
                <span className="lg-cap lg-cap--glass">{hero.kind === "training" && hero.isTournament ? "Prossimo torneo" : "Prossimo allenamento"}</span>
                <Countdown at={eventStart(hero)} className="lg-widget-count" />
              </div>
              <h2>{hero.kind === "match" ? hero.opponent : hero.title}</h2>
              <RingCountdown at={eventStart(hero)} />
              <p className="lg-widget-meta">
                <span className="lg-first">{format(parseISO(hero.date), "EEEE d MMMM", { locale: it })}</span> · {hero.kind === "match" ? hero.time : `${hero.startTime}–${hero.endTime}`}
              </p>
              {hero.location && (
                <p className="lg-widget-meta" style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 5, marginTop: 0 }}>
                  <MapPin size={14} aria-hidden /> {hero.location}
                </p>
              )}
              <div className="lg-widget-actions">
                <Link href="/minivolley/calendario.ics" className="lg-btn lg-btn--white">
                  <CalendarPlus size={18} aria-hidden /> Aggiungi
                </Link>
              </div>
            </article>
          ) : (
            <div className="lg-state lgc-wide">
              <h2>Nessun impegno in programma</h2>
              <p>Quando lo staff inserisce un allenamento o un torneo compare qui.</p>
            </div>
          )}

          <Link href={lg("/minivolley/presenze")} className="lgc-tile lg-rise" style={rise(1)}>
            <span className="lgc-tile-cat">
              Presenze <ClipboardList size={18} aria-hidden />
            </span>
            <span className="lgc-rank">
              <b>{tally.length}</b>
              <span>iscritti</span>
            </span>
            <span className="lgc-tile-rec">{best ? `Record: ${best} presenze` : "Nessuna presenza ancora"}</span>
          </Link>
          <Link href={lg("/minivolley/calendario")} className="lgc-tile lg-rise" style={rise(1)}>
            <span className="lgc-tile-cat">
              Calendario <CalendarDays size={18} aria-hidden />
            </span>
            <span className="lgc-rank">
              <b>{events.length}</b>
              <span>in arrivo</span>
            </span>
            <span className="lgc-tile-rec">Allenamenti e tornei</span>
          </Link>

          <section className="lgc-card lgc-wide lg-rise" style={rise(2)} aria-label="Prossimi impegni">
            <div className="lgc-head">
              <h2>Prossimi impegni</h2>
              <Link href={lg("/minivolley/calendario")}>Calendario</Link>
            </div>
            {events.length === 0 ? (
              <p className="lgc-empty">Nessun impegno in programma.</p>
            ) : (
              <div className="lgc-time">
                {events.slice(0, 6).map((e) => (
                  <Link key={e.id + e.date} href={sheet(e)} scroll={false} prefetch={false} className="lgc-tl" data-kind={e.kind} data-nuovo-event>
                    <time>{e.kind === "match" ? e.time : e.startTime}</time>
                    <span>
                      <b>{eventTitle(e)}</b>
                      <small>
                        {[format(parseISO(e.date), "EEE d MMM", { locale: it }), !eventTitle(e).toLowerCase().includes(eventKind(e).toLowerCase()) ? eventKind(e) : null, e.location].filter(Boolean).join(" · ")}
                      </small>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
