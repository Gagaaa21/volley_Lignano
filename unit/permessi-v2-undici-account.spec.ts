import { expect, test } from "@playwright/test";
import { createEmptyStore, createMemoryRepo } from "../src/lib/db/memory";
import { TEAMS, isPageAvailableForTeam, type AdminPage, type TrainingTeam } from "../src/lib/types";
import {
  CATALOG, OWNER_PAGE, RESOURCES, canDeveloper, canWithGrants, canWithGrantsAnyScope, diffGrants, grantKey, validateGrants,
} from "../src/lib/auth/permissions";
import { translateLegacy } from "../scripts/permissions-v2/model";

/**
 * 11 account in MEMORIA (1 Developer + 10 Admin nelle 7 configurazioni reali, anonime): lo stesso codice del sito (permissions.ts + archivio in memoria),
 * nessun database vero. Per ognuno: le righe generate dai permessi di oggi decidono come oggi su ogni funzione, azione, squadra e categoria;
 * il registro è «solo aggiunta» con istantanee prima/dopo concatenate; copiare e ripristinare non lascia legami.
 */
const CONFIGS: { id: string; count: number; pages: AdminPage[]; teams: TrainingTeam[] }[] = [
  { id: "A", count: 3, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "trasferte", "certificati", "guida"], teams: ["u14u15", "minivolley"] },
  { id: "B", count: 2, pages: ["livescore", "pronostici", "trasferte"], teams: ["u14u15"] },
  { id: "C", count: 1, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "trasferte", "certificati", "guida"], teams: ["minivolley"] },
  { id: "D", count: 1, pages: ["livescore", "pronostici", "trasferte"], teams: ["u14u15"] },
  { id: "E", count: 1, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "pronostici", "trasferte", "guida"], teams: ["u14u15", "minivolley"] },
  { id: "F", count: 1, pages: ["allenamenti", "partite", "schede", "presenze", "testfisici", "livescore", "scout", "pronostici", "trasferte", "certificati", "staff", "guida"], teams: ["u14u15", "minivolley"] },
  { id: "G", count: 1, pages: ["trasferte"], teams: ["u14u15"] },
];

async function build() {
  const repo = createMemoryRepo(createEmptyStore());
  const accounts: { id: string; label: string; pages: AdminPage[]; teams: TrainingTeam[] }[] = [];
  let n = 0;
  for (const c of CONFIGS) {
    for (let i = 0; i < c.count; i++) {
      const created = await repo.createStaff({
        username: `prova${++n}`, passwordHash: "x", fullName: `Persona ${c.id}${i + 1}`, role: "admin", mustChangePassword: false,
        allowedPages: c.pages, allowedTeams: c.teams, createdBy: null,
      });
      // Come la migrazione M2: le righe si generano dalle pagine e dalle squadre di oggi.
      const grants = [...translateLegacy(c.pages, c.teams).grants].filter((g) => validateGrants([g], c.teams).length === 0);
      await repo.replaceStaffGrants({ staffId: created.id, grants, actorId: "migrazione", actorLabel: "migrazione M2", subjectLabel: created.fullName, kind: "permissions.saved" });
      accounts.push({ id: created.id, label: created.fullName, pages: c.pages, teams: c.teams });
    }
  }
  return { repo, accounts };
}

