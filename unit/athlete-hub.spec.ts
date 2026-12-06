import { expect, test } from "@playwright/test";
import { attendanceSummary, callUpSummary, testSummary } from "@/lib/athleteHub";
import type { AttendanceSession, Match, PhysicalTest } from "@/lib/types";

/** La scheda atleta: presenze, convocazioni e test fisici di una sola atleta. */

const session = (date: string, records: AttendanceSession["records"]): AttendanceSession =>
  ({ id: date, trainingRuleId: null, team: "u14u15", sessionDate: date, title: "Allenamento", location: "Palestra", records, createdBy: null, createdAt: "", updatedAt: "" });

test.describe("presenze", () => {
  test("conta solo gli allenamenti in cui l'atleta è scritta e dice la percentuale di presenze", () => {
    const summary = attendanceSummary(
      [session("2026-11-01", { a: "present", b: "present" }), session("2026-11-03", { a: "excused" }), session("2026-11-05", { b: "present" }), session("2026-11-08", { a: "present" }), session("2026-11-10", { a: "unexcused" })],
      "a",
    );
    expect(summary).toMatchObject({ sessions: 4, present: 2, excused: 1, unexcused: 1, presentPct: 50 });
    expect(summary.recent.map((entry) => entry.date)).toEqual(["2026-11-10", "2026-11-08", "2026-11-03", "2026-11-01"]);
  });

  test("senza allenamenti la percentuale non c'è (non zero)", () => {
    expect(attendanceSummary([session("2026-11-01", { b: "present" })], "a")).toMatchObject({ sessions: 0, presentPct: null, recent: [] });
  });
});

const match = (id: string, matchDate: string, calledUp: string[]): Match =>
  ({ id, matchDate, opponent: `Avv ${id}`, isHome: true, isTournament: false, calledUpAthleteIds: calledUp }) as unknown as Match;

test("convocazioni: giocate e prossime, dalla più recente", () => {
  const summary = callUpSummary([match("1", "2026-11-01T18:00", ["a"]), match("2", "2026-11-15T18:00", ["a", "b"]), match("3", "2026-12-20T18:00", ["a"]), match("4", "2026-11-22T18:00", ["b"])], "a", "2026-12-06");
  expect(summary).toMatchObject({ total: 3, played: 2, upcoming: 1 });
  expect(summary.recent.map((entry) => entry.matchId)).toEqual(["3", "2", "1"]);
});

const test_ = (testName: string, value: string, date: string): PhysicalTest =>
  ({ id: `${testName}${date}`, athleteId: "a", team: "u14u15", testName, value, date, notes: null, createdBy: null, createdAt: "", updatedAt: "" });

test.describe("test fisici", () => {
  test("senza dati non c'è niente", () => {
    expect(testSummary([])).toMatchObject({ hasData: false, sessions: 0, lastDate: null, others: [] });
  });

  test("i dati liberi si raggruppano per nome, dal più vecchio, e le giornate di test si contano", () => {
    const summary = testSummary([test_("Navetta", "12,1", "2026-11-20"), test_("Navetta", "11,8", "2026-10-02"), test_("Piegamenti", "20", "2026-10-02")]);
    expect(summary.sessions).toBe(2);
    expect(summary.lastDate).toBe("2026-11-20");
    expect(summary.others.map((group) => group.name)).toEqual(["Navetta", "Piegamenti"]);
    expect(summary.others[0].entries.map((entry) => entry.value)).toEqual(["11,8", "12,1"]);
    expect(summary.hasData).toBe(true);
  });
});
