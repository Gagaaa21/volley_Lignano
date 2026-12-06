import { expect, test, type Page } from "@playwright/test";
import { deleteMatchById, dismissTourIfShown, localDate, login, loginAsDev, logout, switchTeam, uniqueName } from "./helpers";

/**
 * «Statistiche atlete» (/admin/statistiche): una pagina solo per il Developer, con i numeri di ogni giocatrice presi dagli Scout
 * delle partite, in schede per tema. Un Admin non la raggiunge (torna alla Dashboard) e l'indirizzo non è pubblico.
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

/** Salva uno scout con due atlete: Anna (7) fa `annaKills` attacchi vincenti e un ace, Bea (12) un muro. */
async function seedScout(page: Page, matchId: string, annaKills: number) {
  const base = Date.now() - 3_600_000;
  const rally = (id: string, how: string, player: string | null, i: number) => ({ type: "rally", id, at: base + i * 30_000, actor: "us", how, player, victim: null });
  const events = [
    ...Array.from({ length: annaKills }, (_, i) => rally(`k${i}`, "attack", "p7", i)),
    rally("ace", "ace", "p7", 90),
    rally("blk", "block", "p12", 91),
  ];
  const data = {
    settings: { format: "bo5", setPoints: 25, lastSetPoints: 15, firstServer: "us" },
    roster: {
      us: [
        { id: "p7", name: "Anna Rossi", number: "7", libero: false },
        { id: "p12", name: "Bea Bianchi", number: "12", libero: false },
      ],
      opp: [],
    },
    events,
    finished: false,
  };
  const result = await page.evaluate(
    async ({ matchId, data }) => {
      const response = await fetch(`/api/scout/${matchId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data, baseVersion: null }) });
      return response.status;
    },
    { matchId, data },
  );
  expect(result).toBe(200);
}

test("il Developer vede i numeri delle atlete, in schede per tema, e la voce nel menu dell'account", async ({ page }) => {
  test.setTimeout(180_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");
  const first = await createMatch(page, uniqueName("Stat1 "), `${localDate(-9)}T18:00`);
  const second = await createMatch(page, uniqueName("Stat2 "), `${localDate(-2)}T18:00`);
  try {
    await seedScout(page, first, 3);
    await seedScout(page, second, 2);

    await page.goto("/admin");
    await page.getByRole("button", { name: "Menu account" }).click();
    await page.getByRole("menuitem", { name: "Statistiche atlete" }).click();
    await page.waitForURL(/\/admin\/statistiche$/);
    await expect(page.getByRole("heading", { name: "Statistiche atlete", level: 1 })).toBeVisible();

    // L'elenco: due atlete, in ordine di maglia, con i punti di tutte le partite (Anna: 5 attacchi + 2 ace; Bea: 2 muri).
    const tiles = page.locator("[data-athlete-tile]");
    await expect(tiles).toHaveCount(2);
    await expect(tiles.nth(0)).toContainText("Anna Rossi");
    await expect(tiles.nth(0)).toContainText("7");
    await expect(tiles.nth(1)).toContainText("Bea Bianchi");
    await expect(page.locator("[data-statistiche-leaders]")).toContainText("Anna Rossi");

    // La scheda dell'atleta: tutte le cose affini in una scheda.
    await tiles.nth(0).click();
    await page.waitForURL(/atleta=p7/);
    const profile = page.locator('[data-athlete-profile="p7"]');
    await expect(profile).toBeVisible();
    const points = profile.locator('[data-stat-card="punti"]');
    await expect(points).toContainText("7");
    await expect(points).toContainText("Attacchi");
    await expect(points).toContainText("Ace");
    await expect(profile.locator('[data-stat-card="attacco"]')).toContainText("5");
    // Due partite: c'è l'andamento partita per partita.
    await expect(profile.locator("[data-athlete-trend]")).toBeVisible();
    // La ricezione non è stata segnata (livello Base): la scheda lo dice, non inventa percentuali.
    await expect(profile.locator('[data-stat-card="ricezione"]')).toContainText("Con ricezioni");

    // Il filtro per categoria resta e l'indirizzo con un'atleta che non c'è torna all'elenco.
    await page.goto("/admin/statistiche?atleta=non-esiste");
    await expect(page.locator("[data-athlete-tile]")).toHaveCount(2);

    // Minivolley: niente Scout, quindi niente statistiche (e niente voce nel menu).
    await switchTeam(page, "minivolley");
    await page.goto("/admin/statistiche");
    await expect(page.getByText("Solo per Under 14 e Under 15")).toBeVisible();
    await page.getByRole("button", { name: "Menu account" }).click();
    await expect(page.getByRole("menu", { name: "Account" }).getByRole("menuitem", { name: "Statistiche atlete" })).toHaveCount(0);
    await switchTeam(page, "u14u15");
  } finally {
    await deleteMatchById(page, first).catch(() => {});
    await deleteMatchById(page, second).catch(() => {});
  }
});

test("un Admin non raggiunge le statistiche: torna alla Dashboard; da fuori si va al login", async ({ page, playwright }) => {
  test.setTimeout(180_000);
  const anonymous = await playwright.request.newContext({ baseURL: "http://localhost:3000" });
  const response = await anonymous.get("/admin/statistiche", { maxRedirects: 0 });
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

  await page.goto("/admin/statistiche");
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByRole("button", { name: "Menu account" }).click();
  await expect(page.getByRole("menu", { name: "Account" }).getByRole("menuitem", { name: "Statistiche atlete" })).toHaveCount(0);
});
