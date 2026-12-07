import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { LargeTitle } from "../../LargeTitle";
import { Seg } from "../../Parts";
import { adminCtx, href } from "../ctx";
import { ACTS, RES_GROUPS, RES_LABEL, ROLES } from "../roles";
import { NoAccess } from "./NoAccess";
import { PEOPLE, peopleWith, roleName } from "./data";

export default async function PersoneERuoli({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const ctx = adminCtx(params);
  if (ctx.role.id !== "developer") return <NoAccess ctx={ctx} />;
  const v = Array.isArray(params.vista) ? params.vista[0] : params.vista;
  const vista = v === "ruoli" || v === "matrice" ? v : "persone";
  const tab = (k: string) => href("/nuovo/admin/persone", ctx, k === "persone" ? {} : { vista: k });

  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <LargeTitle title="Persone e ruoli" eyebrow="Solo Developer" />
      <p className="lg-note">Anteprima grafica · persone di esempio · nulla viene salvato</p>
      <Seg
        label="Vista"
        current={vista}
        items={[
          { key: "persone", label: "Persone", href: tab("persone") },
          { key: "ruoli", label: "Ruoli", href: tab("ruoli") },
          { key: "matrice", label: "Matrice", href: tab("matrice") },
        ]}
      />

      {vista === "persone" && (
        <>
          <div className="lg-list">
            <div className="lg-row" style={{ minHeight: 64 }}>
              <span className="lg-avatar">TU</span>
              <span className="lg-body"><b>Developer (tu)</b><span>Tutti i permessi, sempre · non modificabile</span></span>
              <span className="lg-trail"><span className="lg-cap lg-cap--blue">Developer</span></span>
            </div>
          </div>
          <div className="lg-list" role="list">
            {PEOPLE.map((p) => (
              <Link key={p.id} href={href(`/nuovo/admin/persone/p/${p.id}`, ctx)} className="lg-row" style={{ minHeight: 68 }}>
                <span className="lg-avatar">{p.label.slice(-2).trim()}</span>
                <span className="lg-body">
                  <b>{p.label}</b>
                  <span>{p.roles.map(roleName).join(" + ")} · {p.teams.join(", ")}{p.categories.length ? ` · ${p.categories.join(" ")}` : ""}</span>
                </span>
                <span className="lg-trail">
                  {p.exceptions.length > 0 && <span className="lg-cap lg-cap--warn">{p.exceptions.length} eccez.</span>}
                  <ChevronRight size={18} aria-hidden />
                </span>
              </Link>
            ))}
          </div>
          <button type="button" className="lg-btn lg-btn--tinted lg-btn--block"><Plus size={18} aria-hidden /> Nuova persona</button>
        </>
      )}

      {vista === "ruoli" && (
        <>
          <p style={{ padding: "0 4px", color: "var(--lg-ink-2)", fontSize: "0.9375rem" }}>
            I ruoli sono <b>modelli modificabili</b>: nessuno viene assegnato da solo.
          </p>
          <div className="lg-list">
            {ROLES.filter((r) => r.id !== "developer").map((r) => (
              <Link key={r.id} href={href(`/nuovo/admin/persone/ruolo/${r.id}`, ctx)} className="lg-row" style={{ minHeight: 68 }}>
                <span className="lg-body"><b>{r.name}</b><span>{r.desc}</span></span>
                <span className="lg-trail"><span className="lg-cap">{peopleWith(r.id)} {peopleWith(r.id) === 1 ? "persona" : "persone"}</span><ChevronRight size={18} aria-hidden /></span>
              </Link>
            ))}
          </div>
          <button type="button" className="lg-btn lg-btn--tinted lg-btn--block"><Plus size={18} aria-hidden /> Nuovo ruolo (da un modello)</button>
        </>
      )}

      {vista === "matrice" && (
        <>
          <p style={{ padding: "0 4px", color: "var(--lg-ink-2)", fontSize: "0.9375rem" }}>
            {ACTS.map((a) => `${a.key.toUpperCase()} ${a.label.toLowerCase()}`).join(" · ")}
          </p>
          <div className="lg-matrix-wrap">
            <table className="lg-matrix">
              <thead>
                <tr>
                  <th>Funzione</th>
                  {ROLES.map((r) => <th key={r.id}>{r.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {RES_GROUPS.flatMap((g) => g.items).map((res) => (
                  <tr key={res}>
                    <th scope="row">{RES_LABEL[res]}</th>
                    {ROLES.map((r) => {
                      const letters = r.perms[res] ?? "";
                      return <td key={r.id} data-has={letters ? "" : undefined}>{letters ? ACTS.filter((a) => letters.includes(a.key)).map((a) => a.key.toUpperCase()).join("") : "—"}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}
