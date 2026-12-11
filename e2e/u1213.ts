import { expect, type Page } from "@playwright/test";
import { switchTeam } from "./helpers";

/** Crea un'atleta Under 12/13: si sceglie dall'elenco del Minivolley (squadra «minivolley» con la spunta U12/13). */
export async function addU1213Athlete(page: Page, name: string) {
  await switchTeam(page, "minivolley");
  await page.goto("/admin/presenze/atlete/nuova");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Nome e cognome").fill(name);
  await page.getByText("Under 12/13", { exact: true }).click();
  await expect(page.getByLabel("Under 12/13")).toBeChecked();
  await page.getByRole("button", { name: "Salva atleta" }).click();
  await expect(page).toHaveURL(/\/admin\/presenze\/atlete(\?|$)/, { timeout: 20_000 });
  await switchTeam(page, "u14u15");
}

/** Elimina atlete del Minivolley (le U12/13) e torna sul calendario U14/U15. */
export async function deleteU1213Athletes(page: Page, names: string[]) {
  await switchTeam(page, "minivolley");
  for (const name of names) {
    await page.goto("/admin/presenze/atlete");
    const edit = page.getByRole("link", { name: `Modifica ${name}`, exact: true });
    if ((await edit.count()) === 0) continue;
    await edit.click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Elimina", exact: true }).click();
    await expect(page.getByRole("link", { name: `Modifica ${name}`, exact: true })).toHaveCount(0);
  }
  await switchTeam(page, "u14u15");
}

/** Nel modulo dell'allenamento sceglie la categoria U12/13 (compare poi «Chi è convocato»). */
export async function chooseU1213(page: Page) {
  await page.getByRole("radio", { name: "U12/13" }).check({ force: true });
}

/** Nome senza cifre finali (una cifra in coda sarebbe letta come numero di maglia). */
export function lettersName(prefix: string): string {
  const tag = Date.now().toString(36).replace(/\d/g, (d) => "abcdefghij"[Number(d)]);
  return `${prefix} ${tag}`;
}
