/**
 * Prova guidata dal MANIFESTO: ogni azione del server censita con una regola «funzione:azione» deve, nel suo file, chiedere proprio
 * quel permesso (requirePermission / canDo / canDoFunction / canDoOnRecord con la coppia letterale), e nessun file delle azioni convertite
 * deve più chiamare requireStaffPage direttamente. Non esegue il sito: legge i sorgenti.
 */
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { MANIFEST } from "../scripts/permissions-v2/manifest";
import { CATALOG, RESOURCES, type Action, type Resource } from "../src/lib/auth/permissions";

const APP = path.join(__dirname, "..", "src", "app");
const actions = MANIFEST.filter((e) => e.kind === "action");
const PAIR = /^[a-z_]+:[a-z]+$/;

function pairsOf(rule: string): [Resource, Action][] {
  return rule.split("+").filter((p) => PAIR.test(p)).map((p) => p.split(":") as [Resource, Action]);
}
function sourceOf(id: string): string {
  return fs.readFileSync(path.join(APP, id.split("#")[0]), "utf8");
}
/** La coppia compare nel sorgente come chiamata a uno dei controlli (anche su più righe). */
function asksFor(src: string, resource: string, action: string): boolean {
  // Anche con un'espressione tra i due («id ? "update" : "create"»), o con una piccola funzione d'appoggio come guard("create") nel file dei link.
  const re = new RegExp(`(requirePermission|canDo|canDoFunction|canDoOnRecord|requireScoutAccess|filterByRecordPermission)\\(([^;)]|\\([^)]*\\))*?"${resource}"\\s*,[^;)]*?"${action}"`, "s");
  if (re.test(src)) return true;
  return new RegExp(`requirePermission\\("${resource}",\\s*action\\)`).test(src) && new RegExp(`guard\\("${action}"\\)`).test(src);
}

test("ogni coppia della regola di un'azione esiste nel catalogo", () => {
  const bad: string[] = [];
  for (const e of actions) for (const [r, a] of pairsOf(e.rule)) if (!RESOURCES.includes(r) || !CATALOG[r].includes(a)) bad.push(`${e.id} → ${r}:${a}`);
  expect(bad).toEqual([]);
});

test("ogni azione con una regola di funzione chiede quel permesso nel suo file (tranne «notificare», verificato a parte)", () => {
  const missing: string[] = [];
  for (const e of actions) {
    const src = sourceOf(e.id);
    for (const [r, a] of pairsOf(e.rule)) {
      if (a === "notify") continue;
      if (!asksFor(src, r, a)) missing.push(`${e.id} → ${r}:${a}`);
    }
  }
  expect(missing).toEqual([]);
});

test("i file delle azioni convertite non chiamano più requireStaffPage direttamente", () => {
  const files = new Set(actions.filter((e) => pairsOf(e.rule).length > 0).map((e) => e.id.split("#")[0]));
  const still = [...files].filter((f) => /\brequireStaffPage\(/.test(fs.readFileSync(path.join(APP, f), "utf8")));
  expect(still).toEqual([]);
});

test("le azioni che richiedono «notificare» lo controllano nel loro file", () => {
  const missing: string[] = [];
  for (const e of actions) {
    if (!pairsOf(e.rule).some(([, a]) => a === "notify")) continue;
    const src = sourceOf(e.id);
    if (!/"notify"/.test(src)) missing.push(e.id);
  }
  expect(missing).toEqual([]);
});

test("le azioni «developer» usano requireDev e quelle personali/pubbliche non toccano i permessi individuali", () => {
  const bad: string[] = [];
  for (const e of actions) {
    const src = sourceOf(e.id);
    if (e.rule === "developer" && !/requireDev\(|requireDevOrTestMode|requireDeveloper/.test(src)) bad.push(`${e.id} manca requireDev`);
    if ((e.rule === "personal" || e.rule === "public") && /requirePermission\(/.test(src)) bad.push(`${e.id} usa requirePermission`);
  }
  expect(bad).toEqual([]);
});
