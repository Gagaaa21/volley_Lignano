import { matchTitle } from "@/lib/calendar";
import { CATEGORY_SHORT } from "@/lib/category";
import type { CalendarEvent } from "@/lib/types";

/** Un evento del calendario dura sempre esattamente quanto sa l'app tranne
 * le partite, di cui non è modellata un'ora di fine: qui si stima una durata
 * tipica (riscaldamento incluso), pensata per l'app Calendario del
 * telefono, non per un uso agonistico del dato. */
const DEFAULT_MATCH_DURATION_MINUTES = 120;

/** La categoria (CATEGORIES) di una partita nel file .ics: in casa o in trasferta. */
export const MATCH_HOME_CATEGORY = "In casa";
export const MATCH_AWAY_CATEGORY = "Trasferta";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Formatta data+ora locali (senza fuso, TZID implicito Europe/Rome: tutto
 * il club è nello stesso fuso, e floating time evita complicazioni DST). */
function toICSDateTime(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  return `${y}${pad(m)}${pad(d)}T${pad(hh)}${pad(mm)}00`;
}

function addMinutes(dateStr: string, timeStr: string, minutes: number): { date: string; time: string } {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = timeStr.split(":").map(Number);
  const dt = new Date(y, m - 1, d, hh, mm + minutes);
  return {
    date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`,
    time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`,
  };
}

/** RFC 5545: virgole, punti e virgola e newline vanno protetti con backslash. */
function escapeICSText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n");
}

/** RFC 5545: le righe vanno spezzate a 75 ottetti, continuazione con uno
 * spazio iniziale — senza, alcuni client (es. Outlook) troncano o ignorano
 * le righe più lunghe. */
function foldICSLine(line: string): string {
  if (line.length <= 75) return line;
  const chunks: string[] = [];
  let i = 0;
  while (i < line.length) {
    const size = i === 0 ? 75 : 74;
    chunks.push(line.slice(i, i + size));
    i += size;
  }
  return chunks.join("\r\n ");
}

export function eventTitle(event: CalendarEvent): string {
  return event.kind === "training" ? event.title : matchTitle(event);
}

/** Il titolo con la categoria davanti («U14 · vs Degano»), per dove non c'è un'etichetta colorata accanto: il calendario del
 * telefono e la condivisione. Altrimenti due partite di categorie diverse con la stessa avversaria sarebbero uguali. */
export function eventFullTitle(event: CalendarEvent): string {
  if (event.kind === "match" && event.category) return `${CATEGORY_SHORT[event.category]} · ${matchTitle(event)}`;
  return eventTitle(event);
}

/** Il risultato di una partita giocata, per la descrizione: «Risultato: vinta 3–1 (25-20, 23-25, 25-18, 25-22)». I tornei no
 * (più avversarie, nessun unico risultato). */
export function matchResultLine(event: CalendarEvent): string | null {
  if (event.kind !== "match" || event.isTournament || event.resultSetsWon === null || event.resultSetsLost === null) return null;
  const outcome = event.resultSetsWon > event.resultSetsLost ? "vinta" : event.resultSetsWon < event.resultSetsLost ? "persa" : "pari";
  const sets = event.setScores && event.setScores.length > 0 ? ` (${event.setScores.map((s) => `${s.us}-${s.them}`).join(", ")})` : "";
  return `Risultato: ${outcome} ${event.resultSetsWon}–${event.resultSetsLost}${sets}`;
}

function eventDescription(event: CalendarEvent): string | null {
  if (event.kind === "training") return event.notes;
  const parts: string[] = [];
  const result = matchResultLine(event);
  if (result) parts.push(result);
  if (event.isFriendly) parts.push("Amichevole");
  if (event.meetingTime || event.meetingLocation) {
    parts.push(
      `Ritrovo${event.meetingTime ? ` alle ${event.meetingTime}` : ""}${event.meetingLocation ? ` · ${event.meetingLocation}` : ""}`,
    );
  }
  if (event.notes) parts.push(event.notes);
  return parts.length > 0 ? parts.join("\n") : null;
}

function eventToVEVENT(event: CalendarEvent, stamp: string): string[] {
  const start =
    event.kind === "training" ? toICSDateTime(event.date, event.startTime) : toICSDateTime(event.date, event.time);
  const end =
    event.kind === "training"
      ? toICSDateTime(event.date, event.endTime)
      : (() => {
          const e = addMinutes(event.date, event.time, DEFAULT_MATCH_DURATION_MINUTES);
          return toICSDateTime(e.date, e.time);
        })();
  const description = eventDescription(event);

  const lines = [
    "BEGIN:VEVENT",
    `UID:${event.id}@volley-lignano`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${escapeICSText(eventFullTitle(event))}`,
    `LOCATION:${escapeICSText(event.location)}`,
  ];
  // In casa o in trasferta, come categoria dell'evento: lo script per Google Calendar (scripts/google-calendar) la usa per
  // dare alle partite in casa un colore diverso da quelle in trasferta.
  if (event.kind === "match") lines.push(`CATEGORIES:${event.isHome ? MATCH_HOME_CATEGORY : MATCH_AWAY_CATEGORY}`);
  if (description) lines.push(`DESCRIPTION:${escapeICSText(description)}`);
  lines.push("END:VEVENT");
  return lines;
}

function nowStamp(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

/** Calendario completo (feed .ics con più eventi, per l'abbonamento). */
export function buildICSCalendar(events: CalendarEvent[], calendarName: string): string {
  const stamp = nowStamp();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Volley Lignano//Calendario pubblico//IT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeICSText(calendarName)}`,
    "X-WR-TIMEZONE:Europe/Rome",
    // Per chi si abbona: ricaricare ogni ora (Calendario dell'iPhone e Outlook lo rispettano; Google decide da sé).
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...events.flatMap((event) => eventToVEVENT(event, stamp)),
    "END:VCALENDAR",
  ];
  return lines.map(foldICSLine).join("\r\n") + "\r\n";
}

/** Singolo evento (download rapido dal dettaglio di un evento). */
export function buildICSSingleEvent(event: CalendarEvent): string {
  return buildICSCalendar([event], eventFullTitle(event));
}
