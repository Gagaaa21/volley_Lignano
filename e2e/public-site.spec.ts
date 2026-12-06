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

  test("home U14/U15 carica il calendario", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: /Allenamenti & partite/i })).toBeVisible();
  });

  test("le schede del sito: Calendario, Classifica, Bilancio; il filtro Under 14 / Under 15 resta tra una scheda e l'altra", async ({ page }) => {
    await page.goto("/");
    // Da computer le schede stanno nell'intestazione blu (la barra in basso c'è solo da telefono).
    const header = page.locator('[data-site-tabs="header"]');
    await expect(header).toBeVisible();
    await expect(page.locator('[data-site-tabs="bar"]')).toBeHidden();
    await expect(header.getByRole("link", { name: "Calendario" })).toHaveAttribute("aria-current", "page");

    await header.getByRole("link", { name: "Classifica" }).click();
    await page.waitForURL(/vista=classifica/);
    await expect(page.getByRole("heading", { name: "Classifica", level: 1 })).toBeVisible();
    await expect(header.getByRole("link", { name: "Classifica" })).toHaveAttribute("aria-current", "page");
    // Senza girone pubblicato: una frase, non una pagina vuota (e non una «regione» Classifica).
    await expect(page.getByText(/La classifica non è ancora disponibile/)).toBeVisible();

    // Il filtro categoria resta scegliendo un'altra scheda.
    await page.getByRole("navigation", { name: "Filtra per categoria" }).getByRole("link", { name: "Under 14" }).click();
    await page.waitForURL(/cat=U14/);
    await header.getByRole("link", { name: "Bilancio" }).click();
    await page.waitForURL(/vista=bilancio/);
    await expect(page).toHaveURL(/cat=U14/);
    await expect(page.getByRole("heading", { name: "Bilancio stagione", level: 1 })).toBeVisible();
    await expect(page.getByText(/Il bilancio compare dopo le prime partite/)).toBeVisible();

    // Torna al calendario con il filtro.
    await header.getByRole("link", { name: "Calendario" }).click();
    await expect(page.getByRole("heading", { name: /Allenamenti & partite/i })).toBeVisible();
    await expect(page).toHaveURL(/cat=U14/);
    // Un valore sconosciuto in «vista» apre il calendario.
    await page.goto("/?vista=boh");
    await expect(page.getByRole("heading", { name: /Allenamenti & partite/i })).toBeVisible();
  });

  test.describe("da telefono", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("le schede stanno in una barra fissa in basso, con la Diretta; l'intestazione non porta più le schede", async ({ page }) => {
      await page.goto("/");
      const bar = page.locator('[data-site-tabs="bar"]');
      await expect(bar).toBeVisible();
      await expect(page.locator('[data-site-tabs="header"]')).toBeHidden();
      const box = (await bar.boundingBox())!;
      // La barra è una capsula di vetro che fluttua appena sopra il bordo in basso.
      expect(box.y + box.height).toBeGreaterThan(820);
      expect(box.y + box.height).toBeLessThanOrEqual(844);
      await expect(bar.getByRole("link", { name: "Diretta" })).toHaveAttribute("href", "/diretta");
      await bar.getByRole("link", { name: "Classifica" }).click();
      await page.waitForURL(/vista=classifica/);
      await expect(bar.getByRole("link", { name: "Classifica" })).toHaveAttribute("aria-current", "page");
      // Niente scorrimento di lato, nemmeno sui telefoni più stretti.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await page.setViewportSize({ width: 320, height: 640 });
      for (const address of ["/", "/?vista=classifica", "/?vista=bilancio", "/diretta"]) {
        await page.goto(address);
        await page.waitForLoadState("networkidle");
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), address).toBe(true);
      }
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
