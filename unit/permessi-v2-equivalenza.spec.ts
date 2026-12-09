import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { ADMIN_PAGES, TEAMS, isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "../src/lib/types";
import {
  ACTIONS, ACTION_REQUIREMENTS, ATHLETE_CSV_HEADER, BAR_SLOTS, CATALOG, CATEGORY_CAPABLE, MINI_UNAVAILABLE_PAGES, NAV_ORDER, OWNER_PAGE, RESOURCES,
  authorizeCombinedSave, authorizeTripPdf, availableVoices, filterAthletesForExport, legacyPageCapabilities, manifestGaps, rollbackLosses, barFor, canChangeRole, canDeleteStaff, canV2, canV2Developer, copyPermissions, diffPermissions,
  emptyPerson, isMeaningful, key, legacyDecision, projectToLegacy, restore, snapshot, translateLegacy, validatePerson,
} from "../scripts/permissions-v2/model";
import { MANIFEST } from "../scripts/permissions-v2/manifest";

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
  // 4096 sottoinsiemi × 3 insiemi di squadre × 2 squadre × 3 categorie × 63 coppie (funzione, azione) del catalogo
  expect(checked).toBe(4096 * 3 * 2 * 3 * 63);
  expect(RESOURCES.reduce((n, r) => n + CATALOG[r].length, 0)).toBe(63);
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

// Nessuna regola «nega vince»: senza gruppi, togliere un permesso significa non concederlo (nessuna tabella di divieti).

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

// ---------- Rollback che non può ampliare gli accessi ----------

/** Generatore pseudo-casuale con seme fisso (prove ripetibili). */
function rng(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x / 2 ** 32;
  };
}

test("rollback: dal sistema tradotto si torna alle stesse decisioni di oggi, TRANNE la pagina «staff» che non si proietta mai (andata e ritorno, tutte le combinazioni)", () => {
  const differences: string[] = [];
  for (const pages of subsets<AdminPage>([...ADMIN_PAGES])) {
    for (const teams of TEAM_SETS) {
      const projected = projectToLegacy(translateLegacy(pages, teams), teams);
      expect(projected.allowedPages).not.toContain("staff"); // oggi dà anche la creazione di account: riservata al Developer
      for (const page of ADMIN_PAGES.filter((p) => p !== "staff")) {
        for (const team of TEAMS) {
          if (legacyDecision(projected.allowedPages, projected.allowedTeams, page, team) !== legacyDecision(pages, teams, page, team) && differences.length < 5) {
            differences.push(`${pages.join(",")} | ${teams.join("+")} | ${page} | ${team}`);
          }
        }
      }
    }
  }
  expect(differences).toEqual([]);
});

test("rollback: dopo modifiche dei permessi (anche solo una categoria) NON si concede mai più di quanto la persona ha adesso", () => {
  const random = rng(20261208);
  const allPairs: string[] = [];
  for (const resource of RESOURCES) for (const action of CATALOG[resource]) for (const scope of ["u14u15", "minivolley"] as const) allPairs.push(key(resource, action, scope));
  let wider = 0;
  let checkedPeople = 0;
  for (let n = 0; n < 6000; n++) {
    const pages = ADMIN_PAGES.filter(() => random() < 0.6);
    const teams = TEAM_SETS[Math.floor(random() * TEAM_SETS.length)];
    const person = translateLegacy(pages, teams);
    // il Developer toglie qualche permesso, ne restringe qualcuno a una categoria, ne aggiunge qualcuno nuovo
    for (const g of [...person.grants]) {
      const roll = random();
      if (roll < 0.12) person.grants.delete(g);
      else if (roll < 0.2) {
        const [resource, action, scope] = g.split(":") as [(typeof RESOURCES)[number], (typeof ACTIONS)[number], string];
        if (scope === "u14u15" && CATEGORY_CAPABLE.includes(resource)) {
          person.grants.delete(g);
          person.grants.add(key(resource, action, random() < 0.5 ? "U14" : "U15"));
        }
      }
    }
    if (random() < 0.3) person.grants.add(allPairs[Math.floor(random() * allPairs.length)]);
    if (validatePerson(person).length > 0) continue; // coppie non valide non sono configurazioni reali
    checkedPeople++;
    const projected = projectToLegacy(person, teams);
    // si scrive solo `allowed_pages`: le squadre restano quelle ORIGINALI della persona
    if (projected.allowedTeams !== teams) wider++;
    for (const page of ADMIN_PAGES) {
      for (const team of TEAMS) {
        if (!legacyDecision(projected.allowedPages, projected.allowedTeams, page, team)) continue;
        for (const resource of RESOURCES.filter((r) => OWNER_PAGE[r] === page)) {
          for (const action of CATALOG[resource]) {
            for (const category of CATEGORIES) if (!canV2(person, resource, action, team, category)) wider++;
          }
        }
      }
    }
  }
  expect(checkedPeople).toBeGreaterThan(4000);
  expect(wider).toBe(0);
});

