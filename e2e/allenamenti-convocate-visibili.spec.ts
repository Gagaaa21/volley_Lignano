import { expect, test } from "@playwright/test";
import { loginAsDev, switchTeam, uniqueName } from "./helpers";

function dayAfter(n: number): { iso: string; weekday: number } {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { iso, weekday: d.getDay() };
}

test("nella schermata degli allenamenti compaiono le convocate (numero nel calendario, nomi nel giorno)", async ({ page }) => {
  test.setTimeout(120_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");

  const convocata = uniqueName("Conv ") + " Test";
  await page.goto("/admin/presenze/atlete/nuova");
  await page.getByLabel("Nome e cognome").fill(convocata);
  await page.getByRole("button", { name: /salva atleta/i }).click();
  await page.waitForURL(/\/admin\/presenze\/atlete$/, { timeout: 20_000 });

  // Allenamento singolo (non una serie) con una sola convocata.
  const day = dayAfter(1);
  await page.goto("/admin/allenamenti/nuovo");
  await page.getByLabel("Titolo").fill("Convocate visibili E2E");
  await page.getByLabel("Luogo").fill("Palestra E2E");
  await page.locator(`input[name="weekdays"][value="${day.weekday}"]`).check({ force: true });
  await page.locator("[data-convoked-picker] label", { hasText: convocata }).locator("input").check({ force: true });
  await page.getByRole("button", { name: /salva allenamento/i }).click();
  await page.waitForURL(/\/admin\/allenamenti\/elenco$/, { timeout: 20_000 });
  const href = await page
    .locator('a[href^="/admin/allenamenti/"]', { hasText: "Convocate visibili E2E" })
    .first()
    .getAttribute("href");
  const ruleId = href!.split("/").pop()!;

  // Pagina del giorno: l'elenco con il nome.
  await page.goto(`/admin/allenamenti/scheda/${ruleId}/${day.iso}`);
  const list = page.locator("[data-convoked-list]");
  await expect(list).toBeVisible();
  await expect(list).toContainText(convocata);
  await expect(list).toContainText("Solo le atlete elencate");

  // Calendario: su quel giorno compare il numero delle convocate (1).
  const month = day.iso.slice(0, 7);
  await page.goto(`/admin/allenamenti?month=${month}`);
  const badge = page.locator(`a[href="/admin/allenamenti/scheda/${ruleId}/${day.iso}"] [data-convoked-count]`).first();
  await expect(badge).toContainText("1");
});
