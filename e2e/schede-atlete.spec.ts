import { expect, test, type Page } from "@playwright/test";
import { deleteMatchById, dismissTourIfShown, localDate, login, loginAsDev, logout, switchTeam, uniqueName } from "./helpers";

/**
 * «Schede atlete» (/admin/atlete): una pagina solo per il Developer, con tutto di ogni giocatrice (Scout, test fisici, presenze,
 * convocazioni, certificato) in schede per tema. Un Admin non la raggiunge (torna alla Dashboard) e l'indirizzo non è pubblico.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("vl-pwa-install-prompted", "1");
      localStorage.setItem("vl-pwa-notify-last-prompted-at", String(Date.now()));
    } catch {
      // localStorage non disponibile: il test funziona comunque.
    }
  });
});

async function createMatch(page: Page, opponent: string, date: string): Promise<string> {
  await page.goto("/admin/partite/nuovo");
  await page.waitForLoadState("networkidle");
  await page.getByText("Under 15", { exact: true }).click();
  await page.getByLabel("Squadra avversaria").fill(opponent);
  await page.getByLabel("Luogo della partita").fill("Palestra Statistiche e2e");
  await page.getByLabel("Data e ora").fill(date);
  await page.getByRole("button", { name: /salva partita/i }).click();
  await page.waitForURL(/\/admin\/partite$/, { timeout: 20_000 });
  const href = await page.locator('a[href^="/admin/partite/"]', { hasText: opponent }).first().getAttribute("href");
  return href!.split("/").pop()!;
}

/** Salva uno scout per la partita: Anna fa `kills` attacchi vincenti e un ace. */
async function seedScout(page: Page, matchId: string, athleteId: string, name: string, kills: number) {
  const base = Date.now() - 3_600_000;
  const rally = (id: string, how: string, i: number) => ({ type: "rally", id, at: base + i * 30_000, actor: "us", how, player: athleteId, victim: null });
  const events = [...Array.from({ length: kills }, (_, i) => rally(`k${i}`, "attack", i)), rally("ace", "ace", 90)];
  const data = {
    settings: { format: "bo5", setPoints: 25, lastSetPoints: 15, firstServer: "us" },
    roster: { us: [{ id: athleteId, name, number: "7", libero: false }], opp: [] },
    events,
    finished: false,
  };
  const status = await page.evaluate(
    async ({ matchId, data }) => (await fetch(`/api/scout/${matchId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data, baseVersion: null }) })).status,
    { matchId, data },
  );
  expect(status).toBe(200);
}

test("la scheda atleta riunisce Scout, test fisici, presenze, convocazioni e certificato; la voce è nel menu dell'account", async ({ page }) => {
  test.setTimeout(240_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");

  // L'atleta in anagrafica, con il numero 7.
  const name = `${uniqueName("Scheda ")} Rossi`;
  await page.goto("/admin/presenze/atlete/nuova");
  await page.getByLabel("Nome e cognome").fill(name);
  await page.getByLabel("Numero di maglia (opzionale)").fill("7");
  await page.getByLabel(/Categoria/i).selectOption("U15");
  await page.getByRole("button", { name: /salva atleta/i }).click();
  await page.waitForURL(/\/admin\/presenze\/atlete$/, { timeout: 20_000 });
  const href = await page.locator('a[href^="/admin/presenze/atleta/"]', { hasText: name }).first().getAttribute("href");
  const athleteId = href!.split("/").pop()!;

  // Un test fisico: peso e due salti.
  await page.goto(`/admin/test-fisici/nuovo/${athleteId}`);
  await page.getByLabel("Data della sessione").fill("2026-03-10");
  await page.getByLabel("Peso in kg").fill("50");
  await page.getByLabel("Salto 1, altezza in centimetri").fill("40");
  await page.getByLabel("Salto 2, altezza in centimetri").fill("42");
  await page.getByRole("button", { name: /salva test/i }).click();
  await page.waitForURL(/\/admin\/test-fisici\/atleta\//, { timeout: 20_000 });

  // Una partita con lo Scout dove fa 3 attacchi vincenti e un ace (4 punti).
  const matchId = await createMatch(page, uniqueName("Scheda "), `${localDate(-2)}T18:00`);
  try {
    await seedScout(page, matchId, athleteId, name, 3);

    // La scheda «Squadra» è per tutto lo staff: si apre dalla barra, non dal menu account.
    await page.goto("/admin/atlete");
    await expect(page.getByRole("heading", { name: "Schede atlete", level: 1 })).toBeVisible();

    // L'elenco parte dall'anagrafica: numero, nome, punti dello Scout, certificato, presenze e ultimo test, a colpo d'occhio.
    const tile = page.locator(`[data-athlete-tile="${athleteId}"]`);
    await expect(tile).toBeVisible();
    await expect(tile).toContainText(name);
    await expect(tile).toContainText("4");
    await expect(tile).toContainText("Da inserire");
    await expect(tile).toContainText("Test 10 mar");

    // La scheda: i collegamenti per gestirla e un blocco per tema.
    await tile.click();
    await page.waitForURL(new RegExp(`atleta=${athleteId}`));
    const profile = page.locator(`[data-athlete-profile="${athleteId}"]`);
    await expect(profile).toBeVisible();
    const links = profile.locator("[data-athlete-manage]");
    await expect(links.getByRole("link", { name: "Anagrafica" })).toHaveAttribute("href", `/admin/presenze/atlete/${athleteId}`);
    await expect(links.getByRole("link", { name: "Presenze" })).toHaveAttribute("href", `/admin/presenze/atleta/${athleteId}`);
    await expect(links.getByRole("link", { name: "Test fisici" })).toHaveAttribute("href", `/admin/test-fisici/atleta/${athleteId}`);
    await expect(profile.locator('[data-stat-card="certificato"]')).toContainText("Da inserire");
    await expect(profile.locator('[data-stat-card="presenze"]')).toContainText("Nessun allenamento registrato");
    await expect(profile.locator('[data-stat-card="convocazioni"]')).toContainText("Non è ancora stata convocata");
    // In partita: i suoi punti dallo Scout.
    const scout = profile.locator('[data-profile-section="partita"]');
    await expect(scout.locator('[data-stat-card="punti"]')).toContainText("4");
    await expect(scout.locator('[data-stat-card="attacco"]')).toContainText("3");
    // Test fisici: il peso e la media dei salti (40 e 42 → 41).
    const tests = profile.locator('[data-profile-section="test"]');
    await expect(tests.locator('[data-stat-card="misure"]')).toContainText("50");
    await expect(tests.locator('[data-stat-card="squat-jump"]')).toContainText("41");

    // Un indirizzo con un'atleta che non c'è torna all'elenco.
    await page.goto("/admin/atlete?atleta=non-esiste");
    await expect(page.locator(`[data-athlete-tile="${athleteId}"]`)).toBeVisible();

    // Minivolley: niente Scout né questa anagrafica, quindi niente scheda (e niente voce nel menu).
    await switchTeam(page, "minivolley");
    await page.goto("/admin/atlete");
    await expect(page.getByText("Solo per Under 14 e Under 15")).toBeVisible();
    await page.getByRole("button", { name: "Menu account" }).click();
    await expect(page.getByRole("menu", { name: "Account" }).getByRole("menuitem", { name: "Schede atlete" })).toHaveCount(0);
    await switchTeam(page, "u14u15");
  } finally {
    await deleteMatchById(page, matchId).catch(() => {});
  }
});

test("un Admin raggiunge le schede atlete; da fuori si va al login", async ({ page, playwright }) => {
  test.setTimeout(180_000);
  const anonymous = await playwright.request.newContext({ baseURL: "http://localhost:3000" });
  const response = await anonymous.get("/admin/atlete", { maxRedirects: 0 });
  expect([301, 302, 303, 307, 308]).toContain(response.status());
  expect(response.headers()["location"] ?? "").toContain("/login");
  await anonymous.dispose();

  await loginAsDev(page);
  const username = uniqueName("stat");
  const password = "Statist123";
  await page.goto("/admin/staff");
  await page.getByLabel("Nome e cognome").fill("Admin Statistiche E2E");
  await page.getByLabel("Nome utente").fill(username);
  await page.getByLabel("Password temporanea").fill(password);
  await page.getByRole("button", { name: /crea account admin/i }).click();
  await expect(page.getByText("Account creato")).toBeVisible();
  await logout(page);
  await login(page, username, password);
  await expect(page).toHaveURL(/\/cambia-password/);
  await page.getByLabel("Nuova password", { exact: true }).fill("Statist1234");
  await page.getByLabel("Conferma nuova password").fill("Statist1234");
  await page.getByRole("button", { name: /aggiorna password/i }).click();
  await expect(page).toHaveURL(/\/admin(\?|$)/);
  await dismissTourIfShown(page);

  // Le schede sono per tutto lo staff: un Admin ci arriva e vede l'elenco, senza la scritta «Solo Developer».
  await page.goto("/admin/atlete");
  await expect(page).toHaveURL(/\/admin\/atlete$/);
  await expect(page.getByRole("heading", { name: "Schede atlete", level: 1 })).toBeVisible();
  await expect(page.getByText("Solo Developer")).toHaveCount(0);
  await page.getByRole("button", { name: "Menu account" }).click();
  await expect(page.getByRole("menu", { name: "Account" }).getByRole("menuitem", { name: "Schede atlete" })).toHaveCount(0);
});
