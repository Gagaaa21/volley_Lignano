import "server-only";
import { unstable_cache } from "next/cache";
import { rule } from "@/lib/rules";
import { getRepo } from "@/lib/db";
import { isAttendanceSessionCounted } from "@/lib/minivolleyAttendance";
import type { StandingRow } from "@/lib/federation/types";
import type { AttendanceStatus, Category, MinivolleyGroup, TrainingTeam } from "@/lib/types";

/** Tag usato per invalidare la cache da ogni azione admin che tocca il
 * calendario pubblico (allenamenti, partite, schede collegate a una data,
 * registri presenze). */
export const PUBLIC_CALENDAR_TAG = "public-calendar";

export interface PublicAttendanceRecord {
  fullName: string;
  status: AttendanceStatus;
}

export interface PublicAttendanceSession {
  trainingRuleId: string;
  sessionDate: string;
  records: PublicAttendanceRecord[];
}

/** matchId -> nomi delle convocate, in ordine alfabetico. */
export type PublicCallUpsByMatchId = Record<string, string[]>;

/**
 * La home pubblica è l'unica pagina non autenticata del sito e riceve la
 * gran parte del traffico: senza cache, ogni visita rilegge tutto da
 * Supabase. Qui i dati restano validi 5 minuti (o finché un'azione admin
 * non invalida esplicitamente il tag) — chi ha attivato le notifiche viene
 * comunque avvisato subito di ogni cambiamento, quindi qualche minuto di
 * ritardo per chi sfoglia il calendario senza notifiche è un compromesso
 * ragionevole a fronte del traffico risparmiato verso il database.
 */
export const getPublicCalendarData = unstable_cache(
  async (from: string, to: string, category?: Category, team: TrainingTeam = "u14u15") => {
    const repo = await getRepo();
    // Il Minivolley non ha più la sezione Partite (solo tornei, già coperti
    // dagli allenamenti con isTournament): niente query né eventi partita
    // per questa squadra.
    const [trainings, matches, occurrencePlans, plans, athletes, attendanceSessions] =
      await Promise.all([
        repo.listTrainings({ team }),
        team === "minivolley" ? Promise.resolve([]) : repo.listMatches({ team, from, to, category }),
        repo.listTrainingOccurrencePlans(),
        repo.listTrainingPlans({ team }),
        repo.listAthletes({ team }),
        repo.listAttendanceSessions({ team }),
      ]);

    // Il registro presenze è pubblico su richiesta esplicita del club (atlete
    // e famiglie devono poter vedere chi era presente a un allenamento, senza
    // login). Espone solo nome e stato: mai note interne o altri campi
    // dell'atleta, e solo per le sedute nel mese visibile.
    const athleteNameById = new Map(athletes.map((a) => [a.id, a.fullName] as const));
    const attendance: PublicAttendanceSession[] = attendanceSessions
      .filter(
        (s) =>
          s.trainingRuleId &&
          s.sessionDate >= from &&
          s.sessionDate <= to &&
          isAttendanceSessionCounted(team, s.sessionDate),
      )
      .map((s) => ({
        trainingRuleId: s.trainingRuleId as string,
        sessionDate: s.sessionDate,
        records: Object.entries(s.records)
          .map(([athleteId, status]) => ({ fullName: athleteNameById.get(athleteId), status }))
          .filter((r): r is PublicAttendanceRecord => Boolean(r.fullName))
          .sort((a, b) => a.fullName.localeCompare(b.fullName)),
      }));

    // Le convocazioni sono pubbliche per lo stesso motivo delle presenze:
    // atlete e famiglie devono poter vedere chi è convocata per una partita
    // senza login. Espone solo il nome, mai l'id o altri campi dell'atleta.
    const callUpsByMatchId: PublicCallUpsByMatchId = {};
    for (const match of matches) {
      callUpsByMatchId[match.id] = match.calledUpAthleteIds
        .map((id) => athleteNameById.get(id))
        .filter((name): name is string => Boolean(name))
        .sort((a, b) => a.localeCompare(b));
    }

    return { trainings, matches, occurrencePlans, plans, attendance, callUpsByMatchId };
  },
  ["public-calendar-data"],
  { revalidate: 300, tags: [PUBLIC_CALENDAR_TAG] },
);

