import type { Metadata } from "next";
import Link from "next/link";
import { ChartNoAxesColumn, Crosshair, Hand, Medal, ShieldCheck, Swords, TriangleAlert, Trophy, Users, Volleyball } from "lucide-react";
import { getActiveRepo } from "@/lib/db";
import { requireDev, resolveActiveTeam } from "@/lib/auth/guard";
import { parseCategoryFilter } from "@/lib/category";
import { isScoutable } from "@/lib/scout/match";
import { isScoutTableMissing } from "@/lib/scout/missing";
import { athleteRates, buildAthleteStats, receptionGradeRows, type AthleteProfile } from "@/lib/scout/athleteStats";
import type { MatchScout } from "@/lib/scout/types";
import { CategoryFilterLinks } from "@/components/admin/CategoryFilterLinks";
import { ScoutSetupNeeded } from "@/components/scout/ScoutSetupNeeded";
import {
  AthleteTile,
  MatchBars,
  Metric,
  MetricGrid,
  NumberBadge,
  RateBar,
  ReceptionBlock,
  SplitBar,
  ThemeCard,
} from "@/components/statistiche/AthleteViews";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";
import type { Match } from "@/lib/types";

export const metadata: Metadata = {
  title: "Statistiche atlete",
};

const PATH = "/admin/statistiche";

/** «3,5» e non «3.5»: il numero come si scrive in italiano. */
const decimal = (value: number | null) => (value === null ? "–" : String(value).replace(".", ","));
const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

/**
 * Statistiche delle atlete, per ora solo per il Developer. Le numeri vengono dagli scout delle partite e si ricalcolano a ogni
 * apertura: dopo ogni partita segnata ci sono anche quelli. Pagina tutta lato server: niente API, niente cache, niente indirizzo
 * pubblico (le statistiche di una singola atleta non escono mai dall'area riservata).
 */
export default async function StatistichePage({ searchParams }: { searchParams: Promise<{ cat?: string; atleta?: string }> }) {
  const session = await requireDev();
  const team = await resolveActiveTeam(session);
  const { cat, atleta } = await searchParams;
  const category = parseCategoryFilter(cat);

  const header = (
    <PageHeader
      eyebrow="Solo Developer"
      title="Statistiche atlete"
      description="I numeri di ogni giocatrice, ricavati dallo Scout e aggiornati dopo ogni partita."
    />
  );

  // Lo Scout c'è solo per U14/U15: il Minivolley non ha partite da scoutizzare.
  if (team !== "u14u15") {
    return (
      <div>
        {header}
        <EmptyState icon={Users} title="Solo per Under 14 e Under 15" description="Le statistiche vengono dallo Scout delle partite, che il Minivolley non ha. Scegli U14/U15 in alto." />
      </div>
    );
  }

  const repo = await getActiveRepo();
  let allMatches: Match[];
  let scouts: MatchScout[];
  try {
    [allMatches, scouts] = await Promise.all([repo.listMatches({ team: "u14u15" }), repo.listMatchScouts()]);
  } catch (error) {
    if (!isScoutTableMissing(error)) throw error;
    return (
      <div>
        {header}
        <ScoutSetupNeeded isDev />
      </div>
    );
  }
  const matchById = new Map(allMatches.filter(isScoutable).map((match) => [match.id, match] as const));
  const items = scouts.flatMap((scout) => {
    const match = matchById.get(scout.matchId);
    if (!match || (category !== "all" && match.category !== category)) return [];
    return [{ scout, match: { id: match.id, matchDate: match.matchDate, opponent: match.opponent, isHome: match.isHome } }];
  });
  const report = buildAthleteStats(items);

  const hrefFor = (key?: string) => {
    const query = new URLSearchParams();
    if (category !== "all") query.set("cat", category);
    if (key) query.set("atleta", key);
    const qs = query.toString();
    return qs ? `${PATH}?${qs}` : PATH;
  };

  const filter = <CategoryFilterLinks path={PATH} active={category} params={atleta ? { atleta } : {}} className="mb-6" />;

  if (report.matches === 0) {
    return (
      <div>
        {header}
        {filter}
        <EmptyState
          icon={ChartNoAxesColumn}
          title="Nessuna partita scoutizzata"
          description="Appena segni i punti di una partita nello Scout, qui compaiono i numeri di ogni giocatrice."
          action={
            <LinkButton href="/admin/scout" variant="outline">
              Vai allo Scout
            </LinkButton>
          }
        />
      </div>
    );
  }

  const selected = atleta ? report.athletes.find((athlete) => athlete.key === atleta) : undefined;
  if (selected) {
    return (
      <div>
        <PageHeader
          back={{ href: hrefFor(), label: "Tutte le atlete" }}
          eyebrow="Solo Developer"
          title={selected.name}
          description={`${selected.libero ? "Libero" : "Giocatrice"}${
            selected.detailMatches > 0 ? ` · ${selected.detailMatches} ${selected.detailMatches === 1 ? "partita" : "partite"} con i tocchi segnati` : " · nessuna partita con i tocchi segnati"
          }.`}
        />
        <AthleteProfileView athlete={selected} />
      </div>
    );
  }

  const athletes = report.athletes;
  const totalPoints = athletes.reduce((sum, athlete) => sum + athlete.all.points, 0);
  return (
    <div>
      {header}
      {filter}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" data-statistiche-totals>
        <StatTile label="Partite scoutizzate" value={report.matches} icon={Volleyball} />
        <StatTile label="Atlete con dei numeri" value={athletes.length} icon={Users} tone="u14" />
        <StatTile label="Punti segnati" value={totalPoints} icon={Trophy} tone="gold" />
        <StatTile label="Ace" value={athletes.reduce((sum, athlete) => sum + athlete.all.aces, 0)} icon={Crosshair} tone="success" />
      </div>

      <Leaders athletes={athletes} hrefFor={hrefFor} />

      <h2 className="mb-3 mt-9 font-display text-xl font-bold text-foreground">Le atlete</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3" data-athlete-grid>
        {athletes.map((athlete) => (
          <AthleteTile key={athlete.key} athlete={athlete} href={hrefFor(athlete.key)} />
        ))}
      </div>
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

function AthleteProfileView({ athlete }: { athlete: AthleteProfile }) {
  const rates = athleteRates(athlete);
  const { all, detail } = athlete;
  const grades = receptionGradeRows(athlete);
  const hasDetail = athlete.detailMatches > 0;
  const noDetail = "Serve lo Scout con le ricezioni (livello «Con ricezioni»): in nessuna partita di questa atleta i tocchi sono stati segnati.";
  return (
    <div className="space-y-5" data-athlete-profile={athlete.key}>
      <section className="hero-card flex items-center gap-3 p-4 sm:gap-4 sm:p-6" data-athlete-hero>
        <NumberBadge number={athlete.number} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="eyebrow !text-sand-300">Stagione</p>
          <p className="display-wide mt-1 whitespace-nowrap text-[1.2rem] leading-tight sm:text-[2rem]">
            {athlete.matches} {athlete.matches === 1 ? "partita" : "partite"}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 text-center">
          <div>
            <p className="display-wide tabular text-[2rem] leading-none">{all.points}</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white/75">punti</p>
          </div>
          <div>
            <p className="display-wide tabular text-[2rem] leading-none">{signed(all.balance)}</p>
            <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.1em] text-white/75">V-P</p>
          </div>
        </div>
      </section>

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
