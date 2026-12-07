import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarPlus, FileDown, MapPin } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { FileLink } from "@/components/files/FileLink";
import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicRecentResults, getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { PublicChrome } from "./Chrome";
import { LargeTitle } from "./LargeTitle";
import { RingCountdown } from "./RingCountdown";
import { eventStart, loadUpcoming, norm } from "./data";
import { CatPill, eventKind, eventTitle, rise } from "./Parts";
import { lg } from "./base";

export const maxDuration = 60;
// La pagina non legge indirizzo né cookie: senza questo Next la costruirebbe una volta sola e «Lunedì 7 dicembre», la partita in
// evidenza e «Prossimi impegni» resterebbero quelli del giorno della pubblicazione. Ogni visita la rifà; i dati restano in cache.
export const dynamic = "force-dynamic";

/** Pallone stilizzato sullo sfondo della partita in evidenza (solo decorazione). */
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
        <div className="lgc-grid">
          {hero ? (
            <article className="lg-widget lgc-hero lg-rise" style={rise(0)} aria-label="Prossimo appuntamento" data-nuovo-next>
              <Ball />
              <div className="lg-widget-top">
                <span className="lg-cap lg-cap--glass">{hero.kind === "match" ? "Prossima partita" : "Prossimo allenamento"}</span>
                <Countdown at={eventStart(hero)} className="lg-widget-count" />
              </div>
              <h2>
                {hero.kind === "match" && !hero.isTournament ? (hero.isHome ? "Lignano" : hero.opponent) : hero.kind === "match" ? hero.opponent : hero.title}
                {hero.kind === "match" && !hero.isTournament && <small>contro {hero.isHome ? hero.opponent : "Lignano"}</small>}
              </h2>
              <RingCountdown at={eventStart(hero)} />
              <p className="lg-widget-meta">
                <span className="lg-first">{format(parseISO(hero.date), "EEEE d MMMM", { locale: it })}</span> · {hero.kind === "match" ? hero.time : hero.startTime}
                {hero.kind === "match" && hero.category ? ` · ${CATEGORY_LABELS[hero.category]}` : ""}
              </p>
              {hero.location && (
                <p className="lg-widget-meta" style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", gap: 5, marginTop: 0 }}>
                  <MapPin size={14} aria-hidden /> {hero.location}
                </p>
              )}
              <div className="lg-widget-actions">
                {/* FileLink e non un link semplice: nell'app sulla schermata Home dell'iPhone un file si apre nella stessa finestra,
                    senza «indietro» e senza salvataggio. */}
                <FileLink href="/calendario.ics" sheetTitle="Calendario Volley Lignano" className="lg-btn lg-btn--white">
                  <CalendarPlus size={18} aria-hidden /> Aggiungi
                </FileLink>
              </div>
            </article>
          ) : (
            <div className="lg-state lgc-wide">
              <h2>Nessun impegno in programma</h2>
              <p>Quando lo staff inserisce un allenamento o una partita compare qui.</p>
            </div>
          )}

          <section className="lgc-card lgc-wide lg-rise" style={rise(1)} aria-label="Prossimi impegni">
            <div className="lgc-head">
              <h2>Prossimi impegni</h2>
              <Link href={lg("/calendario")}>Calendario</Link>
            </div>
            {events.length === 0 ? (
              <p className="lgc-empty">Nessun impegno in programma.</p>
            ) : (
              <div className="lgc-time">
                {events.slice(0, 4).map((e) => (
                  <Link key={e.id + e.date} href={sheet(e)} scroll={false} prefetch={false} className="lgc-tl" data-kind={e.kind} data-nuovo-event data-cat={e.kind === "match" ? e.category : undefined}>
                    <time>{e.kind === "match" ? e.time : e.startTime}</time>
                    <span>
                      <b>{eventTitle(e)}</b>
                      <small>
                        {[format(parseISO(e.date), "EEE d MMM", { locale: it }), !eventTitle(e).toLowerCase().includes(eventKind(e).toLowerCase()) ? eventKind(e) : null, e.kind === "match" && e.category ? CATEGORY_LABELS[e.category] : null, e.location]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {(["U14", "U15"] as Category[]).map((c) => {
            const rec = records.find((r) => r.category === c);
            const table = standings.find((s) => s.category === c);
            const aliases = new Set((table?.teamAliases ?? []).map(norm));
            const mine = table?.rows.find((row) => aliases.has(norm(row.team)));
            const played = rec ? rec.wins + rec.losses : 0;
            const filled = played ? Math.max(rec!.wins ? 1 : 0, Math.round((7 * rec!.wins) / played)) : 0;
            return (
              <Link key={c} href={`${lg("/classifica")}?cat=${c}`} className="lgc-tile lg-rise" style={rise(2)} data-nuovo-team={c} data-cat={c}>
                <span className="lgc-tile-cat">
                  {CATEGORY_LABELS[c]} <CatPill category={c} />
                </span>
                <span className="lgc-rank">
                  {mine ? (
                    <>
                      <b>{mine.position}</b>
                      <sup>°</sup>
                      <span>posto</span>
                    </>
                  ) : (
                    <span>Classifica</span>
                  )}
                </span>
                <span className="lgc-segs" aria-hidden>
                  {Array.from({ length: 7 }, (_, i) => (
                    <i key={i} data-on={i < filled ? "" : undefined} />
                  ))}
                </span>
                <span className="lgc-tile-rec">{rec ? `${rec.wins} vinte · ${rec.losses} perse` : "Nessuna partita giocata"}</span>
              </Link>
            );
          })}

          <section className="lgc-card lgc-wide lg-rise" style={rise(2)} aria-label="Ultimi risultati">
            <div className="lgc-head">
              <h2>Ultimi risultati</h2>
              <Link href={lg("/calendario")}>Calendario</Link>
            </div>
            {results.length === 0 ? (
              <p className="lgc-empty">Ancora nessun risultato.</p>
            ) : (
              <ul>
                {results.slice(0, 4).map((r) => {
                  const won = r.resultSetsWon > r.resultSetsLost;
                  return (
                    <li key={r.id} className="lgc-res" data-nuovo-result>
                      <span className="lgc-vp" data-won={won} aria-label={won ? "Vinta" : "Persa"}>
                        {won ? "V" : "P"}
                      </span>
                      <span>
                        <b>{r.isHome ? `Lignano – ${r.opponent}` : `${r.opponent} – Lignano`}</b>
                        <small>{format(parseISO(r.date), "d MMMM", { locale: it })}</small>
                      </span>
                      <strong className="lgc-score">
                        {r.resultSetsWon}–{r.resultSetsLost}
                      </strong>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <FileLink href="/calendario-partite.pdf" sheetTitle="Calendario partite · Volley Lignano" className="lg-btn lg-btn--tinted lg-btn--block lgc-wide lgc-wide--full">
            <FileDown size={18} aria-hidden /> Scarica le partite (PDF)
          </FileLink>
        </div>
      </main>
    </>
  );
}
