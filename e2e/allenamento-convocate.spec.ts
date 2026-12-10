import { test, expect } from "@playwright/test";
import { loginAsDev, switchTeam, uniqueName, localDate } from "./helpers";

test.describe("Allenamento con poche convocate", () => {
  test("nelle presenze compaiono solo le convocate; senza elenco, tutte", async ({ page }) => {
    await loginAsDev(page);
    await switchTeam(page, "u14u15");

    const convocata = uniqueName("Convocata ") + " Test";
    const esclusa = uniqueName("Esclusa ") + " Test";
    for (const name of [convocata, esclusa]) {
      await page.goto("/admin/presenze/atlete/nuova");
      await page.getByLabel("Nome e cognome").fill(name);
      await page.getByRole("button", { name: /salva atleta/i }).click();
      await page.waitForURL(/\/admin\/presenze\/atlete$/, { timeout: 20_000 });
    }

    // Allenamento di oggi con una sola convocata.
    await page.goto("/admin/allenamenti/nuovo");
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

    // Tolta la spunta, tornano tutte.
    const ruleHref = await page.evaluate(() => location.pathname.split("/")[4]);
    await page.goto(`/admin/allenamenti/${ruleHref}`);
    await page.locator("[data-convoked-picker] label", { hasText: convocata }).locator("input").uncheck({ force: true });
    await page.getByRole("button", { name: /salva allenamento/i }).click();
    await page.waitForURL(/\/admin\/allenamenti\/elenco$/, { timeout: 20_000 });
    await page.goto(`/admin/presenze/registra/${ruleHref}/${localDate()}`);
    await expect(page.locator("[data-att-page]")).toContainText(esclusa);
  });
});