test("rollback: l'esempio del consulente — chi aveva tutte le partite e ora vede solo le partite U15 NON riottiene le partite U14", () => {
  const person = translateLegacy(["partite", "guida"], ["u14u15"]);
  for (const resource of ["partite", "convocazioni", "formazioni", "assenze", "link_famiglia"] as const) {
    for (const action of CATALOG[resource]) person.grants.delete(key(resource, action, "u14u15"));
  }
  person.grants.add(key("partite", "view", "U15"));
  const projected = projectToLegacy(person, ["u14u15"]);
  expect(projected.allowedPages).not.toContain("partite");
  expect(legacyDecision(projected.allowedPages, projected.allowedTeams, "partite", "u14u15")).toBe(false);
  expect(projected.allowedPages).toContain("guida");
});

// ---------- Salvataggio combinato Convocazioni + Formazioni ----------

test("salvataggio combinato: tutte le combinazioni di permessi e modifiche — o si scrive tutto ciò che è cambiato, o niente", () => {
  const bools = [false, true];
  let rejected = 0;
  for (const canCallUps of bools) for (const canLineup of bools) for (const canNotifyCallUps of bools)
    for (const callUpsChanged of bools) for (const lineupChanged of bools) for (const notifyRequested of bools) {
      const d = authorizeCombinedSave({ callUpsChanged, lineupChanged, notifyRequested, canCallUps, canLineup, canNotifyCallUps });
      const expectedMissing = [
        ...(callUpsChanged && !canCallUps ? ["Convocazioni: modificare"] : []),
        ...(lineupChanged && !canLineup ? ["Formazioni: modificare"] : []),
        ...(notifyRequested && !canNotifyCallUps ? ["Convocazioni: notificare"] : []),
      ];
      if (expectedMissing.length > 0) {
        rejected++;
        expect(d).toEqual({ ok: false, missing: expectedMissing });
      } else {
        expect(d).toEqual({ ok: true, write: { callUps: callUpsChanged, lineup: lineupChanged, notify: notifyRequested && callUpsChanged } });
      }
    }
  expect(rejected).toBeGreaterThan(0);
});

test("salvataggio combinato: i casi richiesti dal consulente", () => {
  const base = { notifyRequested: false, canNotifyCallUps: false };
  // solo convocazioni modificate, con il permesso → si salva (e solo quella)
  expect(authorizeCombinedSave({ ...base, callUpsChanged: true, lineupChanged: false, canCallUps: true, canLineup: false })).toEqual({ ok: true, write: { callUps: true, lineup: false, notify: false } });
  // solo formazioni modificate, con il permesso → si salva (e solo quella)
  expect(authorizeCombinedSave({ ...base, callUpsChanged: false, lineupChanged: true, canCallUps: false, canLineup: true })).toEqual({ ok: true, write: { callUps: false, lineup: true, notify: false } });
  // entrambe modificate ma manca un permesso → rifiutato per intero, con il nome di ciò che manca
  expect(authorizeCombinedSave({ ...base, callUpsChanged: true, lineupChanged: true, canCallUps: true, canLineup: false })).toEqual({ ok: false, missing: ["Formazioni: modificare"] });
  expect(authorizeCombinedSave({ ...base, callUpsChanged: true, lineupChanged: true, canCallUps: false, canLineup: false })).toEqual({ ok: false, missing: ["Convocazioni: modificare", "Formazioni: modificare"] });
});

