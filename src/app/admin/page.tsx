import type { Metadata } from "next";
import Link from "next/link";
import { addDays, format, parseISO, subDays } from "date-fns";
import { it } from "date-fns/locale";
import {
  CalendarClock,
  CalendarPlus,
  Binoculars,
  CalendarX2,
  Car,
  Clock,
  Home,
  Plane,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  MapPin,
  Plus,
  ShieldCheck,
  Stethoscope,
  Swords,
  Users,
  Volleyball,
} from "lucide-react";
import { getActiveRepo } from "@/lib/db";
import { requireStaff, resolveActiveTeam, getOwnStaff } from "@/lib/auth/guard";
import { isAvailabilityTableMissing } from "@/lib/availability/missing";
import { absentLabel } from "@/lib/availability/rules";
import { eventHasPassed, expandTrainings, matchHasPassed, matchTitle, matchesToEvents, sortEvents } from "@/lib/calendar";
import { categoryDotClass, MATCH_NO_CATEGORY_LABEL, trainingDotClass } from "@/lib/category";
import { cn } from "@/lib/cn";
import { CategoryTag } from "@/components/ui/CategoryTag";
import { Countdown } from "@/components/dashboard/Countdown";
import { StatTile } from "@/components/ui/StatTile";
import { SectionHeading } from "@/components/ui/PageHeader";
import { LinkButton } from "@/components/ui/LinkButton";
import { ADMIN_PAGES, isPageAvailableForTeam, type AdminPage, type CalendarEvent } from "@/lib/types";
import { isMinivolleyDateRelevant } from "@/lib/minivolleyAttendance";
import { scheduleFederationRefresh } from "@/lib/federation/auto";
import { loadOfficialResults, officialTodoCount, officialTodoParts } from "@/lib/federation/load";
import { certificateStatus } from "@/lib/medical/certificate";
import { loadCertificates } from "@/lib/medical/load";
import { canUseFamilyLink } from "@/lib/availability/rules";
import { isScoutable } from "@/lib/scout/match";

export const metadata: Metadata = {
  title: "Dashboard",
};

const QUICK_ACTIONS: { href: string; label: string; icon: typeof Plus; page: AdminPage }[] = [
  { href: "/admin/allenamenti/nuovo", label: "Nuovo allenamento", icon: CalendarPlus, page: "allenamenti" },
  { href: "/admin/partite/nuovo", label: "Nuova partita", icon: Swords, page: "partite" },
  { href: "/admin/schede/nuova", label: "Nuova scheda", icon: ClipboardList, page: "schede" },
];

/** Un allenamento apre la pagina di quel giorno (modificabile da solo), non l'intera serie. */
function eventHref(event: CalendarEvent) {
  return event.kind === "training"
    ? `/admin/allenamenti/scheda/${event.ruleId}/${event.date}`
    : `/admin/partite/${event.id}`;
}

