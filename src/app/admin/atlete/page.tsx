import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { Activity, ChartNoAxesColumn, ClipboardCheck, Crosshair, Hand, Medal, Plus, Ruler, ShieldCheck, Stethoscope, Swords, TriangleAlert, Trophy, UserRound, Users, Volleyball } from "lucide-react";
import { getActiveRepo } from "@/lib/db";
import { requireDev, resolveActiveTeam } from "@/lib/auth/guard";
import { CATEGORY_LABELS, parseCategoryFilter } from "@/lib/category";
import { todayIso } from "@/lib/today";
import { attendanceSummary, callUpSummary, testSummary, type AttendanceSummary, type CallUpSummary, type TestSummary } from "@/lib/athleteHub";
import { certificateStatus, needsAttention, shortDay, statusLabel, validityTimeline, type MedicalCertificate } from "@/lib/medical/certificate";
import { loadCertificates } from "@/lib/medical/load";
import { parseMeasure } from "@/lib/physicalTestFields";
import { isScoutable } from "@/lib/scout/match";
import { isScoutTableMissing } from "@/lib/scout/missing";
import { athleteRates, buildAthleteStats, receptionGradeRows, type AthleteProfile } from "@/lib/scout/athleteStats";
import { CategoryFilterLinks } from "@/components/admin/CategoryFilterLinks";
import {
  AthleteTile,
  AttendanceStrip,
  CertificateBar,
  MatchBars,
  Metric,
  MetricGrid,
  NumberBadge,
  RateBar,
  ReceptionBlock,
  SparkBars,
  SplitBar,
  StatusPill,
  ThemeCard,
} from "@/components/statistiche/AthleteViews";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";
import type { Athlete } from "@/lib/types";

export const metadata: Metadata = {
  title: "Schede atlete",
};

const PATH = "/admin/atlete";

/** «3,5» e non «3.5»: il numero come si scrive in italiano. */
const decimal = (value: number | null) => (value === null ? "–" : String(value).replace(".", ","));

/**
 * Statistiche delle atlete, per ora solo per il Developer. Le numeri vengono dagli scout delle partite e si ricalcolano a ogni
 * apertura: dopo ogni partita segnata ci sono anche quelli. Pagina tutta lato server: niente API, niente cache, niente indirizzo
 * pubblico (le statistiche di una singola atleta non escono mai dall'area riservata).
 */
/** Le cose da fare per la scheda di un'atleta (pagine che esistono già: qui si va a gestirla). */
function manageLinks(id: string) {
  return [
    { href: `/admin/presenze/atlete/${id}`, label: "Anagrafica", icon: UserRound },
    { href: `/admin/presenze/atleta/${id}`, label: "Presenze", icon: ClipboardCheck },
    { href: `/admin/test-fisici/atleta/${id}`, label: "Test fisici", icon: Activity },
    { href: "/admin/certificati", label: "Certificato", icon: Stethoscope },
  ];
}

/**
 * La scheda atleta, per ora solo per il Developer: tutto quello che il sito sa di una giocatrice in un posto solo. Le statistiche
 * vengono dagli Scout, i test fisici, le presenze, le convocazioni e il certificato dai loro dati. Si ricalcola a ogni apertura,
 * quindi dopo ogni partita o allenamento registrato c'è anche il dato nuovo. Pagina tutta lato server: niente API, niente cache,
 * niente indirizzo pubblico (i dati di una singola atleta non escono mai dall'area riservata).
 */
