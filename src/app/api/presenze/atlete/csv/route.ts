import { getActiveRepo } from "@/lib/db";
import { filterByRecordPermission, requirePermission, resolveActiveTeam } from "@/lib/auth/guard";
import { buildCsv } from "@/lib/csv";
import { CATEGORY_LABELS, MINIVOLLEY_GROUP_LABELS } from "@/lib/category";

export async function GET() {
  const session = await requirePermission("atlete", "export");
  const team = await resolveActiveTeam(session);
  const repo = await getActiveRepo();
  // Il filtro di categoria è obbligatorio con i permessi individuali accesi: chi ha solo U14 non esporta le U15 (né le senza categoria).
  const athletes = await filterByRecordPermission(session, "atlete", "export", await repo.listAthletes({ team }), (a) => ({ team: a.team, category: a.category }));

  const rows = athletes
    .slice()
    .sort((a, b) => a.fullName.localeCompare(b.fullName))
    .map((a) => [
      a.fullName,
      a.jerseyNumber === null ? "" : String(a.jerseyNumber),
      a.category ? CATEGORY_LABELS[a.category] : "",
      a.group ? MINIVOLLEY_GROUP_LABELS[a.group] : "",
      a.isActive ? "Sì" : "No",
      a.notes ?? "",
    ]);

  const csv = buildCsv(["Nome e cognome", "Numero di maglia", "Categoria", "Gruppo", "Attiva", "Note"], rows);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="atlete-${team}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