// La lettura dei gironi dal portale (qualche tentativo ciascuno) può superare
// il tempo massimo di default delle funzioni, soprattutto sul piano gratuito di
// Vercel: 60 secondi bastano e restano entro il limite anche di quel piano.
export const maxDuration = 60;

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ password_changed?: string }>;
}) {
  const session = await requireStaff();
  const { password_changed } = await searchParams;
  const repo = await getActiveRepo();

  // La dashboard riflette la squadra attiva nello switcher, come le sezioni
  // Allenamenti/Partite/Schede/Presenze.
  const team = await resolveActiveTeam(session);
  // Non permessi account: "Partite" e "Presenze" non esistono per la
  // squadra Minivolley (vedi isPageAvailableForTeam), quindi vale anche per
  // un Developer.
  const showMatches = isPageAvailableForTeam("partite", team);
  const showPresenze = isPageAvailableForTeam("presenze", team);

  let allowedPages: readonly AdminPage[] = ADMIN_PAGES;
  if (session.role !== "dev") {
    const staff = await getOwnStaff(session.sub);
    allowedPages = staff?.allowedPages ?? [];
  }
  const quickActions = QUICK_ACTIONS.filter(
    (action) => isPageAvailableForTeam(action.page, team) && allowedPages.includes(action.page),
  );

  // Cose da sistemare dal portale della federazione (solo U14/U15 e solo per
  // chi ha accesso a Partite): lette insieme al resto, non dopo.
  const showOfficial = team === "u14u15" && showMatches && allowedPages.includes("partite");
  if (showOfficial) scheduleFederationRefresh();
  // Certificati medici scaduti o in scadenza (solo U14/U15 e solo per chi ha il permesso).
  const showCertificates = isPageAvailableForTeam("certificati", team) && allowedPages.includes("certificati");
  const matchesPromise = showMatches ? repo.listMatches({ team }) : Promise.resolve([]);
  const [trainings, matches, athletes, attendanceSessions, officialData, answers, certificates] = await Promise.all([
    repo.listTrainings({ team }),
    matchesPromise,
    repo.listAthletes({ team }),
    showPresenze ? repo.listAttendanceSessions({ team }) : Promise.resolve([]),
    showOfficial ? loadOfficialResults(repo, matchesPromise) : Promise.resolve([]),
    // Le risposte di presenza (solo U14/U15 e solo per chi vede le Partite): finché le tabelle non ci sono, niente.
    team === "u14u15" && showMatches
      ? repo.listMatchAvailability().catch((error: unknown) => {
          if (isAvailabilityTableMissing(error)) return [];
          throw error;
        })
      : Promise.resolve([]),
    showCertificates ? loadCertificates(repo) : Promise.resolve(null),
  ]);
  const portalTodo = officialTodoCount(officialData);

  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");

  const activeTrainings = trainings.filter((t) => t.isActive);
  const activeAthletes = athletes.filter((a) => a.isActive);
  const certificateKinds = certificates
    ? athletes.filter((athlete) => canUseFamilyLink(athlete)).map((athlete) => certificateStatus(certificates.get(athlete.id), todayStr).kind)
    : [];
  const certificatesExpired = certificateKinds.filter((kind) => kind === "expired").length;
  const certificatesExpiring = certificateKinds.filter((kind) => kind === "expiring").length;

  const recordedKeys = new Set(attendanceSessions.map((s) => `${s.trainingRuleId}_${s.sessionDate}`));
  const pendingOccurrences = showPresenze
    ? expandTrainings(trainings, subDays(today, 21), today)
        .filter(
          (o) =>
            o.kind === "training" &&
            !recordedKeys.has(`${o.ruleId}_${o.date}`) &&
            isMinivolleyDateRelevant(team, o.date, todayStr),
        )
        .reverse()
    : [];

  const upcomingTrainingEvents = expandTrainings(trainings, today, addDays(today, 60));
  const upcomingMatchEvents = matchesToEvents(matches).filter((e) => e.date >= todayStr);
  // «Prossimi impegni» e «Prossima partita» non mostrano quello che è già finito oggi (un allenamento di stamattina, una partita
  // di tre ore fa); il blocco «Oggi» sì, perché serve a registrare le presenze.
  const allUpcoming = sortEvents([...upcomingTrainingEvents, ...upcomingMatchEvents]);
  const upcomingEvents = allUpcoming.filter((event) => !eventHasPassed(event, today)).slice(0, 6);
  const nextMatchEvents = upcomingMatchEvents.filter((event) => !eventHasPassed(event, today));
  const nextMatch = nextMatchEvents.length > 0 ? sortEvents(nextMatchEvents)[0] : null;
  // Quante atlete hanno risposto «Non ci sarà» per la prossima partita.
  const nextMatchRow = matches
    .filter((match) => match.matchDate.slice(0, 10) >= todayStr && !matchHasPassed(match.matchDate, today))
    .sort((a, b) => a.matchDate.localeCompare(b.matchDate))[0];
  const nextMatchAbsent = nextMatchRow
    ? answers.filter((row) => row.matchId === nextMatchRow.id && row.status === "absent").length
    : 0;
  // Le scorciatoie della prossima partita ci sono solo dove la sezione esiste e a chi ha il permesso.
  const nextMatchShortcuts =
    nextMatchRow && showMatches && allowedPages.includes("partite")
      ? {
          absences: team === "u14u15",
          trip: team === "u14u15" && !nextMatchRow.isHome && allowedPages.includes("trasferte"),
          scout: isScoutable(nextMatchRow) && allowedPages.includes("scout"),
        }
      : null;

  // Gli allenamenti di oggi ancora senza presenze registrate: un tocco per registrarle (solo a chi ha le Presenze).
  const todayTrainingsToRecord =
    showPresenze && allowedPages.includes("presenze")
      ? upcomingTrainingEvents.filter(
          (event) => event.kind === "training" && event.date === todayStr && !recordedKeys.has(`${event.ruleId}_${event.date}`) && event.startTime <= format(today, "HH:mm"),
        )
      : [];
  const todayEvents = allUpcoming.filter((event) => event.date === todayStr);

  const summary = showPresenze
    ? pendingOccurrences.length === 0
      ? "Presenze in pari: nessun allenamento da registrare."
      : pendingOccurrences.length === 1
        ? "C'è un allenamento recente di cui registrare le presenze."
        : `Ci sono ${pendingOccurrences.length} allenamenti recenti di cui registrare le presenze.`
    : `${activeTrainings.length} ${activeTrainings.length === 1 ? "allenamento attivo" : "allenamenti attivi"} in calendario.`;

  return (
    <div>
      {password_changed && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-success/20 bg-success-soft px-4 py-3 text-sm font-medium text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Password aggiornata con successo.
        </div>
      )}

      <header className="mb-7 sm:mb-9">
        <p className="eyebrow">{format(today, "EEEE d MMMM", { locale: it })}</p>
        <h1 className="display-wide mt-2 text-[2rem] leading-[1.05] text-foreground sm:text-[2.5rem]">
          Ciao, {session.fullName.split(" ")[0]}
        </h1>
        <p className="mt-2 text-[15px] text-muted-foreground">{summary}</p>
      </header>

      {quickActions.length > 0 && (
        <div className="-mt-2 mb-6 flex flex-wrap gap-2" data-dashboard-quick>
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <LinkButton key={action.href} href={action.href} variant="outline" size="sm">
                <Icon className="h-4 w-4" />
                {action.label}
              </LinkButton>
            );
          })}
        </div>
      )}

      {portalTodo > 0 && (
        <Link prefetch={false}
          href="/admin/partite/portale"
          data-tour="dashboard-official-results"
          className="group mb-6 flex items-center gap-3 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm font-semibold text-warning transition-colors hover:border-warning/50"
        >
          <Swords className="h-4 w-4 shrink-0" />
          <span className="flex-1">
            Portale FIPAV, da sistemare: {officialTodoParts(officialData).join(" · ")}.
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {certificatesExpired + certificatesExpiring > 0 && (
        <Link prefetch={false}
          href="/admin/certificati"
          data-dashboard-certificates
          className="group mb-6 flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm font-semibold text-destructive transition-colors hover:border-destructive/50"
        >
          <Stethoscope className="h-4 w-4 shrink-0" />
          <span className="flex-1">
            Certificati medici da rinnovare:{" "}
            {[
              certificatesExpired > 0 ? (certificatesExpired === 1 ? "1 scaduto" : `${certificatesExpired} scaduti`) : null,
              certificatesExpiring > 0 ? `${certificatesExpiring} in scadenza` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
            . Avvisa i genitori.
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      {todayEvents.length > 0 && (
        <section
          className="mb-5 flex flex-col items-start gap-x-4 gap-y-2 rounded-2xl border border-accent-foreground/20 bg-accent px-4 py-3 text-accent-foreground sm:flex-row sm:items-center"
          data-dashboard-today
        >
          <span className="eyebrow !text-accent-foreground/80">Oggi</span>
          <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug">
            {todayEvents
              .map((event) => (event.kind === "training" ? `${event.title} ${event.startTime}–${event.endTime}` : `${matchTitle(event)} ${event.time}`))
              .join(" · ")}
          </span>
          {todayTrainingsToRecord.slice(0, 1).map((event) =>
            event.kind === "training" ? (
              <LinkButton key={event.id} href={`/admin/presenze/registra/${event.ruleId}/${event.date}`} size="sm" variant="soft" data-today-record>
                <ClipboardCheck className="h-4 w-4" />
                Registra le presenze
              </LinkButton>
            ) : null,
          )}
        </section>
      )}

      {nextMatchRow && nextMatchShortcuts && (
        <section className="hero-card mb-6 p-5 sm:p-7" data-dashboard-next-match>
          <Volleyball className="pointer-events-none absolute -bottom-10 -right-8 -z-10 h-56 w-56 text-white/[0.07]" aria-hidden />
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow !text-sand-300">Prossima partita</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/14 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] ring-1 ring-white/20">
              {nextMatchRow.isHome ? <Home className="h-3 w-3" /> : <Plane className="h-3 w-3" />}
              {nextMatchRow.isHome ? "Casa" : "Trasferta"}
            </span>
            {nextMatchRow.category && (
              <span className="rounded-full bg-sand-300 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-sea-900">
                {nextMatchRow.category === "U14" ? "Under 14" : "Under 15"}
              </span>
            )}
            <Countdown at={nextMatchRow.matchDate} className="ml-auto rounded-full bg-white px-3 py-1 text-xs font-extrabold text-sea-700 shadow-sm" />
          </div>
          <div className="mt-4 flex items-stretch gap-4 sm:gap-6">
            <div className="grid w-[4.75rem] shrink-0 place-items-center rounded-2xl bg-white/12 px-2 py-2 text-center ring-1 ring-white/20 sm:w-24">
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-white/75">
                {format(parseISO(nextMatchRow.matchDate.slice(0, 10)), "EEE", { locale: it })}
              </span>
              <span className="display-wide tabular -my-0.5 text-[2.6rem] leading-none sm:text-[3.2rem]">
                {format(parseISO(nextMatchRow.matchDate.slice(0, 10)), "d")}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-sand-300">
                {format(parseISO(nextMatchRow.matchDate.slice(0, 10)), "MMM", { locale: it })}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <Link
                prefetch={false}
                href={`/admin/partite/${nextMatchRow.id}`}
                className="display-wide block text-[1.6rem] leading-[1.08] hover:underline sm:text-[2.1rem]"
              >
                {matchTitle(nextMatchRow)}
              </Link>
              <p className="mt-2 flex items-center gap-1.5 text-lg font-extrabold text-sand-300 sm:text-xl">
                <Clock className="h-4 w-4" />
                <span className="tabular">{nextMatchRow.matchDate.slice(11, 16)}</span>
              </p>
              <p className="mt-0.5 flex items-start gap-1.5 text-[13px] text-white/80">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span className="min-w-0">{nextMatchRow.location}</span>
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <LinkButton
              href={`/admin/partite/${nextMatchRow.id}`}
              size="sm"
              variant="onDarkSolid"
              data-next-match-callups
            >
              <ShieldCheck className="h-4 w-4" />
              Convocazioni
            </LinkButton>
            {nextMatchShortcuts.absences && (
              <LinkButton
                href={`/admin/assenze/partita/${nextMatchRow.id}`}
                size="sm"
                variant="onDark"
                data-next-match-absences
              >
                <CalendarX2 className="h-4 w-4" />
                Assenze{nextMatchAbsent > 0 ? ` (${nextMatchAbsent})` : ""}
              </LinkButton>
            )}
            {nextMatchShortcuts.trip && (
              <LinkButton
                href={`/admin/trasferte/${nextMatchRow.id}`}
                size="sm"
                variant="onDark"
                data-next-match-trip
              >
                <Car className="h-4 w-4" />
                Trasferta
              </LinkButton>
            )}
            {nextMatchShortcuts.scout && (
              <LinkButton
                href={`/admin/scout/${nextMatchRow.id}`}
                size="sm"
                variant="onDark"
                data-next-match-scout
              >
                <Binoculars className="h-4 w-4" />
                Scout
              </LinkButton>
            )}
          </div>
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" data-tour="dashboard-stats">
        <StatTile
          href="/admin/allenamenti"
          label="Allenamenti attivi"
          value={activeTrainings.length}
          icon={CalendarClock}
        />
        {showMatches && (
          <StatTile
            href="/admin/partite"
            label="Partite in calendario"
            value={matches.length}
            icon={Swords}
            tone="u15"
            hint={
              nextMatch
                ? `Prossima: ${format(parseISO(nextMatch.date), "EEE d MMM", { locale: it })}${
                    nextMatchAbsent > 0 ? ` · ${absentLabel(nextMatchAbsent)}` : ""
                  }`
                : undefined
            }
          />
        )}
        {showPresenze && (
          <StatTile
            href="/admin/presenze/atlete"
            label="Atlete attive"
            value={activeAthletes.length}
            icon={Users}
            tone="u14"
          />
        )}
        {showPresenze && (
          <StatTile
            href="/admin/presenze"
            label="Presenze da registrare"
            value={pendingOccurrences.length}
            icon={ClipboardCheck}
            tone={pendingOccurrences.length > 0 ? "warning" : "success"}
          />
        )}
      </div>

      <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10">
        <section data-tour="dashboard-upcoming">
          <SectionHeading
            title="Prossimi impegni"
            action={
              <Link prefetch={false} href="/admin/allenamenti" className="hit-area relative inline-flex items-center text-sm font-semibold text-primary hover:underline">
                Calendario
              </Link>
            }
          />
          {upcomingEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border-strong bg-surface/70 px-6 py-10 text-center text-sm text-muted-foreground">
              {showMatches
                ? "Nessun allenamento o partita in programma nei prossimi giorni."
                : "Nessun allenamento in programma nei prossimi giorni."}
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-card">
              {upcomingEvents.map((event) => {
                const isTraining = event.kind === "training";
                const date = parseISO(event.date);
                const isToday = event.date === todayStr;
                return (
                  <Link prefetch={false}
                    key={event.id}
                    href={eventHref(event)}
                    className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-muted sm:px-5"
                  >
                    <span
                      className={cn(
                        "w-12 shrink-0 rounded-xl py-1.5 text-center transition-transform group-hover:scale-[1.04]",
                        isToday ? "bg-primary text-primary-foreground shadow-sm" : "bg-surface-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "block text-[10px] font-bold uppercase tracking-[0.08em]",
                          isToday ? "text-primary-foreground/85" : "text-muted-foreground",
                        )}
                      >
                        {isToday ? "Oggi" : format(date, "EEE", { locale: it })}
                      </span>
                      <span className="display-wide tabular block text-[1.375rem] leading-6">{format(date, "d")}</span>
                    </span>
                    <span
                      className={cn(
                        "w-1 self-stretch rounded-full",
                        isTraining ? trainingDotClass(event.color) : categoryDotClass(event.category),
                      )}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="truncate font-semibold text-foreground group-hover:text-primary">
                          {isTraining ? event.title : matchTitle(event)}
                        </span>
                        {!isTraining &&
                          (event.category ? (
                            <CategoryTag category={event.category} long />
                          ) : (
                            <span className="text-xs font-semibold text-muted-foreground">{MATCH_NO_CATEGORY_LABEL}</span>
                          ))}
                      </span>
                      <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] text-muted-foreground">
                        <span className="tabular shrink-0 font-semibold text-foreground/75">
                          {isTraining ? `${event.startTime}–${event.endTime}` : event.time}
                        </span>
                        <MapPin className="ml-1 h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{event.location}</span>
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <div className="space-y-8">
          {showPresenze && pendingOccurrences.length > 0 && (
            <section>
              <SectionHeading
                title="Da registrare"
                action={<span className="text-[13px] text-muted-foreground">Ultimi 21 giorni</span>}
              />
              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-card">
                {pendingOccurrences.slice(0, 4).map((occ) =>
                  occ.kind === "training" ? (
                    <div key={occ.id} className="flex items-center gap-3 px-4 py-3">
                      <span className={cn("h-2 w-2 shrink-0 rounded-full", trainingDotClass(occ.color))} aria-hidden />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">{occ.title}</p>
                        <p className="text-xs text-muted-foreground first-letter:uppercase">
                          {format(parseISO(occ.date), "EEEE d MMMM", { locale: it })}
                        </p>
                      </div>
                      <LinkButton href={`/admin/presenze/registra/${occ.ruleId}/${occ.date}`} variant="soft" size="xs">
                        Registra
                      </LinkButton>
                    </div>
                  ) : null,
                )}
                {pendingOccurrences.length > 4 && (
                  <Link prefetch={false}
                    href="/admin/presenze"
                    className="block px-4 py-2.5 text-center text-[13px] font-semibold text-primary hover:bg-surface-muted"
                  >
                    Vedi tutti ({pendingOccurrences.length})
                  </Link>
                )}
              </div>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}
