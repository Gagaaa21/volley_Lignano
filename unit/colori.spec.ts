import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

/**
 * Le regole dei colori (vedi --brand-* in globals.css): un solo blu di marca; il viola vuol dire solo «Under 15» e il verde acqua solo
 * «Under 14», e si scrivono con le loro variabili; niente arancione di marca nell'area tecnici.
 */
const css = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

test("il viola è scritto solo dove si definisce il colore dell'Under 15", () => {
  for (const file of ["src/app/nuovo/lg.css", "src/app/nuovo/tribuna.css", "src/app/nuovo/palazzetto.css", "src/app/admin/admin-2.css", "src/app/admin/admin-palazzetto.css"]) {
    const lines = css(file)
      .split("\n")
      .filter((line) => /#(7c3aed|5b3fe0|5b2fd6|3d27b8|6a3be0|7a45e6|8b4df0|8b5cf6|4c1d95|3b46dc)|rgb\((124 58 237|91 63 224|91 47 214)/i.test(line))
      .filter((line) => !/--lg-u15(-soft)?:/.test(line));
    expect(lines, file).toEqual([]);
  }
});

test("nell'area tecnici non c'è l'arancione come colore di marca", () => {
  for (const file of ["src/app/admin/admin-2.css", "src/app/admin/admin-palazzetto.css"]) expect(css(file), file).not.toMatch(/#ff7a1a/i);
});

test("palco e pulsanti pieni leggono il blu dallo stesso posto, sul sito e nell'area tecnici", () => {
  for (const file of ["src/app/nuovo/palazzetto.css", "src/app/admin/admin-palazzetto.css"]) expect(css(file), file).toContain("--p-stage: var(--brand-stage)");
  expect(css("src/app/nuovo/lg.css")).toContain("--lg-grad: var(--brand-fill)");
  expect(css("src/app/admin/admin-2.css")).toContain("--gradient-primary: var(--brand-fill)");
});
