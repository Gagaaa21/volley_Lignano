import { test, expect } from "@playwright/test";

test.describe("Sito pubblico", () => {
  // Il giro guidato della prima visita copre la pagina: qui risulta già visto.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      try {
        localStorage.setItem("vl-public-tour-seen-u14u15", "1");
        localStorage.setItem("vl-public-tour-seen-minivolley", "1");
        localStorage.setItem("vl-pwa-install-prompted", "1");
        localStorage.setItem("vl-pwa-notify-last-prompted-at", String(Date.now()));
      } catch {
        // localStorage non disponibile: il test funziona comunque.
      }
    });
  });

  test("«Oggi»: il titolo della pagina e le schede del sito", async ({ page }) => {
    await page.goto("/nuovo");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Volley Lignano");
    // Da computer le schede stanno di lato (la barra in basso c'è solo da telefono).
    const tabs = page.getByRole("navigation", { name: "Principale" });
    await expect(tabs.getByRole("link")).toHaveText(["Oggi", "Calendario", "Squadre", "Classifica"]);
    await expect(page.locator(".lg-tabbar")).toBeHidden();
  });

  test("il filtro Under 14 / Under 15 resta passando da Classifica a Bilancio", async ({ page }) => {
    await page.goto("/nuovo/classifica");
    await expect(page.getByRole("heading", { name: "Classifica", level: 1 })).toBeVisible();
    // Senza girone pubblicato: una frase, non una pagina vuota.
    await expect(page.getByText("La classifica non è ancora disponibile.")).toBeVisible();
    await page.getByRole("link", { name: "Under 14", exact: true }).click();
    await page.waitForURL(/cat=U14/);
    await page.getByRole("link", { name: "Bilancio", exact: true }).click();
    await page.waitForURL(/vista=bilancio/);
    await expect(page).toHaveURL(/cat=U14/);
    await expect(page.getByRole("heading", { name: "Bilancio", level: 1 })).toBeVisible();
  });

  test.describe("da telefono", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("le schede stanno in una barra fissa in basso", async ({ page }) => {
      await page.goto("/nuovo");
      const bar = page.locator(".lg-tabbar");
      await expect(bar).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Principale" })).toBeHidden();
      const box = (await bar.boundingBox())!;
      expect(box.y + box.height).toBeGreaterThan(820);
      expect(box.y + box.height).toBeLessThanOrEqual(844);
      await bar.getByRole("link", { name: "Classifica" }).click();
      await page.waitForURL(/\/classifica/);
      await expect(page.locator(".lg-tabbar").getByRole("link", { name: "Classifica" })).toHaveAttribute("aria-current", "page");
    });
  });

  test("home Minivolley carica il calendario", async ({ page }) => {
    await page.goto("/minivolley");
    await expect(page.getByRole("heading", { name: /Calendario allenamenti/i })).toBeVisible();
  });

  test("pagina presenze Minivolley carica (raggruppata per CDA quando ci sono dati)", async ({ page }) => {
    await page.goto("/minivolley/presenze");
    await expect(page.getByRole("heading", { name: "Presenze" })).toBeVisible();
    const bodyText = await page.textContent("body");
    const hasData = bodyText?.includes("CDA Lignano") || bodyText?.includes("CDA San Michele");
    const isEmpty = bodyText?.includes("Nessuna presenza registrata per ora.");
    expect(hasData || isEmpty).toBe(true);
  });
});
