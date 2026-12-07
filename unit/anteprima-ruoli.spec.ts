import { expect, test } from "@playwright/test";
import { ROLES, can, roleOf } from "../src/app/nuovo/admin/roles";
import { BAR_FIT, barFor, visibleFor } from "../src/app/nuovo/admin/adminItems";

/** Il modello dell'anteprima grafica (ruoli di esempio): le regole che la navigazione deve rispettare. Non tocca il sito vero. */

test("il Developer può tutto, tranne ciò che per il Minivolley non esiste", () => {
  const dev = roleOf("developer");
  expect(can(dev, "persone", "x", "u14u15")).toBe(true);
  expect(can(dev, "sistema", "v", "u14u15")).toBe(true);
  expect(can(dev, "partite", "v", "minivolley")).toBe(false);
  expect(can(dev, "presenze", "c", "minivolley")).toBe(true);
});

test("Persone e ruoli e Sistema sono solo del Developer", () => {
  for (const role of ROLES.filter((r) => r.id !== "developer")) {
    expect(can(role, "persone", "v"), role.name).toBe(false);
    expect(can(role, "sistema", "v"), role.name).toBe(false);
  }
});

test("un ruolo senza la squadra non concede nulla; il Responsabile Minivolley non vede U14/U15", () => {
  const mini = roleOf("respmini");
  expect(can(mini, "presenze", "v", "u14u15")).toBe(false);
  expect(can(mini, "presenze", "v", "minivolley")).toBe(true);
  expect(can(mini, "partite", "v", "minivolley")).toBe(false);
  expect(can(roleOf("allenatore"), "presenze", "v", "minivolley")).toBe(false);
});

test("Assenze e Link famiglia sono permessi indipendenti", () => {
  const d = roleOf("dirigente");
  expect(can(d, "linkfamiglia", "c")).toBe(true);
  expect(can(d, "assenze", "c")).toBe(false);
  const a = roleOf("allenatore");
  expect(can(a, "assenze", "m")).toBe(true);
  expect(can(a, "linkfamiglia", "c")).toBe(false);
});

test("barra in basso: fino a 5 voci tutte, altrimenti Oggi + 3 + Altro; mai voci non consentite", () => {
  for (const role of ROLES) {
    for (const team of role.teams) {
      const visible = visibleFor(role, team).filter((i) => i.res !== null && !i.href.endsWith("/guida"));
      const { items, more } = barFor(role, team);
      if (visible.length + 1 <= BAR_FIT) {
        expect(more, role.name).toBe(false);
        expect(items.length).toBe(visible.length);
      } else {
        expect(more, role.name).toBe(true);
        expect(items.length).toBe(BAR_FIT - 2);
      }
      for (const item of items) expect(can(role, item.res!, "v", team), `${role.name}/${item.label}`).toBe(true);
    }
  }
});

test("per il Minivolley spariscono Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati (anche per il Developer)", () => {
  const labels = visibleFor(roleOf("developer"), "minivolley").map((i) => i.label);
  for (const gone of ["Partite", "Pronostici", "Test fisici", "Scout", "Trasferte", "Certificati medici"]) expect(labels).not.toContain(gone);
  for (const kept of ["Allenamenti", "Presenze", "Atlete"]) expect(labels).toContain(kept);
});