// ---------- Navigazione dalle funzioni disponibili (configurazioni reali) ----------

test("navigazione: le 7 configurazioni reali danno barre coerenti, senza voci inutilizzabili e con l'ordine fisso", () => {
  const expected: Record<string, { u14u15: { bar: AdminPage[]; more: AdminPage[] }; minivolley?: { bar: AdminPage[]; more: AdminPage[] } }> = {
    A: { u14u15: { bar: ["partite", "presenze", "allenamenti"], more: ["trasferte", "livescore", "schede", "testfisici", "certificati", "scout", "guida"] }, minivolley: { bar: ["presenze", "allenamenti", "livescore"], more: ["schede", "guida"] } },
    B: { u14u15: { bar: ["trasferte", "livescore", "pronostici"], more: [] } },
    G: { u14u15: { bar: ["trasferte"], more: [] } },
  };
  const configs = REAL_CONFIGS.filter((c) => expected[c.id]);
  for (const c of configs) {
    const person = translateLegacy(c.pages, c.teams, c.hidden);
    for (const team of TEAMS) {
      const e = expected[c.id][team];
      if (!e) continue;
      expect(barFor(availableVoices(person, team)), `${c.id} ${team}`).toEqual(e);
    }
  }
  for (const c of REAL_CONFIGS) {
    const person = translateLegacy(c.pages, c.teams, c.hidden);
    for (const team of TEAMS) {
      const voices = availableVoices(person, team);
      // nessuna voce inutilizzabile: ogni voce è consentita dal sistema di oggi per quella squadra
      for (const page of voices) expect(legacyDecision(c.pages, c.teams, page, team), `${c.id} ${page} ${team}`).toBe(true);
      // e nessuna voce consentita manca (tranne la pagina Staff, che c'è solo se concessa)
      for (const page of NAV_ORDER) if (legacyDecision(c.pages, c.teams, page, team)) expect(voices, `${c.id} ${page} ${team}`).toContain(page);
      expect(voices).toEqual(NAV_ORDER.filter((p) => voices.includes(p)));
      const { bar, more } = barFor(voices);
      expect(bar.length + 1).toBeLessThanOrEqual(BAR_SLOTS);
      expect([...bar, ...more]).toEqual(voices);
    }
  }
});

test("navigazione: due persone con le stesse funzioni hanno la stessa barra, qualunque sia la descrizione; il Developer vede tutto ciò che esiste per la squadra", () => {
  const a = translateLegacy(["partite", "presenze"], ["u14u15"]);
  const b = translateLegacy(["partite", "presenze"], ["u14u15"], true);
  expect(barFor(availableVoices(a, "u14u15"))).toEqual(barFor(availableVoices(b, "u14u15")));
  expect(availableVoices("developer", "minivolley")).toEqual(NAV_ORDER.filter((p) => isPageAvailableForTeam(p, "minivolley")));
  expect(availableVoices("developer", "u14u15")).toEqual(NAV_ORDER);
});

test("rollback: due squadre e Presenze piene solo su U14·U15 — scrivendo SOLO allowed_pages non si apre il Minivolley", () => {
  const person = translateLegacy(["presenze", "guida"], ["u14u15"]);
  const original: TrainingTeam[] = ["u14u15", "minivolley"]; // la persona ha entrambe le squadre, ma i permessi del Minivolley non ci sono
  const projected = projectToLegacy(person, original);
  expect(projected.allowedTeams).toBe(original); // le squadre non si toccano
  expect(projected.allowedPages).not.toContain("presenze"); // niente Presenze: coprirebbe anche il Minivolley
  for (const page of ADMIN_PAGES) {
    for (const team of TEAMS) {
      if (!legacyDecision(projected.allowedPages, original, page, team)) continue;
      for (const resource of RESOURCES.filter((r) => OWNER_PAGE[r] === page)) for (const action of CATALOG[resource]) expect(canV2(person, resource, action, team, null)).toBe(true);
    }
  }
});

