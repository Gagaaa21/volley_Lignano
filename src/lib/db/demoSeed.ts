import type { MemoryStore } from "@/lib/db/memory";
import type { Category, Match, TrainingRule } from "@/lib/types";
import type { StandingRow } from "@/lib/federation/types";

/**
 * Dati di FINTA solo per guardare il sito in locale (`VL_DEMO_SEED=1 npm run dev`, archivio in memoria): servono a vedere i
 * disegni con partite, risultati e classifica. Non partono mai da soli e non toccano né Supabase né la produzione, che usano il
 * database vero (l'archivio in memoria si usa solo senza le chiavi di Supabase).
 */
function dayOffset(days: number, time: string): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${time}`;
}

function match(
  n: number,
  category: Category,
  opponent: string,
  isHome: boolean,
  days: number,
  time: string,
  sets: [number, number][] | null,
): Match {
  const won = sets ? sets.filter(([a, b]) => a > b).length : null;
  const lost = sets ? sets.filter(([a, b]) => a < b).length : null;
  return {
    id: `demo-match-${n}`,
    team: "u14u15",
    category,
    opponent,
    isHome,
    location: isHome ? "Palestra comunale (esempio)" : `Palestra ${opponent} (esempio)`,
    matchDate: dayOffset(days, time),
    isFriendly: false,
    isTournament: false,
    meetingTime: null,
    meetingLocation: null,
    notes: null,
    calledUpAthleteIds: [],
    setScores: sets ? sets.map(([us, them]) => ({ us, them })) : null,
    resultSetsWon: won,
    resultSetsLost: lost,
    tournamentGames: null,
    createdBy: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function training(n: number, weekdays: number[], start: string, end: string, color: TrainingRule["color"]): TrainingRule {
  return {
    id: `demo-training-${n}`,
    title: "Allenamento",
    location: "Palestra comunale (esempio)",
    repeat: "weekly",
    weekdays,
    startTime: start,
    endTime: end,
    startDate: dayOffset(-60, "00:00").slice(0, 10),
    endDate: null,
    notes: null,
    isActive: true,
    team: "u14u15",
    isTournament: false,
    color,
    excludedDates: [],
    ageGroup: "u14u15",
    convokedAthleteIds: [],
    occurrenceOverrides: [],
    createdBy: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function standings(us: string, others: string[]): StandingRow[] {
  const names = [others[0], us, ...others.slice(1)];
  return names.map((team, i) => {
    const played = 8;
    const won = Math.max(0, 7 - i - (i > 4 ? 1 : 0));
    return {
      position: i + 1,
      team,
      points: won * 3 - (i > 3 ? 0 : 0),
      played,
      won,
      lost: played - won,
      setsFor: won * 3 + (played - won),
      setsAgainst: (played - won) * 3 + won,
      pointsFor: 0,
      pointsAgainst: 0,
      penalty: 0,
      logoUrl: null,
    };
  });
}

export function seedDemo(store: MemoryStore): void {
  store.matches.push(
    match(1, "U15", "Pallavolo Alfa", true, 2, "17:30", null),
    match(2, "U14", "Volley Beta", false, 5, "15:00", null),
    match(3, "U15", "Team Gamma", false, 9, "18:00", null),
    match(4, "U15", "Volley Delta", true, -4, "17:30", [[25, 19], [25, 21], [22, 25], [25, 17]]),
    match(5, "U14", "Pallavolo Epsilon", true, -7, "16:00", [[18, 25], [25, 23], [20, 25], [19, 25]]),
    match(6, "U15", "Team Zeta", false, -11, "18:00", [[25, 12], [25, 16], [25, 14]]),
    match(7, "U14", "Volley Eta", false, -14, "15:30", [[25, 22], [25, 20], [25, 23]]),
  );
  store.trainings.push(training(1, [1, 3], "18:00", "19:30", "blue"), training(2, [2, 4], "17:30", "19:00", "green"));
  store.trainings.push(
    { ...training(3, [2, 5], "16:30", "18:00", "orange"), title: "Allenamento Minivolley", team: "minivolley" },
    { ...training(4, [6], "09:30", "12:30", "pink"), title: "Torneo di esempio", team: "minivolley", isTournament: true, repeat: "once", startDate: dayOffset(6, "00:00").slice(0, 10), weekdays: [] },
  );
  for (const category of ["U14", "U15"] as const) {
    store.federationSources.push({ category, url: "https://example.invalid/girone", teamAliases: ["Lignano"], enabled: true, updatedAt: null });
    store.federationSnapshots.push({
      category,
      girone: {
        matches: [],
        standings: standings("Lignano", ["Pallavolo Alfa", "Volley Beta", "Team Gamma", "Volley Delta", "Team Zeta", "Volley Eta"]),
      },
      fetchedAt: new Date().toISOString(),
      lastError: null,
      lastErrorAt: null,
    });
  }
}
