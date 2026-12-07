import { test, expect } from "@playwright/test";
import { loginAsDev, logout, login, uniqueName } from "./helpers";

/** Con la modalità dei permessi individuali SPENTA (predefinita) la Gestione accessi è in sola lettura: nessuna casella si tocca, nulla si salva. */
test("Gestione accessi: solo Developer, in sola lettura finché i permessi individuali sono spenti", async ({ page }) => {
  await loginAsDev(page);
  const username = uniqueName("ro");
  await page.goto("/admin/staff");
  await page.getByLabel("Nome e cognome").fill("Persona Sola Lettura");
  await page.getByLabel("Nome utente").fill(username);
  await page.getByLabel("Password temporanea").fill("Prova12345");
  await page.getByRole("button", { name: /crea account admin/i }).click();
  await expect(page.getByText("Account creato")).toBeVisible();

  await page.goto("/admin/accessi");
  await expect(page.getByRole("heading", { name: "Gestione accessi" })).toBeVisible();
  await page.locator(`[data-access-person="${username}"]`).click();
  await expect(page.locator("[data-access-readonly]")).toBeVisible();
  const boxes = page.locator('[data-access-form] input[name="grant"]');
  expect(await boxes.count()).toBeGreaterThan(10);
  for (const box of await boxes.all()) await expect(box).toBeDisabled();
  await expect(page.getByRole("button", { name: /^salva$/i })).toHaveCount(0);

  // Un Admin non entra nella Gestione accessi, nemmeno con tutte le pagine del vecchio sistema.
  await logout(page);
  await login(page, username, "Prova12345");
  await page.getByLabel("Nuova password", { exact: true }).fill("Prova123456");
  await page.getByLabel("Conferma nuova password").fill("Prova123456");
  await page.getByRole("button", { name: /aggiorna password/i }).click();
  await expect(page).toHaveURL(/\/admin(\?|$)/);
  await page.goto("/admin/accessi");
  await expect(page).toHaveURL(/\/admin\/?$/);
});
