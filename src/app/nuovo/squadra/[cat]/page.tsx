import Link from "next/link";
import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { ChevronRight, MapPin } from "lucide-react";
import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicRecentResults, getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { SiteChrome } from "../../SiteChrome";
import { getSiteContent } from "@/lib/siteEditor/content.server";
import { isHidden } from "@/lib/siteEditor/content";
import { TeamBadge } from "../../TeamBadge";
import { logosFor, opponentLogos } from "../../logos";
import { logoKey } from "../../logoKey";
import { eventStart, loadUpcoming, norm } from "../../data";
import { relativeDay } from "../../Parts";
import { lg } from "../../base";
import { StandingsTable } from "../../Standings";
import { ClockCountdown, Court, StageWatch } from "../../Stage";
import { ScoreCard } from "../../Scoreboard";

export const maxDuration = 60;
// Come «Oggi»: il conto alla rovescia, la prossima partita e gli impegni cambiano col passare dei giorni.
export const dynamic = "force-dynamic";

const CATS: Category[] = ["U14", "U15"];

/**
 * La pagina di una squadra (Under 14 o Under 15) del sito pubblico 2.0: il palco nel colore della squadra con il piazzamento in
 * grande, punti, vittorie e set; la prossima partita con il conto alla rovescia; le partite in arrivo, i risultati e la classifica
 * del girone con Lignano in evidenza. Solo dati di squadra già pubblici (mai statistiche di una singola atleta).
 */
