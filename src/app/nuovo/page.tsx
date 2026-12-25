import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { Bell, CalendarPlus, ChartNoAxesColumn, ChevronRight, FileDown, Info, MapPin, Radio, Trophy } from "lucide-react";
import { FileLink } from "@/components/files/FileLink";
import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicRecentResults, getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { LiveScoreBanner } from "@/components/calendar/LiveScoreBanner";
import { SiteChrome } from "./SiteChrome";
import { getSiteContent } from "@/lib/siteEditor/content.server";
import { isHidden, siteText } from "@/lib/siteEditor/content";
import { holidayGreeting } from "@/lib/holidays";
import { HolidayStage } from "./Holidays";
import { TeamBadge } from "./TeamBadge";
import { logosFor, opponentLogos } from "./logos";
import { logoKey } from "./logoKey";
import { eventStart, loadUpcoming, norm } from "./data";
import { eventKind, eventTitle, relativeDay } from "./Parts";
import { lg } from "./base";
import { DirectionsLink, ShareButton } from "./Extras";
import { PosterButton } from "./Mobile";
import { ClockCountdown, Court, StageWatch } from "./Stage";
import { ScoreCard } from "./Scoreboard";

export const maxDuration = 60;
// La pagina non legge indirizzo né cookie: senza questo Next la costruirebbe una volta sola e «Lunedì 7 dicembre», la partita in
// evidenza e «In programma» resterebbero quelli del giorno della pubblicazione. Ogni visita la rifà; i dati restano in cache.
export const dynamic = "force-dynamic";

const CATS: Category[] = ["U14", "U15"];

/**
 * «Oggi» del sito pubblico 2.0, stile «Palazzetto»: in alto il palco a tutta larghezza (il campo da pallavolo disegnato, le due
 * squadre in grande, il conto alla rovescia al secondo); sotto, su un foglio che sale sopra il palco, gli impegni in fila da
 * scorrere col dito, le due squadre, gli ultimi risultati come sul tabellone e le scorciatoie.
 */
