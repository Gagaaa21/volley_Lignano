import { expect, test } from "@playwright/test";
import { ADMIN_PAGES, TEAMS, isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "../src/lib/types";
import {
  ACTIONS, ACTION_REQUIREMENTS, CATALOG, CATEGORY_CAPABLE, MINI_UNAVAILABLE_PAGES, OWNER_PAGE, RESOURCES,
  canChangeRole, canDeleteStaff, canV2, canV2Developer, copyPermissions, diffPermissions, emptyPerson, isMeaningful, key, legacyDecision,
  restore, snapshot, translateLegacy, validatePerson,
} from "../scripts/permissions-v2/model";

/**
 * Prova di EQUIVALENZA della migrazione ai permessi INDIVIDUALI (proposta «Gestione accessi», fase B3), fatta su TUTTE le combinazioni possibili,
 * non solo sugli account reali: ogni sottoinsieme delle pagine × ogni scelta di squadre × ogni funzione × squadra × categoria × azione.
 * Risultato richiesto: 0 differenze rispetto alla decisione di oggi. Prototipo in scripts/permissions-v2 (non usato dal sito).
 * Limite dichiarato: questa prova copre le decisioni «pagina/azione»; dashboard, destinatari delle notifiche e dipendenze incrociate
 * (documento tecnico §3) si verificano con le prove B6 sul sito.
 */
const TEAM_SETS: TrainingTeam[][] = [["u14u15"], ["minivolley"], ["u14u15", "minivolley"]];
const CATEGORIES: (string | null)[] = ["U14", "U15", null];

function subsets<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let mask = 0; mask < 1 << items.length; mask++) out.push(items.filter((_, i) => mask & (1 << i)));
  return out;
}

test("la traduzione dei permessi di oggi in righe individuali dà 0 differenze su tutte le combinazioni", () => {
  let checked = 0;
  const differences: string[] = [];
  for (const pages of subsets<AdminPage>([...ADMIN_PAGES])) {
    for (const teams of TEAM_SETS) {
      const person = translateLegacy(pages, teams);
      expect(validatePerson(person)).toEqual([]);
      for (const resource of RESOURCES) {
        const page = OWNER_PAGE[resource];
        for (const team of TEAMS) {
          const old = legacyDecision(pages, teams, page, team);
          for (const action of CATALOG[resource]) {
            for (const category of CATEGORIES) {
              checked++;
              if (canV2(person, resource, action, team, category) !== old && differences.length < 5) {
                differences.push(`${pages.join(",")} | ${teams.join("+")} | ${resource}:${action} | ${team} | ${category}`);
              }
            }
          }
        }
      }
    }
  }
  // 4096 sottoinsiemi × 3 insiemi di squadre × 2 squadre × 3 categorie × 60 coppie (funzione, azione) del catalogo
  expect(checked).toBe(4096 * 3 * 2 * 3 * 60);
  expect(RESOURCES.reduce((n, r) => n + CATALOG[r].length, 0)).toBe(60);
  expect(differences).toEqual([]);
});

test("nessun permesso in più: le azioni non applicabili e le funzioni senza la pagina di oggi non sono mai concesse", () => {
  const extra: string[] = [];
  for (const pages of subsets<AdminPage>([...ADMIN_PAGES])) {
    const person = translateLegacy(pages, ["u14u15", "minivolley"]);
    for (const resource of RESOURCES) {
      for (const action of ACTIONS) {
        for (const team of TEAMS) {
          const granted = canV2(person, resource, action, team);
          if (granted && (!pages.includes(OWNER_PAGE[resource]) || !isMeaningful(resource, action))) extra.push(`${pages.join(",")} → ${resource}:${action}:${team}`);
        }
      }
    }
  }
  expect(extra.slice(0, 5)).toEqual([]);
});

test("la traduzione non aggiunge e non toglie nulla: stesso numero di righe atteso per ogni pagina concessa", () => {
  for (const page of ADMIN_PAGES) {
    for (const teams of TEAM_SETS) {
      const person = translateLegacy([page], teams);
      let expected = 0;
      for (const resource of RESOURCES.filter((r) => OWNER_PAGE[r] === page)) {
        for (const team of teams) if (isPageAvailableForTeam(page, team)) expected += CATALOG[resource].length;
      }
      expect(person.grants.size, `${page} ${teams.join("+")}`).toBe(expected);
    }
  }
});

