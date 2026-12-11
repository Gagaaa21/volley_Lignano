import { expect, test } from "@playwright/test";
import { isU1213, listTrainingAthletes } from "@/lib/trainingAthletes";
import type { Athlete } from "@/lib/types";

function athlete(over: Partial<Athlete>): Athlete {
  return {
    id: "a",
    fullName: "Anna",
    category: null,
    isActive: true,
    notes: null,
    team: "u14u15",
    athleteGroup: null,
    jerseyNumber: null,
    u1213: false,
    ...over,
  } as Athlete;
}

const all: Athlete[] = [
  athlete({ id: "1", fullName: "Zoe", category: "U14" }),
  athlete({ id: "2", fullName: "Bea", team: "minivolley", u1213: true }),
  athlete({ id: "3", fullName: "Cleo", team: "minivolley", u1213: false }),
];
const repo = {
  listAthletes: async ({ team }: { team: string }) =>
    all.filter((a) => a.team === team),
};

test("per U14/U15 aggiunge solo le Minivolley segnate Under 12/13, in ordine alfabetico", async () => {
  const list = await listTrainingAthletes(repo as never, "u14u15");
  expect(list.map((a) => a.id)).toEqual(["2", "1"]);
});

test("per il Minivolley restituisce tutte le sue atlete", async () => {
  const list = await listTrainingAthletes(repo as never, "minivolley");
  expect(list.map((a) => a.id).sort()).toEqual(["2", "3"]);
});

test("isU1213 vale solo per il Minivolley segnato", () => {
  expect(isU1213(all[1])).toBe(true);
  expect(isU1213(all[2])).toBe(false);
  expect(isU1213(all[0])).toBe(false);
});