export default async function AtletePage({ searchParams }: { searchParams: Promise<{ cat?: string; atleta?: string }> }) {
  const session = await requireDev();
  const team = await resolveActiveTeam(session);
  const { cat, atleta } = await searchParams;
  const category = parseCategoryFilter(cat);

  const header = (
    <PageHeader
      eyebrow="Solo Developer"
      title="Schede atlete"
      description="Tutto di ogni giocatrice in un posto solo: statistiche dallo Scout, test fisici, presenze, convocazioni e certificato medico."
    />
  );

  // Gli Scout e le atlete di questa pagina sono di U14/U15: il Minivolley ha un'altra anagrafica e non ha lo Scout.
  if (team !== "u14u15") {
    return (
      <div>
        {header}
        <EmptyState icon={Users} title="Solo per Under 14 e Under 15" description="La scheda atleta è per le giocatrici di U14/U15, che hanno anche lo Scout delle partite. Scegli U14/U15 in alto." />
      </div>
    );
  }

  const repo = await getActiveRepo();
  const today = todayIso();
  // Lo Scout può mancare (tabella non ancora creata): la scheda c'è lo stesso, senza le statistiche di partita.
  const scoutsPromise = repo.listMatchScouts().catch((error: unknown) => {
    if (!isScoutTableMissing(error)) throw error;
    return null;
  });
  const [athletes, allMatches, scouts, tests, sessions, certificates] = await Promise.all([
    repo.listAthletes({ team }),
    repo.listMatches({ team }),
    scoutsPromise,
    repo.listPhysicalTests({ team }),
    repo.listAttendanceSessions({ team }),
    loadCertificates(repo),
  ]);

  const matchById = new Map(allMatches.filter(isScoutable).map((match) => [match.id, match] as const));
  const scoutItems = (scouts ?? []).flatMap((scout) => {
    const match = matchById.get(scout.matchId);
    if (!match || (category !== "all" && match.category !== category)) return [];
    return [{ scout, match: { id: match.id, matchDate: match.matchDate, opponent: match.opponent, isHome: match.isHome } }];
  });
  const report = buildAthleteStats(scoutItems);
  const scoutByKey = new Map(report.athletes.map((athlete) => [athlete.key, athlete] as const));

  const hrefFor = (key?: string) => {
    const query = new URLSearchParams();
    if (category !== "all") query.set("cat", category);
    if (key) query.set("atleta", key);
    const qs = query.toString();
    return qs ? `${PATH}?${qs}` : PATH;
  };

  // Le atlete dell'anagrafica (attive, della categoria scelta), più chi compare solo negli Scout scritta a mano.
  const registry = athletes
    .filter((athlete) => athlete.isActive && (category === "all" || athlete.category === category))
    .sort((a, b) => (a.jerseyNumber ?? 999) - (b.jerseyNumber ?? 999) || a.fullName.localeCompare(b.fullName, "it"));
  const registryIds = new Set(athletes.map((athlete) => athlete.id));
  const scoutOnly = report.athletes.filter((athlete) => !registryIds.has(athlete.key));

  const filter = <CategoryFilterLinks path={PATH} active={category} params={atleta ? { atleta } : {}} className="mb-6" />;

  const registryAthlete = atleta ? athletes.find((athlete) => athlete.id === atleta) : undefined;
  const scoutOnlyAthlete = atleta ? scoutOnly.find((athlete) => athlete.key === atleta) : undefined;

  if (registryAthlete || scoutOnlyAthlete) {
    const scoutProfile = registryAthlete ? scoutByKey.get(registryAthlete.id) : scoutOnlyAthlete;
    const name = registryAthlete?.fullName ?? scoutOnlyAthlete!.name;
    const number = registryAthlete ? (registryAthlete.jerseyNumber === null ? null : String(registryAthlete.jerseyNumber)) : scoutOnlyAthlete!.number;
    return (
      <div>
        <PageHeader
          back={{ href: hrefFor(), label: "Tutte le atlete" }}
          eyebrow="Solo Developer"
          title="Scheda atleta"
          description={registryAthlete ? `${name} · tutto quello che il sito sa di lei.` : `${name}: scritta a mano negli Scout, non è nell'anagrafica.`}
        />
        <div className="space-y-9" data-athlete-profile={atleta}>
          {registryAthlete && (
            <AthleteOverview
              athlete={registryAthlete}
              name={name}
              number={number}
              attendance={attendanceSummary(sessions, registryAthlete.id)}
              callUps={callUpSummary(allMatches, registryAthlete.id, today)}
              certificate={certificates ? certificates.get(registryAthlete.id) : undefined}
              certificatesMissing={certificates === null}
              today={today}
              scout={scoutProfile}
            />
          )}
          <ProfileSection title="In partita" subtitle="Dallo Scout, partita dopo partita" id="partita">
            {scoutProfile ? (
              <ScoutCards athlete={scoutProfile} />
            ) : (
              <EmptyState
                icon={ChartNoAxesColumn}
                title={scouts === null ? "Lo Scout non è ancora attivo" : "Nessuna partita scoutizzata per lei"}
                description={scouts === null ? "Manca la tabella dello Scout sul database." : "Appena viene segnata nello Scout di una partita, qui compaiono i suoi numeri."}
              />
            )}
          </ProfileSection>
          {registryAthlete && (
            <ProfileSection title="Test fisici" subtitle="Misure e salti, nel tempo" id="test">
              <TestCards athleteId={registryAthlete.id} summary={testSummary(tests.filter((test) => test.athleteId === registryAthlete.id))} />
            </ProfileSection>
          )}
        </div>
      </div>
    );
  }

  const totalPoints = report.athletes.reduce((sum, athlete) => sum + athlete.all.points, 0);
  const tileData = (athlete: Athlete) => {
    const certificate = certificates?.get(athlete.id);
    return {
      status: certificates === null ? null : statusLabel(certificateStatus(certificate, today)),
      attendance: attendanceSummary(sessions, athlete.id),
      scout: scoutByKey.get(athlete.id),
      lastTest: testSummary(tests.filter((test) => test.athleteId === athlete.id)).lastDate,
    };
  };

  return (
    <div>
      {header}
      {filter}
      {registry.length === 0 && scoutOnly.length === 0 ? (
        <EmptyState icon={Users} title="Nessuna atleta" description="Aggiungi le giocatrici dall'anagrafica (Presenze → Atlete): qui compare la scheda di ognuna." action={<LinkButton href="/admin/presenze/atlete" variant="outline">Vai all&apos;anagrafica</LinkButton>} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" data-statistiche-totals>
            <StatTile label="Atlete" value={registry.length} icon={Users} tone="u14" />
            <StatTile label="Partite scoutizzate" value={report.matches} icon={Volleyball} />
            <StatTile label="Punti segnati" value={totalPoints} icon={Trophy} tone="gold" />
            <StatTile
              label="Certificati da sistemare"
              value={certificates === null ? "–" : registry.filter((athlete) => needsAttention(certificateStatus(certificates.get(athlete.id), today))).length}
              icon={Stethoscope}
              tone="warning"
            />
          </div>

          <Leaders athletes={report.athletes} hrefFor={hrefFor} />

          <h2 className="mb-3 mt-9 font-display text-xl font-bold text-foreground">Le atlete</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-athlete-grid>
            {registry.map((athlete) => {
              const data = tileData(athlete);
              return (
                <AthleteTile
                  key={athlete.id}
                  href={hrefFor(athlete.id)}
                  id={athlete.id}
                  number={athlete.jerseyNumber === null ? null : String(athlete.jerseyNumber)}
                  name={athlete.fullName}
                  category={athlete.category}
                  points={data.scout?.all.points ?? null}
                  matches={data.scout?.matches ?? 0}
                  attendancePct={data.attendance.presentPct}
                  certificate={data.status}
                  lastTest={data.lastTest}
                />
              );
            })}
            {scoutOnly.map((athlete) => (
              <AthleteTile key={athlete.key} href={hrefFor(athlete.key)} id={athlete.key} number={athlete.number} name={athlete.name} category={null} points={athlete.all.points} matches={athlete.matches} note="Solo negli Scout" />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Il primo di una classifica: chi ha il valore più alto (a parità, il primo in elenco); null se nessuno arriva al minimo. */
function topBy(pool: AthleteProfile[], pick: (athlete: AthleteProfile) => number | null, minimum = 1) {
  let winner: { athlete: AthleteProfile; value: number } | null = null;
  for (const athlete of pool) {
    const value = pick(athlete);
    if (value === null || value < minimum) continue;
    if (!winner || value > winner.value) winner = { athlete, value };
  }
  return winner;
}

/** I primi della squadra in ogni voce, tutti nella stessa scheda: chi segna di più, chi batte meglio, chi riceve meglio. */
function Leaders({ athletes, hrefFor }: { athletes: AthleteProfile[]; hrefFor: (key?: string) => string }) {
  // Per la ricezione servono almeno 5 ricezioni segnate: un 100% su una sola ricezione non dice niente.
  const receivers = athletes.filter((athlete) => athlete.detail.receptions >= 5);
  const rows = [
    { label: "Più punti", icon: Trophy, winner: topBy(athletes, (athlete) => athlete.all.points), format: (value: number) => `${value} punti` },
    { label: "Più ace", icon: Crosshair, winner: topBy(athletes, (athlete) => athlete.all.aces), format: (value: number) => `${value} ace` },
    { label: "Più muri vincenti", icon: ShieldCheck, winner: topBy(athletes, (athlete) => athlete.all.stuffs), format: (value: number) => `${value} muri` },
    { label: "Più attacchi vincenti", icon: Swords, winner: topBy(athletes, (athlete) => athlete.all.kills), format: (value: number) => `${value} attacchi` },
    { label: "Ricezione più positiva", icon: Hand, winner: topBy(receivers, (athlete) => athleteRates(athlete).receptionPositivePct, 0), format: (value: number) => `${value}%` },
  ].filter((row) => row.winner !== null);
  if (rows.length === 0) return null;
  return (
    <section className="stat-card mt-8 p-4 sm:p-5" data-statistiche-leaders>
      <span className="absolute inset-x-0 top-0 h-[3px] bg-[var(--color-sand-400)]" aria-hidden />
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground">
          <Medal className="h-5 w-5" aria-hidden />
        </span>
        <h2 className="font-display text-[17px] font-bold text-foreground">I primi della squadra</h2>
      </header>
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => {
          const Icon = row.icon;
          const winner = row.winner!;
          return (
            <li key={row.label}>
              <Link prefetch={false} href={hrefFor(winner.athlete.key)} className="press flex items-center gap-3 rounded-xl bg-surface-muted px-3.5 py-3 transition-colors hover:bg-muted">
                <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-muted-foreground">{row.label}</span>
                  <span className="block truncate font-semibold text-foreground">
                    {winner.athlete.number ? `${winner.athlete.number} · ` : ""}
                    {winner.athlete.name}
                  </span>
                </span>
                <span className="tabular shrink-0 text-sm font-bold text-foreground">{row.format(winner.value)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ScoutCards({ athlete }: { athlete: AthleteProfile }) {
  const rates = athleteRates(athlete);
  const { all, detail } = athlete;
  const grades = receptionGradeRows(athlete);
  const hasDetail = athlete.detailMatches > 0;
  const noDetail = "Serve lo Scout con le ricezioni (livello «Con ricezioni»): in nessuna partita di questa atleta i tocchi sono stati segnati.";
  return (
    <div data-scout-cards>
      <div className="space-y-5 lg:columns-2 lg:gap-5 lg:space-y-0 [&>*]:break-inside-avoid lg:[&>*]:mb-5">
        <ThemeCard title="Punti" subtitle="Come li fa" icon={Trophy} tone="gold" id="punti">
          <div className="space-y-5">
            <MetricGrid>
              <Metric label="Punti fatti" value={all.points} strong />
              <Metric label="A partita" value={decimal(rates.pointsPerMatch)} />
              <Metric label="In battuta (BP)" value={all.bp} hint="mentre la squadra batteva" />
            </MetricGrid>
            <SplitBar
              total={all.points}
              parts={[
                { label: "Attacchi", value: all.kills, tone: "primary" },
                { label: "Muri", value: all.stuffs, tone: "gold" },
                { label: "Ace", value: all.aces, tone: "success" },
              ]}
            />
          </div>
        </ThemeCard>

        <ThemeCard title="Attacco" subtitle="Punti, errori e murati" icon={Swords} tone="primary" id="attacco" empty={all.kills + all.attackErrors + all.blocked === 0 ? "Nessun attacco registrato." : undefined}>
          <div className="space-y-5">
            <MetricGrid>
              <Metric label="Attacchi vincenti" value={all.kills} strong />
              <Metric label="Errori" value={all.attackErrors} />
              <Metric label="Murati" value={all.blocked} />
            </MetricGrid>
            {rates.attacks > 0 ? (
              <div className="space-y-3">
                <RateBar label="Attacchi che fanno punto" value={rates.attackKillPct} hint={`su ${rates.attacks} attacchi segnati, in ${athlete.detailMatches} ${athlete.detailMatches === 1 ? "partita" : "partite"} con i tocchi`} />
                <RateBar label="Errori e murati" value={rates.attackErrorPct} tone="danger" />
                <RateBar label="Efficacia (punti − errori − murati)" value={rates.attackEfficiencyPct} tone="success" />
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Le percentuali compaiono quando gli attacchi sono segnati uno per uno.</p>
            )}
          </div>
        </ThemeCard>

        <ThemeCard title="Battuta" subtitle="Ace ed errori" icon={Volleyball} tone="success" id="battuta" empty={all.aces + all.serveErrors + detail.serves === 0 ? "Nessuna battuta registrata." : undefined}>
          <div className="space-y-5">
            <MetricGrid>
              <Metric label="Ace" value={all.aces} strong />
              <Metric label="Errori" value={all.serveErrors} />
              <Metric label="Battute segnate" value={detail.serves || "–"} />
            </MetricGrid>
            {detail.serves > 0 && (
              <div className="space-y-3">
                <RateBar label="Ace" value={rates.aceServePct} tone="success" hint={`su ${detail.serves} battute`} />
                <RateBar label="Errori" value={rates.serveErrorPct} tone="danger" />
              </div>
            )}
          </div>
        </ThemeCard>

        <ThemeCard title="Ricezione" subtitle="Voti e percentuali" icon={Hand} tone="u14" id="ricezione" empty={hasDetail && detail.receptions > 0 ? undefined : all.receptionErrors > 0 ? undefined : noDetail}>
          {detail.receptions > 0 ? (
            <div className="space-y-4">
              <MetricGrid>
                <Metric label="Ricezioni" value={detail.receptions} strong />
                <Metric label="Perfette" value={detail.reception["#"]} />
                <Metric label="Errori" value={all.receptionErrors} />
              </MetricGrid>
              <ReceptionBlock athlete={athlete} />
              <p className="text-xs text-muted-foreground">{grades.length} voti diversi su {detail.receptions} ricezioni segnate.</p>
            </div>
          ) : (
            <MetricGrid columns={2}>
              <Metric label="Errori in ricezione" value={all.receptionErrors} strong />
              <Metric label="Ricezioni segnate" value="–" hint="serve il livello «Con ricezioni»" />
            </MetricGrid>
          )}
        </ThemeCard>

        <ThemeCard title="Difesa e muro" subtitle="Quello che ferma gli avversari" icon={ShieldCheck} tone="u15" id="difesa-muro" empty={all.stuffs + all.blockErrors + detail.blockTouches + detail.digs + detail.digErrors === 0 ? "Nessuna difesa o muro registrato." : undefined}>
          <MetricGrid>
            <Metric label="Muri vincenti" value={all.stuffs} strong />
            <Metric label="Tocchi a muro" value={detail.blockTouches || "–"} />
            <Metric label="Errori a muro" value={all.blockErrors} />
            <Metric label="Difese riuscite" value={detail.digs || "–"} />
            <Metric label="Difese sbagliate" value={detail.digErrors || "–"} />
          </MetricGrid>
        </ThemeCard>

        <ThemeCard title="Alzata" subtitle="Le palle alzate" icon={Hand} tone="warning" id="alzata" empty={detail.sets + detail.setErrors === 0 ? "Nessuna alzata registrata." : undefined}>
          <MetricGrid columns={2}>
            <Metric label="Alzate segnate" value={detail.sets} strong />
            <Metric label="Alzate sbagliate" value={detail.setErrors} />
          </MetricGrid>
        </ThemeCard>

        <ThemeCard title="Errori" subtitle="Tutti insieme, per tipo" icon={TriangleAlert} tone="danger" id="errori" empty={all.errors + all.blocked === 0 ? "Nessun errore registrato." : undefined}>
          <div className="space-y-5">
            <MetricGrid columns={2}>
              <Metric label="Errori" value={all.errors} strong />
              <Metric label="Attacchi murati" value={all.blocked} />
            </MetricGrid>
            <SplitBar
              total={all.errors}
              parts={[
                { label: "Battuta", value: all.serveErrors, tone: "success" },
                { label: "Ricezione", value: all.receptionErrors, tone: "u14" },
                { label: "Attacco", value: all.attackErrors, tone: "primary" },
                { label: "Muro", value: all.blockErrors, tone: "u15" },
                { label: "Altri (alzata, difesa, falli)", value: all.otherErrors, tone: "warning" },
              ]}
            />
          </div>
        </ThemeCard>

        <ThemeCard title="Partita per partita" subtitle="I punti di ogni partita, dalla più vecchia" icon={ChartNoAxesColumn} tone="primary" id="andamento" empty={athlete.perMatch.length < 2 ? "Servono almeno due partite per vedere l'andamento." : undefined}>
          <MatchBars points={athlete.perMatch} />
        </ThemeCard>
      </div>
    </div>
  );
}

/** Un blocco della scheda (In partita, Test fisici…): titolo e, sotto, le schede dei suoi temi. */
function ProfileSection({ title, subtitle, id, children }: { title: string; subtitle: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`sez-${id}`} data-profile-section={id}>
      <div className="mb-4">
        <h2 id={`sez-${id}`} className="font-display text-xl font-bold text-foreground">
          {title}
        </h2>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </section>
  );
}

/** In alto nella scheda: chi è, i collegamenti per gestirla e le tre schede di stato (certificato, presenze, convocazioni). */
function AthleteOverview({
  athlete,
  name,
  number,
  attendance,
  callUps,
  certificate,
  certificatesMissing,
  today,
  scout,
}: {
  athlete: Athlete;
  name: string;
  number: string | null;
  attendance: AttendanceSummary;
  callUps: CallUpSummary;
  certificate: MedicalCertificate | undefined;
  certificatesMissing: boolean;
  today: string;
  scout: AthleteProfile | undefined;
}) {
  const status = certificatesMissing ? null : certificateStatus(certificate, today);
  const label = status ? statusLabel(status) : null;
  const timeline = certificate && status && status.kind !== "missing" ? validityTimeline(certificate, today) : null;
  return (
    <div className="space-y-5">
      <section className="hero-card p-4 sm:p-6" data-athlete-hero>
        <div className="flex items-center gap-3 sm:gap-4">
          <NumberBadge number={number} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="eyebrow !text-sand-300">{athlete.category ? CATEGORY_LABELS[athlete.category] : "Atleta"}</p>
            <p className="display-wide mt-1 truncate text-[1.3rem] leading-tight sm:text-[2rem]">{name}</p>
          </div>
          {scout && (
            <div className="grid grid-cols-2 gap-x-5 text-center">
              <div>
                <p className="display-wide tabular text-[1.6rem] leading-none sm:text-[2rem]">{scout.all.points}</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white/75">punti</p>
              </div>
              <div>
                <p className="display-wide tabular text-[1.6rem] leading-none sm:text-[2rem]">{scout.all.balance > 0 ? `+${scout.all.balance}` : scout.all.balance}</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white/75">V-P</p>
              </div>
            </div>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2" data-athlete-manage>
          {manageLinks(athlete.id).map((link) => {
            const Icon = link.icon;
            return (
              <LinkButton key={link.label} href={link.href} size="sm" variant="onDark">
                <Icon className="h-4 w-4" />
                {link.label}
              </LinkButton>
            );
          })}
        </div>
      </section>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <ThemeCard
          title="Certificato medico"
          subtitle={label ? label.badge : "Non disponibile"}
          icon={Stethoscope}
          tone={label?.tone === "success" ? "success" : label?.tone === "danger" ? "danger" : "warning"}
          id="certificato"
          empty={label ? undefined : "La tabella delle impostazioni non c'è ancora: lo dice l'avviso del database."}
        >
          {label && (
            <div className="space-y-3">
              <p className="text-sm text-foreground">{label.detail}</p>
              {timeline && certificate && (
                <div>
                  <CertificateBar today={timeline.today} warning={timeline.warning} tone={label.tone} />
                  <p className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
                    <span>Visita {shortDay(certificate.issuedOn)}</span>
                    <span>Scade {shortDay(certificate.validUntil)}</span>
                  </p>
                </div>
              )}
            </div>
          )}
        </ThemeCard>

        <ThemeCard title="Presenze" subtitle="Agli allenamenti registrati" icon={ClipboardCheck} tone="success" id="presenze" empty={attendance.sessions === 0 ? "Nessun allenamento registrato con lei." : undefined}>
          <div className="space-y-4">
            <MetricGrid>
              <Metric label="Presente" value={attendance.presentPct === null ? "–" : `${attendance.presentPct}%`} strong />
              <Metric label="Allenamenti" value={attendance.sessions} />
              <Metric label="Assente" value={attendance.excused + attendance.unexcused} hint={`${attendance.excused} giustificate`} />
            </MetricGrid>
            <SplitBar
              total={attendance.sessions}
              parts={[
                { label: "Presente", value: attendance.present, tone: "success" },
                { label: "Giustificata", value: attendance.excused, tone: "warning" },
                { label: "Non giustificata", value: attendance.unexcused, tone: "danger" },
              ]}
            />
            <AttendanceStrip entries={attendance.recent} />
          </div>
        </ThemeCard>

        <ThemeCard title="Convocazioni" subtitle="Le partite a cui è convocata" icon={ShieldCheck} tone="u15" id="convocazioni" empty={callUps.total === 0 ? "Non è ancora stata convocata." : undefined}>
          <div className="space-y-4">
            <MetricGrid>
              <Metric label="Convocazioni" value={callUps.total} strong />
              <Metric label="Giocate" value={callUps.played} />
              <Metric label="Prossime" value={callUps.upcoming} />
            </MetricGrid>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border text-sm">
              {callUps.recent.map((entry) => (
                <li key={entry.matchId}>
                  <Link prefetch={false} href={`/admin/partite/${entry.matchId}`} className="flex items-center justify-between gap-3 px-3 py-2 transition-colors hover:bg-surface-muted">
                    <span className="min-w-0 truncate">
                      <span className="text-muted-foreground">{format(parseISO(entry.date), "d MMM", { locale: it })}</span> · {entry.isTournament ? "" : entry.isHome ? "vs " : "@ "}
                      {entry.opponent}
                    </span>
                    {!entry.played && <StatusPill tone="success">Prossima</StatusPill>}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </ThemeCard>
      </div>
    </div>
  );
}

const decimalText = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");

/** I test fisici: misure corporee con il confronto, Squat Jump nel tempo e gli altri test; il resto si gestisce dalla pagina dei test. */
function TestCards({ athleteId, summary }: { athleteId: string; summary: TestSummary }) {
  const measuresWithData = summary.bodyMeasures.filter((measure) => measure.latest);
  const jumpsOldestFirst = [...summary.squatJumps].reverse();
  const lastJump = summary.squatJumps[0];
  const heights = jumpsOldestFirst.filter((jump) => jump.meanAltezza !== null);
  return (
    <div data-test-cards>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <LinkButton href={`/admin/test-fisici/nuovo/${athleteId}`} size="sm" variant="primary">
          <Plus className="h-4 w-4" />
          Registra dei test
        </LinkButton>
        <LinkButton href={`/admin/test-fisici/atleta/${athleteId}`} size="sm" variant="outline">
          Storico completo
        </LinkButton>
        {summary.lastDate && (
          <span className="text-[13px] text-muted-foreground">
            {summary.sessions} {summary.sessions === 1 ? "giornata di test" : "giornate di test"} · ultima il {format(parseISO(summary.lastDate), "d MMM yyyy", { locale: it })}
          </span>
        )}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-3">
        <ThemeCard title="Misure corporee" subtitle="Ultimo valore e confronto" icon={Ruler} tone="u14" id="misure" empty={measuresWithData.length === 0 ? "Nessuna misura registrata." : undefined}>
          <ul className="divide-y divide-border">
            {measuresWithData.map((measure) => {
              const latest = parseMeasure(measure.latest!.value);
              const before = measure.previous ? parseMeasure(measure.previous.value) : null;
              const diff = latest !== null && before !== null ? latest - before : null;
              return (
                <li key={measure.key} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-foreground">{measure.label}</span>
                    <span className="text-[11px] text-muted-foreground">{format(parseISO(measure.latest!.date), "d MMM yyyy", { locale: it })}</span>
                  </span>
                  <span className="text-right">
                    <span className="display-wide tabular block text-[1.4rem] leading-none text-foreground">
                      {measure.latest!.value} <span className="text-xs font-semibold text-muted-foreground">{measure.unit}</span>
                    </span>
                    {diff !== null && Math.abs(diff) >= 0.005 && (
                      <span className="tabular text-[11px] font-semibold text-muted-foreground">
                        {diff > 0 ? "+" : ""}
                        {decimalText(diff)} {measure.unit}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </ThemeCard>

        <ThemeCard title="Squat Jump" subtitle="Medie dei salti, giornata per giornata" icon={Activity} tone="success" id="squat-jump" empty={summary.squatJumps.length === 0 ? "Nessun Squat Jump registrato." : undefined}>
          {lastJump && (
            <div className="space-y-4">
              <MetricGrid>
                <Metric label="Altezza media" value={lastJump.meanAltezza === null ? "–" : decimalText(lastJump.meanAltezza)} hint="cm, ultima giornata" strong />
                <Metric label="Tempo di volo" value={lastJump.meanTempo === null ? "–" : decimalText(lastJump.meanTempo)} hint="ms" />
                <Metric label="Forza" value={lastJump.meanForza === null ? "–" : decimalText(lastJump.meanForza)} hint="N" />
              </MetricGrid>
              {heights.length >= 2 && (
                <SparkBars
                  values={heights.map((jump) => jump.meanAltezza as number)}
                  unit="cm"
                  labels={heights.map((jump) => format(parseISO(jump.date), "d MMM", { locale: it }))}
                />
              )}
            </div>
          )}
        </ThemeCard>

        <ThemeCard title="Altri test" subtitle="Tutto il resto, per nome" icon={ChartNoAxesColumn} tone="primary" id="altri-test" empty={summary.others.length === 0 ? "Nessun altro test registrato." : undefined}>
          <ul className="divide-y divide-border">
            {summary.others.map((group) => {
              const latest = group.entries[group.entries.length - 1];
              return (
                <li key={group.name} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">{group.name}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {group.entries.length} {group.entries.length === 1 ? "prova" : "prove"} · {format(parseISO(latest.date), "d MMM yyyy", { locale: it })}
                    </span>
                  </span>
                  <span className="display-wide tabular shrink-0 text-lg text-foreground">{latest.value}</span>
                </li>
              );
            })}
          </ul>
        </ThemeCard>
      </div>
    </div>
  );
}
