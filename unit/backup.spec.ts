import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "@playwright/test";
import {
  BACKUP_PHOTO_BUCKET,
  BACKUP_TABLES,
  backupFileName,
  collectBackup,
  packBackup,
  summarizeBackup,
  unpackBackup,
  type BackupReader,
  type BackupRow,
} from "@/lib/backup/format";

/**
 * Il backup completo: legge tutte le tabelle e le foto, fa un file cifrato che si riapre solo con la password, e lo stesso file lo
 * legge lo script di ripristino (scripts/backup/restore.mjs). Se si aggiunge una tabella al database e si dimentica nel backup, si rompe qui.
 */

/** Un database finto: poche righe per tabella (una tabella ne ha più di una pagina) e due foto. */
function fakeReader(options: { failOn?: string } = {}): BackupReader & { calls: string[] } {
  const calls: string[] = [];
  const rows = (table: string): BackupRow[] =>
    Array.from({ length: table === "physical_tests" ? 7 : table === "staff" ? 2 : 1 }, (_, i) => ({ id: `${table}-${i}`, table, n: i, nested: { ok: true }, text: "àèìòù ✓" }));
  return {
    calls,
    async selectPage(table, key, from, limit) {
      calls.push(`${table}:${from}`);
      if (options.failOn === table) throw new Error(`${table}: errore finto`);
      expect(key.length).toBeGreaterThan(0);
      return rows(table).slice(from, from + limit);
    },
    async listFiles(bucket) {
      expect(bucket).toBe(BACKUP_PHOTO_BUCKET);
      return ["atleta-1", "atleta-2"];
    },
    async download(_bucket, file) {
      return { data: new Uint8Array([0xff, 0xd8, 0xff, file.length]), contentType: "image/jpeg" };
    },
  };
}

const NOW = new Date("2026-12-04T21:30:00Z");

test("legge tutte le tabelle (anche oltre una pagina) e le foto", async () => {
  const reader = fakeReader();
  const doc = await collectBackup(reader, { commit: "abc123", now: NOW, pageSize: 3 });
  expect(Object.keys(doc.tables)).toEqual(BACKUP_TABLES.map((t) => t.name));
  expect(doc.tables.physical_tests).toHaveLength(7);
  expect(doc.tables.staff).toHaveLength(2);
  // physical_tests: 7 righe a pagine da 3 → tre letture (0, 3, 6).
  expect(reader.calls.filter((c) => c.startsWith("physical_tests:"))).toEqual(["physical_tests:0", "physical_tests:3", "physical_tests:6"]);
  expect(doc.storage[BACKUP_PHOTO_BUCKET].map((p) => p.path)).toEqual(["atleta-1", "atleta-2"]);
  expect(doc.app).toMatchObject({ commit: "abc123" });
  expect(doc.createdAt).toBe(NOW.toISOString());
  expect(summarizeBackup(doc)).toMatchObject({ photos: 2, rows: BACKUP_TABLES.length + 1 + 6 });
});

test("se una tabella non si legge non esce nessun file a metà", async () => {
  await expect(collectBackup(fakeReader({ failOn: "matches" }), { now: NOW })).rejects.toThrow(/matches/);
  const noPhoto: BackupReader = { ...fakeReader(), download: async () => null };
  await expect(collectBackup(noPhoto, { now: NOW })).rejects.toThrow(/Foto non leggibile/);
});

