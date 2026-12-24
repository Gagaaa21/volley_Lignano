import { test, expect } from "@playwright/test";
import { deleteTrainingsWith, loginAsDev, switchTeam, uniqueName, localDate } from "./helpers";
import { addU1213Athlete, chooseU1213, deleteU1213Athletes, lettersName } from "./u1213";

test.describe("Convocate: solo agli allenamenti U12/13", () => {
  test("U12/13: nelle presenze compaiono solo le convocate (nessuna convocata = nessuna atleta)", async ({ page }) => {
    test.setTimeout(180_000);
    await loginAsDev(page);
    await switchTeam(page, "u14u15");

    const convocata = lettersName("Convocata Dodici");
    const esclusa = lettersName("Esclusa Dodici");
    await addU1213Athlete(page, convocata);
    await addU1213Athlete(page, esclusa);
    try {
      // Allenamento U12/13 di oggi con una sola convocata.
      await page.goto("/admin/allenamenti/nuovo");
      await chooseU1213(page);
      await page.getByRole("radio", { name: "Singolo giorno" }).check({ force: true });
      await page.getByLabel("Luogo").fill("Palestra convocate E2E");
      await page.locator('input[name="startDate"]').fill(localDate());
      await page.locator("[data-convoked-picker] label", { hasText: convocata }).locator("input").check({ force: true });
      await page.getByRole("button", { name: /salva allenamento/i }).click();
      await page.waitForURL(/\/admin\/allenamenti\/elenco$/, { timeout: 20_000 });

      await page.goto("/admin/presenze");
      await page.locator('a[href*="/admin/presenze/registra/"]').last().click();
      await page.waitForURL(/\/admin\/presenze\/registra\//, { timeout: 20_000 });
      const body = page.locator("[data-att-page]");
      await expect(body).toContainText(convocata);
      await expect(body).not.toContainText(esclusa);
      await expect(page.getByText("1 presenti su 1")).toBeVisible();

      // Tolta la spunta: nessuna convocata, nessuna atleta da segnare.
      const ruleId = await page.evaluate(() => location.pathname.split("/")[4]);
      await page.goto(`/admin/allenamenti/${ruleId}`);
      await page.locator("[data-convoked-picker] label", { hasText: convocata }).locator("input").uncheck({ force: true });
      await page.getByRole("button", { name: /salva allenamento/i }).click();
      await page.waitForURL(/\/admin\/allenamenti\/elenco$/, { timeout: 20_000 });
      await page.goto(`/admin/presenze/registra/${ruleId}/${localDate()}`);
      await expect(page.locator("[data-att-page]")).not.toContainText(esclusa);
      await expect(page.locator("[data-att-page]")).not.toContainText(convocata);
      await expect(page.locator("[data-att-page]")).toContainText("Nessuna atleta convocata");
    } finally {
      await deleteTrainingsWith(page, "Palestra convocate E2E");
      await deleteU1213Athletes(page, [convocata, esclusa]);
    }
  });

  test("U14/15: niente convocazioni, nelle presenze ci sono tutte le atlete attive (non le U12/13)", async ({ page }) => {
    test.setTimeout(180_000);
    await loginAsDev(page);
    await switchTeam(page, "u14u15");

    const grande = uniqueName("Grande ") + " Test";
    const piccola = lettersName("Piccola Dodici");
    await page.goto("/admin/presenze/atlete/nuova");
    await page.getByLabel("Nome e cognome").fill(grande);
    await page.getByRole("button", { name: /salva atleta/i }).click();
    await page.waitForURL(/\/admin\/presenze\/atlete$/, { timeout: 20_000 });
    await addU1213Athlete(page, piccola);
    try {
      await page.goto("/admin/allenamenti/nuovo");
      // La categoria è U14/15 di default: non c'è nessun elenco di convocate.
      await expect(page.getByRole("radio", { name: "U14/15" })).toBeChecked();
      await expect(page.locator("[data-convoked-picker]")).toHaveCount(0);
      await page.getByRole("radio", { name: "Singolo giorno" }).check({ force: true });
      await page.getByLabel("Luogo").fill("Palestra U14 E2E");
      await page.locator('input[name="startDate"]').fill(localDate());
      await page.getByRole("button", { name: /salva allenamento/i }).click();
      await page.waitForURL(/\/admin\/allenamenti\/elenco$/, { timeout: 20_000 });

      await page.goto("/admin/presenze");
      await page.locator('a[href*="/admin/presenze/registra/"]').last().click();
      await page.waitForURL(/\/admin\/presenze\/registra\//, { timeout: 20_000 });
      const body = page.locator("[data-att-page]");
      await expect(body).toContainText(grande);
      await expect(body).not.toContainText(piccola);
    } finally {
      await deleteTrainingsWith(page, "Palestra U14 E2E");
      await deleteU1213Athletes(page, [piccola]);
      await page.goto("/admin/presenze/atlete");
      const edit = page.getByRole("link", { name: `Modifica ${grande}`, exact: true });
      if ((await edit.count()) > 0) {
        await edit.click();
        page.once("dialog", (dialog) => dialog.accept());
        await page.getByRole("button", { name: "Elimina", exact: true }).click();
      }
    }
  });
});
