import Link from "next/link";
import { ChevronLeft, Copy } from "lucide-react";
import { LargeTitle } from "../../../../LargeTitle";
import { Section } from "../../../../Parts";
import { adminCtx, href } from "../../../ctx";
import { ACTS, RES_GROUPS, RES_LABEL, ROLES, NOT_FOR_MINI } from "../../../roles";
import { NoAccess } from "../../NoAccess";
import { peopleWith } from "../../data";

export default async function RuoloEditor({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  if (ctx.role.id !== "developer") return <NoAccess ctx={ctx} />;
  const { id } = await params;
  const role = ROLES.find((r) => r.id === id && r.id !== "developer") ?? ROLES[3];
  const miniOnly = role.teams.length === 1 && role.teams[0] === "minivolley";

  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <Link href={href("/nuovo/admin/persone", ctx, { vista: "ruoli" })} className="lg-btn lg-btn--tinted" style={{ justifySelf: "start" }}>
        <ChevronLeft size={18} aria-hidden /> Ruoli
      </Link>
      <LargeTitle title={role.name} eyebrow={`Modello · ${peopleWith(role.id)} persone`} />
      <p className="lg-note">Anteprima grafica · nulla viene salvato</p>
      <div className="lg-list">
        <div className="lg-field"><label>Nome del ruolo</label><input defaultValue={role.name} aria-label="Nome del ruolo" /></div>
        <div className="lg-field"><label>Descrizione</label><input defaultValue={role.desc} aria-label="Descrizione" /></div>
        <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}><div className="lg-body"><b>Dove vale</b><span>{role.scope}</span></div></div>
      </div>

      {RES_GROUPS.filter((g) => g.title !== "Società e sistema").map((g) => (
        <Section key={g.title} title={g.title}>
          <div className="lg-list">
            {g.items.map((res) => {
              const locked = miniOnly && NOT_FOR_MINI.includes(res);
              const letters = role.perms[res] ?? "";
              return (
                <div key={res} className="lg-perm">
                  <div className="lg-perm-head"><b>{RES_LABEL[res]}</b>{locked && <span>Non esiste per il Minivolley</span>}</div>
                  <div className="lg-acts" role="group" aria-label={`Permessi: ${RES_LABEL[res]}`}>
                    {ACTS.map((a) => (
                      <span key={a.key} className="lg-act" data-on={letters.includes(a.key) ? "" : undefined} data-locked={locked ? "" : undefined} title={a.label}>
                        {a.key.toUpperCase()}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      ))}
      <p style={{ padding: "0 4px", fontSize: "0.8125rem", color: "var(--lg-ink-2)" }}>
        {ACTS.map((a) => `${a.key.toUpperCase()} = ${a.label.toLowerCase()}`).join(" · ")}. «Persone e ruoli» e «Sistema» restano sempre e solo del Developer.
      </p>
      <button type="button" className="lg-btn lg-btn--tinted lg-btn--block"><Copy size={18} aria-hidden /> Duplica come nuovo ruolo</button>
      <button type="button" className="lg-btn lg-btn--block" disabled>Salva modifiche</button>
    </main>
  );
}
