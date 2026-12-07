import { LargeTitle } from "../../LargeTitle";
import { Section } from "../../Parts";
import { Denied } from "../Denied";
import { adminCtx } from "../ctx";
import { can } from "../roles";

// ANTEPRIMA GRAFICA (modello «Registro rapido»): nomi di esempio, nulla viene salvato. Stessa operazione di oggi:
// ogni atleta parte «Presente»; chi è assente può essere giustificata o no.
const ATHLETES = ["Atleta 1", "Atleta 2", "Atleta 3", "Atleta 4", "Atleta 5", "Atleta 6", "Atleta 7", "Atleta 8"];
const ABSENT: Record<string, "Giustificata" | "Non giustificata"> = { "Atleta 4": "Giustificata", "Atleta 7": "Non giustificata" };

export default async function RegistraPresenze({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  if (!can(ctx.role, "presenze", "v", ctx.team)) return <Denied ctx={ctx} />;
  const editable = can(ctx.role, "presenze", "m", ctx.team) || can(ctx.role, "presenze", "c", ctx.team);
  const mini = ctx.team === "minivolley";
  const present = ATHLETES.filter((a) => !(a in ABSENT)).length;
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <LargeTitle title="Registra presenze" eyebrow={`Allenamento ${mini ? "Minivolley" : "U14"} · lun 7 dic · 18:00`} />
      <p className="lg-note">Anteprima grafica · dati di esempio · ruolo: <b>{ctx.role.name}</b></p>
      <div className="lg-stats">
        <article className="lg-stat"><span>Presenti</span><b style={{ color: "var(--lg-green)" }}>{present}</b></article>
        <article className="lg-stat"><span>Assenti</span><b style={{ color: "var(--lg-red)" }}>{ATHLETES.length - present}</b></article>
      </div>
      <Section title="Atlete">
        <ul className="lg-list">
          {ATHLETES.map((a) => {
            const abs = ABSENT[a];
            return (
              <li key={a} className="lg-row" style={mini ? undefined : { gridTemplateColumns: "minmax(0,1fr) auto" }}>
                <span className="lg-body">
                  <b>{a}</b>
                  {!mini && abs && (
                    <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
                      <i className={`lg-chip ${abs === "Giustificata" ? "lg-chip--on" : ""}`} style={{ minHeight: 44, fontStyle: "normal" }}>Giustificata</i>
                      <i className={`lg-chip ${abs === "Non giustificata" ? "lg-chip--on" : ""}`} style={{ minHeight: 44, fontStyle: "normal" }}>Non giustificata</i>
                    </span>
                  )}
                </span>
                <label className="lg-trail">
                  <input type="checkbox" className="lg-switch" defaultChecked={!abs} disabled={!editable} aria-label={`${a}: presente`} />
                </label>
              </li>
            );
          })}
        </ul>
        {mini && <p style={{ padding: "0 4px", fontSize: "0.875rem", color: "var(--lg-ink-2)" }}>Minivolley: si tocca solo chi c&apos;era; nessuna assenza da segnare.</p>}
      </Section>
      <div className="lg-savebar">
        <button type="button" className="lg-btn lg-btn--block" disabled>{editable ? "Salva presenze" : "Sola lettura"}</button>
        <small>{editable ? "Anteprima: il salvataggio è spento" : "Il tuo ruolo può solo vedere le presenze"}</small>
      </div>
    </main>
  );
}
