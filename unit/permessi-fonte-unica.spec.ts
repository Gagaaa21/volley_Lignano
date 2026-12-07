import { expect, test } from "@playwright/test";
import { ADMIN_PAGES, TEAMS, isPageAvailableForTeam } from "../src/lib/types";
import * as src from "../src/lib/auth/permissions";
import * as proto from "../scripts/permissions-v2/model";

/** Il catalogo e le regole di disponibilità del SITO (src/lib/auth/permissions.ts) sono la fonte unica: prototipo e regola di oggi devono coincidere. */

test("catalogo: 63 coppie, uguale a quello del prototipo", () => {
  expect(src.RESOURCES.reduce((n, r) => n + src.CATALOG[r].length, 0)).toBe(63);
  expect(src.CATALOG).toEqual(proto.CATALOG);
  expect(src.OWNER_PAGE).toEqual(proto.OWNER_PAGE);
  expect(src.CATEGORY_CAPABLE).toEqual(proto.CATEGORY_CAPABLE);
});

test("disponibilità esplicita funzione → squadre = la regola di oggi (pagina «proprietaria») per ogni funzione e squadra", () => {
  for (const resource of src.RESOURCES) {
    for (const team of TEAMS) expect(src.isAvailableForTeam(resource, team), `${resource} ${team}`).toBe(isPageAvailableForTeam(src.OWNER_PAGE[resource], team));
  }
});

test("ogni pagina di oggi ha una funzione principale e ogni funzione una pagina esistente", () => {
  for (const page of ADMIN_PAGES) expect(src.OWNER_PAGE[src.PRIMARY_RESOURCE[page]]).toBe(page);
});

test("canWithGrants: squadra intera copre il dato senza categoria; una categoria no; due categorie separate non sono squadra intera", () => {
  const whole = new Set([src.grantKey("atlete", "view", "u14u15")]);
  const u15 = new Set([src.grantKey("atlete", "view", "U15")]);
  const both = new Set([src.grantKey("atlete", "view", "U14"), src.grantKey("atlete", "view", "U15")]);
  for (const c of ["U14", "U15", null]) expect(src.canWithGrants(whole, "atlete", "view", "u14u15", c)).toBe(true);
  expect(src.canWithGrants(u15, "atlete", "view", "u14u15", "U15")).toBe(true);
  expect(src.canWithGrants(u15, "atlete", "view", "u14u15", "U14")).toBe(false);
  expect(src.canWithGrants(u15, "atlete", "view", "u14u15", null)).toBe(false);
  expect(src.canWithGrants(both, "atlete", "view", "u14u15", null)).toBe(false);
  expect(src.canWithGrantsAnyScope(u15, "atlete", "view", "u14u15")).toBe(true);
});

test("canWithGrants: funzioni inesistenti per il Minivolley e azioni non applicabili non si concedono mai", () => {
  const all = new Set(src.RESOURCES.flatMap((r) => src.ACTIONS.flatMap((a) => src.SCOPES.map((s) => src.grantKey(r, a, s)))));
  expect(src.canWithGrants(all, "partite", "view", "minivolley")).toBe(false);
  expect(src.canWithGrants(all, "assenze", "view", "minivolley")).toBe(false);
  expect(src.canWithGrants(all, "guida", "delete", "u14u15")).toBe(false);
  expect(src.canDeveloper("scout", "view", "minivolley")).toBe(false);
  expect(src.canDeveloper("presenze", "export", "minivolley")).toBe(true);
});

test("validateGrants: rifiuta categoria dove non esiste, funzioni inesistenti nel Minivolley, ambiti fuori da allowed_teams, azioni non applicabili", () => {
  expect(src.validateGrants(["presenze:view:u14u15"], ["u14u15"])).toEqual([]);
  expect(src.validateGrants(["presenze:view:U14"], ["u14u15"]).length).toBe(1);
  expect(src.validateGrants(["partite:view:minivolley"], ["minivolley"]).length).toBe(1);
  expect(src.validateGrants(["presenze:view:minivolley"], ["u14u15"]).length).toBe(1);
  expect(src.validateGrants(["guida:create:u14u15"], ["u14u15"]).length).toBe(1);
  expect(src.validateGrants(["inventata:view:u14u15"], ["u14u15"]).length).toBe(1);
});

test("diffGrants e parseMode", () => {
  expect(src.diffGrants(["a:view:u14u15", "b:view:u14u15"], ["b:view:u14u15", "c:view:u14u15"])).toEqual({ added: ["c:view:u14u15"], removed: ["a:view:u14u15"] });
  expect(src.parseMode(undefined)).toBe("off");
  expect(src.parseMode("boh")).toBe("off");
  for (const m of ["shadow", "canary", "on"] as const) expect(src.parseMode(m)).toBe(m);
});
