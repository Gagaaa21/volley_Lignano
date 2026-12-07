import { test, expect, type Page } from "@playwright/test";
import { dismissTourIfShown, login, loginAsDev, logout, uniqueName } from "../e2e/helpers";

/** Con i permessi individuali ACCESI (modalità forzata «on», archivio demo): chi non ha righe non entra; la Gestione accessi le dà, con riepilogo e cronologia. */
async function createAdmin(page: Page, fullName: string, username: string, password: string) {
  await page.goto("/admin/staff");
  await page.getByLabel("Nome e cognome").fill(fullName);
  await page.getByLabel("Nome utente").fill(username);
  await page.getByLabel("Password temporanea").fill(password);
  await page.getByRole("button", { name: /crea account admin/i }).click();
  await expect(page.getByText("Account creato")).toBeVisible();
}

test("un Admin nuovo non ha permessi; il Developer glieli dà da Gestione accessi; poi vede solo ciò che gli è stato dato", async ({ page }) => {
  const username = uniqueName("v2");
  const password = "Prova12345";
  await loginAsDev(page);
  await createAdmin(page, "Persona Prova V2", username, password);

  // Gestione accessi: modificabile (modalità accesa), la persona compare ed è «senza permessi».
  await page.goto("/admin/accessi");
  const person = page.locator(`[data-access-person="${username}"]`);
  await expect(person).toBeVisible();
  await expect(person).toContainText("senza permessi");
  await person.click();
  await expect(page.locator("[data-access-readonly]")).toHaveCount(0);
  await expect(page.locator("[data-access-empty]")).toBeVisible();

  // Dà «Presenze · vedere» e «Presenze · modificare» (tutta U14·U15): prima il riepilogo, poi il salvataggio.
  const presenze = page.locator('[data-access-row="presenze:u14u15"]');
  await presenze.getByLabel("Vedere").check();
  await presenze.getByLabel("Modificare").check();
  await page.getByRole("button", { name: /vedi cosa cambia/i }).click();
  const diff = page.locator("[data-access-diff]");
  await expect(diff).toContainText("Presenze — Vedere — tutta U14·U15");
  await expect(diff).toContainText("aggiunto");
  await page.getByRole("button", { name: /^salva$/i }).click();
  await expect(diff).toContainText("Salvato");
  // Rieseguire il salvataggio senza modifiche non scrive nulla.
  await page.getByRole("button", { name: /^salva$/i }).click();
  await expect(page.getByText("Nulla è cambiato")).toBeVisible();
  // La cronologia lo racconta.
  await page.reload();
  await expect(page.locator("[data-access-log]")).toContainText("Salvati");

  // L'Admin entra: vede Presenze, non Partite, non Staff, non Gestione accessi.
  await logout(page);
  await login(page, username, password);
  await expect(page).toHaveURL(/\/cambia-password/);
  await page.getByLabel("Nuova password", { exact: true }).fill("Prova123456");
  await page.getByLabel("Conferma nuova password").fill("Prova123456");
  await page.getByRole("button", { name: /aggiorna password/i }).click();
  await expect(page).toHaveURL(/\/admin(\?|$)/);
  await dismissTourIfShown(page);

  // Il menu segue i permessi individuali: Presenze c'è, Partite e Staff no (le tessere-conteggio della dashboard restano come oggi).
  await page.goto("/admin");
  await expect(page.locator('header a[href^="/admin/presenze"], nav a[href^="/admin/presenze"]').first()).toBeAttached();
  for (const hidden of ["/admin/partite", "/admin/staff", "/admin/trasferte", "/admin/accessi"]) {
    await expect(page.locator(`header a[href="${hidden}"], nav a[href="${hidden}"]`), `${hidden} non deve comparire nel menu`).toHaveCount(0);
  }

  await page.goto("/admin/presenze/storico");
  await expect(page).toHaveURL(/\/admin\/presenze\/storico/);
  for (const forbidden of ["/admin/partite", "/admin/staff", "/admin/accessi", "/admin/trasferte", "/admin/centro-controllo"]) {
    await page.goto(forbidden);
    await expect(page, `${forbidden} deve rimandare alla dashboard`).toHaveURL(/\/admin\/?$/);
  }
  // Senza «Esportare» il CSV delle presenze non si scarica (rimanda alla dashboard).
  const csv = await page.request.get("/api/presenze/storico/csv", { maxRedirects: 0 });
  expect(csv.status()).toBeGreaterThanOrEqual(300);
  expect(csv.status()).toBeLessThan(400);
});

test("«Copia permessi da…» mostra la differenza e non lascia legami; un Developer non si modifica", async ({ page }) => {
  const a = uniqueName("va");
  const b = uniqueName("vb");
  await loginAsDev(page);
  await createAdmin(page, "Origine V2", a, "Prova12345");
  await createAdmin(page, "Destinazione V2", b, "Prova12345");

  await page.goto("/admin/accessi");
  await page.locator(`[data-access-person="${a}"]`).click();
  await page.locator('[data-access-row="guida:u14u15"]').getByLabel("Vedere").check();
  await page.locator('[data-access-row="guida:minivolley"]').getByLabel("Vedere").check();
  await page.getByRole("button", { name: /^salva$/i }).click();
  await expect(page.locator("[data-access-diff]")).toContainText("Salvato");

  await page.goto("/admin/accessi");
  await page.locator(`[data-access-person="${b}"]`).click();
  await page.getByLabel("Copia permessi da…").selectOption({ label: "Origine V2" });
  await page.getByRole("button", { name: /mostra differenza/i }).click();
  await expect(page.locator("[data-access-copy-diff]")).toContainText("+2 aggiunti, −0 tolti");
  await expect(page.locator('[data-access-row="guida:u14u15"]').getByLabel("Vedere")).toBeChecked();
  await page.getByRole("button", { name: /^salva$/i }).click();
  await expect(page.locator("[data-access-diff]")).toContainText("Salvato");
  await page.reload();
  await expect(page.locator("[data-access-log]")).toContainText("Copiati");

  // Un Developer non compare tra le persone modificabili.
  await page.goto("/admin/accessi");
  await expect(page.locator("[data-access-developer]")).toContainText("non modificabile");
});
