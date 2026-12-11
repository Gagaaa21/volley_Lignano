import type { Metadata } from "next";
import { format } from "date-fns";
import { todayIso } from "@/lib/today";
import { List, Plus } from "lucide-react";
import { getActiveRepo } from "@/lib/db";
import { requireStaff, resolveActiveTeam } from "@/lib/auth/guard";
import { expandTrainings, getMonthGridRange, groupEventsByDate, occurrenceConvokedIds, occurrenceKey } from "@/lib/calendar";
import { listTrainingAthletes } from "@/lib/trainingAthletes";
import { parseMonthParam } from "@/lib/month";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { MonthNav } from "@/components/calendar/MonthNav";
import { AdminTrainingCalendar } from "@/components/calendar/AdminTrainingCalendar";
import { SectionTour } from "@/components/tour/SectionTour";
import { SECTION_ALLENAMENTI_STEPS } from "@/components/tour/sectionSteps";

export const metadata: Metadata = {
  title: "Allenamenti",
};

export default async function TrainingsCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month } = await searchParams;
  const monthDate = parseMonthParam(month);
  const session = await requireStaff();
  const team = await resolveActiveTeam(session);

  const repo = await getActiveRepo();
  const [trainings, occurrencePlans, plans, trainingAthletes] = await Promise.all([
    repo.listTrainings({ team }),
    repo.listTrainingOccurrencePlans(),
    repo.listTrainingPlans({ team }),
    listTrainingAthletes(repo, team),
  ]);

  const { start, end } = getMonthGridRange(monthDate);
  const occurrencePlanIds = new Map(
    occurrencePlans.map((o) => [occurrenceKey(o.trainingRuleId, o.occurrenceDate), o.planId] as const),
  );
  const events = expandTrainings(trainings, start, end, occurrencePlanIds);
  const eventsByDate = groupEventsByDate(events);
  const planById = new Map(plans.map((p) => [p.id, p] as const));

  // Quante atlete sono convocate a ogni allenamento (elenco vuoto = tutte quelle attive). Solo numeri: i nomi restano nella pagina del giorno.
  const activeIds = new Set(trainingAthletes.filter((a) => a.isActive).map((a) => a.id));
  const trainingById = new Map(trainings.map((t) => [t.id, t] as const));
  const convokedCounts = new Map<string, number>();
  for (const e of events) {
    if (e.kind !== "training") continue;
    const rule = trainingById.get(e.ruleId);
    if (!rule) continue;
    const ids = occurrenceConvokedIds(rule, e.date).filter((id) => activeIds.has(id));
    const all = occurrenceConvokedIds(rule, e.date).length === 0;
    convokedCounts.set(e.id, all ? activeIds.size : ids.length);
  }

  const todayStr = todayIso();
  // I conti della legenda valgono per il mese mostrato, non per i giorni dei mesi vicini che la griglia fa vedere ai bordi.
  const monthKey = format(monthDate, "yyyy-MM");
  const monthTrainings = events.flatMap((e) => (e.kind === "training" && e.date.startsWith(monthKey) ? [e] : []));
  const monthEventsWithPlan = monthTrainings.filter((e) => e.planId).length;
  const monthEventsWithoutPlan = monthTrainings.filter((e) => !e.planId && e.date >= todayStr).length;

  return (
    <div>
      <PageHeader
        title="Allenamenti"
        description="Tocca un allenamento per collegare o cambiare la scheda di quel giorno."
        help={<SectionTour steps={SECTION_ALLENAMENTI_STEPS} />}
        actions={
          <div className="flex flex-wrap items-center gap-2" data-tour="section-allenamenti-toolbar">
            <LinkButton href="/admin/allenamenti/elenco" variant="outline">
              <List className="h-4 w-4" />
              Elenco regole
            </LinkButton>
            <LinkButton href="/admin/allenamenti/nuovo">
              <Plus className="h-4 w-4" />
              Nuovo allenamento
            </LinkButton>
          </div>
        }
      />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <MonthNav monthDate={monthDate} basePath="/admin/allenamenti" />
        <div
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted-foreground"
          data-tour="section-allenamenti-legend"
        >
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />
            Con scheda <span className="tabular font-semibold text-foreground">{monthEventsWithPlan}</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full border-[1.5px] border-muted-foreground" aria-hidden />
            Da assegnare <span className="tabular font-semibold text-foreground">{monthEventsWithoutPlan}</span>
          </span>
        </div>
      </div>

      <div data-tour="section-allenamenti-calendar">
        <AdminTrainingCalendar
          monthDate={monthDate}
          eventsByDate={eventsByDate}
          planById={planById}
          convokedCounts={convokedCounts}
        />
      </div>
    </div>
  );
}