// ---------- 63 coppie: Trasferte · esportare e Atlete · esportare ----------

test("catalogo a 63 coppie: le due esportazioni approvate ci sono e ogni coppia ha un'operazione reale", () => {
  expect(CATALOG.trasferte).toContain("export");
  expect(CATALOG.atlete).toContain("export");
  expect(RESOURCES.reduce((n, r) => n + CATALOG[r].length, 0)).toBe(63);
  const required = new Set<string>();
  for (const entry of MANIFEST) for (const pair of entry.rule.split("+")) if (pair.includes(":")) required.add(pair);
  const phantom: string[] = [];
  for (const resource of RESOURCES) for (const action of CATALOG[resource]) if (!required.has(`${resource}:${action}`)) phantom.push(`${resource}:${action}`);
  expect(phantom).toEqual([]);
});

test("la migrazione concede le due esportazioni a chi oggi ha le pagine «trasferte» e «presenze» (nulla in più, nulla in meno)", () => {
  const t = translateLegacy(["trasferte"], ["u14u15"]);
  expect(canV2(t, "trasferte", "export", "u14u15", "U15")).toBe(true);
  expect(canV2(t, "atlete", "export", "u14u15", "U15")).toBe(false);
  const p = translateLegacy(["presenze"], ["u14u15", "minivolley"]);
  expect(canV2(p, "atlete", "export", "u14u15", null)).toBe(true);
  expect(canV2(p, "atlete", "export", "minivolley", null)).toBe(true);
  expect(canV2(p, "trasferte", "export", "u14u15", "U14")).toBe(false);
});

// ---------- CSV Atlete: filtro di categoria obbligatorio ----------

const ATHLETES = [
  { id: "a1", team: "u14u15" as const, category: "U14" },
  { id: "a2", team: "u14u15" as const, category: "U15" },
  { id: "a3", team: "u14u15" as const, category: null }, // senza categoria verificabile
  { id: "m1", team: "minivolley" as const, category: null },
];
const grant = (...ks: string[]) => {
  const p = emptyPerson();
  for (const k of ks) p.grants.add(k);
  return p;
};

test("CSV atlete: limitato a U14 → solo U14; limitato a U15 → solo U15; i record senza categoria non escono", () => {
  const u14 = filterAthletesForExport(grant(key("atlete", "export", "U14")), ATHLETES);
  expect(u14).toEqual({ ok: true, rows: [ATHLETES[0]] });
  const u15 = filterAthletesForExport(grant(key("atlete", "export", "U15")), ATHLETES);
  expect(u15).toEqual({ ok: true, rows: [ATHLETES[1]] });
});

test("CSV atlete: «tutta U14·U15» esporta l'intera squadra (anche senza categoria) ma non il Minivolley; U14+U15 separati ≠ squadra intera", () => {
  const whole = filterAthletesForExport(grant(key("atlete", "export", "u14u15")), ATHLETES);
  expect(whole).toEqual({ ok: true, rows: [ATHLETES[0], ATHLETES[1], ATHLETES[2]] });
  const both = filterAthletesForExport(grant(key("atlete", "export", "U14"), key("atlete", "export", "U15")), ATHLETES);
  expect(both).toEqual({ ok: true, rows: [ATHLETES[0], ATHLETES[1]] }); // niente atlete senza categoria
  const mini = filterAthletesForExport(grant(key("atlete", "export", "minivolley")), ATHLETES);
  expect(mini).toEqual({ ok: true, rows: [ATHLETES[3]] });
});