export default async function Oggi() {
  const [events, records, standings, formU14, formU15, site] = await Promise.all([
    loadUpcoming("all"),
    getPublicSeasonRecord(),
    getPublicStandings(),
    getPublicRecentResults("U14"),
    getPublicRecentResults("U15"),
    // Testi, avviso, colore e parti nascoste scelti nell'Editor del sito (vuoto = la pagina di serie).
    getSiteContent(),
  ]);
  const show = (part: Parameters<typeof isHidden>[1]) => !isHidden(site, part);
  const recent: Record<Category, typeof formU14> = { U14: formU14, U15: formU15 };
  // Gli ultimi risultati delle due squadre insieme, dal più recente.
  const results = CATS.flatMap((category) => recent[category].map((r) => ({ ...r, category })))
    .sort((a, b) => (a.date === b.date ? b.time.localeCompare(a.time) : b.date.localeCompare(a.date)))
    .slice(0, 4);
  const nextMatch = events.find((e) => e.kind === "match");
  const hero = nextMatch ?? events[0];
  const rail = events.filter((e) => e !== hero).slice(0, 8);
  const [logos, resultLogos] = await Promise.all([
    opponentLogos(events.filter((e) => e.kind === "match").slice(0, 10)),
    logosFor(results.map((r) => ({ category: r.category, opponent: r.opponent }))),
  ]);
  const sheet = (e: (typeof events)[number]) =>
    `${lg("/calendario")}?month=${e.date.slice(0, 7)}&day=${e.date}&e=${encodeURIComponent(`${e.id}|${e.date}`)}`;
  const today = format(new Date(), "EEEE d MMMM", { locale: it });
  const greeting = show("holidays") ? holidayGreeting(format(new Date(), "yyyy-MM-dd")) : null;

  const heroLink = hero
    ? {
        title: hero.kind === "match" ? eventTitle(hero) : hero.title,
        text: `${eventTitle(hero)} — ${format(parseISO(hero.date), "EEEE d MMMM", { locale: it })} alle ${hero.kind === "match" ? hero.time : hero.startTime}${hero.location ? ` · ${hero.location}` : ""}`,
        path: sheet(hero),
      }
    : null;

  return (
    <>
      <SiteChrome content={site} />
      <main className="lg-page lgp-home">
        {/* ---------- Il palco ---------- */}
        <section
          className="lgp-stage"
          data-kind={hero?.kind ?? "none"}
          data-holiday={greeting ? "" : undefined}
          aria-labelledby="lgp-stage-title"
          data-nuovo-next={hero ? "" : undefined}
        >
          <StageWatch title="Oggi" />
          <Court />
          {greeting && <HolidayStage greeting={greeting} />}
          {/* Durante una partita il punteggio in diretta è la prima cosa che si vede; altrimenti qui non c'è niente. */}
          {show("liveBanner") && (
            <div className="lg-col lgp-livebox">
              <LiveScoreBanner team="u14u15" inPage />
            </div>
          )}
          <div className="lg-col lgp-stage-in">
            <p className="lgp-today">{today}</p>
            <h1 id="lgp-stage-title" className="sr-only">
              Volley Lignano:{" "}
              {hero
                ? hero.kind === "match"
                  ? `prossima partita, ${eventTitle(hero)}`
                  : `prossimo impegno, ${hero.title}`
                : "nessun impegno in programma"}
            </h1>
            {hero ? (
              <>
                <p className="lgp-kicker">
                  <span>{hero.kind === "match" ? (hero.isTournament ? "Prossimo torneo" : "Prossima partita") : "Prossimo allenamento"}</span>
                  {hero.kind === "match" && hero.category && <span>{CATEGORY_LABELS[hero.category]}</span>}
                  {hero.kind === "match" && !hero.isTournament && <span>{hero.isHome ? "In casa" : "In trasferta"}</span>}
                  {hero.kind === "training" && hero.usual && <span className="lg-cap lg-cap--warn">Cambiato</span>}
                </p>
                {hero.kind === "match" && !hero.isTournament ? (
                  <div className="lgp-versus" aria-hidden>
                    {[
                      { name: hero.isHome ? "Lignano" : hero.opponent, ours: hero.isHome },
                      { name: hero.isHome ? hero.opponent : "Lignano", ours: !hero.isHome },
                    ].map((t, i) => (
                      <div key={i} className="lgp-side" data-ours={t.ours ? "" : undefined}>
                        <TeamBadge
                          name={t.ours ? "Volley Lignano" : t.name}
                          ours={t.ours}
                          src={t.ours ? null : logos[logoKey(hero.category, hero.opponent)]}
                          size="lg"
                        />
                        <b>{t.name}</b>
                        <small>{i === 0 ? "Casa" : "Ospiti"}</small>
                      </div>
                    ))}
                    <span className="lgp-vs">vs</span>
                  </div>
                ) : (
                  <p className="lgp-solo">{hero.kind === "match" ? hero.opponent : hero.title}</p>
                )}
                <ClockCountdown at={eventStart(hero)} durationMinutes={hero.kind === "match" ? 150 : 120} />
                <p className="lgp-when">
                  <b>
                    {relativeDay(hero.date, new Date(), "EEEE d MMMM")} · {hero.kind === "match" ? hero.time : hero.startTime}
                  </b>
                  {hero.location && (
                    <span>
                      <MapPin size={15} aria-hidden /> {hero.location}
                    </span>
                  )}
                </p>
                <div className="lgp-actions">
                  {/* FileLink e non un link semplice: nell'app sulla schermata Home dell'iPhone un file si apre nella stessa finestra,
                      senza «indietro» e senza salvataggio. */}
                  {show("icsButton") && (
                    <FileLink href="/calendario.ics" sheetTitle="Calendario Volley Lignano" className="lg-btn lg-btn--white">
                      <CalendarPlus size={18} aria-hidden /> Aggiungi
                    </FileLink>
                  )}
                  {hero.location && <DirectionsLink location={hero.location} className="lg-btn lg-btn--glass lg-btn--icon" />}
                  {heroLink &&
                    (hero.kind === "match" && !hero.isTournament ? (
                      <PosterButton
                        eventId={hero.id}
                        date={hero.date}
                        name={`${eventTitle(hero)} ${hero.date}`}
                        className="lg-btn lg-btn--glass lg-btn--icon"
                        link={heroLink}
                      />
                    ) : (
                      <ShareButton {...heroLink} className="lg-btn lg-btn--glass lg-btn--icon" />
                    ))}
                  <Link
                    href={sheet(hero)}
                    scroll={false}
                    prefetch={false}
                    className="lg-btn lg-btn--glass lg-btn--icon"
                    aria-label="Dettagli"
                    title="Dettagli"
                  >
                    <Info size={19} aria-hidden />
                  </Link>
                </div>
              </>
            ) : (
              <div className="lgp-empty">
                <p className="lgp-solo" data-site-text="noEventsTitle">{siteText(site, "noEventsTitle")}</p>
                <p data-site-text="noEventsText">{siteText(site, "noEventsText")}</p>
              </div>
            )}
            <span className="lgp-probe" aria-hidden />
          </div>
        </section>

        {/* ---------- Il foglio dei contenuti ---------- */}
        <div className="lgp-sheet">
          <div className="lg-col lgp-flow">
            {show("upcoming") && (
              <section aria-labelledby="lgp-rail-h" className="lgp-block" data-site-part="upcoming">
                <div className="lgp-head">
                  <h2 id="lgp-rail-h" data-site-text="upcomingTitle">{siteText(site, "upcomingTitle")}</h2>
                  <Link href={lg("/calendario")}>Calendario</Link>
                </div>
                {rail.length === 0 ? (
                  <p className="lgp-none">Dopo questo, ancora nulla in calendario.</p>
                ) : (
                  <ol className="lgp-rail" data-no-swipe aria-label="Prossimi impegni, scorri di lato">
                    {rail.map((e) => {
                      const d = parseISO(e.date);
                      const match = e.kind === "match";
                      return (
                        <li key={e.id + e.date}>
                          <Link
                            href={sheet(e)}
                            scroll={false}
                            prefetch={false}
                            className="lgp-card"
                            data-kind={e.kind}
                            data-cat={match ? (e.category ?? undefined) : undefined}
                            data-nuovo-event
                          >
                            <span className="lgp-card-date">
                              <b>{format(d, "d")}</b>
                              <span>
                                {format(d, "EEE", { locale: it })}
                                <br />
                                {format(d, "MMM", { locale: it })}
                              </span>
                            </span>
                            <span className="lgp-card-kind">
                              {relativeDay(e.date) === "Oggi" || relativeDay(e.date) === "Domani"
                                ? `${relativeDay(e.date)} · ${eventKind(e)}`
                                : eventKind(e)}
                              {e.kind === "training" && e.usual && <span className="lg-cap lg-cap--warn" style={{ marginLeft: 6 }}>Cambiato</span>}
                            </span>
                            {match && !e.isTournament ? (
                              <span className="lgp-card-teams">
                                <TeamBadge name={e.opponent} src={logos[logoKey(e.category, e.opponent)]} size="sm" />
                                <b>{e.opponent}</b>
                              </span>
                            ) : (
                              <b className="lgp-card-title">{eventTitle(e)}</b>
                            )}
                            <span className="lgp-card-foot">
                              <time>{match ? e.time : e.startTime}</time>
                              {match && e.category ? <i>{e.category}</i> : <span>{e.location}</span>}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                    <li>
                      <Link href={lg("/calendario")} className="lgp-card lgp-card--more">
                        <span>Tutto il calendario</span>
                        <ChevronRight size={22} aria-hidden />
                      </Link>
                    </li>
                  </ol>
                )}
              </section>
            )}

            {show("teams") && (
              <section aria-labelledby="lgp-teams-h" className="lgp-block" data-site-part="teams">
                <div className="lgp-head">
                  <h2 id="lgp-teams-h" data-site-text="teamsTitle">{siteText(site, "teamsTitle")}</h2>
                  {show("classifica") && <Link href={lg("/classifica")}>Classifica</Link>}
                </div>
                <div className="lgp-teams">
                  {CATS.map((c) => {
                    const rec = records.find((r) => r.category === c);
                    const table = standings.find((s) => s.category === c);
                    const aliases = new Set((table?.teamAliases ?? []).map(norm));
                    const mine = table?.started ? table.rows.find((row) => aliases.has(norm(row.team))) : undefined;
                    const form = [...recent[c]].reverse().slice(-5);
                    return (
                      <Link key={c} href={lg(`/squadra/${c}`)} className="lgp-team" data-cat={c} data-nuovo-team={c}>
                        <span className="lgp-team-head">
                          <span className="lgp-team-name">{CATEGORY_LABELS[c]}</span>
                          <ChevronRight size={20} aria-hidden />
                        </span>
                        {mine ? (
                          <span className="lgp-team-pos">
                            <b>
                              {mine.position}
                              <sup>°</sup>
                            </b>
                            <small>in classifica</small>
                          </span>
                        ) : (
                          <span className="lgp-team-pos">
                            <small>Classifica in arrivo</small>
                          </span>
                        )}
                        <span className="lgp-team-foot">
                          <span className="lgp-team-stats">
                            <b>{mine?.points ?? 0}</b> punti · <b>{rec?.wins ?? 0}</b>V <b>{rec?.losses ?? 0}</b>P
                          </span>
                          <span
                            className="lgp-form"
                            aria-label={
                              form.length
                                ? `Ultime partite: ${form.map((f) => (f.resultSetsWon > f.resultSetsLost ? "vinta" : "persa")).join(", ")}`
                                : "Nessuna partita giocata"
                            }
                          >
                            {Array.from({ length: 5 }, (_, i) => {
                              const f = form[i];
                              return f ? <i key={f.id} data-won={f.resultSetsWon > f.resultSetsLost} /> : <i key={`e${i}`} data-empty="" />;
                            })}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {show("recentResults") && (
              <section aria-labelledby="lgp-res-h" className="lgp-block" data-site-part="recentResults">
                <div className="lgp-head">
                  <h2 id="lgp-res-h" data-site-text="resultsTitle">{siteText(site, "resultsTitle")}</h2>
                  <Link href={lg("/calendario")}>Calendario</Link>
                </div>
                {results.length === 0 ? (
                  <p className="lgp-none" data-site-text="noResultsText">{siteText(site, "noResultsText")}</p>
                ) : (
                  <ul className="lgp-scores">
                    {results.map((r) => (
                      <ScoreCard key={r.id} r={r} category={r.category} logo={resultLogos[logoKey(r.category, r.opponent)]} />
                    ))}
                  </ul>
                )}
              </section>
            )}

            <nav aria-label="Scorciatoie" className="lgp-block lgp-quick">
              {show("icsButton") && (
                <FileLink href="/calendario.ics" sheetTitle="Calendario Volley Lignano" className="lgp-q">
                  <CalendarPlus size={22} aria-hidden />
                  <span>Calendario sul telefono</span>
                </FileLink>
              )}
              {show("pdfButton") && (
                <FileLink href="/calendario-partite.pdf" sheetTitle="Calendario partite · Volley Lignano" className="lgp-q">
                  <FileDown size={22} aria-hidden />
                  <span>Partite in PDF</span>
                </FileLink>
              )}
              {show("classifica") && (
                <Link href={lg("/classifica")} className="lgp-q">
                  <Trophy size={22} aria-hidden />
                  <span>Classifica</span>
                </Link>
              )}
              {show("bilancio") && (
                <Link href={`${lg("/classifica")}?vista=bilancio`} className="lgp-q">
                  <ChartNoAxesColumn size={22} aria-hidden />
                  <span>Vittorie e sconfitte</span>
                </Link>
              )}
              <Link href={lg("/diretta")} className="lgp-q">
                <Radio size={22} aria-hidden />
                <span>Diretta video</span>
              </Link>
              <Link href="/notifiche" prefetch={false} className="lgp-q" data-footer-notifiche>
                <Bell size={22} aria-hidden />
                <span>Notifiche</span>
              </Link>
            </nav>

            <p className="lgp-block lgx-foot">
              <Link href="/privacy" prefetch={false} data-footer-privacy>
                Privacy e cookie
              </Link>
            </p>
          </div>
        </div>
      </main>
    </>
  );
}
