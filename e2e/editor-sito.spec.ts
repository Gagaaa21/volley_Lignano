import { expect, test } from "@playwright/test";
import { loginAsDev } from "./helpers";

/**
 * Editor del sito (solo Developer): dal Centro di controllo si cambiano avviso, testi e aspetto della home pubblica e si
 * vedono subito. Alla fine si rimette tutto com'era (il sito di prova tiene i dati in memoria per tutte le prove).
 */
test.describe("Editor del sito", () => {
  test("senza essere collegati non si entra", async ({ page }) => {
    await page.goto("/admin/editor");
    await expect(page).toHaveURL(/\/login/);
  });

  test("avviso, testi e parti nascoste arrivano alla home pubblica, e si tolgono", async ({ page }) => {
    await loginAsDev(page);
    await page.goto("/admin/centro-controllo");
    await page.locator("[data-cc-editor]").click();
    await expect(page.getByRole("heading", { name: "Editor del sito" })).toBeVisible();

    // Avviso e un testo.
    await page.getByText("Avviso acceso").click();
    await page.getByLabel("Testo dell'avviso").fill("Sabato palestra chiusa: allenamento domenica alle 10.");
    await page.getByLabel("Testo del collegamento (facoltativo)").fill("Vedi la diretta");
    await page.getByLabel("Indirizzo del collegamento").fill("/diretta");
    await expect(page.locator("[data-site-banner]")).toContainText("Sabato palestra chiusa");
    await page.getByLabel("Sopratitolo della home").fill("Stagione 2026/27");
    await page.getByRole("button", { name: "Salva testi e avviso" }).click();
    await expect(page.getByText(/Salvato/)).toBeVisible();

    // Aspetto: un colore e la Classifica nascosta.
    await page.getByRole("link", { name: "Aspetto" }).click();
    await page.getByText("Usa un colore diverso").click();
    await page.getByRole("button", { name: "Usa #0f766e" }).click();
    await page.getByText("Classifica (scheda e collegamenti)").click();
    await page.getByRole("button", { name: "Salva aspetto" }).click();
    await expect(page.getByText(/Salvato/)).toBeVisible();

    await page.goto("/");
    const banner = page.locator("[data-site-banner]");
    await expect(banner).toContainText("Sabato palestra chiusa");
    await expect(banner.getByRole("link", { name: "Vedi la diretta" })).toHaveAttribute("href", "/diretta");
    await expect(page.getByText("Stagione 2026/27").first()).toBeVisible();
    await expect(page.locator('[data-site-tabs="header"]').getByRole("link", { name: "Classifica" })).toHaveCount(0);
    const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-sea-600").trim());
    expect(primary).toBe("#0f766e");
    // Il sito 2.0 (quello pubblicato): stesso avviso, stesso colore, niente Classifica.
    await page.goto("/nuovo");
    await expect(page.locator("[data-site-banner]")).toContainText("Sabato palestra chiusa");
    await expect(page.getByRole("navigation", { name: "Principale" }).getByRole("link", { name: "Classifica" })).toHaveCount(0);
    const tint = await page.evaluate(() => getComputedStyle(document.querySelector(".lg")!).getPropertyValue("--lg-tint").trim());
    expect(tint).toBe("#0f766e");
    await page.goto("/nuovo/classifica?vista=bilancio");
    await expect(page).toHaveURL(/vista=bilancio/);
    // Il vecchio indirizzo della scheda nascosta porta al calendario.
    await page.goto("/?vista=classifica");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Allenamenti");

    // Si rimette tutto com'era.
    await page.goto("/admin/editor?scheda=aspetto");
    await page.getByText("Usa un colore diverso").click();
    await page.getByText("Classifica (scheda e collegamenti)").click();
    await page.getByRole("button", { name: "Salva aspetto" }).click();
    await expect(page.getByText(/Salvato/)).toBeVisible();
    await page.goto("/admin/editor?scheda=testi");
    await page.getByText("Avviso acceso").click();
    await page.getByLabel("Testo dell'avviso").fill("");
    await page.getByLabel("Testo del collegamento (facoltativo)").fill("");
    await page.getByLabel("Indirizzo del collegamento").fill("");
    await page.getByLabel("Sopratitolo della home").fill("");
    await page.getByRole("button", { name: "Salva testi e avviso" }).click();
    await expect(page.getByText(/Salvato/)).toBeVisible();

    await page.goto("/");
    await expect(page.locator("[data-site-banner]")).toHaveCount(0);
    await expect(page.locator('[data-site-tabs="header"]').getByRole("link", { name: "Classifica" })).toBeVisible();
    await expect(page.getByText("Settore giovanile femminile").first()).toBeVisible();
  });

  test("Dati e Storico dicono che serve il database vero (sito di prova)", async ({ page }) => {
    await loginAsDev(page);
    await page.goto("/admin/editor?scheda=dati");
    await expect(page.getByText(/serve il database vero/)).toBeVisible();
  });
});
