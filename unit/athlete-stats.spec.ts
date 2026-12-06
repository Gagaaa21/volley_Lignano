import { expect, test } from "@playwright/test";
import { addPlayer, addRally, addTouch, newScoutData, opponentPlayer } from "@/lib/scout/actions";
import { athleteRates, buildAthleteStats, receptionGradeRows, type AthleteStatsItem } from "@/lib/scout/athleteStats";
import { statsOf } from "@/lib/scout/stats";
import type { ScoutData } from "@/lib/scout/types";

/** Le statistiche delle atlete nella stagione: sommano le partite, e le percentuali usano solo quelle col dettaglio. */

const T0 = Date.parse("2026-10-17T16:00:00.000Z");
const ROSTER = [
  { id: "p7", name: "Anna Rossi", number: "7", libero: false },
  { id: "p12", name: "Bea Bianchi", number: "12", libero: false },
  { id: "p1", name: "Gaia Riva", number: "1", libero: true },
];

function fresh(): ScoutData {
  let data = newScoutData({ us: [], opp: [] }, { publicLive: false });
  for (const player of ROSTER) data = addPlayer(data, "us", player);
  data = addPlayer(data, "opp", opponentPlayer("5"));
  return data;
}

let seq = 0;
const rally = (data: ScoutData, how: "attack" | "ace" | "block" | "attackError" | "serveError", player: string, actor: "us" | "opp" = "us"): ScoutData =>
  addRally(data, { actor, how, player }, T0 + 1000 * ++seq, `r${seq}`);

const item = (id: string, date: string, opponent: string, scout: ScoutData): AthleteStatsItem => ({
  scout,
  match: { id, matchDate: `${date}T18:00`, opponent, isHome: true },
});

/** Una partita segnata a livello Base: solo punti ed errori, nessun tocco. */
function baseMatch(): ScoutData {
  let data = fresh();
  for (let i = 0; i < 4; i++) data = rally(data, "attack", "p7");
  data = rally(data, "ace", "p7");
  data = rally(data, "attackError", "p7");
  data = rally(data, "attack", "p12");
  return data;
}

/** Una partita con le ricezioni segnate (quindi con i tocchi). */
function detailedMatch(): ScoutData {
  let data = fresh();
  data = addTouch(data, { side: "us", skill: "reception", player: "p1", grade: "#" }, T0 + 1000 * ++seq, `t${seq}`);
  data = rally(data, "attack", "p7");
  data = addTouch(data, { side: "us", skill: "reception", player: "p1", grade: "=" }, T0 + 1000 * ++seq, `t${seq}`);
  data = rally(data, "attack", "p7", "opp");
  return data;
}

test.describe("statistiche delle atlete", () => {
  test("una atleta in due partite: i numeri si sommano, in ordine di data, con il nome più recente", () => {
    const report = buildAthleteStats([item("b", "2026-11-07", "Latisana", baseMatch()), item("a", "2026-10-17", "Degano", baseMatch())]);
    expect(report.matches).toBe(2);
    const anna = report.athletes.find((athlete) => athlete.key === "p7")!;
    expect(anna.matches).toBe(2);
    expect(anna.all.kills).toBe(8);
    expect(anna.all.aces).toBe(2);
    expect(anna.all.attackErrors).toBe(2);
    expect(anna.all.points).toBe(10);
    expect(anna.perMatch.map((point) => point.opponent)).toEqual(["Degano", "Latisana"]);
    expect(anna.perMatch[0]).toMatchObject({ date: "2026-10-17", points: 5, errors: 1 });
  });

  test("«Non assegnato» non è un'atleta, e l'ordine è per numero di maglia", () => {
    let data = fresh();
    data = addRally(data, { actor: "us", how: "attack", player: null }, T0 + 1, "u1");
    data = rally(data, "attack", "p12");
    data = rally(data, "attack", "p7");
    const report = buildAthleteStats([item("a", "2026-10-17", "Degano", data)]);
    expect(report.athletes.map((athlete) => athlete.name)).toEqual(["Anna Rossi", "Bea Bianchi"]);
    expect(report.athletes.every((athlete) => athlete.key !== "?")).toBe(true);
  });

  test("una atleta scritta a mano si riconosce per nome tra le partite", () => {
    const manual = (id: string) => {
      let data = newScoutData({ us: [], opp: [] }, { publicLive: false });
      data = addPlayer(data, "us", { id, name: "  Lena ", number: null, libero: false });
      return rally(data, "attack", id);
    };
    const report = buildAthleteStats([item("a", "2026-10-17", "Degano", manual("x-1")), item("b", "2026-10-24", "Latisana", manual("x-2"))]);
    expect(report.athletes).toHaveLength(1);
    expect(report.athletes[0].matches).toBe(2);
    expect(report.athletes[0].all.kills).toBe(2);
  });

  test("le percentuali usano solo le partite col dettaglio: una partita Base non le sporca", () => {
    const withTouches = detailedMatch();
    // Ricezione della libero: la partita col dettaglio ha 2 ricezioni (una perfetta, una sbagliata).
    const touchStats = statsOf(withTouches).players.us.find((line) => line.id === "p1")!;
    expect(touchStats.detail.receptions).toBe(2);

    const report = buildAthleteStats([item("a", "2026-10-17", "Degano", baseMatch()), item("b", "2026-10-24", "Latisana", withTouches)]);
    const libero = report.athletes.find((athlete) => athlete.key === "p1")!;
    expect(libero.matches).toBe(1);
    expect(libero.detailMatches).toBe(1);
    expect(athleteRates(libero)).toMatchObject({ receptions: 2, receptionPerfectPct: 50, receptionErrorPct: 50, receptionPositivePct: 50 });
    expect(receptionGradeRows(libero).map((row) => row.grade)).toEqual(["#", "="]);

    // Anna ha giocato in due partite, ma solo una ha i tocchi: i suoi punti contano tutte e due, le percentuali no.
    const anna = report.athletes.find((athlete) => athlete.key === "p7")!;
    expect(anna.matches).toBe(2);
    expect(anna.detailMatches).toBe(1);
    expect(anna.all.kills).toBe(5);
    expect(anna.detailed.kills).toBe(1);
    // Il suo attacco vincente della partita col dettaglio è 1 su 1 attacco: 100%, non 5 su 1 (500%) come se si mischiassero le partite.
    expect(athleteRates(anna)).toMatchObject({ attacks: 1, attackKillPct: 100, attackEfficiencyPct: 100 });
    expect(athleteRates(anna).pointsPerMatch).toBe(3);
  });

  test("una partita senza nessun punto non conta", () => {
    const report = buildAthleteStats([item("a", "2026-10-17", "Degano", fresh())]);
    expect(report.matches).toBe(0);
    expect(report.athletes).toEqual([]);
  });
});