test("il file cifrato si apre solo con la password giusta e non lascia niente in chiaro", async () => {
  const doc = await collectBackup(fakeReader(), { now: NOW });
  const file = packBackup(doc, "una password lunga");
  expect(file.subarray(0, 6).toString("latin1")).toBe("VLBK1E");
  // Niente di leggibile: né i nomi delle tabelle né i dati.
  expect(file.toString("latin1")).not.toContain("physical_tests");
  expect(file.toString("latin1")).not.toContain("àèìòù");
  expect(unpackBackup(file, "una password lunga")).toEqual(doc);
  expect(() => unpackBackup(file, "un'altra password")).toThrow(/Password sbagliata/);
  expect(() => unpackBackup(file)).toThrow(/serve la password/);
  // Un solo byte cambiato e il controllo di integrità lo scopre.
  const damaged = Buffer.from(file);
  damaged[damaged.length - 40] ^= 1;
  expect(() => unpackBackup(damaged, "una password lunga")).toThrow(/Password sbagliata o file rovinato/);
  // Due file della stessa cosa sono diversi (sale e IV a caso).
  expect(packBackup(doc, "una password lunga").equals(file)).toBe(false);
  expect(() => unpackBackup(Buffer.from("not a backup"), "x")).toThrow(/non sembra un file di backup/);
});

test("senza password il file è in chiaro ma compresso, e si riapre uguale", async () => {
  const doc = await collectBackup(fakeReader(), { now: NOW });
  const file = packBackup(doc);
  expect(file.subarray(0, 6).toString("latin1")).toBe("VLBK1P");
  expect(unpackBackup(file)).toEqual(doc);
});

test("lo script di ripristino legge il file del sito e il sito legge quello dello script", async () => {
  const restore = (await import(pathToFileURL(path.join(process.cwd(), "scripts/backup/restore.mjs")).href)) as {
    unpack: (buffer: Buffer, passphrase?: string) => unknown;
    pack: (doc: unknown, passphrase?: string) => Buffer;
    summarize: (doc: unknown) => string;
    RESTORE_ORDER: string[];
  };
  const doc = await collectBackup(fakeReader(), { now: NOW });
  expect(restore.unpack(packBackup(doc, "una password lunga"), "una password lunga")).toEqual(doc);
  expect(restore.unpack(packBackup(doc))).toEqual(doc);
  expect(unpackBackup(restore.pack(doc, "una password lunga"), "una password lunga")).toEqual(doc);
  expect(unpackBackup(restore.pack(doc))).toEqual(doc);
  expect(() => restore.unpack(packBackup(doc, "una password lunga"), "sbagliata")).toThrow(/Password sbagliata/);
  // Stesso elenco di tabelle, nello stesso ordine.
  expect(restore.RESTORE_ORDER).toEqual(BACKUP_TABLES.map((t) => t.name));
  expect(restore.summarize(doc)).toContain("foto dei certificati");
});

test("ogni tabella dello schema è nel backup, e ogni tabella del backup è nello schema", () => {
  const schema = readFileSync(path.join(process.cwd(), "supabase/schema.sql"), "utf8");
  const inSchema = [...schema.matchAll(/create table if not exists\s+(?:public\.)?([a-z_]+)\s*\(/g)].map((m) => m[1]).sort();
  expect(inSchema.length).toBeGreaterThanOrEqual(22);
  expect(BACKUP_TABLES.map((t) => t.name).sort()).toEqual(inSchema);
  // L'ordine rispetta le dipendenze: una tabella figlia viene dopo quella a cui si riferisce.
  const order = BACKUP_TABLES.map((t) => t.name);
  for (const match of schema.matchAll(/create table if not exists\s+([a-z_]+)\s*\(([\s\S]*?)\n\);/g)) {
    for (const ref of match[2].matchAll(/references\s+([a-z_]+)\(/g)) {
      if (ref[1] === match[1]) continue;
      expect(order.indexOf(ref[1]), `${match[1]} dopo ${ref[1]}`).toBeLessThan(order.indexOf(match[1]));
    }
  }
});

test("il nome del file ha la data italiana", () => {
  expect(backupFileName(new Date("2026-12-04T22:30:00Z"))).toBe("volley-lignano-backup-2026-12-04.vlbackup");
  // Dopo mezzanotte a Roma è già il giorno dopo.
  expect(backupFileName(new Date("2026-12-04T23:30:00Z"))).toBe("volley-lignano-backup-2026-12-05.vlbackup");
});
