"use server";

import { revalidatePath } from "next/cache";
import { getActiveRepo } from "@/lib/db";
import { getPermissionMode, requireDev } from "@/lib/auth/guard";
import { describeGrant } from "@/lib/auth/accessLabels";
import { diffGrants, validateGrants, type PermissionLogKind } from "@/lib/auth/permissions";

export interface AccessFormState {
  error?: string;
  /** Riepilogo «che cosa sta cambiando», in parole. */
  added?: string[];
  removed?: string[];
  saved?: boolean;
}

/**
 * Salva i permessi individuali di una persona (solo Developer). Due passi con lo stesso modulo: «Vedi cosa cambia» (intent=anteprima, non scrive)
 * e «Salva» (intent=salva). Con la modalità dei permessi individuali SPENTA non si salva nulla: la pagina è in sola lettura e il sito continua a
 * usare i permessi di oggi. Non si salva se non è cambiato nulla; un Developer non si modifica; i permessi vanno validati contro le squadre dell'account.
 */
export async function saveAccessAction(_prev: AccessFormState, formData: FormData): Promise<AccessFormState> {
  const session = await requireDev();
  const staffId = formData.get("staffId")?.toString() ?? "";
  const intent = formData.get("intent")?.toString() === "salva" ? "salva" : "anteprima";
  const copiedFrom = formData.get("copiedFrom")?.toString() || null;

  if ((await getPermissionMode()) === "off") {
    return { error: "I permessi individuali non sono ancora attivi: la pagina è in sola lettura e il sito usa ancora i permessi di oggi." };
  }

  const repo = await getActiveRepo();
  const target = await repo.getStaffById(staffId);
  if (!target) return { error: "Persona non trovata." };
  if (target.role === "dev") return { error: "Un Developer ha sempre tutti i permessi e non si modifica da qui." };

  const submitted = [...new Set(formData.getAll("grant").map((value) => value.toString()))].sort();
  const errors = validateGrants(submitted, target.allowedTeams);
  if (errors.length > 0) return { error: `Permessi non validi: ${errors.slice(0, 3).join("; ")}.` };

  const current = await repo.getStaffGrants(staffId);
  const diff = diffGrants(current, submitted);
  const added = diff.added.map(describeGrant);
  const removed = diff.removed.map(describeGrant);
  if (added.length === 0 && removed.length === 0) return { error: "Nulla è cambiato: non c'è niente da salvare." };
  if (intent === "anteprima") return { added, removed };

  const kind: PermissionLogKind = copiedFrom ? "permissions.copied" : "permissions.saved";
  await repo.replaceStaffGrants({
    staffId,
    grants: submitted,
    actorId: session.sub,
    actorLabel: session.fullName ?? session.username ?? "Developer",
    subjectLabel: target.fullName,
    kind,
    copiedFrom,
  });
  revalidatePath("/admin/accessi");
  revalidatePath(`/admin/accessi/${staffId}`);
  return { added, removed, saved: true };
}
