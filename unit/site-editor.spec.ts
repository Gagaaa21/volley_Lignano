import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import {
  EMPTY_SITE_CONTENT,
  TEXT_FIELDS,
  isBannerVisible,
  isSafeHref,
  lookCss,
  parseSiteContent,
  serializeSiteContent,
  siteText,
} from "@/lib/siteEditor/content";
import { changedColumns, coerceValue, isHiddenColumn, kindFromDbType, sameValue, stripHidden } from "@/lib/siteEditor/values";

/** Editor del sito (solo Developer): testi, avviso, aspetto, e la scheda Dati con lo storico. */

test("senza niente di salvato (o con un valore rotto) il sito resta quello di serie", () => {
  expect(parseSiteContent(null)).toEqual(EMPTY_SITE_CONTENT);
  expect(parseSiteContent("non è json")).toEqual(EMPTY_SITE_CONTENT);
  expect(parseSiteContent('{"look":{"hidden":["inesistente"]}}')).toEqual(EMPTY_SITE_CONTENT);
  expect(siteText(EMPTY_SITE_CONTENT, "heroSubtitle")).toBe(TEXT_FIELDS.heroSubtitle.default);
});

test("un testo vuoto rimette quello di serie, uno scritto lo sostituisce", () => {
  const content = parseSiteContent(JSON.stringify({ texts: { heroEyebrow: "Stagione 2026/27", footerTagline: "   " } }));
  expect(siteText(content, "heroEyebrow")).toBe("Stagione 2026/27");
  expect(siteText(content, "footerTagline")).toBe(TEXT_FIELDS.footerTagline.default);
  // Andata e ritorno: quello che si salva è quello che si rilegge.
  expect(parseSiteContent(serializeSiteContent(content))).toEqual(content);
});

test("colore e collegamenti scritti male non arrivano al sito", () => {
  const content = parseSiteContent(
    JSON.stringify({ look: { primaryColor: "red;}body{display:none" }, banner: { enabled: true, text: "Ciao", linkHref: "javascript:alert(1)" } }),
  );
  expect(content.look.primaryColor).toBe("");
  expect(lookCss(content)).toBe("");
  expect(content.banner.linkHref).toBe("");
  expect(isSafeHref("/diretta")).toBe(true);
  expect(isSafeHref("https://www.federvolley.it")).toBe(true);
  expect(isSafeHref("//altro-sito.it")).toBe(false);
  expect(isSafeHref("data:text/html,x")).toBe(false);
});

test("il colore scelto ridipinge tutta la scala del sito", () => {
  const css = lookCss(parseSiteContent(JSON.stringify({ look: { primaryColor: "#0F766E" } })));
  expect(css).toContain("--color-sea-600:#0f766e");
  for (const step of [50, 100, 200, 300, 400, 500, 700, 800, 900, 950]) expect(css).toContain(`--color-sea-${step}:`);
  expect(css).toContain('data-color-scheme="dark"');
});

test("l'avviso si vede solo se acceso, con un testo, e fino al giorno scelto (ora italiana)", () => {
  const banner = (patch: object) => parseSiteContent(JSON.stringify({ banner: { enabled: true, text: "Palestra chiusa", ...patch } }));
  expect(isBannerVisible(banner({}))).toBe(true);
  expect(isBannerVisible(banner({ enabled: false }))).toBe(false);
  expect(isBannerVisible(banner({ text: "  " }))).toBe(false);
  // 10 dicembre, 23:30 in Italia = 22:30 UTC: ancora il 10.
  expect(isBannerVisible(banner({ until: "2026-12-10" }), new Date("2026-12-10T22:30:00Z"))).toBe(true);
  // 11 dicembre, 00:30 in Italia: finito.
  expect(isBannerVisible(banner({ until: "2026-12-10" }), new Date("2026-12-10T23:30:00Z"))).toBe(false);
});

