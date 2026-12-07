import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarPlus, FileDown, MapPin, Radio } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicRecentResults, getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { PublicChrome } from "./Chrome";
import { LargeTitle } from "./LargeTitle";
import { eventStart, loadUpcoming, norm } from "./data";
import { CatPill, Chevron, EventRow, rise, Section } from "./Parts";
import { lg } from "./base";

export const maxDuration = 60;

export default async function Oggi() {
  const [events, results, records, standings] = await Promise.all([
    loadUpcoming("all"),
    getPublicRecentResults(),
    getPublicSeasonRecord(),
    getPublicStandings(),
  ]);
  const nextMatch = events.find((e) => e.kind === "match");
  const hero = nextMatch ?? events[0];
  const sheet = (e: (typeof events)[number]) => `${lg("/calendario")}?month=${e.date.slice(0, 7)}&day=${e.date}&e=${encodeURIComponent(`${e.id}|${e.date}`)}`;

  return (
    <>
      <PublicChrome />
      <main className="lg-col lg-page" style={{ paddingTop: 12 }}>
        <LargeTitle title="Volley Lignano" eyebrow={format(new Date(), "EEEE d MMMM", { locale: it })} />
        <div className="lg-split" style={{ marginTop: 8 }}>
          <div className="lg-stack lg-sticky">
            {hero ? (
              <article className="lg-widget lg-rise" style={rise(0)} aria-label="Prossimo appuntamento" data-nuovo-next>
                <div className="lg-widget-top">
                  <span className="lg-cap lg-cap--glass">{hero.kind === "match" ? "Prossima partita" : "Prossimo allenamento"}</span>
                  <Countdown at={eventStart(hero)} className="lg-widget-count" />
                </div>
                <h2>{hero.kind === "match" ? (hero.isHome ? `Lignano – ${hero.opponent}` : `${hero.opponent} – Lignano`) : hero.title}</h2>
                <p className="lg-widget-meta">
                  <span className="lg-first">{format(parseISO(hero.date), "EEEE d MMMM", { locale: it })}</span> · {hero.kind === "match" ? hero.time : hero.startTime}
                  {hero.kind === "match" && hero.category ? ` · ${CATEGORY_LABELS[hero.category]}` : ""}
                </p>
                {hero.location && (
                  <p className="lg-widget-meta" style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 4 }}>
                    <MapPin size={14} aria-hidden /> {hero.location}
                  </p>
                )}
                <div className="lg-widget-actions">
                  <Link href={lg("/diretta")} className="lg-btn lg-btn--white">
                    <Radio size={18} aria-hidden /> Diretta
                  </Link>
                  <Link href="/calendario.ics" className="lg-btn lg-btn--glass">
                    <CalendarPlus size={18} aria-hidden /> Aggiungi
                  </Link>
                </div>
              </article>
            ) : (
              <div className="lg-state">
                <h2>Nessun impegno in programma</h2>
                <p>Quando lo staff inserisce un allenamento o una partita compare qui.</p>
              </div>
            )}

            <Section title="Le squadre">
              <ul className="lg-list">
                {(["U14", "U15"] as Category[]).map((c) => {
                  const rec = records.find((r) => r.category === c);
                  const table = standings.find((s) => s.category === c);
                  const aliases = new Set((table?.teamAliases ?? []).map(norm));
                  const mine = table?.rows.find((row) => aliases.has(norm(row.team)));
                  return (
                    <Link key={c} href={`${lg("/classifica")}?cat=${c}`} className="lg-row" data-nuovo-team={c} data-cat={c}>
                      <span className="lg-body">
                        <b style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          {CATEGORY_LABELS[c]} <CatPill category={c} />
                        </b>
                        <span>{rec ? `${rec.wins} vinte · ${rec.losses} perse · set ${rec.setsWon}-${rec.setsLost}` : "Nessuna partita giocata"}</span>
                      </span>
                      <span className="lg-trail">
                        {mine && <strong>{mine.position}°</strong>}
                        <Chevron />
                      </span>
                    </Link>
                  );
                })}
              </ul>
            </Section>
          </div>

          <div className="lg-stack">
            <Section title="Ultimi risultati" href={lg("/calendario")} more="Calendario">
              {results.length === 0 ? (
                <div className="lg-list"><p className="lg-empty">Ancora nessun risultato.</p></div>
              ) : (
                <ul className="lg-list">
                  {results.slice(0, 4).map((r) => {
                    const won = r.resultSetsWon > r.resultSetsLost;
                    return (
                      <li key={r.id} className="lg-row" data-nuovo-result>
                        <span className="lg-body">
                          <b>{r.isHome ? `Lignano – ${r.opponent}` : `${r.opponent} – Lignano`}</b>
                          <span>{format(parseISO(r.date), "d MMMM", { locale: it })}</span>
                        </span>
                        <span className="lg-trail">
                          <span className={`lg-cap ${won ? "lg-cap--win" : "lg-cap--loss"}`}>{won ? "Vinta" : "Persa"}</span>
                          <strong>{r.resultSetsWon}–{r.resultSetsLost}</strong>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Section>

            <Section title="Prossimi impegni" href={lg("/calendario")} more="Calendario">
              {events.length === 0 ? (
                <div className="lg-list"><p className="lg-empty">Nessun impegno in programma.</p></div>
              ) : (
                <div className="lg-list">
                  {events.slice(0, 4).map((e) => (
                    <EventRow key={e.id + e.date} e={e} href={sheet(e)} />
                  ))}
                </div>
              )}
            </Section>

            <a href="/calendario-partite.pdf" className="lg-btn lg-btn--tinted lg-btn--block">
              <FileDown size={18} aria-hidden /> Scarica le partite (PDF)
            </a>
          </div>
        </div>
      </main>
    </>
  );
}
