import { getActiveRepo } from "@/lib/db";
import { filterByRecordPermission, requirePermission, resolveActiveTeam } from "@/lib/auth/guard";
import { buildPhysicalTestsPdf } from "@/lib/pdf/physicalTestsPdf";
import { pdfFilename, pdfResponse } from "@/lib/pdf/report";
import { buildOverviewAthletes, parseTableParams } from "@/lib/physicalTestTable";

/** Riepilogo test fisici in PDF, con la vista, il giorno, i filtri e l'ordine
 * scelti nella pagina (arrivano come parametri dell'indirizzo, tutti verificati). */
export async function GET(request: Request) {
  const session = await requirePermission("test_fisici", "export");
  const team = await resolveActiveTeam(session);
  const params = parseTableParams(new URL(request.url).searchParams);

  const repo = await getActiveRepo();
  const [allTests, allAthletes] = await Promise.all([repo.listPhysicalTests({ team }), repo.listAthletes({ team })]);
  const athletes = await filterByRecordPermission(session, "test_fisici", "export", allAthletes, (a) => ({ team: a.team, category: a.category }));
  const allowedIds = new Set(athletes.map((a) => a.id));
  const tests = allTests.filter((t) => allowedIds.has(t.athleteId));
  const bytes = await buildPhysicalTestsPdf({ team, athletes: buildOverviewAthletes(tests, athletes), params });

  const suffix = params.view === "giorno" && params.day ? params.day : params.view;
  return pdfResponse(bytes, pdfFilename(`test fisici ${suffix}`));
}
