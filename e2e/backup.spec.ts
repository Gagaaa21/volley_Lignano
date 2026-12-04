import { expect, test } from "@playwright/test";
import { loginAsDev } from "./helpers";

/**
 * Il backup completo (pagina Manutenzione, solo Developer). Qui il sito gira in modalità demo (senza Supabase): si prova il
 * modulo, i permessi e i messaggi; la lettura vera delle tabelle e il file cifrato sono provati in unit/backup.spec.ts.
 */

test.use({ serviceWorkers: "block" });

test("senza accesso il backup si rifiuta", async ({ request }) => {
  const response = await request.post("/api/admin/backup", { form: { passphrase: "una password lunga" } });
  expect(response.status()).toBe(403);
  expect((await response.json()).error).toMatch(/Solo il Developer/);
  // Con GET la strada non esiste: il file non si prende da un indirizzo.
  expect((await request.get("/api/admin/backup")).status()).toBe(405);
});

test("Manutenzione: il modulo vuole la password due volte, e il server ne chiede almeno 10 caratteri", async ({ page }) => {
  test.setTimeout(120_000);
  await loginAsDev(page);
  await page.goto("/admin/manutenzione");
  await page.waitForLoadState("networkidle");
  const card = page.locator("[data-backup-card]");
  await expect(card).toContainText("Backup completo");
  await expect(card).toContainText("HANDOVER");
  // In demo non c'è niente da salvare: il pulsante è spento e lo dice.
  await expect(card.locator("[data-backup-download]")).toBeDisabled();
  await expect(card).toContainText("modalità demo");

  await card.locator("[data-backup-passphrase]").fill("corta");
  await expect(card).toContainText("Almeno 10 caratteri");
  await card.locator("[data-backup-passphrase]").fill("una password lunga");
  await card.locator("[data-backup-passphrase-again]").fill("un'altra password");
  await expect(card).toContainText("non sono uguali");

  // Il server rifiuta una password corta, e in demo dice che non c'è niente da salvare.
  const short = await page.request.post("/api/admin/backup", { form: { passphrase: "corta" } });
  expect(short.status()).toBe(400);
  expect((await short.json()).error).toMatch(/almeno 10 caratteri/);
  const demo = await page.request.post("/api/admin/backup", { form: { passphrase: "una password lunga" } });
  expect(demo.status()).toBe(409);
  expect((await demo.json()).error).toMatch(/sito vero/);
});
