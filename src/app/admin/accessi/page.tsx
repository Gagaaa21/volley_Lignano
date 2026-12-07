import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";
import { getActiveRepo } from "@/lib/db";
import { getPermissionMode, requireDev } from "@/lib/auth/guard";
import { RESOURCES, TEAMS, canWithGrantsAnyScope } from "@/lib/auth/permissions";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Gestione accessi" };

const TEAM_LABEL = { u14u15: "U14·U15", minivolley: "Minivolley" } as const;

export default async function AccessiPage() {
  // Solo il Developer, ricontrollato qui (il layout non basta nelle navigazioni lato client); stesso archivio delle azioni (anche in modalità prova).
  await requireDev();
  const repo = await getActiveRepo();
  const [staff, allGrants, mode] = await Promise.all([repo.listStaff(), repo.listAllStaffGrants(), getPermissionMode()]);
  const admins = staff.filter((member) => member.role === "admin");
  const developers = staff.filter((member) => member.role === "dev");

  return (
    <div>
      <PageHeader
        title="Gestione accessi"
        description="Chi può fare che cosa, persona per persona. Solo il Developer vede questa pagina."
        eyebrow={mode === "off" ? "Sola lettura · permessi individuali non ancora attivi" : `Permessi individuali: ${mode}`}
      />

      <Card className="mb-4 flex items-center gap-3 px-4 py-3" data-access-developer>
        <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
        <p className="text-sm">
          <strong>Developer</strong> — tutti i permessi, sempre — non modificabile
          <span className="text-muted-foreground"> · {developers.map((d) => d.fullName).join(", ") || "—"}</span>
        </p>
      </Card>

      <ul className="space-y-2" data-access-list>
        {admins.map((member) => {
          const grants = new Set(allGrants[member.id] ?? []);
          const functions = RESOURCES.filter((r) => TEAMS.some((t) => canWithGrantsAnyScope(grants, r, "view", t))).length;
          return (
            <li key={member.id}>
              <Link prefetch={false} href={`/admin/accessi/${member.id}`} className="flex min-h-14 items-center gap-3 rounded-2xl border border-border/60 bg-card px-4 py-3" data-access-person={member.username}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold text-foreground">{member.fullName}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                    {member.allowedTeams.map((t) => <Badge key={t}>{TEAM_LABEL[t]}</Badge>)}
                    {member.mustChangePassword && <Badge tone="warning">deve cambiare la password</Badge>}
                    {member.hiddenFromAdmins && <Badge>nascosto agli Admin</Badge>}
                    {grants.size === 0 && <Badge tone="danger">senza permessi</Badge>}
                  </span>
                </span>
                <span className="shrink-0 text-right text-xs text-muted-foreground">{functions} funzioni<br />con «vedere»</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          );
        })}
        {admins.length === 0 && <li className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">Nessun Admin: ci sono solo Developer.</li>}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Creare o eliminare un account resta nella pagina Staff, e solo per il Developer.
      </p>
    </div>
  );
}
