import { expect, test } from "@playwright/test";
import { localDate, loginAsDev, switchTeam } from "./helpers";

/**
 * Le scelte rapide dei moduli (giorno, ora, durata) scrivono nei campi veri, che restano scrivibili a mano:
 * un tocco cambia solo la parte giusta (il giorno tiene l'ora, l'ora tiene il giorno) e la fine dell'allenamento segue l'inizio.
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

test("partita: «Domani» e un'ora si scrivono in Data e ora, che si può ancora cambiare a mano", async ({ page }) => {
  test.setTimeout(120_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");
  await page.goto("/admin/partite/nuovo");
  const field = page.getByLabel("Data e ora");

  await page.locator('[data-quick="matchDate"] [data-quick-value]', { hasText: "Domani" }).click();
  await expect(field).toHaveValue(`${localDate(1)}T18:00`);
  await page.locator('[data-quick="matchTime"] [data-quick-value="15:00"]').click();
  await expect(field).toHaveValue(`${localDate(1)}T15:00`);
  // Il giorno cambia, l'ora resta.
  await page.locator('[data-quick="matchDate"] [data-quick-value]', { hasText: "Oggi" }).click();
  await expect(field).toHaveValue(`${localDate(0)}T15:00`);
  // E a mano si scrive come prima.
  await field.fill(`${localDate(3)}T19:15`);
  await expect(field).toHaveValue(`${localDate(3)}T19:15`);
  // I ritrovi proposti seguono l'ora scelta con un tocco.
  await page.locator('[data-quick="matchTime"] [data-quick-value="20:30"]').click();
  await expect(page.locator('[data-meeting-suggestion="19:30"]')).toBeVisible();
});

test("allenamento: l'inizio sposta la fine, la durata la ricalcola, e si può scrivere a mano", async ({ page }) => {
  test.setTimeout(120_000);
  await loginAsDev(page);
  await switchTeam(page, "u14u15");
  await page.goto("/admin/allenamenti/nuovo");
  const start = page.getByLabel("Ora inizio");
  const end = page.getByLabel("Ora fine");
  await expect(start).toHaveValue("18:30");
  await expect(end).toHaveValue("20:30");

  await page.locator('[data-quick="startTime"] [data-quick-value="17:30"]').click();
  await expect(start).toHaveValue("17:30");
  await expect(end).toHaveValue("19:30");
  await page.locator('[data-quick="duration"] [data-quick-value="90"]').click();
  await expect(end).toHaveValue("19:00");
  await page.locator('[data-quick="startTime"] [data-quick-value="19:00"]').click();
  await expect(end).toHaveValue("20:30");
  await expect(page.locator('[data-quick="duration"] [data-quick-value="90"]')).toHaveAttribute("aria-pressed", "true");

  await end.fill("21:00");
  await expect(page.locator('[data-quick="duration"] [data-quick-value="120"]')).toHaveAttribute("aria-pressed", "true");

  // Singolo giorno: il giorno si sceglie con un tocco.
  await page.getByRole("radio", { name: "Singolo giorno" }).check({ force: true });
  await page.locator('[data-quick="startDate"] [data-quick-value]', { hasText: "Domani" }).click();
  await expect(page.getByLabel("Data", { exact: true })).toHaveValue(localDate(1));
});