test("CSV atlete: senza «Atlete · esportare» si rifiuta (anche con «vedere» e con «Presenze · esportare»); il Developer riceve ciò che esiste per ogni squadra", () => {
  expect(filterAthletesForExport(grant(key("atlete", "view", "u14u15"), key("presenze", "export", "u14u15")), ATHLETES)).toEqual({ ok: false });
  expect(filterAthletesForExport(emptyPerson(), ATHLETES)).toEqual({ ok: false });
  expect(filterAthletesForExport("developer", ATHLETES)).toEqual({ ok: true, rows: ATHLETES });
});

test("CSV atlete: la squadra del cookie non è una garanzia — conta quella del record", () => {
  // una persona con solo Minivolley non riceve atlete U14·U15 qualunque sia la squadra «attiva» dichiarata altrove
  const mini = filterAthletesForExport(grant(key("atlete", "export", "minivolley")), ATHLETES);
  expect(mini.ok && mini.rows.every((a) => a.team === "minivolley")).toBe(true);
});

test("CSV atlete: colonne e formato di oggi invariati (intestazione nel codice = intestazione del progetto)", () => {
  const source = readFileSync("src/app/api/presenze/atlete/csv/route.ts", "utf8");
  expect(source).toContain(JSON.stringify(ATHLETE_CSV_HEADER).replace(/","/g, '", "'));
});

// ---------- PDF Trasferte ----------

test("PDF trasferta: serve «Trasferte · esportare» sulla squadra e sulla categoria della partita; ambiti e squadre vincolano", () => {
  const match = { team: "u14u15" as const, category: "U15" };
  const teams: TrainingTeam[] = ["u14u15"];
  expect(authorizeTripPdf(grant(key("trasferte", "export", "U15")), teams, match)).toBe(true);
  expect(authorizeTripPdf(grant(key("trasferte", "export", "U14")), teams, match)).toBe(false); // altra categoria
  expect(authorizeTripPdf(grant(key("trasferte", "view", "u14u15")), teams, match)).toBe(false); // «vedere» non basta
  expect(authorizeTripPdf(grant(key("trasferte", "export", "u14u15")), [], match)).toBe(false); // squadra fuori da allowed_teams
  expect(authorizeTripPdf(grant(key("trasferte", "export", "u14u15")), teams, { team: "u14u15", category: null })).toBe(true); // squadra intera copre anche senza categoria
  expect(authorizeTripPdf(grant(key("trasferte", "export", "U15")), teams, { team: "u14u15", category: null })).toBe(false); // limitato: mai senza categoria
  expect(authorizeTripPdf("developer", teams, { team: "minivolley", category: null })).toBe(false); // le trasferte non esistono per il Minivolley, nemmeno per il Developer
});

// ---------- Invariante: ambito ⊆ allowed_teams ----------

test("invariante: ogni ambito concesso deve stare dentro allowed_teams", () => {
  const p = grant(key("presenze", "view", "u14u15"), key("presenze", "view", "minivolley"));
  expect(validatePerson(p, ["u14u15", "minivolley"])).toEqual([]);
  expect(validatePerson(p, ["u14u15"]).length).toBeGreaterThan(0);
  expect(validatePerson(grant(key("partite", "view", "U15")), ["minivolley"]).length).toBeGreaterThan(0);
});

// ---------- Manifesto: completezza contro il codice e capacità reali ----------

function walk(dir: string, pick: (file: string) => boolean, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, pick, out);
    else if (pick(full)) out.push(full);
  }
  return out;
}
const APP = "src/app";
function codeSurface() {
  const pages = walk(join(APP, "admin"), (f) => f.endsWith("/page.tsx")).map((f) => "/" + relative(APP, f).replace(/\/page\.tsx$/, ""));
  const apis = walk(join(APP, "api"), (f) => f.endsWith("/route.ts")).map((f) => "/" + relative(APP, f).replace(/\/route\.ts$/, ""));
  const actions = walk(APP, (f) => f.endsWith("actions.ts")).flatMap((f) =>
    [...readFileSync(f, "utf8").matchAll(/export async function (\w+)/g)].map((m) => `${relative(APP, f)}#${m[1]}`),
  );
  return { pages: pages.map((p) => (p === "/admin/page" ? "/admin" : p)), apis, actions };
}

