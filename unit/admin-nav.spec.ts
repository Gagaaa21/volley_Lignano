import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { currentEntry, currentTopHref, dockEntries, NAV_ENTRIES, navSections, searchEntries, visibleEntries } from "../src/components/layout/adminNav";
import { ADMIN_PAGES, type AdminPage } from "../src/lib/types";

/** Il menu dell'area riservata: nessuna pagina resta senza collegamento, i permessi si rispettano, la ricerca trova. */

const ROOT = path.join(__dirname, "../src/app/admin");

/** Le pagine che si aprono da un pulsante della loro sezione (moduli per creare) o dal menu dell'account: non servono nel menu. */
const NOT_IN_MENU = [
  "/admin/allenamenti/nuovo",
  "/admin/partite/nuovo",
  "/admin/schede/nuova",
  "/admin/presenze/atlete/nuova",
  "/admin/presenze/atlete/elenco",
  "/admin/test-fisici/nuovo",
  "/admin/cambia-password",
];

function staticPages(dir: string, url: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    if (item.isFile()) return item.name === "page.tsx" ? [url] : [];
    // Le pagine con un parametro ([id]…) sono di un elemento preciso: si aprono dal loro elenco.
    return item.name.startsWith("[") ? [] : staticPages(path.join(dir, item.name), `${url}/${item.name}`);
  });
}

const all = [...ADMIN_PAGES] as AdminPage[];
const staff = (allowedPages: AdminPage[], team: "u14u15" | "minivolley" = "u14u15") => visibleEntries({ isDev: false, allowedPages, team });
const hrefs = (entries: { href: string }[]) => entries.map((entry) => entry.href);

test("ogni pagina che esiste è nel menu (o nell'elenco delle eccezioni) e ogni voce porta a una pagina vera", () => {
  const pages = staticPages(ROOT, "/admin").sort();
  const known = [...NAV_ENTRIES.map((entry) => entry.href), ...NOT_IN_MENU].sort();
  expect(known).toEqual(pages);
});

test("nomi e indirizzi non si ripetono; il nome corto è l'inizio del nome; ogni pagina interna ha la sua sezione", () => {
  expect(new Set(NAV_ENTRIES.map((e) => e.href)).size).toBe(NAV_ENTRIES.length);
  expect(new Set(NAV_ENTRIES.map((e) => e.label)).size).toBe(NAV_ENTRIES.length);
  for (const entry of NAV_ENTRIES) {
    if (entry.short) expect(entry.label.startsWith(entry.short)).toBe(true);
    if (entry.parent) {
      const parent = NAV_ENTRIES.find((e) => e.href === entry.parent);
      expect(parent?.parent).toBeUndefined();
      expect(parent?.page).toBe(entry.page);
    }
  }
});

test("si vedono solo le pagine permesse: niente pagine del Developer agli Admin, niente partite al Minivolley", () => {
  const some = hrefs(staff(["trasferte"]));
  expect(some).toEqual(["/admin", "/admin/trasferte", "/admin/trasferte/rubrica", "/admin/atlete"]);
  expect(staff(all).some((entry) => entry.dev)).toBe(false);
  const mini = hrefs(staff(all, "minivolley"));
  for (const href of ["/admin/partite", "/admin/assenze", "/admin/assenze/link", "/admin/scout", "/admin/scout/pulsantiera", "/admin/atlete"]) expect(mini).not.toContain(href);
  expect(mini).toContain("/admin/allenamenti");
});

test("per il Developer i Pronostici stanno con le sue pagine, per gli Admin tra le Partite", () => {
  const group = (isDev: boolean) => navSections(visibleEntries({ isDev, allowedPages: all, team: "u14u15" })).find((s) => s.items.some((i) => i.entry.href === "/admin/pronostici"))?.title;
  expect(group(true)).toBe("Solo Developer");
  expect(group(false)).toBe("Partite");
});

test("dove ci si trova: vince l'indirizzo più preciso, e resta accesa la sezione", () => {
  const entries = visibleEntries({ isDev: true, allowedPages: [], team: "u14u15" });
  const at = (url: string) => [currentEntry(entries, url)?.href, currentTopHref(entries, url)];
  expect(at("/admin")).toEqual(["/admin", "/admin"]);
  expect(at("/admin/presenze/storico/abc")).toEqual(["/admin/presenze/storico", "/admin/presenze"]);
  expect(at("/admin/presenze/atlete/abc")).toEqual(["/admin/presenze/atlete", "/admin/presenze/atlete"]);
  expect(at("/admin/presenze/atleta/abc")).toEqual(["/admin/presenze", "/admin/presenze"]);
  expect(at("/admin/partite/abc/modifica")).toEqual(["/admin/partite", "/admin/partite"]);
  // «Cambia password» non è nel menu: nessuna voce accesa per sbaglio.
  expect(at("/admin/cambia-password")).toEqual([undefined, undefined]);
});

test("barra in basso: chi ha poche pagine le trova tutte, chi ne ha tante ha «Menu»", () => {
  const few = dockEntries(staff(["livescore", "pronostici", "trasferte"]), false);
  expect(few.more).toBe(false);
  expect(hrefs(few.slots)).toEqual(["/admin", "/admin/livescore", "/admin/trasferte", "/admin/pronostici", "/admin/atlete"]);
  expect(hrefs(dockEntries(staff(["trasferte"]), false).slots)).toEqual(["/admin", "/admin/trasferte", "/admin/atlete"]);
  const many = dockEntries(staff(all), true);
  expect(many.more).toBe(true);
  expect(hrefs(many.slots)).toEqual(["/admin", "/admin/partite", "/admin/atlete"]);
});

test("la ricerca trova per nome, per contenuto, senza accenti; senza risultati è vuota", () => {
  const entries = visibleEntries({ isDev: true, allowedPages: [], team: "u14u15" });
  const first = (q: string) => searchEntries(entries, q)[0]?.href;
  expect(first("maglia")).toBe("/admin/presenze/atlete");
  expect(first("PRESENZE")).toBe("/admin/presenze");
  expect(first("disponibilita")).toBe("/admin/assenze");
  expect(first("link genitori")).toBe("/admin/assenze/link");
  expect(first("backup")).toBe("/admin/manutenzione");
  expect(searchEntries(entries, "zzz")).toEqual([]);
  expect(searchEntries(entries, "  ")).toEqual([]);
  // Chi non ha il permesso non trova la pagina nemmeno cercandola.
  expect(searchEntries(staff(["trasferte"]), "certificati").map((e) => e.href)).not.toContain("/admin/certificati");
});
