import { isDemoMode } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { backupFileName, collectBackup, MIN_BACKUP_PASSPHRASE, packBackup, summarizeBackup } from "@/lib/backup/format";
import { supabaseBackupReader } from "@/lib/backup/supabaseReader";

export const dynamic = "force-dynamic";
// Legge tutte le tabelle e scarica le foto: qualche secondo, ma il limite di serie potrebbe non bastare.
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Il backup completo (solo Developer): `POST` con la password del file nel campo `passphrase`. Risponde con il file da scaricare
 * (`.vlbackup`, cifrato). La password non passa mai dall'indirizzo, e il file non viene salvato sul server: nasce e va al browser.
 * Il significato del file è in src/lib/backup/format.ts e in docs/HANDOVER.md.
 */
export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "dev") return Response.json({ error: "Solo il Developer può scaricare il backup." }, { status: 403, headers: NO_STORE });

  let passphrase = "";
  try {
    const form = await request.formData();
    passphrase = String(form.get("passphrase") ?? "");
  } catch {
    return Response.json({ error: "Richiesta non valida." }, { status: 400, headers: NO_STORE });
  }
  if (passphrase.length < MIN_BACKUP_PASSPHRASE) {
    return Response.json({ error: `La password del file deve avere almeno ${MIN_BACKUP_PASSPHRASE} caratteri.` }, { status: 400, headers: NO_STORE });
  }
  if (isDemoMode()) {
    return Response.json({ error: "Il backup si fa dal sito vero (con Supabase): in modalità demo non c'è niente da salvare." }, { status: 409, headers: NO_STORE });
  }

  try {
    const doc = await collectBackup(supabaseBackupReader(), { commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null });
    const file = packBackup(doc, passphrase);
    const summary = summarizeBackup(doc);
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${backupFileName()}"`,
        "Content-Length": String(file.length),
        "X-Backup-Rows": String(summary.rows),
        "X-Backup-Photos": String(summary.photos),
        ...NO_STORE,
      },
    });
  } catch (error) {
    console.error("[backup] non riuscito:", error);
    return Response.json({ error: "Il backup non è riuscito: riprova tra poco." }, { status: 500, headers: NO_STORE });
  }
}
