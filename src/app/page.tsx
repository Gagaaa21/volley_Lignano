import type { CSSProperties, ReactNode } from "react";
import { format } from "date-fns";
import { BarChart3, CalendarPlus, FileDown, Trophy } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { parseSiteTab, SiteTabs } from "@/components/layout/SiteTabs";
import { PublicTour } from "@/components/tour/PublicTour";
import { CalendarSection } from "@/components/calendar/CalendarSection";
import { CategoryFilter } from "@/components/calendar/CategoryFilter";
import { LiveScoreBanner } from "@/components/calendar/LiveScoreBanner";
import { MonthNav } from "@/components/calendar/MonthNav";
import { SeasonRecordSection } from "@/components/calendar/SeasonRecordSection";
import { StandingsSection } from "@/components/calendar/StandingsSection";
import { RecentResults } from "@/components/calendar/RecentResults";
import { scheduleFederationRefresh } from "@/lib/federation/auto";
import { UpcomingPanel } from "@/components/calendar/UpcomingPanel";
import { FileLink } from "@/components/files/FileLink";
import { buttonVariants } from "@/components/ui/button-variants";
import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicCalendarData, getPublicRecentResults, getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import {
  eventHasPassed,
  expandTrainings,
  getMonthGridRange,
  getUpcomingAgendaRange,
  groupEventsByDate,
  matchesToEvents,
  occurrenceKey,
  sortEvents,
} from "@/lib/calendar";
import { formatMonthParam, parseMonthParam } from "@/lib/month";
import type { Category } from "@/lib/types";
import type { EventAttendance, EventCallUps, EventPlan } from "@/components/calendar/EventDetailDialog";
import { SiteBannerView } from "@/components/layout/SiteBanner";
import { getSiteContent } from "@/lib/siteEditor/content.server";
import { hasDefaultHeroTitle, isBannerVisible, isHidden, lookCss, siteText } from "@/lib/siteEditor/content";

