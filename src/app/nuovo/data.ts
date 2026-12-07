import { format } from "date-fns";
import {
  eventHasPassed,
  expandTrainings,
  getMonthGridRange,
  getUpcomingAgendaRange,
  matchesToEvents,
  occurrenceKey,
  sortEvents,
} from "@/lib/calendar";
import { getPublicCalendarData } from "@/lib/publicCalendarData";
import { parseMonthParam } from "@/lib/month";
import type { CalendarEvent, Category, TrainingTeam } from "@/lib/types";

export type Cat = "all" | Category;

export function parseCat(value: string | string[] | undefined): Cat {
  const v = Array.isArray(value) ? value[0] : value;
  return v === "U14" || v === "U15" ? v : "all";
}
export function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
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

export interface PlanInfo { title: string; blocks: { id: string; title: string; durationMinutes: number; content: string }[] }
export interface MonthData {
  monthDate: Date;
  gridStart: Date;
  gridEnd: Date;
  events: CalendarEvent[];
  plans: Record<string, PlanInfo>;
  attendance: Record<string, { fullName: string; status: string }[]>;
  callUps: Record<string, string[]>;
}

/** Il mese (con le settimane che lo completano) come lo legge il calendario di oggi: stessi dati pubblici, stessa cache. */
export async function loadMonth(monthParam: string | undefined, cat: Cat, team: TrainingTeam = "u14u15"): Promise<MonthData> {
  const monthDate = parseMonthParam(monthParam);
  const { start, end } = getMonthGridRange(monthDate);
  const data = await getPublicCalendarData(format(start, "yyyy-MM-dd"), format(end, "yyyy-MM-dd"), cat === "all" ? undefined : cat, team);
  const planIds = new Map(data.occurrencePlans.filter((o) => o.isPublic).map((o) => [occurrenceKey(o.trainingRuleId, o.occurrenceDate), o.planId] as const));
  const events = sortEvents([...expandTrainings(data.trainings, start, end, planIds), ...(team === "minivolley" ? [] : matchesToEvents(data.matches))]);
  const planById = new Map(data.plans.map((p) => [p.id, p] as const));
  const plans: MonthData["plans"] = {};
  const attendance: MonthData["attendance"] = {};
  const attBy = new Map(data.attendance.map((a) => [occurrenceKey(a.trainingRuleId, a.sessionDate), a.records] as const));
  const callUps: MonthData["callUps"] = {};
  for (const e of events) {
    if (e.kind === "training") {
      const plan = e.planId ? planById.get(e.planId) : undefined;
      if (plan) plans[e.id] = { title: plan.title, blocks: plan.blocks };
      const rec = attBy.get(occurrenceKey(e.ruleId, e.date));
      if (rec) attendance[e.id] = rec;
    } else {
      const names = data.callUpsByMatchId[e.id];
      if (names && names.length > 0) callUps[e.id] = names;
    }
  }
  return { monthDate, gridStart: start, gridEnd: end, events, plans, attendance, callUps };
}

export const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export function eventStart(e: CalendarEvent) {
  return `${e.date}T${e.kind === "match" ? e.time : e.startTime}`;
}
