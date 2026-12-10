import { expect, test } from "@playwright/test";

test("la pagina Privacy c'è, è raggiungibile dal footer e non carica nulla da Google", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (req) => {
    const host = new URL(req.url()).hostname;
    if (host !== "localhost" && host !== "127.0.0.1") external.push(host);
  });
  await page.goto("/notifiche");
  await page.locator("[data-footer-privacy]").click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.locator("[data-privacy-page] h1")).toHaveText("Privacy e cookie");
  await expect(page.getByText("certificato medico").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(external.filter((h) => /google|gstatic/.test(h))).toEqual([]);
});
