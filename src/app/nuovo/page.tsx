import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarPlus, FileDown, Info, MapPin } from "lucide-react";
import { Countdown } from "@/components/dashboard/Countdown";
import { FileLink } from "@/components/files/FileLink";
import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicRecentResults, getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { PublicChrome } from "./Chrome";
import { LargeTitle } from "./LargeTitle";
import { SunCountdown } from "./SunCountdown";
import { TeamBadge } from "./TeamBadge";
import { opponentLogos } from "./logos";
import { logoKey } from "./logoKey";
import { eventStart, loadUpcoming, norm } from "./data";
import { CatPill, eventKind, eventTitle, relativeDay } from "./Parts";
import { lg } from "./base";
import { DirectionsLink, ShareButton } from "./Extras";
import { PosterButton } from "./Mobile";

export const maxDuration = 60;
// La pagina non legge indirizzo né cookie: senza questo Next la costruirebbe una volta sola e «Lunedì 7 dicembre», la partita in
// evidenza e «Prossimi impegni» resterebbero quelli del giorno della pubblicazione. Ogni visita la rifà; i dati restano in cache.
export const dynamic = "force-dynamic";

/** I punti in classifica di un risultato (regola della pallavolo): 3-0 e 3-1 valgono 3, 3-2 vale 2, 2-3 vale 1, il resto 0. */
function leaguePoints(won: number, lost: number): number {
  if (won === 3) return lost === 2 ? 2 : 3;
  return won === 2 && lost === 3 ? 1 : 0;
}

