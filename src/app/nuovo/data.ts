import { format } from "date-fns";
import { eventHasPassed, expandTrainings, getUpcomingAgendaRange, matchesToEvents, sortEvents } from "@/lib/calendar";
import { getPublicCalendarData } from "@/lib/publicCalendarData";
import type { CalendarEvent, Category, TrainingTeam } from "@/lib/types";

export type Cat = "all" | Category;

export function parseCat(value: string | string[] | undefined): Cat {
  return value === "U14" || value === "U15" ? value : "all";
}

/** Prossimi impegni (30 giorni) già ordinati, senza quelli finiti. */
export async function loadUpcoming(cat: Cat, team: TrainingTeam = "u14u15"): Promise<CalendarEvent[]> {
  const { start, end } = getUpcomingAgendaRange();
  const { trainings, matches } = await getPublicCalendarData(
    format(start, "yyyy-MM-dd"),
    format(end, "yyyy-MM-dd"),
    cat === "all" ? undefined : cat,
    team,
  );
  const now = new Date();
  return sortEvents([...expandTrainings(trainings, start, end, new Map()), ...(team === "minivolley" ? [] : matchesToEvents(matches))]).filter(
    (e) => !eventHasPassed(e, now),
  );
}

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function eventStart(e: CalendarEvent) {
  return `${e.date}T${e.kind === "match" ? e.time : e.startTime}`;
}
