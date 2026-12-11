import type { Metadata } from "next";
import { listTrainingAthletes, isU1213 } from "@/lib/trainingAthletes";
import { notFound } from "next/navigation";
import { Clock, MapPin } from "lucide-react";
import { getActiveRepo } from "@/lib/db";
import { formatDateLong } from "@/lib/format";
import { occurrenceConvokedIds, occurrenceSchedule } from "@/lib/calendar";
import { LinkButton } from "@/components/ui/LinkButton";
import { Card, CardBody } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { AttendanceForm } from "../../../AttendanceForm";
import { MiniAttendanceForm } from "../../../MiniAttendanceForm";

export const metadata: Metadata = {
  title: "Registra presenze",
};

export default async function RecordAttendancePage({
  params,
}: {
  params: Promise<{ ruleId: string; date: string }>;
}) {
  const { ruleId, date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();

  const repo = await getActiveRepo();
  const [training, existingSession] = await Promise.all([
    repo.getTraining(ruleId),
    repo.getAttendanceSessionByOccurrence(ruleId, date),
  ]);
  if (!training) notFound();

  const isMini = training.team === "minivolley";
  // Orario e luogo di quel giorno: possono essere stati cambiati solo per quella data.
  const schedule = occurrenceSchedule(training, date);
  const athletes = await listTrainingAthletes(repo, training.team);
  // U12/13: si propongono solo le convocate (più chi ha già una presenza registrata, per non farla sparire).
  // U14/15 (e Minivolley): tutte le atlete attive della squadra, senza le «U12/13».
  const isSmallGroup = training.ageGroup === "u1213";
  const alreadyRecorded = new Set(Object.keys(existingSession?.records ?? {}));
  const convoked = new Set(occurrenceConvokedIds(training, date));
  const activeAthletes = athletes.filter((a) => {
    if (alreadyRecorded.has(a.id)) return true;
    if (!a.isActive) return false;
    return isSmallGroup ? convoked.has(a.id) : !isU1213(a);
  });
  const convokeHref =
    training.repeat === "once" ? `/admin/allenamenti/${ruleId}` : `/admin/allenamenti/scheda/${ruleId}/${date}`;


  return (
    <div className="mx-auto max-w-2xl lg:max-w-4xl xl:max-w-5xl" data-att-page>
      <PageHeader
        back={{ href: "/admin/presenze", label: "Presenze" }}
        eyebrow={formatDateLong(date)}
        title={existingSession ? "Modifica presenze" : "Registra presenze"}
        description={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-semibold text-foreground/80">{training.title}</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              <span className="tabular">
                {schedule.startTime}–{schedule.endTime}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {schedule.location}
            </span>
          </span>
        }
      />

      <Card>
        <CardBody className="pb-0 pt-5 sm:pb-0 sm:pt-6">
          {activeAthletes.length === 0 ? (
            <div className="mb-5 rounded-xl border border-dashed border-border-strong px-4 py-8 text-center text-sm text-muted-foreground">
              {isSmallGroup ? "Nessuna atleta convocata a questo allenamento." : "Nessuna atleta attiva in anagrafica."}
              <div className="mt-3">
                {isSmallGroup ? (
                  <LinkButton href={convokeHref} variant="soft" size="sm">
                    Scegli le convocate
                  </LinkButton>
                ) : (
                  <LinkButton href="/admin/presenze/atlete/nuova" variant="soft" size="sm">
                    Aggiungine una
                  </LinkButton>
                )}
              </div>
            </div>
          ) : isMini ? (
            <MiniAttendanceForm
              athletes={activeAthletes}
              initialPresentIds={Object.keys(existingSession?.records ?? {})}
              sessionId={existingSession?.id}
              trainingRuleId={ruleId}
              sessionDate={date}
              title={training.title}
              location={schedule.location}
            />
          ) : (
            <AttendanceForm
              athletes={activeAthletes}
              initialRecords={existingSession?.records ?? {}}
              sessionId={existingSession?.id}
              trainingRuleId={ruleId}
              sessionDate={date}
              title={training.title}
              location={schedule.location}
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}
