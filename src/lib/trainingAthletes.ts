import type { Athlete, TrainingTeam } from "@/lib/types";

type AthleteSource = { listAthletes(filter?: { team?: Athlete["team"] }): Promise<Athlete[]> };

/**
 * Le atlete che si possono convocare a un allenamento della squadra.
 * Per U14/U15 sono le sue atlete più le atlete del Minivolley segnate
 * «U12/13»: quelle compaiono solo qui (convocate dell'allenamento e relative
 * presenze), mai nelle partite né nel resto del sito.
 */
export async function listTrainingAthletes(repo: AthleteSource, team: TrainingTeam): Promise<Athlete[]> {
  const own = await repo.listAthletes({ team });
  if (team !== "u14u15") return own;
  const u1213 = (await repo.listAthletes({ team: "minivolley" })).filter((a) => a.u1213);
  return [...own, ...u1213].sort((a, b) => a.fullName.localeCompare(b.fullName, "it"));
}

/** Atleta del Minivolley segnata «U12/13» (compare solo come convocata di allenamento U14/U15). */
export function isU1213(a: Pick<Athlete, "team" | "u1213">): boolean {
  return a.team === "minivolley" && a.u1213;
}