/**
 * Tutte le partite della stagione per il PDF scaricabile dal sito pubblico
 * (il calendario normale carica solo il mese visibile). Stessa cache e stesso
 * tag degli altri dati pubblici: nessuna lettura dal database per ogni
 * download. Solo U14/U15: il Minivolley non ha partite.
 */
export const getPublicMatches = unstable_cache(
  async (category?: Category) => {
    const repo = await getRepo();
    return repo.listMatches({ team: "u14u15", category });
  },
  ["public-matches"],
  { revalidate: 300, tags: [PUBLIC_CALENDAR_TAG] },
);

export interface PublicAttendanceTallyRow {
  fullName: string;
  count: number;
  group: MinivolleyGroup | null;
}

/**
 * Conteggio totale delle presenze per atleta, per tutta la stagione (non
 * limitato al mese visibile): usato dalla pagina pubblica delle presenze del
 * Minivolley, raggruppata per CDA. Stessa cache/tag di
 * getPublicCalendarData, perché viene invalidata dagli stessi salvataggi
 * presenze.
 */
export const getPublicAttendanceTally = unstable_cache(
  async (team: TrainingTeam): Promise<PublicAttendanceTallyRow[]> => {
    const repo = await getRepo();
    const [attendanceSessions, athletes] = await Promise.all([
      repo.listAttendanceSessions({ team }),
      repo.listAthletes({ team }),
    ]);
    const athleteById = new Map(athletes.map((a) => [a.id, a] as const));
    const relevantSessions = attendanceSessions.filter((s) => isAttendanceSessionCounted(team, s.sessionDate));

    const countByAthleteId = new Map<string, number>();
    for (const session of relevantSessions) {
      for (const [athleteId, status] of Object.entries(session.records)) {
        if (status !== "present") continue;
        countByAthleteId.set(athleteId, (countByAthleteId.get(athleteId) ?? 0) + 1);
      }
    }

    return [...countByAthleteId.entries()]
      // Le atlete tolte dall'anagrafica non compaiono più (nemmeno come «Atleta rimossa»).
      .flatMap(([athleteId, count]) => {
        const athlete = athleteById.get(athleteId);
        return athlete ? [{ fullName: athlete.fullName, group: athlete.group, count }] : [];
      })
      .sort((a, b) => b.count - a.count || a.fullName.localeCompare(b.fullName));
  },
  ["public-attendance-tally"],
  { revalidate: 300, tags: [PUBLIC_CALENDAR_TAG] },
);

export interface SeasonRecord {
  category: Category;
  played: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
}

/**
 * Bilancio stagione (vittorie/sconfitte) per categoria, su tutte le
 * partite di campionato giocate finora — amichevoli e tornei esclusi:
 * per un torneo con più squadre un singolo "vinta/persa" non avrebbe
 * senso, ed è comunque un dato informale, non ufficiale. Guarda a tutta
 * la stagione (nessun intervallo di date), quindi resta una cache a
 * parte da getPublicCalendarData, che invece è sempre legata al mese
 * visibile nel calendario.
 */
export const getPublicSeasonRecord = unstable_cache(
  async (): Promise<SeasonRecord[]> => {
    const repo = await getRepo();
    // Il bilancio stagione riguarda solo la squadra U14/U15: il Minivolley
    // non ha una classifica di campionato con vittorie/sconfitte.
    const matches = await repo.listMatches({ team: "u14u15" });

    const byCategory: Record<Category, SeasonRecord> = {
      U14: { category: "U14", played: 0, wins: 0, losses: 0, setsWon: 0, setsLost: 0 },
      U15: { category: "U15", played: 0, wins: 0, losses: 0, setsWon: 0, setsLost: 0 },
    };

    for (const match of matches) {
      if (match.isFriendly || match.isTournament) continue;
      if (match.resultSetsWon === null || match.resultSetsLost === null) continue;
      if (!match.category) continue;

      const record = byCategory[match.category];
      record.played += 1;
      record.setsWon += match.resultSetsWon;
      record.setsLost += match.resultSetsLost;
      if (match.resultSetsWon > match.resultSetsLost) record.wins += 1;
      else record.losses += 1;
    }

    return Object.values(byCategory);
  },
  ["public-season-record"],
  { revalidate: 300, tags: [PUBLIC_CALENDAR_TAG] },
);

