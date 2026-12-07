import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarPlus, ClipboardList, MapPin } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { PublicChrome } from "../Chrome";
import { LargeTitle } from "../LargeTitle";
import { eventStart, loadUpcoming } from "../data";
import { EventRow, rise, Section } from "../Parts";
import { lg } from "../base";

export const maxDuration = 60;

export default async function OggiMinivolley() {
  const events = await loadUpcoming("all", "minivolley");
  const hero = events[0];
  const sheet = (e: (typeof events)[number]) => `${lg("/minivolley/calendario")}?month=${e.date.slice(0, 7)}&day=${e.date}&e=${encodeURIComponent(`${e.id}|${e.date}`)}`;
  return (
    <div className="lg-mini">
      <PublicChrome mini />
      <main className="lg-col lg-page" style={{ paddingTop: 12 }}>
        <LargeTitle title="Minivolley" eyebrow={format(new Date(), "EEEE d MMMM", { locale: it })} />
        <div className="lg-split" style={{ marginTop: 8 }}>
          <div className="lg-stack lg-sticky">
            {hero ? (
              <article className="lg-widget lg-rise" style={rise(0)} aria-label="Prossimo appuntamento" data-nuovo-next>
                <div className="lg-widget-top">
                  <span className="lg-cap lg-cap--glass">{hero.kind === "training" && hero.isTournament ? "Prossimo torneo" : "Prossimo allenamento"}</span>
                  <Countdown at={eventStart(hero)} className="lg-widget-count" />
                </div>
                <h2>{hero.kind === "match" ? hero.opponent : hero.title}</h2>
                <p className="lg-widget-meta">
                  <span className="lg-first">{format(parseISO(hero.date), "EEEE d MMMM", { locale: it })}</span> · {hero.kind === "match" ? hero.time : `${hero.startTime}–${hero.endTime}`}
                </p>
                {hero.location && (
                  <p className="lg-widget-meta" style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 4 }}>
                    <MapPin size={14} aria-hidden /> {hero.location}
                  </p>
                )}
                <div className="lg-widget-actions">
                  <Link href={lg("/minivolley/presenze")} className="lg-btn lg-btn--white">
                    <ClipboardList size={18} aria-hidden /> Presenze
                  </Link>
                  <Link href="/minivolley/calendario.ics" className="lg-btn lg-btn--glass">
                    <CalendarPlus size={18} aria-hidden /> Aggiungi
                  </Link>
                </div>
              </article>
            ) : (
              <div className="lg-state">
                <h2>Nessun impegno in programma</h2>
                <p>Quando lo staff inserisce un allenamento o un torneo compare qui.</p>
              </div>
            )}
          </div>
          <div className="lg-stack">
            <Section title="Prossimi impegni" href={lg("/minivolley/calendario")} more="Calendario">
              {events.length === 0 ? (
                <div className="lg-list"><p className="lg-empty">Nessun impegno in programma.</p></div>
              ) : (
                <div className="lg-list">
                  {events.slice(0, 8).map((e) => (
                    <EventRow key={e.id + e.date} e={e} href={sheet(e)} />
                  ))}
                </div>
              )}
            </Section>
          </div>
        </div>
      </main>
    </div>
  );
}
