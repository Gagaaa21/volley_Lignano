import { expect, test } from "@playwright/test";
import { loginAsDev, switchTeam, uniqueName } from "./helpers";

function dayAfter(n: number): { iso: string; weekday: number } {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { iso, weekday: d.getDay() };
}

test("le convocate cambiano solo per un allenamento della serie e poi tornano come sempre", async ({ page }) => {
  test.setTimeout(150_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");

  const serie = uniqueName("Serie ") + " Test";
  const solo = uniqueName("Solo ") + " Test";
  for (const name of [serie, solo]) {
    await page.goto("/admin/presenze/atlete/nuova");
    await page.getByLabel("Nome e cognome").fill(name);
    await page.getByRole("button", { name: /salva atleta/i }).click();
    await page.waitForURL(/\/admin\/presenze\/atlete$/, { timeout: 20_000 });
  }

  // Serie settimanale, da domani, con una sola convocata.
  const day1 = dayAfter(1);
  const day2 = dayAfter(8);
  await page.goto("/admin/allenamenti/nuovo");
  await page.getByLabel("Titolo").fill("Convocate singolo giorno E2E");
  await page.getByLabel("Luogo").fill("Palestra E2E");
  await page.locator(`input[name="weekdays"][value="${day1.weekday}"]`).check({ force: true });
  await page.locator("[data-convoked-picker] label", { hasText: serie }).locator("input").check({ force: true });
  await page.getByRole("button", { name: /salva allenamento/i }).click();
  await page.waitForURL(/\/admin\/allenamenti\/elenco$/, { timeout: 20_000 });
  const href = await page
    .locator('a[href^="/admin/allenamenti/"]', { hasText: "Convocate singolo giorno E2E" })
    .first()
    .getAttribute("href");
  const ruleId = href!.split("/").pop()!;

  // Solo il primo giorno: convocata un'altra atleta.
  await page.goto(`/admin/allenamenti/scheda/${ruleId}/${day1.iso}`);
  await page.waitForLoadState("networkidle");
  const form = page.locator("[data-occurrence-convoked]");
  await expect(form.locator("label", { hasText: serie }).locator("input")).toBeChecked();
  await form.locator("label", { hasText: serie }).locator("input").uncheck({ force: true });
  await form.locator("label", { hasText: solo }).locator("input").check({ force: true });
  await form.getByRole("button", { name: "Salva solo per questo giorno" }).click();
  await expect(form.getByRole("status")).toContainText("convocate 1 atlete");
  await expect(page.locator("[data-occurrence-convoked-changed]")).toBeVisible();

  // Presenze di quel giorno: solo la nuova; la settimana dopo resta la serie.
  await page.goto(`/admin/presenze/registra/${ruleId}/${day1.iso}`);
  await expect(page.locator("[data-att-page]")).toContainText(solo);
  await expect(page.locator("[data-att-page]")).not.toContainText(serie);
  await page.goto(`/admin/presenze/registra/${ruleId}/${day2.iso}`);
  await expect(page.locator("[data-att-page]")).toContainText(serie);
  await expect(page.locator("[data-att-page]")).not.toContainText(solo);

  // Si torna alle convocate di sempre.
  await page.goto(`/admin/allenamenti/scheda/${ruleId}/${day1.iso}`);
  await page.waitForLoadState("networkidle");
  await page.locator("[data-occurrence-convoked]").getByRole("button", { name: "Torna alle convocate di sempre" }).click();
  await expect(page.locator("[data-occurrence-convoked]").getByRole("status")).toContainText("convocate di sempre");
  await page.goto(`/admin/presenze/registra/${ruleId}/${day1.iso}`);
  await expect(page.locator("[data-att-page]")).toContainText(serie);
  await expect(page.locator("[data-att-page]")).not.toContainText(solo);
});