/** Oltre questo tempo senza una lettura riuscita la classifica si dichiara non aggiornata. */

/** Classifica del girone di una categoria, letta dalla federazione. */
export interface PublicStandings {
  category: Category;
  /** Nomi con cui la nostra squadra compare in classifica (per evidenziarla). */
  teamAliases: string[];
  rows: StandingRow[];
  /** Falso finché nessuna gara del girone è stata giocata. */
  started: boolean;
  /** Data della prima gara del girone, "YYYY-MM-DD". */
  firstMatchDate: string | null;
  /** Istante dell'ultima lettura riuscita. */
  fetchedAt: string | null;
  /** Vero se l'ultima lettura riuscita ha più di una settimana. */
  stale: boolean;
  /** Pagina del girone sul portale federale. */
  sourceUrl: string;
}

/**
 * Classifiche dei gironi U14/U15 dall'ultimo contenuto salvato (vedi
 * src/lib/federation): nessuna chiamata ai siti federali per visitatore. Una
 * categoria senza girone ancora pubblicato, o mai letto, non compare.
 */
export const getPublicStandings = unstable_cache(
  async (): Promise<PublicStandings[]> => {
    const repo = await getRepo();
    let sources, snapshots;
    try {
      [sources, snapshots] = await Promise.all([repo.listFederationSources(), repo.listFederationSnapshots()]);
    } catch (error) {
      // Es. tabelle non ancora create su Supabase: la home pubblica resta
      // com'era, senza la classifica.
      console.error("[federation] classifica non disponibile:", error);
      return [];
    }

    const result: PublicStandings[] = [];
    for (const source of sources) {
      if (!source.enabled || !source.url) continue;
      const snapshot = snapshots.find((snap) => snap.category === source.category);
      const girone = snapshot?.girone;
      if (!girone || girone.standings.length === 0) continue;

      const dates = girone.matches.map((match) => match.date.slice(0, 10)).sort();
      result.push({
        category: source.category,
        teamAliases: source.teamAliases,
        rows: girone.standings,
        started: girone.standings.some((row) => row.played > 0) || girone.matches.some((match) => match.homeSets !== null),
        firstMatchDate: dates[0] ?? null,
        fetchedAt: snapshot.fetchedAt,
        stale: snapshot.fetchedAt !== null && Date.now() - Date.parse(snapshot.fetchedAt) > rule("standingsStaleDays") * 24 * 60 * 60 * 1000,
        sourceUrl: source.url,
      });
    }
    return result;
  },
  ["public-standings"],
  { revalidate: 300, tags: [PUBLIC_CALENDAR_TAG] },
);

/** Una partita giocata con il risultato registrato, per la striscia «Ultimi risultati»: solo totali di squadra. */
export interface PublicRecentResult {
  id: string;
  date: string;
  time: string;
  opponent: string;
  isHome: boolean;
  resultSetsWon: number;
  resultSetsLost: number;
}

/**
 * Le ultime partite di campionato o amichevoli con il risultato registrato (tornei esclusi), indipendenti dal mese sfogliato nel
 * calendario. Stessa cache e stesso tag del resto: poche righe, nessuna lettura in più a ogni visita.
 */
export const getPublicRecentResults = unstable_cache(
  async (category?: Category): Promise<PublicRecentResult[]> => {
    const repo = await getRepo();
    const to = new Date();
    const from = new Date(to.getTime() - 150 * 24 * 60 * 60 * 1000);
    const day = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const matches = await repo.listMatches({ team: "u14u15", from: day(from), to: day(to), category });
    return matches
      .flatMap((match) =>
        !match.isTournament && match.resultSetsWon !== null && match.resultSetsLost !== null
          ? [
              {
                id: match.id,
                date: match.matchDate.slice(0, 10),
                time: match.matchDate.slice(11, 16),
                opponent: match.opponent,
                isHome: match.isHome,
                resultSetsWon: match.resultSetsWon,
                resultSetsLost: match.resultSetsLost,
              },
            ]
          : [],
      )
      .sort((a, b) => (a.date === b.date ? b.time.localeCompare(a.time) : b.date.localeCompare(a.date)))
      .slice(0, 4);
  },
  ["public-recent-results"],
  { revalidate: 300, tags: [PUBLIC_CALENDAR_TAG] },
);
