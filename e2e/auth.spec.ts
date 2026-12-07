import { test, expect, type Page } from "@playwright/test";
import { DEV_USERNAME, dismissTourIfShown, login, loginAsDev, logout, uniqueName } from "./helpers";

test.describe("Autenticazione", () => {
  test("credenziali errate mostrano un errore e restano su /login", async ({ page }) => {
    await login(page, DEV_USERNAME, "password-sicuramente-sbagliata");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText("Nome utente o password errati.")).toBeVisible();
    // Sotto, cosa controllare: maiuscole e la password vecchia che il telefono propone da solo.
    await expect(page.locator("[data-login-hint]")).toContainText("telefono può proporre da solo quella vecchia");
    // Dopo un tentativo sbagliato si svuota solo la password: il nome utente resta scritto.
    await expect(page.getByLabel("Nome utente", { exact: true })).toHaveValue(DEV_USERNAME);
    await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");
  });

  test("i campi dell'accesso non si correggono da soli sul telefono", async ({ page }) => {
    await page.goto("/login");
    for (const label of ["Nome utente", "Password"]) {
      const field = page.getByLabel(label, { exact: true });
      await expect(field).toHaveAttribute("autocapitalize", "none");
      await expect(field).toHaveAttribute("autocorrect", "off");
      await expect(field).toHaveAttribute("spellcheck", "false");
    }
  });

  test("un nuovo account è forzato a cambiare password al primo accesso", async ({ page }) => {
    await loginAsDev(page);

    const username = uniqueName("e2euser");
    const tempPassword = "TempPass123";

    await page.goto("/admin/staff");
    // Su un server di sviluppo appena avviato la pagina si compila e si ricarica una volta da sola: si scrive a pagina pronta.
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Nome e cognome").fill("Utente Di Prova");
    await page.getByLabel("Nome utente").fill(username);
    await page.getByLabel("Password temporanea").fill(tempPassword);
    await page.getByRole("button", { name: /crea account admin/i }).click();
    await expect(page.getByText("Account creato")).toBeVisible();

    // Con una sessione Gaga ancora attiva, /login reindirizza a /admin
    // (vedi src/proxy.ts): serve disconnettersi prima di accedere come
    // l'account appena creato.
    await logout(page);
    await login(page, username, tempPassword);
    await expect(page).toHaveURL(/\/cambia-password/);

    // La password temporanea è appena stata scritta per entrare: non si chiede di nuovo (il telefono ci metteva da solo
    // quella vecchia e il cambio veniva rifiutato).
    await expect(page.getByText("Sei entrato con una password temporanea")).toBeVisible();
    await expect(page.getByLabel("Password attuale")).toHaveCount(0);
    await page.getByLabel("Nuova password", { exact: true }).fill("NuovaPass123");
    await page.getByLabel("Conferma nuova password").fill("NuovaPass123");
    await page.getByRole("button", { name: /aggiorna password/i }).click();
    await expect(page).toHaveURL(/\/admin(\?|$)/);
    // Primo accesso: parte il tour guidato, che riporterebbe alla dashboard a metà del modulo qui sotto.
    await dismissTourIfShown(page);

    // Il cambio scelto da sé, invece, chiede sempre la password attuale.
    await page.goto("/admin/cambia-password");
    await expect(page.getByLabel("Password attuale")).toBeVisible();
    await page.getByLabel("Password attuale").fill(tempPassword);
    await page.getByLabel("Nuova password", { exact: true }).fill("AltraPass123");
    await page.getByLabel("Conferma nuova password").fill("AltraPass123");
    await page.getByRole("button", { name: /aggiorna password/i }).click();
    await expect(page.getByText("La password attuale non è corretta.")).toBeVisible();
  });

  test("password rimessa dal Developer: si entra anche con maiuscole nel nome e uno spazio in più", async ({ page }) => {
    await loginAsDev(page);

    const username = uniqueName("e2ereset");
    const fullName = `Allenatore ${username}`;
    await page.goto("/admin/staff");
    await page.getByLabel("Nome e cognome").fill(fullName);
    await page.getByLabel("Nome utente").fill(username);
    await page.getByLabel("Password temporanea").fill("PrimaPass123");
    await page.getByRole("button", { name: /crea account admin/i }).click();
    await expect(page.getByText("Account creato")).toBeVisible();
    await expect(page.locator("[data-staff-credentials-copy]")).toBeVisible();

    // Il Developer rimette la password: uno spazio prima e dopo (come la tastiera del telefono) non finisce nella password.
    await page.goto("/admin/staff");
    await page.getByRole("link", { name: `Modifica ${fullName}` }).click();
    await expect(page).toHaveURL(/\/admin\/staff\/[^/]+$/);
    const newPassword = page.getByLabel(/Nuova password temporanea/);
    await expect(newPassword).toHaveAttribute("autocapitalize", "none");
    await newPassword.fill("  Rimessa2026 ");
    await page.getByRole("button", { name: /salva modifiche/i }).click();
    await expect(page.locator("[data-staff-credentials]")).toContainText("Nuova password: Rimessa2026");
    await expect(page.locator("[data-staff-credentials-copy]")).toBeVisible();

    await logout(page);
    // Prima lettera maiuscola (la mette il telefono) e uno spazio in fondo alla password: si entra lo stesso.
    await login(page, username.charAt(0).toUpperCase() + username.slice(1), "Rimessa2026 ");
    await expect(page).toHaveURL(/\/cambia-password/);
    await expect(page.getByLabel("Password attuale")).toHaveCount(0);
    await page.getByLabel("Nuova password", { exact: true }).fill("SceltaDaMe123");
    await page.getByLabel("Conferma nuova password").fill("SceltaDaMe123");
    await page.getByRole("button", { name: /aggiorna password/i }).click();
    await expect(page).toHaveURL(/\/admin(\?|$)/);
    await dismissTourIfShown(page);

    // La vecchia temporanea non vale più, la nuova sì.
    await logout(page);
    await login(page, username, "Rimessa2026");
    await expect(page.getByText("Nome utente o password errati.")).toBeVisible();
    await login(page, username, "SceltaDaMe123");
    await expect(page).toHaveURL(/\/admin(\?|$)/);
  });
  /** Il Developer crea un account Admin e ne restituisce il nome utente. */
  async function createAdmin(page: Page, fullName: string, password: string) {
    const username = uniqueName("e2etent");
    await page.goto("/admin/staff");
    await page.getByLabel("Nome e cognome").fill(fullName);
    await page.getByLabel("Nome utente").fill(username);
    await page.getByLabel("Password temporanea").fill(password);
    await page.getByRole("button", { name: /crea account admin/i }).click();
    await expect(page.getByText("Account creato")).toBeVisible();
    return username;
  }

  test("troppe password sbagliate bloccano l'account per un po', anche con quella giusta", async ({ page }) => {
    await loginAsDev(page);
    const username = await createAdmin(page, `Tentativi ${uniqueName("x")}`, "GiustaPass123");
    await logout(page);

    for (let i = 0; i < 7; i++) {
      await login(page, username, `Sbagliata${i}xx`);
      await expect(page.getByText("Nome utente o password errati.")).toBeVisible();
    }
    // L'ottavo errore fa scattare il blocco, e per un po' nemmeno la password giusta entra.
    await login(page, username, "Sbagliata7xx");
    await expect(page.getByText(/Troppi tentativi sbagliati/)).toBeVisible();
    await login(page, username, "GiustaPass123");
    await expect(page.getByText(/Troppi tentativi sbagliati/)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("password rimessa dal Developer: chi era collegato con quell'account viene fatto uscire", async ({ page, browser }) => {
    await loginAsDev(page);
    const fullName = `Uscita ${uniqueName("x")}`;
    const username = await createAdmin(page, fullName, "PrimaPass123");

    // L'allenatore entra dal suo telefono (un altro browser) e sceglie la sua password.
    const coachContext = await browser.newContext();
    const coach = await coachContext.newPage();
    await login(coach, username, "PrimaPass123");
    await expect(coach).toHaveURL(/\/cambia-password/);
    await coach.getByLabel("Nuova password", { exact: true }).fill("SuaPass12345");
    await coach.getByLabel("Conferma nuova password").fill("SuaPass12345");
    await coach.getByRole("button", { name: /aggiorna password/i }).click();
    await expect(coach).toHaveURL(/\/admin(\?|$)/);

    // Il Developer gli rimette la password: la sessione del telefono non vale più.
    await page.goto("/admin/staff");
    await page.getByRole("link", { name: `Modifica ${fullName}` }).click();
    await page.getByLabel(/Nuova password temporanea/).fill("RimessaPass99");
    await page.getByRole("button", { name: /salva modifiche/i }).click();
    await expect(page.locator("[data-staff-credentials]")).toBeVisible();

    await coach.goto("/admin");
    await expect(coach).toHaveURL(/\/login\?sessione=scaduta/);
    await expect(coach.locator("[data-login-expired]")).toBeVisible();
    // Con la password nuova si rientra (e la si cambia subito).
    await login(coach, username, "RimessaPass99");
    await expect(coach).toHaveURL(/\/cambia-password/);
    await coachContext.close();
  });
});
