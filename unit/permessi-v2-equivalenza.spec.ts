import { expect, test } from "@playwright/test";
import { ADMIN_PAGES, TEAMS, isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "../src/lib/types";
import { ACTIONS, MINI_UNAVAILABLE_PAGES, OWNER_PAGE, RESOURCES, canV2, canV2Developer, legacyDecision, translateLegacy } from "../scripts/permissions-v2/model";

/**
 * Prova di EQUIVALENZA della migrazione dei permessi (proposta Permessi V2, fase M3), fatta su TUTTE le combinazioni possibili,
 * non solo sugli account reali: ogni sottoinsieme delle pagine × ogni scelta di squadre × ogni funzione × squadra × azione.
 * Il risultato richiesto è 0 differenze rispetto alla decisione di oggi. Prototipo in scripts/permissions-v2 (non usato dal sito).
 */
const TEAM_SETS: TrainingTeam[][] = [["u14u15"], ["minivolley"], ["u14u15", "minivolley"]];

function subsets<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let mask = 0; mask < 1 << items.length; mask++) out.push(items.filter((_, i) => mask & (1 << i)));
  return out;
}

test("la traduzione dei permessi di oggi in V2 dà 0 differenze su tutte le combinazioni", () => {
  let checked = 0;
  const differences: string[] = [];
  for (const pages of subsets<AdminPage>([...ADMIN_PAGES])) {
    for (const teams of TEAM_SETS) {
      const assignment = translateLegacy(pages, teams);
      for (const resource of RESOURCES) {
        const page = OWNER_PAGE[resource];
        for (const team of TEAMS) {
          const old = legacyDecision(pages, teams, page, team);
          for (const action of ACTIONS) {
            checked++;
            if (canV2(assignment, resource, action, team) !== old && differences.length < 5) {
              differences.push(`${pages.join(",")} | ${teams.join("+")} | ${resource}:${action} | ${team}`);
            }
          }
        }
      }
    }
  }
  expect(checked).toBeGreaterThan(2_000_000);
  expect(differences).toEqual([]);
});

test("nessuna funzione V2 è concessa senza che oggi la pagina corrispondente lo fosse (niente permessi in più)", () => {
  const extra: string[] = [];
  for (const pages of subsets<AdminPage>([...ADMIN_PAGES])) {
    const assignment = translateLegacy(pages, ["u14u15", "minivolley"]);
    for (const resource of RESOURCES) {
      if (canV2(assignment, resource, "view", "u14u15") && !pages.includes(OWNER_PAGE[resource])) extra.push(`${pages.join(",")} → ${resource}`);
    }
  }
  expect(extra.slice(0, 5)).toEqual([]);
});

test("ogni funzione V2 deriva da una pagina esistente, e ogni pagina di oggi ha almeno una funzione V2", () => {
  for (const resource of RESOURCES) expect(ADMIN_PAGES).toContain(OWNER_PAGE[resource]);
  for (const page of ADMIN_PAGES) expect(RESOURCES.some((r) => OWNER_PAGE[r] === page)).toBe(true);
});

test("la regola Minivolley (funzioni inesistenti) vale anche per il Developer e coincide con quella di oggi", () => {
  for (const page of ADMIN_PAGES) {
    expect(!isPageAvailableForTeam(page, "minivolley")).toBe(MINI_UNAVAILABLE_PAGES.includes(page));
  }
  for (const resource of RESOURCES) {
    expect(canV2Developer(resource, "minivolley")).toBe(isPageAvailableForTeam(OWNER_PAGE[resource], "minivolley"));
    expect(canV2Developer(resource, "u14u15")).toBe(true);
  }
});

test("categoria: un ambito limitato a U15 non vede U14 né l'atleta senza categoria", () => {
  const base = translateLegacy(["presenze"], ["u14u15"]);
  const limited = { ...base, categories: ["U15"] };
  expect(canV2(limited, "presenze", "view", "u14u15", "U15")).toBe(true);
  expect(canV2(limited, "presenze", "view", "u14u15", "U14")).toBe(false);
  expect(canV2(limited, "presenze", "view", "u14u15", null)).toBe(false);
  expect(canV2(base, "presenze", "view", "u14u15", null)).toBe(true);
});