export default async function Oggi() {
  const [events, results, records, standings, formU14, formU15] = await Promise.all([
    loadUpcoming("all"),
    getPublicRecentResults(),
    getPublicSeasonRecord(),
    getPublicStandings(),
    getPublicRecentResults("U14"),
    getPublicRecentResults("U15"),
  ]);
  // La «forma»: le ultime partite di ogni squadra, dalla più vecchia alla più recente (come nelle app di calcio).
  const form: Record<Category, { id: string; won: boolean; score: string; opponent: string }[]> = {
    U14: formU14.map((r) => ({ id: r.id, won: r.resultSetsWon > r.resultSetsLost, score: `${r.resultSetsWon}-${r.resultSetsLost}`, opponent: r.opponent })).reverse(),
    U15: formU15.map((r) => ({ id: r.id, won: r.resultSetsWon > r.resultSetsLost, score: `${r.resultSetsWon}-${r.resultSetsLost}`, opponent: r.opponent })).reverse(),
  };
  const nextMatch = events.find((e) => e.kind === "match");
  const hero = nextMatch ?? events[0];
  // Il logo vero dell'avversaria nel biglietto della prossima partita (se non c'è: le iniziali).
  const logos = hero?.kind === "match" ? await opponentLogos([hero]) : {};
  const sheet = (e: (typeof events)[number]) => `${lg("/calendario")}?month=${e.date.slice(0, 7)}&day=${e.date}&e=${encodeURIComponent(`${e.id}|${e.date}`)}`;

  return (
    <>
      <PublicChrome />
      <main className="lg-col lg-page" style={{ paddingTop: 12 }}>
        <LargeTitle title="Volley Lignano" eyebrow={format(new Date(), "EEEE d MMMM", { locale: it })} />
        <div className="lgc-grid">
          {hero ? (
            // Il biglietto della prossima partita (giallo sole) o del prossimo allenamento (blu): squadre in grande, la spirale dello
            // stemma che si «carica» man mano che il giorno si avvicina, e sotto la linea tratteggiata giorno, ora, categoria e luogo.
            <article
              className="lg-widget lgc-hero lgs-ticket"
              data-kind={hero.kind}
              aria-label={hero.kind === "match" ? "Prossima partita" : "Prossimo allenamento"}
              data-nuovo-next
            >
              <div className="lg-widget-top">
                <span className="lg-cap lg-cap--glass">{hero.kind === "match" ? (hero.isTournament ? "Prossimo torneo" : "Prossima partita") : "Prossimo allenamento"}</span>
                <Countdown at={eventStart(hero)} className="lg-widget-count" />
              </div>
              {hero.kind === "match" && !hero.isTournament ? (
                <h2 className="lgs-teams">
                  <span className="lgs-team">
                    <TeamBadge name={hero.isHome ? "Volley Lignano" : hero.opponent} ours={hero.isHome} src={hero.isHome ? null : logos[logoKey(hero.category, hero.opponent)]} size="sm" />
                    <span>{hero.isHome ? "Lignano" : hero.opponent}</span>
                  </span>
                  <small>contro</small>
                  <span className="lgs-team">
                    <TeamBadge name={hero.isHome ? hero.opponent : "Volley Lignano"} ours={!hero.isHome} src={hero.isHome ? logos[logoKey(hero.category, hero.opponent)] : null} size="sm" />
                    <span>{hero.isHome ? hero.opponent : "Lignano"}</span>
                  </span>
                </h2>
              ) : (
                <h2 className="lgs-teams">
                  <span className="lgs-team">
                    <span>{hero.kind === "match" ? hero.opponent : hero.title}</span>
                  </span>
                </h2>
              )}
              <SunCountdown at={eventStart(hero)} />
              <dl className="lgs-stub">
                <div>
                  <dt>Giorno</dt>
                  <dd className="lg-first">{format(parseISO(hero.date), "EEE d MMM", { locale: it })}</dd>
                </div>
                <div>
                  <dt>Ora</dt>
                  <dd>{hero.kind === "match" ? hero.time : hero.startTime}</dd>
                </div>
                {hero.kind === "match" && hero.category && (
                  <div>
                    <dt>Categoria</dt>
                    <dd>{hero.category}</dd>
                  </div>
                )}
              </dl>
              {hero.location && (
                <p className="lg-widget-meta lgs-where">
                  <MapPin size={15} aria-hidden /> {hero.location}
                </p>
              )}
              <div className="lg-widget-actions">
                {/* FileLink e non un link semplice: nell'app sulla schermata Home dell'iPhone un file si apre nella stessa finestra,
                    senza «indietro» e senza salvataggio. */}
                <FileLink href="/calendario.ics" sheetTitle="Calendario Volley Lignano" className="lg-btn lg-btn--white">
                  <CalendarPlus size={18} aria-hidden /> Aggiungi
                </FileLink>
                <Link href={sheet(hero)} scroll={false} prefetch={false} className="lg-btn lg-btn--glass lg-btn--icon" aria-label="Dettagli" title="Dettagli">
                  <Info size={19} aria-hidden />
                </Link>
                {hero.location && <DirectionsLink location={hero.location} />}
                {(() => {
                  const link = {
                    title: hero.kind === "match" ? eventTitle(hero) : hero.title,
                    text: `${eventTitle(hero)} — ${format(parseISO(hero.date), "EEEE d MMMM", { locale: it })} alle ${hero.kind === "match" ? hero.time : hero.startTime}${hero.location ? ` · ${hero.location}` : ""}`,
                    path: sheet(hero),
                  };
                  // Per una partita «Condividi» apre la locandina (immagine per i gruppi) con anche il collegamento; per il resto il collegamento.
                  return hero.kind === "match" && !hero.isTournament ? (
                    <PosterButton eventId={hero.id} date={hero.date} name={`${eventTitle(hero)} ${hero.date}`} className="lg-btn lg-btn--glass lg-btn--icon" link={link} />
                  ) : (
                    <ShareButton {...link} />
                  );
                })()}
              </div>
            </article>
          ) : (
            <div className="lg-state lgc-wide">
              <h2>Nessun impegno in programma</h2>
              <p>Quando lo staff inserisce un allenamento o una partita compare qui.</p>
            </div>
          )}

          <section className="lgc-card lgc-wide" aria-label="Prossimi impegni">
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
                        {[relativeDay(e.date), !eventTitle(e).toLowerCase().includes(eventKind(e).toLowerCase()) ? eventKind(e) : null, e.kind === "match" && e.category ? CATEGORY_LABELS[e.category] : null, e.location]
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
            return (
              <Link key={c} href={`${lg("/classifica")}?cat=${c}`} className="lgc-tile" data-nuovo-team={c} data-cat={c}>
                {mine && (
                  <span className="lgt-ghost" aria-hidden>
                    {mine.position}
                  </span>
                )}
                <span className="lgc-tile-cat">
                  {CATEGORY_LABELS[c]} <CatPill category={c} />
                </span>
                <span className="lgc-rank">
                  {mine ? (
                    <>
                      <b>
                        {mine.position}
                        <sup>°</sup>
                      </b>
                      <span>posto</span>
                    </>
                  ) : (
                    <span>Classifica</span>
                  )}
                </span>
                <span className="lgt-form" aria-label={form[c].length ? `Ultime partite: ${form[c].map((f) => (f.won ? "vinta" : "persa")).join(", ")}` : "Nessuna partita giocata"}>
                  {Array.from({ length: 4 }, (_, i) => {
                    const f = form[c][i];
                    return f ? (
                      <i key={f.id} data-won={f.won} title={`${f.won ? "Vinta" : "Persa"} ${f.score} con ${f.opponent}`}>
                        {f.won ? "V" : "P"}
                      </i>
                    ) : (
                      <i key={`e${i}`} data-empty="" />
                    );
                  })}
                </span>
                <span className="lgc-tile-rec">{rec ? `${rec.wins} vinte · ${rec.losses} perse` : "Nessuna partita giocata"}</span>
                {(() => {
                  const next = events.find((e) => e.kind === "match" && e.category === c && !e.isTournament);
                  return next && next.kind === "match" ? (
                    <span className="lgt-next">
                      Prossima: {next.isHome ? "in casa con" : "a casa di"} {next.opponent}, {format(parseISO(next.date), "EEE d", { locale: it })}
                    </span>
                  ) : null;
                })()}
              </Link>
            );
          })}

          <section className="lgc-card lgc-wide" aria-label="Ultimi risultati">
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
                    <li key={r.id} className="lgc-res" data-nuovo-result data-won={won}>
                      {/* Tutta la riga si tocca: apre la partita (parziali e immagine del risultato da condividere). */}
                      <Link
                        href={`${lg("/calendario")}?month=${r.date.slice(0, 7)}&e=${encodeURIComponent(`${r.id}|${r.date}`)}`}
                        scroll={false}
                        prefetch={false}
                        className="lgx-stretch"
                        aria-label={`${r.isHome ? "Lignano" : r.opponent} – ${r.isHome ? r.opponent : "Lignano"} ${r.isHome ? r.resultSetsWon : r.resultSetsLost}–${r.isHome ? r.resultSetsLost : r.resultSetsWon}: dettagli`}
                      />
                      <span className="lgc-vp" data-won={won} aria-label={won ? "Vinta" : "Persa"}>
                        {won ? "V" : "P"}
                      </span>
                      <span>
                        {/* Chi vince in grassetto, chi perde attenuato; il punteggio segue lo stesso ordine (casa – ospite). */}
                        <b>
                          <span data-side={r.isHome === won ? "win" : "lose"}>{r.isHome ? "Lignano" : r.opponent}</span>
                          {" – "}
                          <span data-side={r.isHome === won ? "lose" : "win"}>{r.isHome ? r.opponent : "Lignano"}</span>
                        </b>
                        <small>
                          {format(parseISO(r.date), "d MMMM", { locale: it })}
                          <span className="lgc-pts" data-pts={leaguePoints(r.resultSetsWon, r.resultSetsLost)}>
                            +{leaguePoints(r.resultSetsWon, r.resultSetsLost)} {leaguePoints(r.resultSetsWon, r.resultSetsLost) === 1 ? "punto" : "punti"}
                          </span>
                        </small>
                      </span>
                      <strong className="lgc-score">
                        {r.isHome ? r.resultSetsWon : r.resultSetsLost}–{r.isHome ? r.resultSetsLost : r.resultSetsWon}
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
