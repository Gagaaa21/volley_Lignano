import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

/**
 * Creare un account è riservato al Developer (decisione del proprietario, 8 dicembre 2026). Prova di autorizzazione a livello di codice:
 * ognuna delle tre azioni sugli account deve chiamare `requireDev()` come PRIMA operazione, e nessuna deve affidarsi alla sola pagina «staff».
 * (La prova sul comportamento — rifiuto e nessuna scrittura — è prevista tra le prove complete B6.)
 */
const source = readFileSync("src/app/admin/staff/actions.ts", "utf8");

function body(name: string): string {
  const start = source.indexOf(`export async function ${name}`);
  expect(start, name).toBeGreaterThan(-1);
  const next = source.indexOf("export async function", start + 10);
  return source.slice(start, next === -1 ? undefined : next);
}

test("le azioni sugli account (crea, modifica, elimina) richiedono il Developer e non la sola pagina «staff»", () => {
  for (const name of ["createStaffAction", "updateStaffAction", "deleteStaffAction"]) {
    const text = body(name);
    expect(text, name).toContain("requireDev()");
    expect(text, name).not.toContain("requireStaffPage(");
    // il controllo viene prima di qualunque lettura dei dati del modulo o scrittura
    expect(text.indexOf("requireDev()"), name).toBeLessThan(text.indexOf("formData."));
  }
});

test("la pagina Staff mostra il modulo «Nuovo account» solo al Developer", () => {
  const page = readFileSync("src/app/admin/staff/page.tsx", "utf8");
  const form = page.indexOf("<StaffForm />");
  expect(form).toBeGreaterThan(-1);
  expect(page.slice(Math.max(0, form - 400), form)).toContain('session.role === "dev"');
});