export default async function Squadra({ params }: { params: Promise<{ cat: string }> }) {
  const { cat: raw } = await params;
  const cat = CATS.find((c) => c.toLowerCase() === raw.toLowerCase());
  if (!cat) notFound();

  const [events, records, standings, results, site] = await Promise.all([
    loadUpcoming(cat),
    getPublicSeasonRecord(),
    getPublicStandings(),
    getPublicRecentResults(cat),
    getSiteContent(),
  ]);
  const matches = events.filter((e) => e.kind === "match" && e.category === cat);
  const next = matches[0];
  const trainings = events.filter((e) => e.kind === "training").slice(0, 3);
  const rec = records.find((r) => r.category === cat);
  const table = standings.find((s) => s.category === cat);
  const aliases = new Set((table?.teamAliases ?? []).map(norm));
  const mine = table?.started ? table.rows.find((row) => aliases.has(norm(row.team))) : undefined;
  const form = [...results].reverse();
  const [logos, resultLogos] = await Promise.all([
    opponentLogos(matches.slice(0, 6)),
    logosFor(results.map((r) => ({ category: cat, opponent: r.opponent }))),
  ]);
  const sheet = (e: (typeof events)[number]) =>
    `${lg("/calendario")}?month=${e.date.slice(0, 7)}&day=${e.date}&e=${encodeURIComponent(`${e.id}|${e.date}`)}`;
  const other = CATS.find((c) => c !== cat) as Category;

  return (
    <>
      <SiteChrome content={site} />
      <main className="lg-page lgp-home lgq" data-cat={cat}>
        <section className="lgp-stage lgq-stage" aria-labelledby="lgq-title">
          <StageWatch title={CATEGORY_LABELS[cat]} />
          <Court />
          <div className="lg-col lgp-stage-in lgq-stage-in">
            <nav className="lgq-switch" aria-label="Squadra">
              {CATS.map((c) => (
                <Link key={c} href={lg(`/squadra/${c}`)} aria-current={c === cat ? "page" : undefined}>
                  {CATEGORY_LABELS[c]}
                </Link>
              ))}
            </nav>
            <h1 id="lgq-title" className="lgq-name">
              {CATEGORY_LABELS[cat]}
            </h1>
            <p className="lgq-club">
              Volley Lignano · stagione{" "}
              {new Date().getMonth() >= 7
                ? `${new Date().getFullYear()}/${String(new Date().getFullYear() + 1).slice(2)}`
                : `${new Date().getFullYear() - 1}/${String(new Date().getFullYear()).slice(2)}`}
            </p>
            <div className="lgq-big">
              <div className="lgq-rank">
                {mine ? (
                  <>
                    <b>
                      {mine.position}
                      <sup>°</sup>
                    </b>
                    <small>in classifica</small>
                  </>
                ) : (
                  <small>Classifica non ancora disponibile</small>
                )}
              </div>
              <dl className="lgq-stats">
                <div>
                  <dt>Punti</dt>
                  <dd>{mine?.points ?? 0}</dd>
                </div>
                <div>
                  <dt>Vinte</dt>
                  <dd>{rec?.wins ?? 0}</dd>
                </div>
                <div>
                  <dt>Perse</dt>
                  <dd>{rec?.losses ?? 0}</dd>
                </div>
                <div>
                  <dt>Set</dt>
                  <dd>
                    {rec?.setsWon ?? 0}-{rec?.setsLost ?? 0}
                  </dd>
                </div>
              </dl>
            </div>
            {form.length > 0 && (
              <ol className="lgq-form" aria-label="Ultime partite, dalla più vecchia">
                {form.map((f) => {
                  const won = f.resultSetsWon > f.resultSetsLost;
                  return (
                    <li key={f.id} data-won={won}>
                      <b>{won ? "V" : "P"}</b>
                      <span>
                        {f.resultSetsWon}-{f.resultSetsLost}
                      </span>
                      <small>{f.opponent}</small>
                    </li>
                  );
                })}
              </ol>
            )}
            <span className="lgp-probe" aria-hidden />
          </div>
        </section>

        <div className="lgp-sheet">
          <div className="lg-col lgp-flow">
            {next && next.kind === "match" && (
              <section aria-labelledby="lgq-next-h" className="lgp-block">
                <div className="lgp-head">
                  <h2 id="lgq-next-h">Prossima partita</h2>
                </div>
                <Link href={sheet(next)} scroll={false} prefetch={false} className="lgq-next" data-nuovo-event>
                  <span className="lgq-next-top">
                    <span>
                      {relativeDay(next.date, new Date(), "EEEE d MMMM")} · {next.time}
                    </span>
                    <i>{next.isHome ? "In casa" : "In trasferta"}</i>
                  </span>
                  <span className="lgq-next-teams">
                    <TeamBadge name="Volley Lignano" ours size="md" />
                    <b>{next.isTournament ? next.opponent : `Lignano – ${next.opponent}`}</b>
                    {!next.isTournament && <TeamBadge name={next.opponent} src={logos[logoKey(next.category, next.opponent)]} size="md" />}
                  </span>
                  <ClockCountdown at={eventStart(next)} durationMinutes={150} />
                  {next.location && (
                    <span className="lgq-next-where">
                      <MapPin size={15} aria-hidden /> {next.location}
                    </span>
                  )}
                </Link>
              </section>
            )}

            {matches.length !== 1 && (
              <section aria-labelledby="lgq-fix-h" className="lgp-block">
                <div className="lgp-head">
                  <h2 id="lgq-fix-h">Calendario partite</h2>
                  <Link href={`${lg("/calendario")}?cat=${cat}`}>Tutto</Link>
                </div>
                {matches.length === 0 ? (
                  <p className="lgp-none">Nessuna partita nelle prossime settimane.</p>
                ) : (
                  <ul className="lgq-fixtures">
                    {matches.slice(1, 6).map((m) =>
                      m.kind === "match" ? (
                        <li key={m.id + m.date}>
                          <Link href={sheet(m)} scroll={false} prefetch={false} className="lgq-fix" data-nuovo-event>
                            <span className="lgq-fix-date">
                              <b>{format(parseISO(m.date), "d")}</b>
                              <small>{format(parseISO(m.date), "MMM", { locale: it })}</small>
                            </span>
                            <TeamBadge name={m.opponent} src={logos[logoKey(m.category, m.opponent)]} size="sm" />
                            <span className="lgq-fix-body">
                              <b>{m.opponent}</b>
                              <small>
                                {format(parseISO(m.date), "EEEE", { locale: it })} · {m.isHome ? "in casa" : "in trasferta"}
                              </small>
                            </span>
                            <time>{m.time}</time>
                            <ChevronRight size={18} aria-hidden />
                          </Link>
                        </li>
                      ) : null,
                    )}
                  </ul>
                )}
              </section>
            )}

            <section aria-labelledby="lgq-res-h" className="lgp-block">
              <div className="lgp-head">
                <h2 id="lgq-res-h">Risultati</h2>
              </div>
              {results.length === 0 ? (
                <p className="lgp-none">Ancora nessun risultato.</p>
              ) : (
                <ul className="lgp-scores">
                  {results.map((r) => (
                    <ScoreCard key={r.id} r={r} category={cat} logo={resultLogos[logoKey(cat, r.opponent)]} />
                  ))}
                </ul>
              )}
            </section>

            {!isHidden(site, "classifica") && (
              <section aria-labelledby="lgq-table-h" className="lgp-block">
                <div className="lgp-head">
                  <h2 id="lgq-table-h">Classifica</h2>
                  <Link href={`${lg("/classifica")}?cat=${cat}`}>Completa</Link>
                </div>
                {!table ? (
                  <p className="lgp-none">La classifica del girone non è ancora disponibile.</p>
                ) : (
                  <StandingsTable rows={table.rows} aliases={aliases} category={cat} started={table.started} />
                )}
              </section>
            )}

            {trainings.length > 0 && (
              <section aria-labelledby="lgq-tr-h" className="lgp-block">
                <div className="lgp-head">
                  <h2 id="lgq-tr-h">Allenamenti</h2>
                </div>
                <ul className="lgq-fixtures">
                  {trainings.map((t) =>
                    t.kind === "training" ? (
                      <li key={t.id + t.date}>
                        <Link href={sheet(t)} scroll={false} prefetch={false} className="lgq-fix" data-kind="training">
                          <span className="lgq-fix-date">
                            <b>{format(parseISO(t.date), "d")}</b>
                            <small>{format(parseISO(t.date), "MMM", { locale: it })}</small>
                          </span>
                          <span className="lgq-fix-body">
                            <b>{relativeDay(t.date, new Date(), "EEEE")}</b>
                            <small>{t.location}</small>
                          </span>
                          <time>
                            {t.startTime}–{t.endTime}
                          </time>
                          <ChevronRight size={18} aria-hidden />
                        </Link>
                      </li>
                    ) : null,
                  )}
                </ul>
              </section>
            )}

            <Link href={lg(`/squadra/${other}`)} className="lgq-other" data-cat={other}>
              <span>
                <small>Vai alla squadra</small>
                <b>{CATEGORY_LABELS[other]}</b>
              </span>
              <ChevronRight size={22} aria-hidden />
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const found = CATS.find((c) => c.toLowerCase() === cat.toLowerCase());
  return { title: found ? `${CATEGORY_LABELS[found]} — Volley Lignano` : "Squadra — Volley Lignano" };
}
