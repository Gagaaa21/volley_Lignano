import type { Metadata } from "next";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarX2, Info, KeyRound, Link2Off, PauseCircle, Wrench } from "lucide-react";
import { getRepo } from "@/lib/db";
import { matchTitle } from "@/lib/calendar";
import { matchCategoryOf } from "@/lib/category";
import { isAppSettingsMissing, isAvailabilityTableMissing } from "@/lib/availability/missing";
import { DEFAULT_REPORTING_POLICY, byPhrase, fromLabel, parentClosedNote, type ReportingPolicy } from "@/lib/availability/reporting";
import { canUseFamilyLink, isAbsence, matchesForAthlete, staffNamesById } from "@/lib/availability/rules";
import { answerWhen, deadlineLabel } from "@/lib/availability/format";
import { parseFamilySection } from "@/lib/availability/familySection";
import { isFamilyToken } from "@/lib/availability/token";
import { certificateStatus, statusLabel, type MedicalCertificate } from "@/lib/medical/certificate";
import { nowLocalIso, todayIso } from "@/lib/today";
import type { Athlete } from "@/lib/types";
import { AvailabilityPanel, type FamilyMatchItem } from "@/components/availability/AvailabilityPanel";
import { FamilySectionHeader } from "@/components/availability/FamilySectionHeader";
import { FamilyShell } from "@/components/availability/FamilyShell";
import { FamilyTabs, type FamilyTab } from "@/components/availability/FamilyTabs";
import { FamilyCertificateCard } from "@/components/medical/FamilyCertificateCard";
import { saveFamilyCertificateAction } from "./actions";
import { CategoryTag } from "@/components/ui/CategoryTag";
import { EmptyState } from "@/components/ui/EmptyState";

