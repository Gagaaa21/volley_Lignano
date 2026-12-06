import type { CSSProperties } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { ArrowRight, CalendarPlus, MapPin, Radio, Trophy } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { PublicFooter, PublicNav } from "./Chrome";
import { CATEGORY_LABELS } from "@/lib/category";
import {
  eventHasPassed,
  expandTrainings,
  getUpcomingAgendaRange,
  matchesToEvents,
  sortEvents,
} from "@/lib/calendar";
import {
  getPublicCalendarData,
  getPublicRecentResults,
  getPublicSeasonRecord,
  getPublicStandings,
} from "@/lib/publicCalendarData";
import type { CalendarEvent, Category } from "@/lib/types";

export const maxDuration = 60;

const CATS: { key: "all" | Category; label: string }[] = [
  { key: "all", label: "Tutte" },
  { key: "U14", label: "Under 14" },
  { key: "U15", label: "Under 15" },
];

const rise = (i: number) => ({ "--i": i }) as CSSProperties;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function eventStart(e: CalendarEvent) {
  return `${e.date}T${e.kind === "match" ? e.time : e.startTime}`;
}

export default async function NuovaHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const cat: "all" | Category = params.cat === "U14" || params.cat === "U15" ? params.cat : "all";
  const filter = cat === "all" ? undefined : cat;

  const { start, end } = getUpcomingAgendaRange();
  const [{ trainings, matches }, results, records, standings] = await Promise.all([
    getPublicCalendarData(format(start, "yyyy-MM-dd"), format(end, "yyyy-MM-dd"), filter),
    getPublicRecentResults(filter),
    getPublicSeasonRecord(),
    getPublicStandings(),
  ]);

  const now = new Date();
  const events = sortEvents([...expandTrainings(trainings, start, end, new Map()), ...matchesToEvents(matches)]).filter(
    (e) => !eventHasPassed(e, now),
  );
  const nextMatch = events.find((e): e is Extract<CalendarEvent, { kind: "match" }> => e.kind === "match");
  const hero = nextMatch ?? events[0];
  const agenda = events.slice(0, 8);

  const shownStandings = standings.filter((s) => cat === "all" || s.category === cat);

  return (
    <>
      <PublicNav />

      {/* ---------- Hero ---------- */}
      <section className="lg-hero">
        <div className="lg-wrap lg-hero-grid">
          <div>
            <p className="lg-eyebrow lg-rise" style={{ ...rise(0), color: "var(--lg-sky-300)" }}>
              Settore giovanile femminile · Lignano Sabbiadoro
            </p>
            <h1 className="lg-display lg-rise" style={rise(1)}>
              Volley
              <br />
              <em>Lignano</em>
            </h1>
            <p className="lg-hero-lead lg-rise" style={rise(2)}>
              Under 14 e Under 15: allenamenti, partite, convocazioni e risultati, sempre aggiornati dallo staff.
            </p>
            <div className="lg-rise" style={{ ...rise(3), display: "flex", flexWrap: "wrap", gap: 10, marginTop: 24 }}>
              <Link href="/diretta" className="lg-btn lg-btn--volt">
                <Radio size={18} aria-hidden /> Segui la diretta
              </Link>
              <Link href="/calendario.ics" className="lg-btn lg-btn--ghost">
                <CalendarPlus size={18} aria-hidden /> Aggiungi al calendario
              </Link>
            </div>
          </div>

          {hero ? (
            <article className="lg-board lg-rise" style={rise(4)} aria-label="Prossimo appuntamento" data-nuovo-next>
              <div className="lg-board-top">
                <span className="lg-pill lg-pill--volt">{hero.kind === "match" ? "Prossima partita" : "Prossimo allenamento"}</span>
                <Countdown at={eventStart(hero)} className="lg-eyebrow" />
              </div>
              {hero.kind === "match" ? (
                <div className="lg-board-teams">
                  <span className="lg-board-team">{hero.isHome ? "Lignano" : hero.opponent}</span>
                  <span className="lg-board-vs">VS</span>
                  <span className="lg-board-team">{hero.isHome ? hero.opponent : "Lignano"}</span>
                </div>
              ) : (
                <div className="lg-board-teams" style={{ gridTemplateColumns: "1fr" }}>
                  <span className="lg-board-team">{hero.title}</span>
                </div>
              )}
              <div className="lg-board-meta">
                <span>
                  <strong>{format(parseISO(hero.date), "EEEE d MMMM", { locale: it })}</strong> ·{" "}
                  {hero.kind === "match" ? hero.time : hero.startTime}
                </span>
                {hero.location && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <MapPin size={14} aria-hidden /> {hero.location}
                  </span>
                )}
                {hero.kind === "match" && hero.category && <span>{CATEGORY_LABELS[hero.category]}</span>}
              </div>
            </article>
          ) : null}
        </div>
      </section>

      {/* ---------- Risultati ---------- */}
      <section id="risultati" className="lg-section" style={{ paddingBlock: "8px 24px" }}>
        <div className="lg-wrap">
          <div className="lg-section-head">
            <div>
              <p className="lg-eyebrow">Ultime partite</p>
              <h2>Risultati</h2>
            </div>
            <nav className="lg-seg" aria-label="Categoria">
              {CATS.map((c) => (
                <Link key={c.key} href={c.key === "all" ? "/nuovo" : `/nuovo?cat=${c.key}`} aria-current={cat === c.key} scroll={false}>
                  {c.label}
                </Link>
              ))}
            </nav>
          </div>
          {results.length === 0 ? (
            <p className="lg-card" style={{ padding: 22, color: "var(--lg-ink-2)" }}>
              Ancora nessun risultato in questa categoria.
            </p>
          ) : (
            <ul className="lg-strip">
              {results.map((r) => {
                const won = r.resultSetsWon > r.resultSetsLost;
                return (
                  <li key={r.id} className="lg-card lg-result" data-nuovo-result>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className={`lg-pill ${won ? "lg-pill--win" : "lg-pill--loss"}`}>{won ? "Vinta" : "Persa"}</span>
                      <span className="lg-eyebrow">{format(parseISO(r.date), "d MMM", { locale: it })}</span>
                    </div>
                    <p className="lg-num lg-result-score">
                      {r.resultSetsWon}
                      <span>–</span>
                      {r.resultSetsLost}
                    </p>
                    <p className="lg-result-opp">
                      {r.isHome ? "vs" : "@"} {r.opponent}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* ---------- Squadre ---------- */}
      <section id="squadre" className="lg-section">
        <div className="lg-wrap">
          <div className="lg-section-head">
            <div>
              <p className="lg-eyebrow">La stagione</p>
              <h2>Le squadre</h2>
            </div>
          </div>
          <div className="lg-teams">
            {(["U14", "U15"] as Category[]).map((c) => {
              const rec = records.find((r) => r.category === c);
              const table = standings.find((s) => s.category === c);
              const aliases = new Set((table?.teamAliases ?? []).map(norm));
              const mine = table?.rows.find((row) => aliases.has(norm(row.team)));
              return (
                <article key={c} className={`lg-team lg-team--${c.toLowerCase()} lg-rise`} style={rise(c === "U14" ? 0 : 1)} data-nuovo-team={c}>
                  <span className="lg-team-big" aria-hidden>
                    {c.slice(1)}
                  </span>
                  <div>
                    <span className="lg-pill lg-pill--volt">Campionato</span>
                    <h3 style={{ marginTop: 12 }}>{CATEGORY_LABELS[c]}</h3>
                  </div>
                  <div className="lg-team-stats">
                    <div className="lg-team-stat">
                      <b>{mine ? `${mine.position}°` : "–"}</b>
                      <span>In classifica</span>
                    </div>
                    <div className="lg-team-stat">
                      <b>{rec ? `${rec.wins}-${rec.losses}` : "–"}</b>
                      <span>Vinte-perse</span>
                    </div>
                    <div className="lg-team-stat">
                      <b>{rec ? `${rec.setsWon}-${rec.setsLost}` : "–"}</b>
                      <span>Set</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- Calendario ---------- */}
      <section id="calendario" className="lg-section" style={{ paddingTop: 8 }}>
        <div className="lg-wrap">
          <div className="lg-section-head">
            <div>
              <p className="lg-eyebrow">Prossimi 30 giorni</p>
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
                    <div className={`lg-date ${e.kind === "match" ? "lg-date--match" : ""}`}>
                      <div>
                        <b>{format(d, "d")}</b>
                        <br />
                        <span>{format(d, "EEE MMM", { locale: it })}</span>
                      </div>
                    </div>
                    <div>
                      <span className={`lg-pill ${e.kind === "match" ? "lg-pill--blue" : ""}`}>
                        {e.kind === "match" ? (e.isTournament ? "Torneo" : e.isFriendly ? "Amichevole" : "Partita") : "Allenamento"}
                      </span>
                      <h3 style={{ marginTop: 6 }}>{e.kind === "match" ? `${e.isHome ? "Lignano – " : ""}${e.opponent}${e.isHome ? "" : " – Lignano"}` : e.title}</h3>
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

      {/* ---------- Classifica ---------- */}
      <section id="classifica" className="lg-section" style={{ paddingTop: 8 }}>
        <div className="lg-wrap">
          <div className="lg-section-head">
            <div>
              <p className="lg-eyebrow">Dati federali</p>
              <h2>Classifica</h2>
            </div>
            <Trophy size={32} aria-hidden style={{ color: "var(--lg-ink-3)" }} />
          </div>
          {shownStandings.length === 0 ? (
            <p className="lg-card" style={{ padding: 22, color: "var(--lg-ink-2)" }}>
              La classifica non è ancora disponibile.
            </p>
          ) : (
            shownStandings.map((s) => {
              const aliases = new Set(s.teamAliases.map(norm));
              return (
                <div key={s.category} style={{ marginBottom: 28 }}>
                  <h3 className="lg-eyebrow" style={{ marginBottom: 10 }}>
                    {CATEGORY_LABELS[s.category]}
                  </h3>
                  <div className="lg-card lg-table-wrap">
                    <table className="lg-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Squadra</th>
                          <th>Pt</th>
                          <th>G</th>
                          <th>V</th>
                          <th>P</th>
                          <th>Set</th>
                        </tr>
                      </thead>
                      <tbody>
                        {s.rows.map((row) => (
                          <tr key={row.team} data-us={aliases.has(norm(row.team)) ? "" : undefined}>
                            <td>{row.position}</td>
                            <td>{row.team}</td>
                            <td>{row.points}</td>
                            <td>{row.played}</td>
                            <td>{row.won}</td>
                            <td>{row.lost}</td>
                            <td>
                              {row.setsFor}-{row.setsAgainst}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })
          )}
          <Link href="/diretta" className="lg-btn lg-btn--line">
            Vai alla diretta <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </section>

      <PublicFooter />
    </>
  );
}
