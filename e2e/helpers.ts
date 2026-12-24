import { expect, type Page } from "@playwright/test";

export const DEV_USERNAME = "Gaga";

/** Data "YYYY-MM-DD" fra `offsetDays` giorni, in ora italiana come il sito.
 * Mai toISOString(): è sempre UTC, e tra mezzanotte e le 2 darebbe il giorno prima. */
export function localDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
/** Password fissa impostata da global-setup al primo avvio della suite
 * (l'account seed "Gaga" nasce con mustChangePassword true e password
 * "Gaga211" solo sul primo avvio del server demo in-memory) — tutti gli
 * spec la assumono già così, non ripetono il cambio password forzato. */
export const DEV_PASSWORD = "Gaga2112e2eTest";

/** Data e ora "YYYY-MM-DDTHH:mm" fra `offsetMinutes` minuti, in ora italiana come il sito. */
export function localDateTime(offsetMinutes = 0): string {
  const d = new Date(Date.now() + offsetMinutes * 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function login(page: Page, username: string, password: string) {
  // I messaggi fissi in basso («Installa l'app», «Attiva le notifiche») compaiono dopo qualche secondo e coprono i pulsanti
  // sotto cui si clicca, anche con il click forzato (su un server appena avviato la prima pagina impiega più di 2 secondi):
  // qui risultano già mostrati, come in global-setup.
  await page.addInitScript(() => {
    try {
      localStorage.setItem("vl-pwa-install-prompted", "1");
      localStorage.setItem("vl-pwa-notify-last-prompted-at", String(Date.now()));
    } catch {
      // localStorage non disponibile: si prosegue senza.
    }
  });
  await page.goto("/login");
  await page.getByLabel("Nome utente").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: /accedi/i }).click();
}

/** Chiude il tour guidato se è partito da solo (primo accesso di un
 * account): non blocca il test se non compare. L'avvio è deciso da un
 * effect React dopo l'hydration, quindi può comparire con un ritardo
 * percepibile in questo ambiente — un timeout troppo corto qui fa proseguire
 * il test mentre il tour sta per aprirsi, e il suo primo passo ("welcome",
 * path "/admin") fa un router.push("/admin") che spazza via qualunque altra
 * pagina si stia interagendo nel frattempo. Dopo il click, "Salta il tour"
 * invoca un server action per registrare che il tour è stato visto (fire-
 * and-forget lato client): aspettare che la rete torni idle evita di
 * navigare altrove prima che quella scrittura sia arrivata al server, che
 * farebbe ripartire il tour alla pagina successiva. */
export async function dismissTourIfShown(page: Page) {
  // locator.isVisible({ timeout }) NON aspetta: il parametro timeout è
  // deprecato e ignorato, controlla lo stato all'istante e basta (vedi
  // JSDoc del tipo in playwright-core). Serve waitFor(), che invece
  // effettivamente esegue polling fino al timeout indicato.
  const skipBtn = page.getByRole("button", { name: "Salta il tour" });
  const appeared = await skipBtn
    .waitFor({ state: "visible", timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  if (appeared) {
    // «Salta il tour» manda al server un'azione che segna il tour come visto: su un server di sviluppo appena avviato
    // l'azione si compila al primo uso e può metterci qualche secondo. Se si cambia pagina prima della risposta il tour
    // riparte (e il suo primo passo riporta su /admin, spazzando via la pagina su cui si stava scrivendo): si aspetta la risposta.
    // Vale per il giro dell'area riservata; quello del sito pubblico si ricorda solo nel browser e non manda niente al server.
    const inAdmin = new URL(page.url()).pathname.startsWith("/admin");
    const marked = inAdmin ? page.waitForResponse((response) => response.request().method() === "POST", { timeout: 15_000 }).catch(() => null) : null;
    await skipBtn.click();
    await marked;
    await page.waitForLoadState("networkidle").catch(() => {});
  }
}

export async function loginAsDev(page: Page) {
  await login(page, DEV_USERNAME, DEV_PASSWORD);
  await page.waitForURL(/\/admin(\?|$)/, { timeout: 30_000 });
  await dismissTourIfShown(page);
}

/** src/proxy.ts reindirizza sempre /login a /admin quando esiste già una
 * sessione valida (vedi isLoginRoute && session): per accedere con un
 * account diverso da quello corrente serve prima disconnettersi, altrimenti
 * page.goto("/login") atterra silenziosamente su /admin invece di mostrare
 * il form. */
export async function logout(page: Page) {
  // "Esci" vive nel menu account dell'header: va aperto prima. Subito dopo un redirect il pulsante c'è ma la pagina non è ancora
  // pronta e il tocco va perso: si riprova finché il menu si apre.
  const exit = page.getByRole("menuitem", { name: "Esci" });
  await expect(async () => {
    if (!(await exit.isVisible())) await page.getByRole("button", { name: "Menu account" }).click();
    await expect(exit).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20_000 });
  await exit.click();
  await page.waitForURL(/\/login/, { timeout: 20_000 });
}

export async function switchTeam(page: Page, team: "u14u15" | "minivolley") {
  // page.goto è una navigazione piena (non client-side): rimonta l'intero
  // layout, tour guidato incluso, che può ripartire brevemente prima che
  // l'effect legga la sessione aggiornata — richiude l'eventuale overlay
  // prima di cercare lo switcher, altrimenti ne blocca il click.
  await page.goto("/admin");
  await dismissTourIfShown(page);
  const teamSwitcher = page.locator('[data-tour="team-switcher"]');
  const btn = teamSwitcher.getByRole("button", { name: team === "minivolley" ? /minivolley/i : /u14|u15/i }).first();
  if ((await btn.count()) > 0 && !(await btn.isDisabled())) {
    await btn.click();
    await page.waitForTimeout(400);
  }
}

/** Nome/utente univoco per test indipendenti (la suite gira in sequenza
 * sullo stesso server demo, mai resettato tra un file e l'altro). */
export function uniqueName(prefix: string) {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

/** Elimina una partita di prova: la suite gira in sequenza sullo stesso server
 * demo, e le partite lasciate in giro falserebbero i conteggi dei test dopo. */
export async function deleteMatchById(page: Page, id: string) {
  page.once("dialog", (dialog) => dialog.accept());
  // L'eliminazione sta in fondo alla pagina «Modifica» della partita.
  await page.goto(`/admin/partite/${id}/modifica`);
  await page.getByRole("button", { name: "Elimina", exact: true }).click();
  await page.waitForURL(/\/admin\/partite$/, { timeout: 20_000 });
}

/** Elimina gli allenamenti di prova riconoscibili da un testo (titolo o luogo) nell'elenco: lasciati lì, sarebbero il «prossimo
 * impegno» del sito pubblico nelle prove che girano dopo. */
export async function deleteTrainingsWith(page: Page, text: string) {
  for (let i = 0; i < 5; i++) {
    await page.goto("/admin/allenamenti/elenco");
    const link = page.locator('a[href^="/admin/allenamenti/"]', { hasText: text }).first();
    if ((await link.count()) === 0) return;
    await page.goto((await link.getAttribute("href"))!);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Elimina", exact: true }).click();
    await page.waitForURL(/\/admin\/allenamenti(\/elenco)?$/, { timeout: 20_000 });
  }
}

/** Il calendario del sito pubblico con il menu «Altre azioni» aperto: lì stanno il file .ics e il PDF delle partite. */
export async function openCalendarFiles(page: Page, category?: "U14" | "U15") {
  await page.goto(`/nuovo/calendario${category ? `?cat=${category}` : ""}`);
  await page.locator(".lg-pop > summary").click();
}