// Un titolo e una descrizione uguali per tutti: l'anteprima di WhatsApp non deve mai mostrare il nome di un'atleta. La pagina
// non va sui motori di ricerca e non passa il suo indirizzo (che contiene il codice) ai siti verso cui porta.
export const metadata: Metadata = {
  title: "Assenze e certificato medico",
  description: "Segnala le partite a cui non ci sarà e il certificato medico.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Cambia a ogni visita e dipende dal codice: mai in cache.
export const dynamic = "force-dynamic";

function InvalidLink() {
  return (
    <FamilyShell>
      <EmptyState
        icon={Link2Off}
        title="Questo link non funziona"
        description="Può essere sbagliato o essere stato sostituito da uno nuovo. Chiedi all'allenatore di mandartelo di nuovo."
      />
    </FamilyShell>
  );
}

function NotReady() {
  return (
    <FamilyShell>
      <EmptyState
        icon={Wrench}
        title="Il servizio non è ancora attivo"
        description="Riprova più tardi, oppure sentite l'allenatore."
      />
    </FamilyShell>
  );
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export default async function FamilyAvailabilityPage({
  params,
  searchParams,
}: {
  params: Promise<{ codice: string }>;
  searchParams: Promise<{ sezione?: string | string[] }>;
}) {
  const { codice } = await params;
  const { sezione } = await searchParams;
  // Un indirizzo inventato non arriva nemmeno al database; e ogni caso sbagliato mostra la stessa cosa.
  if (!isFamilyToken(codice)) return <InvalidLink />;

  // Sempre il database reale: chi apre un link non ha una sessione, e non dipende dalla modalità prova di nessuno.
  const repo = await getRepo();
  let athlete: Athlete | null;
  try {
    athlete = await repo.findAthleteByFamilyToken(codice);
  } catch (error) {
    if (!isAvailabilityTableMissing(error)) throw error;
    return <NotReady />;
  }
  if (!athlete || !canUseFamilyLink(athlete)) return <InvalidLink />;

  const now = nowLocalIso();
  const upcoming = await repo.listMatches({ team: athlete.team, from: now.slice(0, 10) });
  // Le regole e le scelte dello staff partita per partita; se la tabella delle impostazioni manca valgono quelle di serie.
  let policy: ReportingPolicy = DEFAULT_REPORTING_POLICY;
  try {
    const [rules, settings] = await Promise.all([repo.getReportingRules(), repo.listMatchReporting(upcoming.map((match) => match.id))]);
    policy = { rules, matches: new Map(settings.map((setting) => [setting.matchId, setting] as const)) };
  } catch (error) {
    if (!isAppSettingsMissing(error)) throw error;
  }
  const options = matchesForAthlete(athlete, upcoming, now, 12, policy);
  // Senza la tabella delle assenze (null) o quella delle impostazioni, dove sta il certificato (undefined), quella parte si spiega da
  // sola e il resto funziona; senza entrambe, niente pagina d'errore: si dice che non è pronto.
  const [answers, certificate] = await Promise.all([
    repo.listMatchAvailability({ athleteId: athlete.id, matchIds: options.map(({ match }) => match.id) }).catch((error: unknown) => {
      if (!isAvailabilityTableMissing(error)) throw error;
      return null;
    }),
    repo.getMedicalCertificate(athlete.id).catch((error: unknown): MedicalCertificate | null | undefined => {
      if (!isAppSettingsMissing(error)) throw error;
      return undefined;
    }),
  ]);
  if (answers === null && certificate === undefined) return <NotReady />;
  const absenceByMatch = new Map((answers ?? []).filter(isAbsence).map((row) => [row.matchId, row] as const));
  // Chi dello staff ha scritto qualcosa si vede con il suo nome («Segnata da Gaga»): solo il nome, niente altro dell'account.
  const staffNames =
    [...absenceByMatch.values()].some((row) => row.updatedBy) || certificate?.updatedBy
      ? staffNamesById(await repo.listStaff())
      : new Map<string, string>();
  const today = todayIso();
  const status = certificate === undefined ? null : certificateStatus(certificate, today);
  const certificateCard =
    status && certificate !== undefined ? (
      <FamilyCertificateCard
        status={status}
        label={statusLabel(status)}
        issuedOn={certificate?.issuedOn ?? null}
        validUntil={certificate?.validUntil ?? null}
        author={
          certificate
            ? `Data scritta ${
                certificate.by === "parent" ? "da voi" : byPhrase(certificate.updatedBy ? staffNames.get(certificate.updatedBy) : null)
              } · ${answerWhen(certificate.updatedAt)}`
            : null
        }
        photo={certificate?.photo ? { uploadedAt: certificate.photo.uploadedAt, when: answerWhen(certificate.photo.uploadedAt) } : null}
        today={today}
        save={saveFamilyCertificateAction.bind(null, codice)}
      />
    ) : null;

  // Solo quello che serve a mostrare le partite: mai chi è convocata né altri dati.
  const items: FamilyMatchItem[] = options.map(({ match, open, state, setting }) => {
    const row = absenceByMatch.get(match.id);
    const meeting = [match.meetingTime ? `ore ${match.meetingTime}` : null, match.meetingLocation].filter(Boolean).join(" · ");
    return {
      matchId: match.id,
      title: matchTitle(match),
      dateLabel: capitalize(format(parseISO(match.matchDate.slice(0, 10)), "EEEE d MMMM", { locale: it })),
      dateParts: {
        weekday: format(parseISO(match.matchDate.slice(0, 10)), "EEE", { locale: it }),
        day: format(parseISO(match.matchDate.slice(0, 10)), "d"),
        month: format(parseISO(match.matchDate.slice(0, 10)), "MMM", { locale: it }),
      },
      timeLabel: match.matchDate.slice(11, 16),
      place: match.location,
      homeAway: match.isHome ? "Casa" : "Trasferta",
      kind: match.isTournament ? "Torneo" : match.isFriendly ? "Amichevole" : null,
      meeting: meeting || null,
      open,
      deadline: state.kind === "open" ? deadlineLabel(state.deadline) : null,
      closedNote: parentClosedNote(state, policy.rules),
      message: setting?.message ?? null,
      messageFrom: setting?.message ? fromLabel(setting.messageBy) : null,
      absence: row
        ? {
            reason: row.reason,
            note: row.note,
            by: row.answeredBy,
            byName: row.updatedBy ? (staffNames.get(row.updatedBy) ?? null) : null,
            when: answerWhen(row.updatedAt),
          }
        : null,
    };
  });

  // Le assenze: la sezione di sempre, con la sua intestazione, gli avvisi dello staff e le prossime partite.
  const absences = (
    <section data-family-absences>
      <FamilySectionHeader icon={CalendarX2} eyebrow="Assenze alle partite" title="Segnala chi non ci sarà">
        Tocca <b className="font-semibold text-foreground">Non ci sarà</b> sulle partite a cui {athlete.fullName.split(" ")[0]} non potrà esserci:
        l&apos;allenatore lo vede subito. Se ci sarà non devi fare niente.
      </FamilySectionHeader>

      {policy.rules.paused && (
        <p className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning-soft px-4 py-3 text-sm font-semibold text-foreground" data-family-paused>
          <PauseCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden />
          Le segnalazioni sono sospese: per avvisare, scrivi all&apos;allenatore.
        </p>
      )}
      {policy.rules.notice && (
        <p className="mt-4 flex items-start gap-2.5 rounded-xl bg-primary-soft/70 px-4 py-3 text-sm text-foreground" data-family-notice>
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span>
            <b className="font-semibold">{fromLabel(policy.rules.noticeBy)}:</b> {policy.rules.notice}
          </span>
        </p>
      )}

      <div className="mt-5">
        {answers ? (
          <AvailabilityPanel token={codice} items={items} />
        ) : (
          <p className="rounded-xl bg-surface-muted px-4 py-3 text-sm text-muted-foreground" data-family-absences-not-ready>
            Le assenze alle partite non sono ancora attive: per avvisare, sentite l&apos;allenatore.
          </p>
        )}
      </div>
    </section>
  );

  // Lo stato di ogni sezione sulla sua scheda: si vede subito se c'è qualcosa da fare.
  const absentCount = items.filter((item) => item.absence).length;
  const absencesTab: FamilyTab = {
    id: "assenze",
    label: "Assenze alle partite",
    summary: !answers
      ? "Non ancora attive"
      : absentCount > 0
        ? `${absentCount} ${absentCount === 1 ? "assenza segnalata" : "assenze segnalate"}`
        : items.length > 0
          ? `${items.length} ${items.length === 1 ? "partita" : "partite"} in programma`
          : "Nessuna partita in programma",
    tone: absentCount > 0 ? "primary" : "neutral",
    panel: absences,
  };
  const certificateLabel = status ? statusLabel(status) : null;
  // In regola ma senza foto: la scheda lo dice, perché c'è ancora una cosa da fare.
  const missingPhoto = status?.kind === "valid" && !certificate?.photo;
  const certificateTab: FamilyTab | null =
    certificateCard && certificateLabel
      ? {
          id: "certificato",
          label: "Certificato medico",
          summary: missingPhoto ? "Valido · manca la foto" : certificateLabel.badge,
          tone: missingPhoto ? "warning" : certificateLabel.tone,
          attention: certificateLabel.tone !== "success" || missingPhoto,
          panel: certificateCard,
        }
      : null;

  return (
    <FamilyShell>
      <p className="eyebrow">{certificateTab ? "Assenze e certificato medico" : "Assenze alle partite"}</p>
      <h1 className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-2xl font-extrabold text-foreground sm:text-3xl" data-family-athlete>
        {athlete.fullName}
        <CategoryTag category={matchCategoryOf(athlete.category)} size="md" long />
      </h1>

      <div className="mt-6">
        {certificateTab ? <FamilyTabs tabs={[absencesTab, certificateTab]} initial={parseFamilySection(sezione)} /> : absences}
      </div>

      <p className="mt-8 flex items-start gap-2.5 rounded-xl bg-surface-muted/70 px-3.5 py-3 text-[13px] leading-relaxed text-muted-foreground">
        <KeyRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          Questo link è solo vostro: non condividerlo con altri. Se lo perdi o pensi che sia finito in mani sbagliate, dillo all&apos;allenatore: ne prepara
          uno nuovo e questo smette di funzionare.
        </span>
      </p>
    </FamilyShell>
  );
}