test("manifesto: ogni pagina riservata, API e azione del codice è censita con una regola esplicita (e nulla di obsoleto)", () => {
  const surface = codeSurface();
  const ids = (kind: string) => MANIFEST.filter((e) => e.kind === kind).map((e) => e.id);
  const pageGaps = manifestGaps(surface.pages, ids("page"));
  const apiGaps = manifestGaps(surface.apis, ids("api"));
  const actionGaps = manifestGaps(surface.actions, ids("action"));
  expect(pageGaps).toEqual({ unmapped: [], stale: [] });
  expect(apiGaps).toEqual({ unmapped: [], stale: [] });
  expect(actionGaps).toEqual({ unmapped: [], stale: [] });
  expect([surface.pages.length, surface.apis.length, surface.actions.length]).toEqual([55, 26, 85]);
  expect(new Set(MANIFEST.map((e) => `${e.kind}:${e.id}`)).size).toBe(MANIFEST.length);
});

test("manifesto: la prova FALLISCE se compare un punto di accesso non censito (e se ne sparisce uno)", () => {
  const ids = MANIFEST.filter((e) => e.kind === "action").map((e) => e.id);
  expect(manifestGaps([...ids, "admin/nuova/actions.ts#faQualcosaAction"], ids).unmapped).toEqual(["admin/nuova/actions.ts#faQualcosaAction"]);
  expect(manifestGaps(ids.slice(1), ids).stale).toEqual([ids[0]]);
});

test("manifesto: ogni regola nomina solo coppie del catalogo o un tipo riconosciuto; nessuna capacità senza regola", () => {
  const kinds = new Set(["developer", "personal", "public", "secret", "key", "session"]);
  const bad: string[] = [];
  for (const entry of MANIFEST) {
    if (kinds.has(entry.rule)) continue;
    for (const pair of entry.rule.split("+")) {
      const [resource, action] = pair.split(":");
      if (!(resource in OWNER_PAGE) || !CATALOG[resource as keyof typeof CATALOG].includes(action as (typeof ACTIONS)[number])) bad.push(`${entry.id} → ${pair}`);
    }
  }
  expect(bad).toEqual([]);
});

test("rollback sulle capacità REALI: la creazione di account (pagina «staff») è riservata e la pagina non si proietta mai; il rapporto lo dice", () => {
  const create = MANIFEST.find((e) => e.id === "admin/staff/actions.ts#createStaffAction");
  expect(create).toMatchObject({ legacy: "staff", rule: "developer" });
  expect(legacyPageCapabilities("staff").reserved).toBe(true);
  const person = translateLegacy(["staff", "guida", "presenze"], ["u14u15"]);
  const projected = projectToLegacy(person, ["u14u15"]);
  expect(projected.allowedPages).not.toContain("staff");
  expect(projected.allowedPages).toContain("presenze");
  expect(rollbackLosses(person, ["staff", "guida", "presenze"], ["u14u15"])).toEqual([{ page: "staff", reason: "riservata al Developer" }]);
});

test("rollback sulle capacità REALI: PDF trasferta e CSV atlete contano — senza «esportare» la pagina vecchia non si concede", () => {
  const person = translateLegacy(["trasferte", "presenze"], ["u14u15"]);
  person.grants.delete(key("trasferte", "export", "u14u15"));
  person.grants.delete(key("atlete", "export", "u14u15"));
  const projected = projectToLegacy(person, ["u14u15"]);
  expect(projected.allowedPages).not.toContain("trasferte");
  expect(projected.allowedPages).not.toContain("presenze");
  expect(legacyPageCapabilities("trasferte").pairs.map((p) => p.join(":"))).toContain("trasferte:export");
  expect(legacyPageCapabilities("presenze").pairs.map((p) => p.join(":"))).toContain("atlete:export");
});
