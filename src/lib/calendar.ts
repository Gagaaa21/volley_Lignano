import { addDays, endOfMonth, endOfWeek, format, parseISO, startOfMonth, startOfWeek, startOfDay } from "date-fns";
import type { CalendarEvent, Match, TrainingRule } from "@/lib/types";

/** Orario e luogo di una data di un allenamento. */
export interface OccurrenceSchedule {
  startTime: string;
  endTime: string;
  location: string;
  /** Orario e luogo di sempre, se quella data è stata cambiata solo per quella volta; altrimenti null. */
  usual: { startTime: string; endTime: string; location: string } | null;
}

/**
 * Orario e luogo di un allenamento in una certa data: quelli della regola,
 * oppure quelli cambiati solo per quel giorno (vedi
 * TrainingRule.occurrenceOverrides). Un allenamento singolo si modifica
 * direttamente, quindi per "once" valgono sempre quelli della regola.
 */
export function occurrenceSchedule(rule: TrainingRule, date: string): OccurrenceSchedule {
  const override =
    rule.repeat === "once" ? undefined : (rule.occurrenceOverrides ?? []).find((o) => o.date === date);
  const usualSchedule = { startTime: rule.startTime, endTime: rule.endTime, location: rule.location };
  if (!override) return { ...usualSchedule, usual: null };
  const schedule = {
    startTime: override.startTime,
    endTime: override.endTime,
    location: override.location.trim() || rule.location,
  };
  // Una data con solo le convocate cambiate ha l'orario di sempre: non è «spostata».
  const moved =
    schedule.startTime !== rule.startTime || schedule.endTime !== rule.endTime || schedule.location !== rule.location;
  return { ...schedule, usual: moved ? usualSchedule : null };
}

/**
 * Le atlete convocate a una data: quelle cambiate solo per quel giorno, altrimenti quelle della serie.
 * Elenco vuoto = nessuna convocata (le convocazioni esistono solo per gli allenamenti U12/13).
 */
export function occurrenceConvokedIds(rule: TrainingRule, date: string): string[] {
  const override =
    rule.repeat === "once" ? undefined : (rule.occurrenceOverrides ?? []).find((o) => o.date === date);
  return override?.convokedAthleteIds ?? rule.convokedAthleteIds;
}

export function getMonthGridRange(monthDate: Date): { start: Date; end: Date } {
  const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
  return { start, end };
}

/** Finestra fissa di 30 giorni da oggi (oggi incluso) per la sezione Agenda
 * della home pubblica: indipendente dal mese eventualmente navigato nel
 * calendario sopra, così l'elenco resta sempre ancorato a oggi invece che
 * al mese in visualizzazione. */
export function getUpcomingAgendaRange(today: Date = new Date()): { start: Date; end: Date } {
  return { start: today, end: addDays(today, 29) };
}

/** Una partita si considera ancora «in corso» per questo tempo dopo il fischio d'inizio, poi è passata. */
export const MATCH_DURATION_MS = 3 * 60 * 60 * 1000;

/** Una partita (data e ora «YYYY-MM-DDTHH:mm») è già finita, o quasi sicuramente? */
export function matchHasPassed(matchDate: string, now: Date = new Date()): boolean {
  const start = new Date(matchDate.slice(0, 16)).getTime();
  return Number.isFinite(start) && start + MATCH_DURATION_MS <= now.getTime();
}

/**
 * L'impegno è già passato? Di un giorno prima sì; di oggi un allenamento quando è finito (l'ora di fine) e una partita tre ore
 * dopo l'inizio. Serve a «Prossimo appuntamento»: non deve mostrare l'allenamento di stasera alle 22.
 */
export function eventHasPassed(event: CalendarEvent, now: Date = new Date()): boolean {
  const today = format(now, "yyyy-MM-dd");
  if (event.date < today) return true;
  if (event.date > today) return false;
  if (event.kind === "training") return event.endTime <= format(now, "HH:mm");
  return matchHasPassed(`${event.date}T${event.time}`, now);
}

export function groupEventsByDate(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const map = new Map<string, CalendarEvent[]>();
  for (const event of sortEvents(events)) {
    const list = map.get(event.date);
    if (list) list.push(event);
    else map.set(event.date, [event]);
  }
  return map;
}

export function occurrenceKey(trainingRuleId: string, date: string): string {
  return `${trainingRuleId}_${date}`;
}