// La lettura dei gironi dal portale (qualche tentativo ciascuno) può superare
// il tempo massimo di default delle funzioni, soprattutto sul piano gratuito di
// Vercel: 60 secondi bastano e restano entro il limite anche di quel piano.
export const maxDuration = 60;

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const monthParamRaw = typeof params.month === "string" ? params.month : undefined;
  const catParamRaw = typeof params.cat === "string" ? params.cat : undefined;
  // La scheda del sito: Calendario (di partenza), Classifica o Bilancio. Si leggono solo i dati che servono alla scheda aperta.
  // Testi, avviso, colore e parti nascoste scelti dal Developer nell'Editor del sito (vuoto = il sito di serie).
  const content = await getSiteContent();
  const requestedTab = parseSiteTab(typeof params.vista === "string" ? params.vista : undefined);
  // Una scheda nascosta dall'editor non si apre nemmeno dal vecchio indirizzo: si torna al calendario.
  const tab = requestedTab !== "calendario" && isHidden(content, requestedTab) ? "calendario" : requestedTab;
  const hiddenTabs = content.look.hidden;
  const css = lookCss(content);

  const monthDate = parseMonthParam(monthParamRaw);
  const monthParam = formatMonthParam(monthDate);
  const activeCategory: "all" | Category =
    catParamRaw === "U14" || catParamRaw === "U15" ? catParamRaw : "all";
  // Il PDF delle partite segue la categoria scelta: lo stesso indirizzo per scaricarlo e per condividerlo.
  const pdfHref = activeCategory === "all" ? "/calendario-partite.pdf" : `/calendario-partite.pdf?cat=${activeCategory}`;
  const pdfTitle =
    activeCategory === "all" ? "Calendario partite · Volley Lignano" : `Calendario partite ${CATEGORY_LABELS[activeCategory]} · Volley Lignano`;

  const { start: gridStart, end: gridEnd } = getMonthGridRange(monthDate);
  const { start: agendaStart, end: agendaEnd } = getUpcomingAgendaRange();
  // L'intervallo interrogato copre l'unione tra la griglia del mese navigato
  // e la finestra fissa dei prossimi 30 giorni, così l'Agenda resta sempre
  // ancorata a oggi anche quando si sfoglia un mese diverso da quello attuale.
  const start = gridStart < agendaStart ? gridStart : agendaStart;
  const end = gridEnd > agendaEnd ? gridEnd : agendaEnd;
  const startStr = format(start, "yyyy-MM-dd");
  const endStr = format(end, "yyyy-MM-dd");
  const agendaStartStr = format(agendaStart, "yyyy-MM-dd");
  const agendaEndStr = format(agendaEnd, "yyyy-MM-dd");

  const noCalendar: Awaited<ReturnType<typeof getPublicCalendarData>> = {
    trainings: [],
    matches: [],
    occurrencePlans: [],
    plans: [],
    attendance: [],
    callUpsByMatchId: {},
  };
  const [
    { trainings, matches, occurrencePlans, plans, attendance, callUpsByMatchId },
    seasonRecord,
    standings,
    results,
  ] = await Promise.all([
    tab === "calendario" ? getPublicCalendarData(startStr, endStr, activeCategory === "all" ? undefined : activeCategory) : noCalendar,
    tab === "bilancio" ? getPublicSeasonRecord() : [],
    tab === "classifica" ? getPublicStandings() : [],
    tab === "calendario" ? getPublicRecentResults(activeCategory === "all" ? undefined : activeCategory) : [],
  ]);
  // Rilettura delle classifiche dalla federazione in secondo piano, solo se
  // i dati hanno più di 2 ore (chi visita non aspetta mai il portale).
  scheduleFederationRefresh();

  const occurrencePlanIds = new Map(
    occurrencePlans
      .filter((o) => o.isPublic)
      .map((o) => [occurrenceKey(o.trainingRuleId, o.occurrenceDate), o.planId] as const),
  );
  const trainingEvents = expandTrainings(trainings, start, end, occurrencePlanIds);
  const matchEvents = matchesToEvents(matches);
  const monthEvents = sortEvents([...trainingEvents, ...matchEvents]);
  const eventsByDate = groupEventsByDate(monthEvents);

  const planById = new Map(plans.map((p) => [p.id, p] as const));
  const plansByEventId: Record<string, EventPlan> = {};
  for (const event of monthEvents) {
    if (event.kind !== "training" || !event.planId) continue;
    const plan = planById.get(event.planId);
    if (!plan) continue;
    plansByEventId[event.id] = { title: plan.title, blocks: plan.blocks };
  }

  const attendanceByOccurrence = new Map(
    attendance.map((a) => [occurrenceKey(a.trainingRuleId, a.sessionDate), a.records] as const),
  );
  const attendanceByEventId: Record<string, EventAttendance> = {};
  for (const event of monthEvents) {
    if (event.kind !== "training") continue;
    const records = attendanceByOccurrence.get(occurrenceKey(event.ruleId, event.date));
    if (records) attendanceByEventId[event.id] = { records };
  }

  const callUpsByEventId: Record<string, EventCallUps> = {};
  for (const event of monthEvents) {
    if (event.kind !== "match") continue;
    const names = callUpsByMatchId[event.id];
    if (names && names.length > 0) callUpsByEventId[event.id] = { names };
  }

  // "Prossimo appuntamento" sempre ancorato a oggi (finestra fissa di 30
  // giorni), qualunque sia il mese sfogliato nel calendario sotto.
  const nowDate = new Date();
  const upcoming = monthEvents
    .filter((event) => event.date >= agendaStartStr && event.date <= agendaEndStr && !eventHasPassed(event, nowDate))
    .slice(0, 4);

  const catForTabs = activeCategory === "all" ? undefined : activeCategory;
  const standingsShown = standings.filter((entry) => activeCategory === "all" || entry.category === activeCategory);
  const recordsShown = seasonRecord.filter((record) => activeCategory === "all" || record.category === activeCategory);

  return (
    <div className="ambient flex min-h-screen flex-col">
      {/* Il colore scelto nell'editor: solo un colore valido (#rrggbb) arriva qui, vedi lookCss(). */}
      {css && <style>{css}</style>}
      {isBannerVisible(content) && <SiteBannerView banner={content.banner} />}
      <PublicHeader nav={<SiteTabs active={tab} cat={catForTabs} variant="header" hidden={hiddenTabs} />} />
      {tab === "calendario" && <PublicTour team="u14u15" />}
      {!isHidden(content, "liveBanner") && <LiveScoreBanner team="u14u15" />}

      {tab === "calendario" ? (
        <section className="court-stage">
          <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 pb-16 pt-7 sm:gap-8 sm:px-6 sm:pb-24 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:items-center lg:gap-14 lg:px-8">
            <div>
              <p className="eyebrow rise text-sm normal-case tracking-normal text-sand-300" style={{ "--i": 0 } as CSSProperties}>
                <span data-site-text="heroEyebrow">{siteText(content, "heroEyebrow")}</span>
              </p>
              <h1
                data-site-text="heroTitle"
                className="display-wide rise mt-2 break-words text-[2.6rem] leading-[0.98] text-white sm:mt-3 sm:text-[4.25rem] sm:leading-[0.96]"
                style={{ "--i": 1 } as CSSProperties}
              >
                {hasDefaultHeroTitle(content) ? (
                  <>
                    Allenamenti <span className="text-sand-300">&amp;</span> partite
                  </>
                ) : (
                  siteText(content, "heroTitle")
                )}
              </h1>
              <p className="rise mt-3 hidden max-w-md text-base leading-relaxed text-white/80 sm:block" style={{ "--i": 2 } as CSSProperties}>
                <span data-site-text="heroSubtitle">{siteText(content, "heroSubtitle")}</span>
              </p>
              <div className="rise mt-4 grid grid-cols-2 gap-2.5 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3" style={{ "--i": 3 } as CSSProperties}>
                {!isHidden(content, "icsButton") && (
                  <FileLink
                    href={activeCategory === "all" ? "/calendario.ics" : `/calendario.ics?cat=${activeCategory}`}
                    aria-label="Aggiungi al tuo calendario"
                    data-tour="public-ics-button"
                    data-public-ics
                    className={buttonVariants({ variant: "secondary", size: "lg", className: "btn-shine h-11 px-3 text-sm focus-visible:ring-white focus-visible:ring-offset-sea-950 sm:h-12 sm:px-6 sm:text-[15px]" })}
                    sheetTitle={activeCategory === "all" ? "Calendario Volley Lignano" : `Calendario Volley Lignano ${CATEGORY_LABELS[activeCategory]}`}
                  >
                    <CalendarPlus className="h-[18px] w-[18px]" />
                    <span className="sm:hidden">Aggiungi</span>
                    <span className="hidden sm:inline">Aggiungi al tuo calendario</span>
                  </FileLink>
                )}
                {!isHidden(content, "pdfButton") && (
                  <FileLink
                    href={pdfHref}
                    data-public-matches-pdf
                    data-tour="public-pdf"
                    className={buttonVariants({ variant: "onDark", size: "lg", className: "h-11 px-3 text-sm focus-visible:ring-white focus-visible:ring-offset-sea-950 sm:h-12 sm:px-6 sm:text-[15px]" })}
                    sheetTitle={pdfTitle}
                  >
                    <FileDown className="h-[18px] w-[18px]" />
                    <span className="sm:hidden">PDF partite</span>
                    <span className="hidden sm:inline">Scarica le partite (PDF)</span>
                  </FileLink>
                )}
              </div>
            </div>

            {!isHidden(content, "upcoming") && (
              <UpcomingPanel
                className="rise"
                style={{ "--i": 4 } as CSSProperties}
                events={upcoming}
                plansByEventId={plansByEventId}
                attendanceByEventId={attendanceByEventId}
                callUpsByEventId={callUpsByEventId}
              />
            )}
          </div>
        </section>
      ) : (
        <section className="auth-stage relative overflow-hidden border-b border-border">
          <span aria-hidden className="hero-blob hero-blob-a" />
          <div className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 pb-5 pt-6 sm:px-6 sm:pb-7 sm:pt-9 lg:px-8">
            <div>
              <p className="eyebrow rise" style={{ "--i": 0 } as CSSProperties}>
                {siteText(content, "heroEyebrow")}
              </p>
              <h1 className="display-wide rise mt-2 text-[2rem] leading-[1.04] text-foreground sm:text-[2.75rem]" style={{ "--i": 1 } as CSSProperties}>
                {tab === "classifica" ? "Classifica" : "Bilancio stagione"}
              </h1>
              <p className="rise mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base" style={{ "--i": 2 } as CSSProperties}>
                {tab === "classifica" ? siteText(content, "classificaSubtitle") : siteText(content, "bilancioSubtitle")}
              </p>
            </div>
            <div className="rise w-full sm:w-72" style={{ "--i": 3 } as CSSProperties}>
              <CategoryFilter active={activeCategory} vista={tab} />
            </div>
          </div>
        </section>
      )}

      <main key={tab} className="tab-panel mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-5 sm:px-6 sm:pb-14 sm:pt-9 lg:px-8">
        {tab === "calendario" && !isHidden(content, "recentResults") && <RecentResults results={results} />}
        {tab === "calendario" && (
          <CalendarSection
            monthDate={monthDate}
            eventsByDate={eventsByDate}
            plansByEventId={plansByEventId}
            attendanceByEventId={attendanceByEventId}
            callUpsByEventId={callUpsByEventId}
            monthNav={<MonthNav monthDate={monthDate} cat={activeCategory === "all" ? undefined : activeCategory} />}
            filters={<CategoryFilter active={activeCategory} month={monthParam} />}
          />
        )}

        {tab === "classifica" &&
          (standingsShown.length > 0 ? (
            <StandingsSection standings={standingsShown} />
          ) : (
            <EmptyTab icon={<Trophy className="h-5 w-5" />} text={siteText(content, "classificaEmpty")} />
          ))}

        {tab === "bilancio" &&
          (recordsShown.some((record) => record.played > 0) ? (
            <SeasonRecordSection records={recordsShown} />
          ) : (
            <EmptyTab icon={<BarChart3 className="h-5 w-5" />} text={siteText(content, "bilancioEmpty")} />
          ))}
      </main>

      <PublicFooter tagline={siteText(content, "footerTagline")} name={siteText(content, "footerName")} />
      <SiteTabs active={tab} cat={catForTabs} variant="bar" hidden={hiddenTabs} />
    </div>
  );
}

/** La scheda senza niente da mostrare (ancora): una frase, non una pagina vuota. */
function EmptyTab({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong bg-surface/70 px-6 py-14 text-center">
      <span className="icon-chip mb-3 h-11 w-11 rounded-2xl">{icon}</span>
      <p className="max-w-sm text-sm font-medium text-muted-foreground">{text}</p>
    </div>
  );
}