test("10 Admin + 1 Developer: le righe individuali decidono come oggi su ogni funzione, azione, squadra e categoria", async () => {
  const { repo, accounts } = await build();
  expect(accounts).toHaveLength(10);
  const all = await repo.listAllStaffGrants();
  for (const a of accounts) {
    const grants = new Set(all[a.id]);
    expect(validateGrants(grants, a.teams), a.label).toEqual([]);
    for (const resource of RESOURCES) {
      for (const team of TEAMS) {
        const today = a.teams.includes(team) && isPageAvailableForTeam(OWNER_PAGE[resource], team) && a.pages.includes(OWNER_PAGE[resource]) && OWNER_PAGE[resource] !== "staff";
        for (const action of CATALOG[resource]) {
          for (const category of ["U14", "U15", null]) {
            const v2 = a.teams.includes(team) && canWithGrants(grants, resource, action, team, category);
            // «staff» e le due esportazioni nuove seguono il catalogo: nel confronto con oggi basta che la pagina fosse concessa.
            if (OWNER_PAGE[resource] === "staff") continue;
            expect(v2, `${a.label} ${resource}:${action}:${team}:${category}`).toBe(today);
          }
        }
        expect(canWithGrantsAnyScope(grants, resource, "view", team) && a.teams.includes(team), `${a.label} ${resource} vista ${team}`).toBe(
          OWNER_PAGE[resource] === "staff" ? a.pages.includes("staff") && a.teams.includes(team) : today,
        );
      }
    }
  }
  // Il Developer (11° account): sempre sì dove la funzione esiste per la squadra, e solo lì.
  for (const resource of RESOURCES) for (const team of TEAMS) for (const action of CATALOG[resource]) {
    expect(canDeveloper(resource, action, team), `${resource}:${action}:${team}`).toBe(isPageAvailableForTeam(OWNER_PAGE[resource], team));
  }
  expect(canDeveloper("partite", "view", "minivolley")).toBe(false);
  expect(canDeveloper("presenze", "export", "minivolley")).toBe(true);
});

test("registro delle modifiche: solo aggiunta, istantanee prima/dopo concatenate; copiare non lascia legami; ripristinare riporta l'istantanea", async () => {
  const { repo, accounts } = await build();
  const [source, target] = accounts;
  const before = await repo.getStaffGrants(target.id);

  const edited = [...new Set([...before.filter((g) => !g.startsWith("presenze:delete:")), grantKey("guida", "view", "u14u15")])];
  await repo.replaceStaffGrants({ staffId: target.id, grants: edited, actorId: "dev", actorLabel: "Gaga", subjectLabel: target.label, kind: "permissions.saved" });
  await repo.replaceStaffGrants({ staffId: target.id, grants: await repo.getStaffGrants(source.id), actorId: "dev", actorLabel: "Gaga", subjectLabel: target.label, kind: "permissions.copied", copiedFrom: source.id });

  const log = (await repo.listPermissionLog(target.id, 50)).slice().reverse(); // dal più vecchio
  expect(log.map((e) => e.kind)).toEqual(["permissions.saved", "permissions.saved", "permissions.copied"]);
  for (let i = 1; i < log.length; i++) expect(log[i].before, `catena ${i}`).toEqual(log[i - 1].after);
  expect(log[2].copiedFrom).toBe(source.id);
  expect(diffGrants(log[0].before ?? [], log[0].after ?? []).added).toEqual(before.slice().sort());

  // Dopo la copia: stesse righe della sorgente, ma nessun legame (cambiare la sorgente non cambia la destinazione).
  expect(await repo.getStaffGrants(target.id)).toEqual((await repo.getStaffGrants(source.id)).slice().sort());
  await repo.replaceStaffGrants({ staffId: source.id, grants: [], actorId: "dev", actorLabel: "Gaga", subjectLabel: source.label, kind: "permissions.saved" });
  expect((await repo.getStaffGrants(target.id)).length).toBeGreaterThan(0);

  // Ripristino = riscrivere l'istantanea «prima» dell'ultima voce: si torna alla configurazione precedente.
  await repo.replaceStaffGrants({ staffId: target.id, grants: log[2].before ?? [], actorId: "dev", actorLabel: "Gaga", subjectLabel: target.label, kind: "permissions.restored" });
  expect(await repo.getStaffGrants(target.id)).toEqual(edited.slice().sort());
});

test("persone senza permessi: nessuna funzione utilizzabile; le righe di una persona non toccano quelle degli altri", async () => {
  const { repo, accounts } = await build();
  const lone = accounts[accounts.length - 1];
  await repo.replaceStaffGrants({ staffId: lone.id, grants: [], actorId: "dev", actorLabel: "Gaga", subjectLabel: lone.label, kind: "permissions.saved" });
  const all = await repo.listAllStaffGrants();
  expect(all[lone.id] ?? []).toEqual([]);
  const grants = new Set<string>();
  for (const r of RESOURCES) for (const t of TEAMS) expect(canWithGrantsAnyScope(grants, r, "view", t)).toBe(false);
  for (const other of accounts.slice(0, -1)) expect((all[other.id] ?? []).length).toBeGreaterThan(0);
});
