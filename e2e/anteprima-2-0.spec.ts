import { expect, test, type Page } from "@playwright/test";

/**
 * Controlli automatici dell'ANTEPRIMA grafica Volley Lignano 2.0 (/nuovo): nessun dato vero, nessuna scrittura.
 * Verificano ciò che il proprietario ha chiesto: tocchi ≥ 44 px, testi ≥ 12 px, nessuno sbordo né contenuto tagliato (320/375/390/430 px),
 * area sicura iPhone, navigazione e dashboard che seguono i permessi del ruolo, accesso diretto negato.
 * I dati non servono: le schermate si controllano anche vuote.
 */
const WIDTHS = [320, 375, 390, 430];
const PATHS = [
  "/nuovo", "/nuovo/calendario", "/nuovo/squadra/U14", "/nuovo/squadra/U15", "/nuovo/classifica", "/nuovo/classifica?vista=bilancio", "/nuovo/diretta", "/nuovo/minivolley", "/nuovo/minivolley/presenze", "/nuovo/minivolley/calendario",
  "/nuovo/famiglia", "/nuovo/login", "/nuovo/stati", "/nuovo/admin", "/nuovo/admin?ruolo=segreteria", "/nuovo/admin?ruolo=respmini",
  "/nuovo/admin/partite", "/nuovo/admin/presenze", "/nuovo/admin/atlete/1?ruolo=segreteria", "/nuovo/admin/allenamenti",
  "/nuovo/admin/altro", "/nuovo/admin/persone?ruolo=developer", "/nuovo/admin/persone?ruolo=developer&vista=matrice",
  "/nuovo/admin/persone/p/4?ruolo=developer", "/nuovo/admin/persone/ruolo/allenatore?ruolo=developer",
];