/**
 * Le 7 configurazioni REALI dei 10 Admin (letti in sola lettura il 7 dicembre 2026), anonimizzate.
 * Nessun nome e nessun identificativo. n = quante persone la hanno.
 */
const REAL_CONFIGS: { id: string; n: number; pages: AdminPage[]; teams: TrainingTeam[]; hidden: boolean }[] = [
  { id: "A", n: 3, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "trasferte", "certificati", "guida"], teams: ["u14u15", "minivolley"], hidden: false },
  { id: "B", n: 2, pages: ["livescore", "pronostici", "trasferte"], teams: ["u14u15"], hidden: true },
  { id: "C", n: 1, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "trasferte", "certificati", "guida"], teams: ["minivolley"], hidden: false },
  { id: "D", n: 1, pages: ["livescore", "pronostici", "trasferte"], teams: ["u14u15"], hidden: false },
  { id: "E", n: 1, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "pronostici", "trasferte", "guida"], teams: ["u14u15", "minivolley"], hidden: false },
  { id: "F", n: 1, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "pronostici", "trasferte", "certificati", "staff", "guida"], teams: ["u14u15", "minivolley"], hidden: false },
  { id: "G", n: 1, pages: ["trasferte"], teams: ["u14u15"], hidden: true },
];

test("le 7 configurazioni reali (anonime): ognuna si traduce senza differenze e mantiene «nascosto agli Admin» invariato", () => {
  expect(REAL_CONFIGS.reduce((s, c) => s + c.n, 0)).toBe(10);
  for (const c of REAL_CONFIGS) {
    const person = translateLegacy(c.pages, c.teams, c.hidden);
    expect(person.hiddenFromAdmins, c.id).toBe(c.hidden);
    for (const resource of RESOURCES) {
      for (const team of TEAMS) {
        const old = legacyDecision(c.pages, c.teams, OWNER_PAGE[resource], team);
        for (const action of CATALOG[resource]) {
          for (const category of CATEGORIES) expect(canV2(person, resource, action, team, category), `${c.id} ${resource}:${action}:${team}:${category}`).toBe(old);
        }
      }
    }
  }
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

test("catalogo: ogni funzione ha almeno «vedere»; Guida e Staff sono solo lettura", () => {
  for (const resource of RESOURCES) expect(CATALOG[resource]).toContain("view");
  expect(CATALOG.guida).toEqual(["view"]);
  expect(CATALOG.staff).toEqual(["view"]);
});

// ---------- Categoria ----------

test("categoria: chi è limitato a U15 non vede U14, né il dato senza categoria; «tutta la squadra» vede tutto", () => {
  const limited = emptyPerson();
  limited.grants.add(key("atlete", "view", "U15"));
  expect(canV2(limited, "atlete", "view", "u14u15", "U15")).toBe(true);
  expect(canV2(limited, "atlete", "view", "u14u15", "U14")).toBe(false);
  expect(canV2(limited, "atlete", "view", "u14u15", null)).toBe(false);
  const whole = emptyPerson();
  whole.grants.add(key("atlete", "view", "u14u15"));
  for (const category of CATEGORIES) expect(canV2(whole, "atlete", "view", "u14u15", category)).toBe(true);
});

test("categoria: due categorie spuntate NON equivalgono a tutta la squadra (il dato senza categoria resta escluso)", () => {
  const both = emptyPerson();
  both.grants.add(key("partite", "view", "U14"));
  both.grants.add(key("partite", "view", "U15"));
  expect(canV2(both, "partite", "view", "u14u15", "U14")).toBe(true);
  expect(canV2(both, "partite", "view", "u14u15", "U15")).toBe(true);
  expect(canV2(both, "partite", "view", "u14u15", null)).toBe(false);
});

test("categoria: solo le funzioni con categoria verificabile accettano U14/U15; le altre solo la squadra intera", () => {
  for (const resource of RESOURCES) {
    const p = emptyPerson();
    p.grants.add(key(resource, "view", "U14"));
    const errors = validatePerson(p);
    if (CATEGORY_CAPABLE.includes(resource)) expect(errors, resource).toEqual([]);
    else expect(errors.length, resource).toBeGreaterThan(0);
  }
  for (const resource of ["allenamenti", "schede", "presenze", "live_score"] as const) expect(CATEGORY_CAPABLE).not.toContain(resource);
});

test("validità: una funzione inesistente per il Minivolley non si può concedere per il Minivolley; azioni non applicabili rifiutate", () => {
  const p = emptyPerson();
  p.grants.add(key("partite", "view", "minivolley"));
  expect(validatePerson(p).length).toBeGreaterThan(0);
  const q = emptyPerson();
  q.grants.add(key("guida", "delete", "u14u15"));
  expect(validatePerson(q).length).toBeGreaterThan(0);
});

// ---------- «Nega vince» ----------

test("nega vince: un divieto toglie il permesso anche se concesso", () => {
  const p = translateLegacy(["presenze"], ["u14u15"]);
  expect(canV2(p, "presenze", "delete", "u14u15")).toBe(true);
  p.denies.add(key("presenze", "delete", "u14u15"));
  expect(canV2(p, "presenze", "delete", "u14u15")).toBe(false);
  expect(canV2(p, "presenze", "update", "u14u15")).toBe(true);
});

// ---------- Copia permessi, confronto, ripristino ----------

test("copia permessi: la persona di destinazione riceve esattamente i permessi della sorgente; la sorgente e gli altri non cambiano", () => {
  const source = translateLegacy(["allenamenti", "presenze"], ["u14u15"]);
  const target = translateLegacy(["trasferte"], ["u14u15"], true);
  const bystander = translateLegacy(["partite"], ["u14u15", "minivolley"]);
  const sourceBefore = snapshot(source);
  const bystanderBefore = snapshot(bystander);
  const copied = copyPermissions(source, target);
  expect(snapshot(copied)).toEqual(snapshot(source));
  expect(copied.hiddenFromAdmins).toBe(true); // attributo della persona: non si copia
  copied.grants.add(key("guida", "view", "u14u15")); // modificare la copia non deve toccare la sorgente (nessun legame)
  expect(snapshot(source)).toEqual(sourceBefore);
  expect(snapshot(bystander)).toEqual(bystanderBefore);
});

test("confronto e ripristino: il diff mostra aggiunte e rimozioni; lo snapshot ripristina esattamente la configurazione precedente", () => {
  const before = translateLegacy(["presenze", "trasferte"], ["u14u15"]);
  const after = copyPermissions(translateLegacy(["allenamenti"], ["u14u15"]), before);
  const d = diffPermissions(before, after);
  expect(d.added.length).toBeGreaterThan(0);
  expect(d.removed.length).toBeGreaterThan(0);
  expect(d.added.every((g) => after.grants.has(g) && !before.grants.has(g))).toBe(true);
  expect(d.removed.every((g) => before.grants.has(g) && !after.grants.has(g))).toBe(true);
  const saved = snapshot(before);
  const restored = restore(JSON.parse(JSON.stringify(saved)), before.hiddenFromAdmins);
  expect(diffPermissions(before, restored)).toEqual({ added: [], removed: [] });
  expect(diffPermissions(before, before)).toEqual({ added: [], removed: [] });
});

// ---------- Developer ----------

test("Developer: almeno uno deve esistere; non si declassa dalla pagina normale; l'ultimo non si elimina", () => {
  const one = [{ id: "d1", role: "dev" as const }, { id: "a1", role: "admin" as const }];
  const two = [...one, { id: "d2", role: "dev" as const }];
  expect(canChangeRole(one, "d1", "admin")).toBe(false);
  expect(canChangeRole(two, "d1", "admin")).toBe(false);
  expect(canChangeRole(one, "a1", "admin")).toBe(true);
  expect(canDeleteStaff(one, "d1")).toBe(false);
  expect(canDeleteStaff(two, "d1")).toBe(true);
  expect(canDeleteStaff(one, "a1")).toBe(true);
});

// ---------- Il catalogo contro le azioni reali del sito ----------

test("catalogo = azioni reali: ogni coppia richiesta dal sito è nel catalogo (la migrazione non toglie capacità) e ogni voce serve a qualcosa", () => {
  const required = new Set<string>();
  const missing: string[] = [];
  for (const row of ACTION_REQUIREMENTS) {
    for (const [resource, action] of row.needs) {
      required.add(`${resource}:${action}`);
      if (!CATALOG[resource].includes(action)) missing.push(`${row.source} → ${resource}:${action}`);
    }
  }
  expect(missing).toEqual([]);
  const phantom: string[] = [];
  for (const resource of RESOURCES) for (const action of CATALOG[resource]) if (!required.has(`${resource}:${action}`)) phantom.push(`${resource}:${action}`);
  expect(phantom).toEqual([]);
});
