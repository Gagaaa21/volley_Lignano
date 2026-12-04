import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type { BackupReader, BackupRow } from "./format";

/** Il lettore del backup su Supabase: chiave del server (salta le RLS), solo letture. */
export function supabaseBackupReader(): BackupReader {
  const db = getSupabaseAdmin();
  return {
    async selectPage(table, key, from, limit) {
      let query = db.from(table).select("*");
      for (const column of key) query = query.order(column, { ascending: true });
      const { data, error } = await query.range(from, from + limit - 1);
      if (error) throw new Error(`${table}: ${error.message}`);
      return (data ?? []) as BackupRow[];
    },
    async listFiles(bucket) {
      const names: string[] = [];
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await db.storage.from(bucket).list("", { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
        // Un contenitore che non c'è ancora (nessuna foto mai caricata) non è un errore: non ci sono foto.
        if (error) {
          if (/not found|does not exist/i.test(error.message)) return names;
          throw new Error(`foto: ${error.message}`);
        }
        const files = (data ?? []).filter((entry) => entry.id !== null);
        names.push(...files.map((entry) => entry.name));
        if ((data ?? []).length < 100) break;
      }
      return names;
    },
    async download(bucket, path) {
      const { data, error } = await db.storage.from(bucket).download(path);
      if (error || !data) return null;
      return { data: new Uint8Array(await data.arrayBuffer()), contentType: data.type || "image/jpeg" };
    },
  };
}