/**
 * Expands recurring training rules into concrete dated instances within
 * [rangeStart, rangeEnd] (inclusive, both at day precision). occurrencePlanIds
 * maps occurrenceKey(ruleId, date) -> planId, per una scheda collegata a una
 * singola data (vedi TrainingOccurrencePlan): se assente, l'evento ha
 * planId: null anche se la regola stessa è ricorrente.
 */
export function expandTrainings(
  trainings: TrainingRule[],
  rangeStart: Date,
  rangeEnd: Date,
  occurrencePlanIds: Map<string, string> = new Map(),
): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  // Si confrontano giorni, non istanti: chi passa «adesso» (es. le 15:00) come inizio non deve perdere un allenamento di oggi,
  // né l'ultimo giorno di una serie.
  const fromDay = startOfDay(rangeStart);
  const toDay = startOfDay(rangeEnd);

  for (const rule of trainings) {
    if (!rule.isActive) continue;

    if (rule.repeat === "once") {
      const eventDate = parseISO(rule.startDate);
      if (eventDate >= fromDay && eventDate <= toDay) {
        events.push({
          kind: "training",
          id: `${rule.id}:${rule.startDate}`,
          ruleId: rule.id,
          date: rule.startDate,
          startTime: rule.startTime,
          endTime: rule.endTime,
          title: rule.title,
          location: rule.location,
          notes: rule.notes,
          planId: occurrencePlanIds.get(occurrenceKey(rule.id, rule.startDate)) ?? null,
          team: rule.team,
          isTournament: rule.isTournament,
          color: rule.color,
          usual: null,
        });
      }
      continue;
    }

    if (rule.weekdays.length === 0) continue;

    const ruleStart = parseISO(rule.startDate);
    const ruleEnd = rule.endDate ? parseISO(rule.endDate) : null;
    const excludedDates = new Set(rule.excludedDates ?? []);

    let cursor = ruleStart > fromDay ? ruleStart : fromDay;
    const upperBound = ruleEnd && ruleEnd < toDay ? ruleEnd : toDay;

    // Freno contro intervalli sbagliati: più di due anni di giorni non servono a nessuna pagina.
    let safety = 0;
    while (cursor <= upperBound && safety < 800) {
      safety += 1;
      const dateStr = format(cursor, "yyyy-MM-dd");
      if (rule.weekdays.includes(cursor.getDay()) && !excludedDates.has(dateStr)) {
        // Orario e luogo possono essere stati cambiati solo per questa data.
        const schedule = occurrenceSchedule(rule, dateStr);
        events.push({
          kind: "training",
          id: `${rule.id}:${dateStr}`,
          ruleId: rule.id,
          date: dateStr,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          usual: schedule.usual,
          title: rule.title,
          location: schedule.location,
          notes: rule.notes,
          planId: occurrencePlanIds.get(occurrenceKey(rule.id, dateStr)) ?? null,
          team: rule.team,
          isTournament: rule.isTournament,
          color: rule.color,
        });
      }
      cursor = addDays(cursor, 1);
    }
  }

  return events;
}

export function matchesToEvents(matches: Match[]): CalendarEvent[] {
  return matches.map((m) => ({
    kind: "match",
    id: m.id,
    date: m.matchDate.slice(0, 10),
    time: m.matchDate.slice(11, 16),
    team: m.team,
    category: m.category,
    opponent: m.opponent,
    isHome: m.isHome,
    location: m.location,
    isFriendly: m.isFriendly,
    isTournament: m.isTournament,
    meetingTime: m.meetingTime,
    meetingLocation: m.meetingLocation,
    notes: m.notes,
    setScores: m.setScores,
    resultSetsWon: m.resultSetsWon,
    resultSetsLost: m.resultSetsLost,
    tournamentGames: m.tournamentGames,
  }));
}

export function eventTime(event: CalendarEvent): string {
  return event.kind === "training" ? event.startTime : event.time;
}

/**
 * Titolo di una partita: "vs {avversaria}" nel caso comune, ma senza
 * anteporre "vs" quando è un torneo/triangolare — lì "opponent" descrive
 * l'evento ("Triangolare con Latisana e Concordia"), non una singola
 * squadra, quindi "vs" davanti non avrebbe senso grammaticale. Un'unica
 * funzione condivisa da tutti i punti del sito che mostrano il nome di una
 * partita, invece di ripetere la stessa concatenazione ovunque.
 */
export function matchTitle(match: { opponent: string; isTournament: boolean }): string {
  return match.isTournament ? match.opponent : `vs ${match.opponent}`;
}

export function sortEvents(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return eventTime(a).localeCompare(eventTime(b));
  });
}