test("dati: ogni campo diventa il valore giusto per il database, o un errore chiaro", () => {
  const col = (kind: Parameters<typeof kindFromDbType>[0], nullable = true) => ({ name: "c", kind: kindFromDbType(kind), nullable });
  expect(coerceValue(col("integer"), { value: " 42 ", isNull: false })).toEqual({ ok: true, value: 42 });
  expect(coerceValue(col("integer"), { value: "4.2", isNull: false }).ok).toBe(false);
  expect(coerceValue(col("numeric"), { value: "3,5", isNull: false })).toEqual({ ok: true, value: 3.5 });
  expect(coerceValue(col("boolean"), { value: "true", isNull: false })).toEqual({ ok: true, value: true });
  expect(coerceValue(col("jsonb"), { value: '{"a":[1,2]}', isNull: false })).toEqual({ ok: true, value: { a: [1, 2] } });
  expect(coerceValue(col("jsonb"), { value: "{a:1}", isNull: false }).ok).toBe(false);
  expect(coerceValue(col("text[]"), { value: '["U14"]', isNull: false })).toEqual({ ok: true, value: ["U14"] });
  expect(coerceValue(col("text[]"), { value: '"U14"', isNull: false }).ok).toBe(false);
  expect(coerceValue(col("date"), { value: "2026-12-09", isNull: false }).ok).toBe(true);
  expect(coerceValue(col("uuid"), { value: "non-un-id", isNull: false }).ok).toBe(false);
  expect(coerceValue(col("text"), { value: " con spazi ", isNull: false })).toEqual({ ok: true, value: " con spazi " });
  expect(coerceValue(col("text"), { value: "", isNull: true })).toEqual({ ok: true, value: null });
  expect(coerceValue(col("text", false), { value: "", isNull: true }).ok).toBe(false);
});

test("dati: le colonne segrete non escono mai e non vanno nello storico", () => {
  for (const name of ["password_hash", "auth", "p256dh", "refresh_token", "client_secret"]) expect(isHiddenColumn(name)).toBe(true);
  for (const name of ["full_name", "author", "username", "key"]) expect(isHiddenColumn(name)).toBe(false);
  expect(stripHidden({ id: 1, username: "dev", password_hash: "$2b$…" })).toEqual({ id: 1, username: "dev" });
});

test("storico: confronta le righe senza badare all'ordine delle chiavi, e dice cosa è cambiato", () => {
  expect(sameValue({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 })).toBe(true);
  expect(sameValue({ a: 1 }, { a: "1" })).toBe(false);
  expect(changedColumns({ id: 1, title: "A", n: 2 }, { id: 1, title: "B", n: 2 })).toEqual(["title"]);
  expect(changedColumns(null, { id: 1 })).toEqual(["id"]);
});

test("ogni azione dell'editor controlla sul server che chi scrive sia il Developer", () => {
  const source = readFileSync(path.join(process.cwd(), "src/app/admin/editor/actions.ts"), "utf8");
  const parts = source.split(/(?=export async function )/).slice(1);
  expect(parts.length).toBeGreaterThanOrEqual(6);
  for (const part of parts) {
    const name = /export async function (\w+)/.exec(part)?.[1];
    // La prima cosa che la funzione aspetta è il controllo del ruolo.
    const firstAwait = /await [\w.]+\(/.exec(part)?.[0];
    expect(firstAwait, name).toMatch(/await (actor|requireDev)\(/);
  }
  expect(source).toMatch(/async function actor\(\)[^{]*\{\n\s*const session = await requireDev\(\);/);
  // La pagina stessa: prima cosa, requireDev().
  const page = readFileSync(path.join(process.cwd(), "src/app/admin/editor/page.tsx"), "utf8");
  expect(page).toMatch(/export default async function EditorPage\(.*\) \{\n\s*const session = await requireDev\(\);/);
});

test("regole: valori fuori dai limiti o sconosciuti tornano a quelli di serie, e il sito li usa", async () => {
  const { RULES, applyRules, cleanRules, parseRules, rule } = await import("@/lib/rules");
  const { expiryFor, warningFrom } = await import("@/lib/medical/certificate");
  expect(cleanRules({ certificateValidityDays: 5, nonEsiste: 3, predictionGraceMinutes: 1.5 })).toEqual({});
  expect(parseRules('{"certificateValidityDays":200}')).toEqual({ certificateValidityDays: 200 });
  expect(parseRules("rotto")).toEqual({});
  try {
    applyRules({ certificateValidityDays: 200, certificateWarningDays: 10 });
    expect(rule("certificateValidityDays")).toBe(200);
    expect(expiryFor("2026-01-01")).toBe("2026-07-20");
    expect(warningFrom("2027-03-31")).toBe("2027-03-21");
  } finally {
    applyRules({});
  }
  expect(rule("certificateValidityDays")).toBe(RULES.certificateValidityDays.default);
  // Di serie: un mese di calendario, come prima.
  expect(warningFrom("2027-03-31")).toBe("2027-02-28");
});
