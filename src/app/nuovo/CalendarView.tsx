import Link from "next/link";
import { addDays, addMonths, format, isSameMonth, isValid, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Ellipsis, FileDown } from "lucide-react";
import { FileLink } from "@/components/files/FileLink";
import { CATEGORY_LABELS } from "@/lib/category";
import { eventHasPassed, groupEventsByDate } from "@/lib/calendar";
import { formatMonthParam } from "@/lib/month";
import { LiveScoreBanner } from "@/components/calendar/LiveScoreBanner";
import { getSiteContent } from "@/lib/siteEditor/content.server";
import { isHidden } from "@/lib/siteEditor/content";
import { SiteChrome } from "./SiteChrome";
import { CalendarKeys } from "./Extras";
import { MonthSwipe } from "./Mobile";
import { EventSheet } from "./EventSheet";
import { LargeTitle } from "./LargeTitle";
import { loadMonth, one, parseCat } from "./data";
import { opponentLogos } from "./logos";
import { CatSeg, EventRow, relativeDay } from "./Parts";
import { lg } from "./base";
import { StageWatch } from "./Stage";
import { AgendaDay } from "./Agenda";

export async function CalendarView({
  params,
  team = "u14u15",
}: {
  params: Record<string, string | string[] | undefined>;
  team?: "u14u15" | "minivolley";
}) {
  const mini = team === "minivolley";
  const base = mini ? lg("/minivolley/calendario") : lg("/calendario");
  const cat = mini ? "all" : parseCat(params.cat);
  const data = await loadMonth(one(params.month), cat, team);
  const [logos, site] = await Promise.all([opponentLogos(data.events), mini ? undefined : getSiteContent()]);
  const monthParam = formatMonthParam(data.monthDate);
  // Un giorno scritto male nell'indirizzo (?day=abc, 2026-02-30) si ignora: prima faceva lanciare un errore a format() e
  // compariva «Qualcosa è andato storto».
  const rawDay = one(params.day);
  const dayParam = rawDay && /^\d{4}-\d{2}-\d{2}$/.test(rawDay) && isValid(parseISO(rawDay)) ? rawDay : undefined;
  const eventParam = one(params.e);
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");
  const byDate = groupEventsByDate(data.events);

  const qs = (extra: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const all = { month: monthParam, cat: cat === "all" ? undefined : cat, ...extra };
    for (const [k, v] of Object.entries(all)) if (v) q.set(k, v);
    const s = q.toString();
    return `${base}${s ? `?${s}` : ""}`;
  };
  const prev = formatMonthParam(addMonths(data.monthDate, -1));
  const next = formatMonthParam(addMonths(data.monthDate, 1));

  // Giorni della griglia (settimane da lunedì).
  const days: Date[] = [];
  for (let d = data.gridStart; d <= data.gridEnd; d = addDays(d, 1)) days.push(d);

  // Agenda: il giorno scelto, oppure il mese (da oggi, se è il mese corrente).
  const monthEvents = data.events.filter((e) => isSameMonth(parseISO(e.date), data.monthDate));
  const agendaEvents = dayParam
    ? (byDate.get(dayParam) ?? [])
    : monthEvents.filter((e) => !isSameMonth(today, data.monthDate) || !eventHasPassed(e, today));
  const agendaDays = [...new Set(agendaEvents.map((e) => e.date))];

  const sheetEvent = eventParam ? data.events.find((e) => `${e.id}|${e.date}` === eventParam) : undefined;
  const icsHref = mini ? "/minivolley/calendario.ics" : cat === "all" ? "/calendario.ics" : `/calendario.ics?cat=${cat}`;
  const pdfHref = cat === "all" ? "/calendario-partite.pdf" : `/calendario-partite.pdf?cat=${cat}`;
  // «Oggi · martedì 8 dicembre», «Domani · …»: il giorno vicino si riconosce subito.
  const label = (d: string) => {
    const near = relativeDay(d, today);
    const full = format(parseISO(d), "EEEE d MMMM", { locale: it });
    return near === "Oggi" || near === "Domani" ? `${near} · ${full}` : full;
  };

  const monthbar = (
    <div className="lg-monthbar">
      <Link href={qs({ month: prev })} className="lg-iconbtn" aria-label="Mese precedente" scroll={false} prefetch={false}>
        <ChevronLeft size={20} aria-hidden />
      </Link>
      <h2 data-nuovo-month>
        {mini ? (
          format(data.monthDate, "MMMM yyyy", { locale: it })
        ) : (
          <>
            <span>{format(data.monthDate, "MMMM", { locale: it })}</span> <small>{format(data.monthDate, "yyyy")}</small>
          </>
        )}
      </h2>
      <span style={{ display: "flex", gap: 8 }}>
        <Link href={qs({ month: next })} className="lg-iconbtn" aria-label="Mese successivo" scroll={false} prefetch={false}>
          <ChevronRight size={20} aria-hidden />
        </Link>
        <details className="lg-pop">
          <summary className="lg-iconbtn" aria-label="Altre azioni">
            <Ellipsis size={20} aria-hidden />
          </summary>
          <div className="lg-pop-panel">
            <FileLink
              href={icsHref}
              data-public-ics
              sheetTitle={
                mini ? "Calendario Minivolley" : cat === "all" ? "Calendario Volley Lignano" : `Calendario Volley Lignano ${CATEGORY_LABELS[cat]}`
              }
              className=""
            >
              <CalendarPlus size={20} aria-hidden /> Aggiungi al calendario (.ics)
            </FileLink>
            {!mini && (
              <FileLink
                href={pdfHref}
                data-public-matches-pdf
                sheetTitle={cat === "all" ? "Calendario partite · Volley Lignano" : `Calendario partite ${CATEGORY_LABELS[cat]} · Volley Lignano`}
                className=""
              >
                <FileDown size={20} aria-hidden /> Scarica le partite (PDF)
              </FileLink>
            )}
            {formatMonthParam(today) !== monthParam && (
              <Link href={qs({ month: formatMonthParam(today), day: undefined })} scroll={false} prefetch={false}>
                <CalendarPlus size={20} aria-hidden /> Torna a oggi
              </Link>
            )}
          </div>
        </details>
      </span>
    </div>
  );

  const month = (
    <>
      <CalendarKeys prev={qs({ month: prev })} next={qs({ month: next })} today={qs({ month: formatMonthParam(today) })} />
      {!mini && (
        <p className="lgk-hint">
          Dalla tastiera: <kbd>←</kbd> <kbd>→</kbd> per cambiare mese, <kbd>T</kbd> per tornare a oggi.
        </p>
      )}

      {/* Sul telefono il mese si cambia anche scorrendo di lato sulla griglia (non cambia scheda: data-no-swipe). */}
      <MonthSwipe prev={qs({ month: prev })} next={qs({ month: next })} />
      <section className="lg-month" aria-label="Mese" data-month-swipe data-no-swipe>
        <div className="lg-weekdays" aria-hidden>
          {["lun", "mar", "mer", "gio", "ven", "sab", "dom"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="lg-days">
          {days.map((d) => {
            const key = format(d, "yyyy-MM-dd");
            const evs = byDate.get(key) ?? [];
            const dots = [...new Set(evs.map((e) => (e.kind === "match" ? (e.category ?? "match") : "training")))].slice(0, 3);
            return (
              <Link
                key={key}
                href={qs({ day: dayParam === key ? undefined : key })}
                className="lg-day"
                scroll={false}
                prefetch={false}
                data-out={isSameMonth(d, data.monthDate) ? undefined : ""}
                data-today={key === todayStr ? "" : undefined}
                data-past={key < todayStr ? "" : undefined}
                aria-current={dayParam === key ? "date" : undefined}
                aria-label={`${label(key)}${evs.length ? `, ${evs.length} ${evs.length === 1 ? "impegno" : "impegni"}` : ""}`}
              >
                <b>{format(d, "d")}</b>
                <span className="lg-dots">
                  {dots.map((k) => (
                    <i key={k} data-k={k} />
                  ))}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
      <div className="lg-legend" aria-label="Legenda">
        {!mini && (
          <span>
            <i style={{ background: "var(--lg-u14)" }} /> Under 14
          </span>
        )}
        {!mini && (
          <span>
            <i style={{ background: "var(--lg-u15)" }} /> Under 15
          </span>
        )}
        <span>
          <i style={{ background: "var(--lg-ink-3)" }} /> Allenamento
        </span>
      </div>
    </>
  );

  const agenda = (
    <section className="lg-stack lgk-agenda" style={{ gap: 18 }} aria-label="Agenda">
      {dayParam && (
        <div className="lg-sec-head">
          <h2 className="lg-first">{label(dayParam)}</h2>
          <Link href={qs({ day: undefined })} scroll={false} prefetch={false}>
            Tutto il mese
          </Link>
        </div>
      )}
      {agendaEvents.length === 0 ? (
        <div className="lg-list">
          <p className="lg-empty">{dayParam ? "Niente in programma questo giorno." : "Nessun impegno in programma questo mese."}</p>
        </div>
      ) : (
        agendaDays.map((day) =>
          mini ? (
            <div key={day} className="lg-sec">
              {!dayParam && (
                <div className="lg-sec-head">
                  <h2>{label(day)}</h2>
                </div>
              )}
              <div className="lg-list">
                {agendaEvents
                  .filter((e) => e.date === day)
                  .map((e) => (
                    <EventRow key={e.id + e.date} e={e} href={qs({ day: dayParam, e: `${e.id}|${e.date}` })} logos={logos} />
                  ))}
              </div>
            </div>
          ) : (
            <AgendaDay
              key={day}
              day={day}
              events={agendaEvents.filter((e) => e.date === day)}
              hrefOf={(e) => qs({ day: dayParam, e: `${e.id}|${e.date}` })}
              logos={logos}
              today={today}
            />
          ),
        )
      )}
    </section>
  );

  return (
    <div className={mini ? "lg-mini" : undefined}>
      <SiteChrome mini={mini} content={site} />
      {mini ? (
        <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
          <LargeTitle title="Calendario" eyebrow="Minivolley" />
          {monthbar}
          {month}
          {agenda}
        </main>
      ) : (
        // Il mese su un palco scuro (come «Oggi»), l'agenda sul foglio chiaro che sale sopra.
        <main className="lg-page lgp-home lgk">
          <section className="lgp-stage lgk-stage" aria-labelledby="lgk-title">
            <StageWatch title="Calendario" />
            {site && !isHidden(site, "liveBanner") && (
              <div className="lg-col lgp-livebox">
                <LiveScoreBanner team="u14u15" inPage />
              </div>
            )}
            <div className="lg-col lgk-stage-in">
              <h1 id="lgk-title" className="lgk-title">
                Calendario <small>{cat === "all" ? "Tutte le categorie" : CATEGORY_LABELS[cat]}</small>
              </h1>
              <CatSeg base={base} cat={cat} extra={`month=${monthParam}`} />
              {monthbar}
              {month}
            </div>
            <span className="lgp-probe" aria-hidden />
          </section>
          <div className="lgp-sheet">
            <div className="lg-col">{agenda}</div>
          </div>
        </main>
      )}
      {/* Sfogliando un altro mese, un tasto «Oggi» sopra la barra in basso riporta al mese corrente. */}
      {!mini && formatMonthParam(today) !== monthParam && (
        <Link href={qs({ month: formatMonthParam(today), day: undefined })} scroll={false} prefetch={false} className="lgx-today" data-back-today>
          <CalendarDays size={17} aria-hidden /> Oggi
        </Link>
      )}
      {sheetEvent && <EventSheet event={sheetEvent} data={data} closeHref={qs({ day: dayParam, e: undefined })} logos={logos} />}
    </div>
  );
}
