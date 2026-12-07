import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getActiveRepo } from "@/lib/db";
import { getPermissionMode, requireDev } from "@/lib/auth/guard";
import { ACTION_LABEL, RESOURCE_GROUPS, RESOURCE_LABEL, SCOPE_LABEL, describeGrant } from "@/lib/auth/accessLabels";
import { CATALOG, CATEGORY_CAPABLE, canWithGrantsAnyScope, grantKey, isAvailableForTeam, validateGrants, diffGrants, TEAMS, type Resource, type Scope } from "@/lib/auth/permissions";
import { PageHeader } from "@/components/ui/PageHeader";
import { AccessForm, type AccessGroup } from "./AccessForm";

export const metadata: Metadata = { title: "Permessi di una persona" };

/** Gli ambiti che hanno senso per una funzione e per le squadre dell'account (come validateGrants). */
function scopesFor(resource: Resource, teams: readonly string[]): Scope[] {
  const out: Scope[] = [];
  if (teams.includes("u14u15") && isAvailableForTeam(resource, "u14u15")) {
    out.push("u14u15");
    if (CATEGORY_CAPABLE.includes(resource)) out.push("U14", "U15");
  }
  if (teams.includes("minivolley") && isAvailableForTeam(resource, "minivolley")) out.push("minivolley");
  return out;
}

export default async function AccessiPersonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ copia?: string }> }) {
  const { id } = await params;
  const { copia } = await searchParams;
  await requireDev();
  const repo = await getActiveRepo();
  const [person, mode, log, staff] = await Promise.all([repo.getStaffById(id), getPermissionMode(), repo.listPermissionLog(id, 10), repo.listStaff()]);
  if (!person || person.role !== "admin") notFound();

  const current = await repo.getStaffGrants(id);
  // «Copia permessi da…»: si precompila con i permessi dell'altra persona (solo quelli validi per le squadre di questa); nessun legame dopo il salvataggio.
  const source = copia && copia !== id ? staff.find((m) => m.id === copia && m.role === "admin") ?? null : null;
  const sourceGrants = source ? await repo.getStaffGrants(source.id) : null;
  const shown = sourceGrants ? sourceGrants.filter((g) => validateGrants([g], person.allowedTeams).length === 0) : current;
  const dropped = sourceGrants ? sourceGrants.length - shown.length : 0;
  const preview = sourceGrants ? diffGrants(current, shown) : null;
  const checked = new Set(shown);

  const groups: AccessGroup[] = RESOURCE_GROUPS.map((group) => ({
    title: group.title,
    rows: group.resources.flatMap((resource) =>
      scopesFor(resource, person.allowedTeams).map((scope) => ({
        resource,
        label: RESOURCE_LABEL[resource],
        scope,
        scopeLabel: SCOPE_LABEL[scope],
        actions: CATALOG[resource].map((action) => ({ action, label: ACTION_LABEL[action], grant: grantKey(resource, action, scope), checked: checked.has(grantKey(resource, action, scope)) })),
      })),
    ),
  })).filter((group) => group.rows.length > 0);

  const functions = new Set(current);
  const canUseAny = TEAMS.some((t) => Object.keys(RESOURCE_LABEL).some((r) => canWithGrantsAnyScope(functions, r as Resource, "view", t)));
  const others = staff.filter((m) => m.role === "admin" && m.id !== id);

  return (
    <div>
      <PageHeader back={{ href: "/admin/accessi", label: "Gestione accessi" }} title={person.fullName} description={`Squadre: ${person.allowedTeams.map((t) => (t === "u14u15" ? "U14·U15" : "Minivolley")).join(" · ") || "nessuna"}. Le categorie U14/U15 valgono solo dove il dato ha una categoria.`} eyebrow={mode === "off" ? "Sola lettura" : "Modifica permessi"} />

      {!canUseAny && <p className="mb-4 rounded-xl bg-warning-soft px-3.5 py-2.5 text-sm text-warning" role="status" data-access-empty>Questa persona non può usare alcuna funzione.</p>}

      {others.length > 0 && (
        <form method="get" className="mb-5 flex flex-wrap items-center gap-2 text-sm" data-access-copy>
          <label htmlFor="copia" className="font-medium">Copia permessi da…</label>
          <select id="copia" name="copia" defaultValue={source?.id ?? ""} className="min-h-11 rounded-xl border border-border bg-background px-3">
            <option value="">— nessuno —</option>
            {others.map((m) => <option key={m.id} value={m.id}>{m.fullName}</option>)}
          </select>
          <button type="submit" className="min-h-11 rounded-full border border-border px-4 font-semibold">Mostra differenza</button>
          {source && <Link prefetch={false} href={`/admin/accessi/${id}`} className="font-semibold text-muted-foreground">Annulla</Link>}
        </form>
      )}

      {source && preview && (
        <div className="mb-5 rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm" data-access-copy-diff>
          <p className="font-semibold">Copiando da {source.fullName}: +{preview.added.length} aggiunti, −{preview.removed.length} tolti</p>
          {dropped > 0 && <p className="mt-1 text-muted-foreground">{dropped} permessi non si copiano: riguardano squadre che questa persona non ha.</p>}
          <p className="mt-1 text-muted-foreground">Le caselle qui sotto mostrano il risultato. Non cambia nulla finché non si salva, e dopo il salvataggio non resta alcun legame con {source.fullName}.</p>
          <ul className="mt-2 space-y-0.5">
            {preview.added.slice(0, 8).map((g) => <li key={`a${g}`} className="text-success">+ {describeGrant(g)}</li>)}
            {preview.removed.slice(0, 8).map((g) => <li key={`r${g}`} className="text-destructive">− {describeGrant(g)}</li>)}
          </ul>
        </div>
      )}

      <AccessForm key={source?.id ?? "attuali"} staffId={person.id} groups={groups} editable={mode !== "off"} copiedFrom={source?.id ?? null} />

      <section className="mt-8" data-access-log>
        <h2 className="eyebrow mb-2">Cronologia</h2>
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nessuna modifica registrata.</p>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {log.map((entry) => (
              <li key={entry.id} className="rounded-xl border border-border/60 bg-card px-3.5 py-2">
                <span className="font-semibold">{entry.kind === "permissions.copied" ? "Copiati" : entry.kind === "migration.generated" ? "Generati dai permessi di oggi" : entry.kind === "permissions.restored" ? "Ripristinati" : "Salvati"}</span>
                {" · "}{new Date(entry.at).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}
                {entry.actorLabel ? ` · ${entry.actorLabel}` : ""}
                {entry.after ? <span className="text-muted-foreground"> · {entry.after.length} permessi</span> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
