import { expect, test } from "@playwright/test";
import { boardHomeOnRight } from "@/lib/diretta/tabellone";
import type { PublicLiveScore } from "@/lib/types";

/** Da che parte sta Lignano sul tabellone: il 1° set a destra, poi i lati cambiano come da regolamento (vedi volleyRules). */

function board(over: Partial<PublicLiveScore> & { setsPlayed?: [number, number][]; score?: [number, number] }): PublicLiveScore {
  const { setsPlayed = [], score = [0, 0], ...rest } = over;
  return {
    team: "u14u15",
    category: "U15",
    home: { name: "Volley Lignano", color: "#1c5bae", score: score[0], sets: setsPlayed.filter(([a, b]) => a > b).length },
    away: { name: "Pol. Esempio", color: "#e11d48", score: score[1], sets: setsPlayed.filter(([a, b]) => a < b).length },
    serving: "home",
    sets: setsPlayed.map(([home, away]) => ({ home, away })),
    timeouts: { home: 0, away: 0 },
    finished: false,
    updatedAt: "2026-10-17T18:00:00.000Z",
    ...rest,
  };
}

test.describe("lati del tabellone", () => {
  test("il 1° set Lignano è a destra, anche prima del primo punto", () => {
    expect(boardHomeOnRight(board({ notStarted: true }))).toBe(true);
    expect(boardHomeOnRight(board({ score: [12, 9], setRules: { target: 25, deciding: false } }))).toBe(true);
  });

  test("si cambia campo dopo ogni set", () => {
    const rules = { target: 25, deciding: false };
    expect(boardHomeOnRight(board({ setsPlayed: [[25, 20]], setRules: rules }))).toBe(false);
    expect(boardHomeOnRight(board({ setsPlayed: [[25, 20], [20, 25]], setRules: rules }))).toBe(true);
    expect(boardHomeOnRight(board({ setsPlayed: [[25, 20], [20, 25], [25, 22]], setRules: rules }))).toBe(false);
  });

  test("set decisivo: all'inizio i lati restano quelli del set prima, a 8 punti si cambia campo", () => {
    const sets: [number, number][] = [[25, 20], [20, 25], [25, 22], [22, 25]];
    const rules = { target: 15, deciding: true };
    // Il 4° set Lignano era a sinistra: nel 5° parte ancora a sinistra, e quando una squadra arriva a 8 passa a destra.
    expect(boardHomeOnRight(board({ setsPlayed: sets, score: [0, 0], setRules: rules }))).toBe(false);
    expect(boardHomeOnRight(board({ setsPlayed: sets, score: [7, 7], setRules: rules }))).toBe(false);
    expect(boardHomeOnRight(board({ setsPlayed: sets, score: [8, 5], setRules: rules }))).toBe(true);
    expect(boardHomeOnRight(board({ setsPlayed: sets, score: [6, 8], setRules: rules }))).toBe(true);
  });

  test("al meglio dei 3: il 3° set è il decisivo e segue la stessa regola", () => {
    const sets: [number, number][] = [[25, 20], [20, 25]];
    const rules = { target: 15, deciding: true };
    // Il 2° set era a sinistra: il 3° (decisivo) parte a sinistra, a 8 passa a destra.
    expect(boardHomeOnRight(board({ setsPlayed: sets, score: [3, 2], setRules: rules }))).toBe(false);
    expect(boardHomeOnRight(board({ setsPlayed: sets, score: [8, 2], setRules: rules }))).toBe(true);
  });

  test("a partita finita restano i lati dell'ultimo set, con il cambio a 8 se era il decisivo", () => {
    expect(boardHomeOnRight(board({ finished: true, setsPlayed: [[25, 20], [25, 22], [25, 18]] }))).toBe(true);
    expect(boardHomeOnRight(board({ finished: true, setsPlayed: [[25, 20], [20, 25], [15, 10]] }))).toBe(true);
    expect(boardHomeOnRight(board({ finished: true, setsPlayed: [[25, 20], [20, 25], [25, 22], [22, 25], [15, 10]] }))).toBe(true);
  });
});
