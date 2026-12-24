import { expect, test } from "@playwright/test";
import { loginAsDev, switchTeam } from "./helpers";

/**
 * Trovare le pagine dell'area riservata. Sul telefono il pulsante «Menu» apre «Tutte le pagine»: ogni pagina con la sua riga di
 * spiegazione, raggruppata per argomento, e una casella per cercarla. Sul computer il menu è la colonna a sinistra, sempre in vista,
 * con «Cerca una pagina» (anche Ctrl+K). L'elenco è uno solo: src/components/layout/adminNav.ts.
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

test.describe("dal telefono", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("«Menu» elenca ogni pagina raggruppata, porta a quella scelta e si chiude con Esc", async ({ page }) => {
    test.setTimeout(120_000);
    await loginAsDev(page);
    await switchTeam(page, "u14u15");
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");

    const toggle = page.locator("[data-sections-toggle]");
    const panel = page.locator("[data-sections-panel]");
    await expect(toggle).toBeVisible();
    await expect(panel).toHaveCount(0);

    await toggle.click();
    await expect(panel).toBeVisible();
    for (const title of ["Allenamenti", "Partite", "Atlete", "Sito e account", "Solo Developer"]) await expect(panel).toContainText(title);
    // Ogni pagina, anche quelle che prima si aprivano solo da dentro un'altra (Link per i genitori, Rubrica genitori…).
    for (const name of [
      "Oggi", "Allenamenti", "Presenze", "Storico presenze", "Schede allenamento", "Partite", "Portale FIPAV", "Assenze", "Link per i genitori",
      "Scout", "Live score", "Trasferte", "Rubrica genitori", "Atlete", "Elenco e maglie", "Certificati medici", "Test fisici", "Staff", "Guida",
      "Centro di controllo", "Editor del sito", "Pronostici",
    ]) {
      await expect(panel.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(panel.locator('[aria-current="page"]')).toHaveAttribute("href", "/admin");

    // Esc chiude; si riapre e si sceglie una voce: il pannello si chiude da solo.
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await toggle.click();
    await panel.getByRole("link", { name: "Certificati medici", exact: true }).click();
    await page.waitForURL(/\/admin\/certificati$/);
    await expect(panel).toHaveCount(0);
    // Fuori dalle schede della barra in basso è «Menu» a restare acceso.
    await expect(toggle).toHaveAttribute("data-here", "");
  });

  test("nel menu si cerca una pagina anche con parole che non sono nel suo nome", async ({ page }) => {
    test.setTimeout(120_000);
    await loginAsDev(page);
    await switchTeam(page, "u14u15");
    await page.goto("/admin");
    await page.waitForLoadState("networkidle");
    await page.locator("[data-sections-toggle]").click();
    const panel = page.locator("[data-sections-panel]");
    const search = panel.getByRole("searchbox");
    await search.fill("whatsapp");
    await expect(panel.getByRole("link", { name: "Link per i genitori", exact: true })).toBeVisible();
    await expect(panel.getByRole("link", { name: "Staff", exact: true })).toHaveCount(0);
    await search.fill("zzzz");
    await expect(panel.getByRole("link")).toHaveCount(0);
  });
});

test("dal computer la barra ha già tutte le sezioni: il pulsante «Tutte le sezioni» non c'è", async ({ page }) => {
  test.setTimeout(90_000);
  await loginAsDev(page);
  await page.goto("/admin");
  await expect(page.locator("[data-sections-toggle]")).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Sezioni area tecnici" }).getByRole("link", { name: "Guida" })).toBeVisible();
});

test("dal computer «Cerca una pagina» (Ctrl+K) trova la pagina e Invio la apre", async ({ page }) => {
  test.setTimeout(90_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");
  await page.goto("/admin");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  const finder = page.locator("[data-page-finder]");
  await expect(finder).toBeVisible();
  await finder.getByRole("searchbox").fill("rubrica");
  await expect(finder.getByRole("link", { name: "Rubrica genitori", exact: true })).toBeVisible();
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/admin\/trasferte\/rubrica$/);
  await expect(finder).toBeHidden();
});

test("Ctrl+K funziona anche in una finestra stretta, dove il menu laterale non c'è", async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 700, height: 800 });
  await loginAsDev(page);
  await page.goto("/admin");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  const finder = page.locator("[data-page-finder]");
  await expect(finder.getByRole("searchbox")).toBeVisible();
  await finder.getByRole("button", { name: "Chiudi" }).click();
  await expect(finder).toHaveCount(0);
});

test("il Developer ha i Pronostici con le sue pagine, nel menu e nel menu dell'account, e non tra le Partite", async ({ page }) => {
  test.setTimeout(120_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");
  await page.goto("/admin");
  const bar = page.getByRole("navigation", { name: "Sezioni area tecnici" });
  await expect(bar.getByRole("group", { name: "Partite" }).getByRole("link", { name: "Pronostici", exact: true })).toHaveCount(0);
  await expect(bar.getByRole("group", { name: "Solo Developer" }).getByRole("link", { name: "Pronostici", exact: true })).toHaveCount(1);

  await page.getByRole("button", { name: "Menu account" }).click();
  const menu = page.getByRole("menu", { name: "Account" });
  await expect(menu.getByRole("menuitem", { name: "Centro di controllo" })).toBeVisible();
  await menu.getByRole("menuitem", { name: "Pronostici" }).click();
  await page.waitForURL(/\/admin\/pronostici$/);

  // Il Minivolley non ha i Pronostici: nel menu non c'è.
  await switchTeam(page, "minivolley");
  await page.getByRole("button", { name: "Menu account" }).click();
  const miniMenu = page.getByRole("menu", { name: "Account" });
  await expect(miniMenu.getByRole("menuitem", { name: "Centro di controllo" })).toBeVisible();
  await expect(miniMenu.getByRole("menuitem", { name: "Pronostici" })).toHaveCount(0);
  await switchTeam(page, "u14u15");
});
