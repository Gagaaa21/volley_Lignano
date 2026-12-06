import { hasTouches } from "./levels";
import { addDetail, emptyDetail, emptyGrades, hasActivity, percent, seasonKey, statsOf, UNASSIGNED_ID, type GradeCounts, type PlayerDetail, type PlayerStats } from "./stats";
import { SCOUT_GRADES, type ScoutData } from "./types";

/**
 * Le statistiche di ogni atleta nella stagione, ricavate dagli scout delle partite (Developer, schermata «Statistiche atlete»).
 * Si aggiornano da sole: si ricalcolano dagli scout a ogni apertura, quindi dopo ogni partita segnata c'è anche l'ultima.
 *
 * Attenzione ai denominatori: i punti e gli errori si contano in tutte le partite scoutizzate, ma battute, ricezioni e attacchi
 * (il «dettaglio») solo in quelle segnate con i tocchi. Una percentuale (attacchi vincenti su attacchi, ace su battute…) si calcola
 * quindi solo sulle partite col dettaglio, con numeratore e denominatore delle stesse partite: due gruppi di partite diversi
 * darebbero percentuali sopra il 100% o divisioni per zero.
 */

/** I conteggi che si sommano partita dopo partita. */
export interface AthleteCounts {
  points: number;
  bp: number;
  kills: number;
  stuffs: number;
  aces: number;
  serveErrors: number;
  receptionErrors: number;
  attackErrors: number;
  blockErrors: number;
  otherErrors: number;
  errors: number;
  blocked: number;
  balance: number;
}

const COUNT_FIELDS = [
  "points",
  "bp",
  "kills",
  "stuffs",
  "aces",
  "serveErrors",
  "receptionErrors",
  "attackErrors",
  "blockErrors",
  "otherErrors",
  "errors",
  "blocked",
  "balance",
] as const satisfies readonly (keyof AthleteCounts)[];

function emptyCounts(): AthleteCounts {
  return Object.fromEntries(COUNT_FIELDS.map((field) => [field, 0])) as unknown as AthleteCounts;
}

function addCounts(into: AthleteCounts, from: AthleteCounts) {
  for (const field of COUNT_FIELDS) into[field] += from[field];
}

/** Come è andata in una partita: serve al grafico «partita per partita». */
export interface AthleteMatchPoint {
  matchId: string;
  /** «YYYY-MM-DD». */
  date: string;
  opponent: string;
  isHome: boolean;
  points: number;
  errors: number;
  balance: number;
}

export interface AthleteProfile {
  /** Chiave stabile tra le partite (l'atleta del registro per id, quella scritta a mano per nome): sta nell'indirizzo. */
  key: string;
  name: string;
  number: string | null;
  libero: boolean;
  /** Partite scoutizzate in cui ha fatto o subìto qualcosa. */
  matches: number;
  /** Conteggi di tutte quelle partite. */
  all: AthleteCounts;
  /** Gli stessi conteggi, ma solo delle partite segnate con i tocchi: sono il denominatore giusto per le percentuali. */
  detailed: AthleteCounts;
  /** Battute, ricezioni, attacchi, difese, alzate: solo delle partite con i tocchi. */
  detail: PlayerDetail;
  /** Quante sono le partite con i tocchi. */
  detailMatches: number;
  /** Dalla più vecchia alla più nuova. */
  perMatch: AthleteMatchPoint[];
}

export interface AthleteStatsReport {
  /** Partite con almeno un punto segnato. */
  matches: number;
  /** Per numero di maglia, poi per nome. */
  athletes: AthleteProfile[];
}

export interface AthleteStatsItem {
  scout: Pick<ScoutData, "settings" | "events" | "roster">;
  match: { id: string; matchDate: string; opponent: string; isHome: boolean };
}

function countsOf(line: PlayerStats): AthleteCounts {
  const counts = emptyCounts();
  for (const field of COUNT_FIELDS) counts[field] = line[field];
  return counts;
}

function compareAthletes(a: AthleteProfile, b: AthleteProfile): number {
  const na = a.number === null || !/^\d+$/.test(a.number) ? Number.POSITIVE_INFINITY : Number(a.number);
  const nb = b.number === null || !/^\d+$/.test(b.number) ? Number.POSITIVE_INFINITY : Number(b.number);
  return na - nb || a.name.localeCompare(b.name, "it");
}

