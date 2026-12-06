import { getBodyMeasureHistory, groupSquatJumpSessions, isBodyMeasureField, isSquatJumpField, type BodyMeasureHistory, type SquatJumpSession } from "@/lib/physicalTestFields";
import type { AttendanceSession, AttendanceStatus, Match, PhysicalTest } from "@/lib/types";

/**
 * Tutto quello che il sito sa di una singola atleta, messo insieme per la scheda atleta del Developer: presenze, convocazioni,
 * test fisici. Funzioni pure sui dati già letti, con le loro prove. (Scout e certificato medico hanno già i loro calcoli:
 * src/lib/scout/athleteStats.ts e src/lib/medical/certificate.ts.)
 */

export interface AttendanceEntry {
  date: string;
  title: string;
  status: AttendanceStatus;
}

export interface AttendanceSummary {
  /** Allenamenti registrati in cui compare. */
  sessions: number;
  present: number;
  excused: number;
  unexcused: number;
  /** Presenze su allenamenti registrati, in percentuale; null senza allenamenti. */
  presentPct: number | null;
  /** Gli ultimi allenamenti registrati, dal più recente. */
  recent: AttendanceEntry[];
}

/** Presenze di un'atleta dai registri degli allenamenti: conta solo gli allenamenti in cui è scritta (presente o assente). */
export function attendanceSummary(sessions: AttendanceSession[], athleteId: string, recentCount = 10): AttendanceSummary {
  const entries: AttendanceEntry[] = sessions
    .flatMap((session) => {
      const status = session.records[athleteId];
      return status ? [{ date: session.sessionDate, title: session.title, status }] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
  const count = (status: AttendanceStatus) => entries.filter((entry) => entry.status === status).length;
  const present = count("present");
  return {
    sessions: entries.length,
    present,
    excused: count("excused"),
    unexcused: count("unexcused"),
    presentPct: entries.length > 0 ? Math.round((present / entries.length) * 100) : null,
    recent: entries.slice(0, recentCount),
  };
}

export interface CallUpEntry {
  matchId: string;
  date: string;
  opponent: string;
  isHome: boolean;
  isTournament: boolean;
  /** Già giocata (la data è prima di oggi). */
  played: boolean;
}

export interface CallUpSummary {
  total: number;
  played: number;
  upcoming: number;
  /** Le ultime convocazioni (e la prossima), dalla più recente. */
  recent: CallUpEntry[];
}

/** Le partite per cui l'atleta è convocata. */
export function callUpSummary(matches: Match[], athleteId: string, today: string, recentCount = 6): CallUpSummary {
  const entries: CallUpEntry[] = matches
    .filter((match) => match.calledUpAthleteIds.includes(athleteId))
    .map((match) => ({
      matchId: match.id,
      date: match.matchDate.slice(0, 10),
      opponent: match.opponent,
      isHome: match.isHome,
      isTournament: match.isTournament,
      played: match.matchDate.slice(0, 10) < today,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    total: entries.length,
    played: entries.filter((entry) => entry.played).length,
    upcoming: entries.filter((entry) => !entry.played).length,
    recent: entries.slice(0, recentCount),
  };
}

export interface OtherTestGroup {
  name: string;
  /** Dal più vecchio al più recente. */
  entries: { date: string; value: string }[];
}

export interface TestSummary {
  /** Quante giornate di test ha fatto, e l'ultima. */
  sessions: number;
  lastDate: string | null;
  bodyMeasures: BodyMeasureHistory[];
  /** Dalla più recente. */
  squatJumps: SquatJumpSession[];
  others: OtherTestGroup[];
  /** C'è almeno un dato di qualunque tipo. */
  hasData: boolean;
}

/** I test fisici di un'atleta, raggruppati come nella sua pagina dei test (misure, Squat Jump, altro). */
export function testSummary(tests: PhysicalTest[]): TestSummary {
  const bodyMeasures = getBodyMeasureHistory(tests);
  const squatJumps = groupSquatJumpSessions(tests);
  const groups = new Map<string, OtherTestGroup>();
  for (const test of tests) {
    if (isSquatJumpField(test.testName) || isBodyMeasureField(test.testName)) continue;
    const group = groups.get(test.testName) ?? { name: test.testName, entries: [] };
    group.entries.push({ date: test.date, value: test.value });
    groups.set(test.testName, group);
  }
  const others = [...groups.values()].map((group) => ({ ...group, entries: group.entries.sort((a, b) => a.date.localeCompare(b.date)) }));
  const dates = [...new Set(tests.map((test) => test.date))].sort();
  return {
    sessions: dates.length,
    lastDate: dates[dates.length - 1] ?? null,
    bodyMeasures,
    squatJumps,
    others,
    hasData: tests.length > 0,
  };
}
