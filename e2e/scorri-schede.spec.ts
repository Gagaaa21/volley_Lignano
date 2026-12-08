import { expect, test, type Page } from "@playwright/test";
import { loginAsDev } from "./helpers";

/**
 * Scorrere di lato per cambiare scheda (telefono): la scheda accanto si apre, nessuna oltre la prima e l'ultima, e il gesto non scatta
 * dove scorrere di lato ha un altro significato (pagina interna, scorsa in verticale, bordo dello schermo, finestre aperte).
 * Il tocco vero si simula con il protocollo del browser (Input.dispatchTouchEvent).
 */
test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });

async function swipe(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, steps = 8) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: from.x, y: from.y }] });
  for (let i = 1; i <= steps; i++) {
    const k = i / steps;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }] });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

/** Su un server appena avviato la pagina si «accende» (hydration) con qualche secondo di ritardo: il gesto si ripete finché la scheda cambia. */
async function swipeUntil(page: Page, from: { x: number; y: number }, to: { x: number; y: number }, url: RegExp) {
  await expect(async () => {
    if (!url.test(page.url())) await swipe(page, from, to);
    await expect(page).toHaveURL(url, { timeout: 2500 });
  }).toPass({ timeout: 25_000 });
}

/** Con VL_NEW_DESIGN=1 il sito nuovo vive agli indirizzi veri (/, /calendario…), altrimenti sotto «/nuovo». */
const BASE = process.env.VL_NEW_DESIGN === "1" ? "" : "/nuovo";
const ROOT = BASE || "/";
const at = (rest: string) => new RegExp(`${BASE.replace(/\//g, "\\/")}${rest}$`);

const LEFT = { from: { x: 300, y: 300 }, to: { x: 140, y: 304 } };
const RIGHT = { from: { x: 90, y: 300 }, to: { x: 250, y: 304 } };
// Sito pubblico: in alto, sotto la barra (sul calendario più in basso c'è la griglia del mese, dove scorrere di lato cambia mese).
const PUB_LEFT = { from: { x: 300, y: 150 }, to: { x: 140, y: 154 } };
const PUB_RIGHT = { from: { x: 90, y: 150 }, to: { x: 250, y: 154 } };

test("sito pubblico: sinistra → scheda successiva, destra → precedente, nessuna oltre la prima e l'ultima", async ({ page }) => {
  await page.goto(ROOT);
  await expect(page.locator("main")).toBeVisible();
  await page.waitForLoadState("networkidle");
  // Sulla prima scheda scorrere a destra non porta da nessuna parte.
  await swipe(page, PUB_RIGHT.from, PUB_RIGHT.to);
  await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname).toBe(ROOT);

  await swipeUntil(page, PUB_LEFT.from, PUB_LEFT.to, at("\\/calendario"));
  await expect(page.locator("main")).toBeVisible();
  await page.waitForLoadState("networkidle");

  await swipeUntil(page, PUB_LEFT.from, PUB_LEFT.to, at("\\/squadra\\/U14"));
  await page.waitForLoadState("networkidle");

  await swipeUntil(page, PUB_LEFT.from, PUB_LEFT.to, at("\\/classifica"));
  await page.waitForLoadState("networkidle");

  // Sull'ultima scheda scorrere a sinistra non porta da nessuna parte.
  await swipe(page, PUB_LEFT.from, PUB_LEFT.to);
  await page.waitForTimeout(500);
  expect(new URL(page.url()).pathname).toBe(`${BASE}/classifica`);

  await swipeUntil(page, PUB_RIGHT.from, PUB_RIGHT.to, at("\\/squadra\\/U14"));
});

test("sito pubblico: una scorsa in verticale, un gesto corto e il bordo dello schermo non cambiano scheda", async ({ page }) => {
  await page.goto(`${BASE}/calendario`);
  await page.waitForLoadState("networkidle");
  await swipe(page, { x: 200, y: 200 }, { x: 160, y: 520 }); // quasi verticale
  await swipe(page, { x: 200, y: 300 }, { x: 175, y: 302 }); // troppo corto
  await swipe(page, { x: 8, y: 300 }, { x: 200, y: 304 }); // parte dal bordo: gesto «indietro» del telefono
  await swipe(page, { x: 382, y: 300 }, { x: 190, y: 304 }); // bordo destro
  await page.waitForTimeout(600);
  expect(new URL(page.url()).pathname).toBe(`${BASE}/calendario`);
});

test("area riservata: scorrere cambia scheda nella barra in basso; non da una pagina interna né con una finestra aperta", async ({ page }) => {
  await loginAsDev(page);
  await page.goto("/admin");
  const bar = page.locator("[data-admin-tabs]");
  await expect(bar.locator("nav").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  const tabs = await bar.locator("a[href^='/admin']").evaluateAll((links) =>
    links.map((a) => (a as HTMLAnchorElement).getAttribute("href") ?? "").filter((href) => !href.includes("?")),
  );
  const unique = [...new Set(tabs)];
  expect(unique[0]).toBe("/admin");
  expect(unique.length).toBeGreaterThan(1);

  await swipeUntil(page, LEFT.from, LEFT.to, new RegExp(`${unique[1].replace(/\//g, "\\/")}$`));
  await page.waitForLoadState("networkidle");

  await swipeUntil(page, RIGHT.from, RIGHT.to, /\/admin$/);

  // Con la finestra «Altro» aperta, scorrere non cambia scheda.
  const more = page.locator("[data-sections-toggle]");
  if (await more.count()) {
    await more.first().click();
    await expect(page.locator("[data-sections-panel]")).toBeVisible();
    await swipe(page, LEFT.from, LEFT.to);
    await page.waitForTimeout(600);
    expect(new URL(page.url()).pathname).toBe("/admin");
  }
});

test("area riservata: oltre l'ultima scheda lo scorrimento apre «Altro», da cui escono tutte le sezioni", async ({ page }) => {
  await loginAsDev(page);
  await page.goto("/admin");
  const bar = page.locator("[data-admin-tabs]");
  await expect(bar.locator("nav").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  const hrefs = await bar.locator("a[href^='/admin']").evaluateAll((links) =>
    links.map((a) => (a as HTMLAnchorElement).getAttribute("href") ?? "").filter((href) => !href.includes("?")),
  );
  const unique = [...new Set(hrefs)];
  const last = unique[unique.length - 1];
  test.skip(!(await page.locator("[data-sections-toggle]").count()), "senza «Altro» non c'è nulla da aprire");
  await page.goto(last);
  await expect(page.locator("[data-sections-toggle]").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(async () => {
    if (!(await page.locator("[data-sections-panel]").isVisible())) await swipe(page, LEFT.from, LEFT.to);
    await expect(page.locator("[data-sections-panel]")).toBeVisible({ timeout: 2500 });
  }).toPass({ timeout: 25_000 });
  expect(new URL(page.url()).pathname).toBe(last);
});