/** Somma gli scout (anche se non sono in ordine: si ordinano per data) e dà una scheda per ogni nostra atleta; mai «Non assegnato». */
export function buildAthleteStats(items: AthleteStatsItem[]): AthleteStatsReport {
  const ordered = [...items].sort((a, b) => a.match.matchDate.localeCompare(b.match.matchDate));
  const athletes = new Map<string, AthleteProfile>();
  let matches = 0;

  for (const { scout, match } of ordered) {
    const stats = statsOf(scout);
    if (stats.rallies === 0) continue;
    matches += 1;
    const detailed = hasTouches(scout);
    for (const line of stats.players.us) {
      if (line.id === UNASSIGNED_ID || !hasActivity(line)) continue;
      const key = seasonKey(line);
      const profile =
        athletes.get(key) ??
        ({
          key,
          name: line.name,
          number: line.number,
          libero: false,
          matches: 0,
          all: emptyCounts(),
          detailed: emptyCounts(),
          detail: emptyDetail(),
          detailMatches: 0,
          perMatch: [],
        } satisfies AthleteProfile);
      const counts = countsOf(line);
      addCounts(profile.all, counts);
      if (detailed) {
        addCounts(profile.detailed, counts);
        addDetail(profile.detail, line.detail);
        profile.detailMatches += 1;
      }
      profile.matches += 1;
      // Nome e numero più recenti (si va dalla partita più vecchia alla più nuova).
      profile.name = line.name;
      profile.number = line.number;
      profile.libero = profile.libero || line.libero;
      profile.perMatch.push({
        matchId: match.id,
        date: match.matchDate.slice(0, 10),
        opponent: match.opponent,
        isHome: match.isHome,
        points: line.points,
        errors: line.errors,
        balance: line.balance,
      });
      athletes.set(key, profile);
    }
  }
  return { matches, athletes: [...athletes.values()].sort(compareAthletes) };
}

/** Le percentuali di un'atleta, tutte sulle partite col dettaglio; null dove manca il denominatore. */
export interface AthleteRates {
  /** Attacchi segnati, e su quelli: % di punti, % di errori e murati, efficacia (punti − errori − murati) su attacchi. */
  attacks: number;
  attackKillPct: number | null;
  attackErrorPct: number | null;
  attackEfficiencyPct: number | null;
  serves: number;
  aceServePct: number | null;
  serveErrorPct: number | null;
  receptions: number;
  receptionPositivePct: number | null;
  receptionPerfectPct: number | null;
  receptionErrorPct: number | null;
  /** Di tutte le partite: punti a partita e V-P a partita. */
  pointsPerMatch: number | null;
  balancePerMatch: number | null;
}

function ratio(value: number, total: number, digits = 1): number | null {
  if (total <= 0) return null;
  const factor = 10 ** digits;
  return Math.round((value / total) * factor) / factor;
}

export function athleteRates(profile: AthleteProfile): AthleteRates {
  const { detail, detailed } = profile;
  const attacks = detail.attacks;
  const grades: GradeCounts = detail.reception ?? emptyGrades();
  const receptions = detail.receptions;
  const positive = grades["#"] + grades["+"];
  return {
    attacks,
    attackKillPct: percent(detailed.kills, attacks),
    attackErrorPct: percent(detailed.attackErrors + detailed.blocked, attacks),
    attackEfficiencyPct: attacks > 0 ? Math.round(((detailed.kills - detailed.attackErrors - detailed.blocked) / attacks) * 100) : null,
    serves: detail.serves,
    aceServePct: percent(detailed.aces, detail.serves),
    serveErrorPct: percent(detailed.serveErrors, detail.serves),
    receptions,
    receptionPositivePct: percent(positive, receptions),
    receptionPerfectPct: percent(grades["#"], receptions),
    receptionErrorPct: percent(grades["="], receptions),
    pointsPerMatch: ratio(profile.all.points, profile.matches),
    balancePerMatch: ratio(profile.all.balance, profile.matches),
  };
}

/** Il voto di ricezione per voto, nell'ordine di SCOUT_GRADES, solo quelli con almeno una ricezione. */
export function receptionGradeRows(profile: AthleteProfile): { grade: (typeof SCOUT_GRADES)[number]; count: number }[] {
  return SCOUT_GRADES.map((grade) => ({ grade, count: profile.detail.reception[grade] })).filter((row) => row.count > 0);
}