async function audit(page: Page) {
  return page.evaluate(() => {
    const small: string[] = [];
    const tiny: string[] = [];
    for (const e of document.querySelectorAll("a,button,input,summary")) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const b = e.getBoundingClientRect();
      if (!b.width) continue;
      // Eccezione dichiarata: a 320 px le celle del mese sono 42 px di larghezza (alte 48), perché sette colonne non ne contengono di più.
      if (e.classList.contains("lg-day")) continue;
      if (Math.min(b.width, b.height) < 43.5 && !e.closest(".lg-row")) small.push(`${e.tagName}.${e.className} ${Math.round(b.width)}x${Math.round(b.height)}`);
    }
    for (const e of document.querySelectorAll(".lg *")) {
      const fs = parseFloat(getComputedStyle(e).fontSize);
      if (fs < 11.5 && [...e.childNodes].some((n) => n.nodeType === 3 && (n.textContent ?? "").trim())) tiny.push(`${e.tagName}.${e.className} ${fs}`);
    }
    // Contenuto tagliato dentro un riquadro con angoli arrotondati (overflow nascosto): non farebbe sbordare la pagina ma sparirebbe.
    const clipped: string[] = [];
    for (const e of document.querySelectorAll(".lg-list, .lg-card, .lg-widget")) {
      if ((e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth + 1) clipped.push(`${e.className} ${(e as HTMLElement).scrollWidth}>${(e as HTMLElement).clientWidth}`);
    }
    return { small, tiny, clipped, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
}

for (const width of WIDTHS) {
  test(`${width} px: nessuno sbordo, tocchi ≥ 44 px, testi ≥ 12 px su tutte le schermate`, async ({ browser }) => {
    test.setTimeout(240_000);
    const context = await browser.newContext({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const problems: string[] = [];
    for (const path of PATHS) {
      await page.goto(path, { waitUntil: "networkidle" });
      const r = await audit(page);
      if (r.overflow !== 0 || r.small.length || r.tiny.length || r.clipped.length) problems.push(`${path}: sbordo ${r.overflow}, tocchi ${r.small.slice(0, 2)}, testi ${r.tiny.slice(0, 2)}, tagliato ${r.clipped.slice(0, 2)}`);
    }
    await context.close();
    expect(problems).toEqual([]);
  });
}

test("area sicura iPhone: viewport-fit=cover e barra in basso che rispetta il margine", async ({ page }) => {
  await page.goto("/nuovo");
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute("content", /viewport-fit=cover/);
  const bottom = await page.evaluate(() => getComputedStyle(document.querySelector(".lg-tabbar")!).bottom);
  expect(parseFloat(bottom)).toBeGreaterThanOrEqual(12);
});

test("il vetro si applica (blur) e c'è un'alternativa senza sfocatura", async ({ page }) => {
  await page.goto("/nuovo");
  const blur = await page.evaluate(() => getComputedStyle(document.querySelector(".lg-tabbar")!).backdropFilter);
  expect(blur).toContain("blur");
  const css = await page.evaluate(async () => {
    const hrefs = [...document.querySelectorAll('link[rel="stylesheet"]')].map((l) => (l as HTMLLinkElement).href);
    return (await Promise.all(hrefs.map((h) => fetch(h).then((r) => r.text())))).join("\n");
  });
  expect(css).toMatch(/@supports not/);
});

const ROLE_BAR: Record<string, string[]> = {
  allenatore: ["Oggi", "Partite", "Presenze", "Allenam.", "Altro"],
  preparatore: ["Oggi", "Test", "Presenze", "Schede", "Altro"],
  respmini: ["Oggi", "Allenam.", "Presenze", "Atlete", "Altro"],
  segreteria: ["Oggi", "Atlete", "Assenze", "Certif.", "Altro"],
  collaboratore: ["Oggi", "Allenam.", "Presenze", "Partite", "Altro"],
};
for (const [role, labels] of Object.entries(ROLE_BAR)) {
  test(`navigazione per ruolo «${role}»: barra in basso come da regola`, async ({ page }) => {
    await page.goto(`/nuovo/admin?ruolo=${role}`);
    await expect(page.locator(".lg-tabbar a .lg-tab-label")).toHaveText(labels);
  });
}

test("dashboard: solo i blocchi consentiti dal ruolo", async ({ page }) => {
  const buttons = async (role: string) => {
    await page.goto(`/nuovo/admin?ruolo=${role}`);
    return page.locator("[data-dashboard-next-match] .lg-widget-actions a").allTextContents().then((t) => t.map((x) => x.trim()));
  };
  expect(await buttons("allenatore")).toEqual(["Convocazioni", "Assenze (3)", "Trasferta", "Scout"]);
  expect(await buttons("viceallenatore")).toEqual(["Convocazioni", "Assenze (3)", "Scout"]);
  expect(await buttons("segreteria")).toEqual(["Convocazioni", "Assenze (3)", "Trasferta"]);
  await page.goto("/nuovo/admin?ruolo=preparatore");
  await expect(page.locator("[data-dashboard-next-match]")).toHaveCount(0);
  await expect(page.locator("[data-dashboard-certificates]")).toHaveCount(0);
  await page.goto("/nuovo/admin?ruolo=segreteria");
  await expect(page.locator("[data-dashboard-certificates]")).toHaveCount(1);
  await expect(page.locator("[data-dashboard-quick]")).toHaveCount(0);
  await page.goto("/nuovo/admin?ruolo=respmini");
  await expect(page.locator("[data-dashboard-next-match]")).toHaveCount(0);
  await expect(page.getByText("Prossimo torneo")).toBeVisible();
});

test("accesso diretto a pagine non consentite: nessun contenuto, solo l'avviso", async ({ page }) => {
  for (const [path, why] of [
    ["/nuovo/admin/persone?ruolo=allenatore", "persone e ruoli"],
    ["/nuovo/admin/partite?ruolo=preparatore", "partite"],
    ["/nuovo/admin/scout?ruolo=preparatore", "scout"],
    ["/nuovo/admin/certificati?ruolo=allenatore", "certificati"],
    ["/nuovo/admin/allenamenti?ruolo=collaboratore", "creare allenamenti"],
    ["/nuovo/admin/persone/p/4?ruolo=segreteria", "scheda persona"],
  ] as const) {
    await page.goto(path);
    await expect(page.locator("[data-no-access]"), why).toHaveCount(1);
  }
});

test("la scheda dell'atleta mostra solo le sezioni del ruolo", async ({ page }) => {
  await page.goto("/nuovo/admin/atlete/1?ruolo=segreteria");
  await expect(page.getByText("Certificato medico")).toBeVisible();
  await expect(page.getByText("Test fisici")).toHaveCount(0);
  await page.goto("/nuovo/admin/atlete/1?ruolo=preparatore");
  await expect(page.getByText("Test fisici").first()).toBeVisible();
  await expect(page.getByText("Certificato medico")).toHaveCount(0);
});

test("calendario: mese a griglia con navigazione e menu PDF/ICS", async ({ page }) => {
  await page.goto("/nuovo/calendario");
  await expect(page.locator(".lg-weekdays span")).toHaveCount(7);
  expect(await page.locator(".lg-day").count()).toBeGreaterThanOrEqual(28);
  const before = await page.locator("[data-nuovo-month]").textContent();
  await page.getByRole("link", { name: "Mese successivo" }).click();
  await expect(page.locator("[data-nuovo-month]")).not.toHaveText(before ?? "");
  await page.locator(".lg-pop > summary").click();
  await expect(page.locator("[data-public-ics]")).toBeVisible();
  await expect(page.locator("[data-public-matches-pdf]")).toBeVisible();
});

test("Classifica e Bilancio nella stessa scheda, con selettore", async ({ page }) => {
  await page.goto("/nuovo/classifica");
  await expect(page.getByRole("link", { name: "Bilancio", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Bilancio", exact: true }).click();
  await expect(page).toHaveURL(/vista=bilancio/);
});

test.describe("telefono: gesti e comodità", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("la barra in basso si fa da parte scorrendo giù e torna risalendo", async ({ page }) => {
    await page.goto("/nuovo/calendario");
    const bar = page.locator(".lg-tabbar");
    // Finché la pagina non è pronta (prima compilazione in sviluppo) lo scorrimento non viene ascoltato: si riprova.
    await expect(async () => {
      // Con poche cose in calendario la pagina è corta: si allunga per provare lo scorrimento (di nuovo se React l'ha ridisegnata).
      await page.evaluate(() => {
        if (!document.getElementById("e2e-tall")) document.body.insertAdjacentHTML("beforeend", '<div id="e2e-tall" style="height:3000px"></div>');
      });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.waitForTimeout(100);
      await page.evaluate(() => window.scrollTo({ top: 300, behavior: "instant" }));
      await page.waitForTimeout(100);
      await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));
      await expect(bar).toHaveAttribute("data-away", "", { timeout: 1000 });
    }).toPass({ timeout: 20_000 });
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: "instant" }));
    await expect(bar).not.toHaveAttribute("data-away");
  });

  test("il mese del calendario si cambia scorrendo di lato sulla griglia, e «Oggi» riporta al mese corrente", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "tocchi simulati solo con Chromium");
    await page.goto("/nuovo/calendario?month=2026-03");
    await expect(page.locator("[data-nuovo-month]")).toHaveText(/marzo 2026/i);
    const cdp = await page.context().newCDPSession(page);
    // Come sopra: finché la pagina non è pronta il gesto non viene ascoltato, si riprova.
    await expect(async () => {
      const grid = (await page.locator("[data-month-swipe]").boundingBox())!;
      const y = grid.y + grid.height / 2;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: grid.x + grid.width - 30, y }] });
      for (let i = 1; i <= 10; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: grid.x + grid.width - 30 - i * 25, y }] });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await expect(page).toHaveURL(/month=2026-04/, { timeout: 3000 });
    }).toPass({ timeout: 30_000 });
    await expect(page.locator("[data-nuovo-month]")).toHaveText(/aprile 2026/i);
    await page.locator("[data-back-today]").click();
    await expect(page.locator("[data-back-today]")).toHaveCount(0);
  });

  test("locandina: senza partita indicata o con una partita che non c'è non si genera nulla", async ({ request }) => {
    expect((await request.get("/nuovo/locandina")).status()).toBe(400);
    expect((await request.get("/nuovo/locandina?e=non-esiste&d=2026-03-01")).status()).toBe(404);
  });
});

test("pagina della squadra: piazzamento, classifica del girone e collegamento all'altra squadra", async ({ page }) => {
  await page.goto("/nuovo/squadra/U14");
  await expect(page.getByRole("heading", { level: 1, name: "Under 14" })).toBeVisible();
  await expect(page.locator(".lgq-switch a[aria-current='page']")).toHaveText("Under 14");
  await page.locator("a.lgq-other").click();
  await expect(page).toHaveURL(/\/squadra\/U15$/);
  await expect(page.getByRole("heading", { level: 1, name: "Under 15" })).toBeVisible();
  // Una categoria che non esiste: pagina «non trovata» (con la pagina di attesa lo stato resta 200 mentre arriva).
  await page.goto("/nuovo/squadra/U99");
  await expect(page.getByRole("heading", { name: "Pagina non trovata" })).toBeVisible();
});
