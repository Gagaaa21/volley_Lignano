import Link from "next/link";
import { ChevronLeft, Plus } from "lucide-react";
import { LargeTitle } from "../../../../LargeTitle";
import { Section } from "../../../../Parts";
import { adminCtx, href } from "../../../ctx";
import { ROLES, can, type Role } from "../../../roles";
import { NoAccess } from "../../NoAccess";
import { PEOPLE, roleName } from "../../data";

export default async function PersonaDettaglio({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  if (ctx.role.id !== "developer") return <NoAccess ctx={ctx} />;
  const { id } = await params;
  const person = PEOPLE.find((p) => p.id === id) ?? PEOPLE[0];
  const roles = person.roles.map((r) => ROLES.find((x) => x.id === r)!).filter(Boolean) as Role[];
  const summary = (res: Parameters<typeof can>[1]) => roles.some((r) => can(r, res, "v", r.teams[0]));

  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <Link href={href("/nuovo/admin/persone", ctx)} className="lg-btn lg-btn--tinted" style={{ justifySelf: "start" }}>
        <ChevronLeft size={18} aria-hidden /> Persone e ruoli
      </Link>
      <LargeTitle title={person.label} eyebrow="Persona di esempio" />
      <p className="lg-note">Anteprima grafica · nulla viene salvato</p>

      <Section title="Ruoli (si sommano)">
        <div className="lg-list">
          <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}>
            <div className="lg-chips">
              {ROLES.filter((r) => r.id !== "developer").map((r) => (
                <span key={r.id} className={`lg-chip ${person.roles.includes(r.id) ? "lg-chip--on" : ""}`} aria-pressed={person.roles.includes(r.id)}>{r.name}</span>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section title="Squadre e categorie">
        <div className="lg-list">
          <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}>
            <div className="lg-chips">
              {["U14·U15", "Minivolley"].map((t) => <span key={t} className={`lg-chip ${person.teams.includes(t) ? "lg-chip--on" : ""}`}>{t}</span>)}
              {["U14", "U15"].map((t) => <span key={t} className={`lg-chip ${person.categories.includes(t) ? "lg-chip--on" : ""}`}>Categoria {t}</span>)}
            </div>
          </div>
        </div>
      </Section>

      <Section title="Eccezioni individuali">
        <div className="lg-list">
          {person.exceptions.length === 0 && <p className="lg-empty">Nessuna eccezione: vale solo quanto dicono i ruoli.</p>}
          {person.exceptions.map((e) => (
            <div key={e.res + e.act} className="lg-row">
              <span className="lg-body"><b>{e.res} · {e.act}</b><span>{e.note}</span></span>
              <span className="lg-trail"><span className={`lg-cap ${e.effect === "nega" ? "lg-cap--loss" : "lg-cap--win"}`}>{e.effect === "nega" ? "Nega" : "Concede"}</span></span>
            </div>
          ))}
        </div>
        <button type="button" className="lg-btn lg-btn--tinted lg-btn--block"><Plus size={18} aria-hidden /> Aggiungi un&apos;eccezione</button>
        <p style={{ padding: "0 4px", fontSize: "0.8125rem", color: "var(--lg-ink-2)" }}>Se un ruolo concede e un&apos;eccezione nega, <b>vince sempre «nega»</b>.</p>
      </Section>

      <Section title="Che cosa vedrà nell'app">
        <div className="lg-list">
          {(["partite", "presenze", "scout", "testfisici", "certificati", "trasferte"] as const).map((res) => (
            <div key={res} className="lg-row">
              <span className="lg-body"><b>{res === "testfisici" ? "Test fisici" : res.charAt(0).toUpperCase() + res.slice(1)}</b></span>
              <span className="lg-trail"><span className={`lg-cap ${summary(res) ? "lg-cap--win" : ""}`}>{summary(res) ? "Visibile" : "Nascosto"}</span></span>
            </div>
          ))}
        </div>
        <Link href={`/nuovo/admin?ruolo=${person.roles[0]}`} className="lg-btn lg-btn--tinted lg-btn--block">Vedi l&apos;area come {roleName(person.roles[0])}</Link>
      </Section>

      <div className="lg-list">
        <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}>
          <div className="lg-body"><b>Salvataggio</b><span>Ogni modifica è registrata (chi, quando, cosa) e vale subito, senza che la persona debba riaccedere.</span></div>
        </div>
      </div>
      <button type="button" className="lg-btn lg-btn--block" disabled>Salva modifiche</button>
    </main>
  );
}
