import Link from "next/link";
import { ChevronLeft, Lock } from "lucide-react";
import { LargeTitle } from "../../../LargeTitle";
import { Section } from "../../../Parts";
import { Denied } from "../../Denied";
import { adminCtx, href } from "../../ctx";
import { can } from "../../roles";

/**
 * SCHEDA ATLETA UNICA (ANTEPRIMA, dati di esempio). Oggi queste informazioni stanno in 5 posti diversi: qui sono sezioni di
 * un'unica scheda, ognuna visibile SOLO con il permesso della funzione corrispondente. Nessuna statistica di Scout: restano
 * solo Developer e fuori da questa anteprima.
 */
export default async function SchedaAtleta({ searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  const { role, team } = ctx;
  if (!can(role, "atlete", "v", team)) return <Denied ctx={ctx} />;
  const c = (res: Parameters<typeof can>[1], act: Parameters<typeof can>[2] = "v") => can(role, res, act, team);
  const sections = [
    c("presenze") && { id: "presenze", label: "Presenze" },
    c("testfisici") && { id: "test", label: "Test fisici" },
    c("certificati") && { id: "cert", label: "Certificato" },
    c("linkfamiglia") && { id: "link", label: "Link famiglia" },
    c("rubrica") && { id: "contatti", label: "Contatti" },
    c("convocazioni") && { id: "conv", label: "Convocazioni" },
  ].filter(Boolean) as { id: string; label: string }[];

  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <Link href={href("/nuovo/admin/atlete", ctx)} className="lg-btn lg-btn--tinted" style={{ justifySelf: "start" }}><ChevronLeft size={18} aria-hidden /> Atlete</Link>
      <LargeTitle title="Atleta 1" eyebrow={team === "minivolley" ? "Minivolley" : "Under 15 · maglia 7"} />
      <p className="lg-note">Anteprima grafica · dati di esempio · ruolo: <b>{role.name}</b> · vedi solo le sezioni del tuo ruolo</p>
      {sections.length > 0 && (
        <nav className="lg-tabs" aria-label="Sezioni della scheda">
          {sections.map((s, i) => <a key={s.id} href={`#${s.id}`} aria-current={i === 0}>{s.label}</a>)}
        </nav>
      )}

      {c("presenze") && (
        <Section title="Presenze">
          <div id="presenze" className="lg-list"><div className="lg-row"><span className="lg-body"><b>86% di presenza</b><span>19 allenamenti su 22 · 2 assenze giustificate</span></span><span className="lg-trail"><span className="lg-cap lg-cap--win">Ottima</span></span></div></div>
        </Section>
      )}
      {c("testfisici") && (
        <Section title="Test fisici">
          <div id="test" className="lg-list">
            <div className="lg-row"><span className="lg-body"><b>Squat Jump</b><span>Ultimo test · 27 novembre</span></span><span className="lg-trail"><strong>32,5</strong> cm</span></div>
            <div className="lg-row"><span className="lg-body"><b>Peso</b><span>Ultimo test · 27 novembre</span></span><span className="lg-trail"><strong>48</strong> kg</span></div>
          </div>
        </Section>
      )}
      {c("certificati") && (
        <Section title="Certificato medico">
          <div id="cert" className="lg-list"><div className="lg-row"><span className="lg-body"><b>Valido <Lock size={13} className="lg-lock" aria-label="Dati delicati" /></b><span>Visita del 14 ottobre · scade tra 311 giorni</span></span><span className="lg-trail"><span className="lg-cap lg-cap--win">Valido</span></span></div>
            {c("certificati", "m") && <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}><button type="button" className="lg-btn lg-btn--tinted lg-btn--block">Inserisci data e foto</button></div>}
          </div>
        </Section>
      )}
      {c("linkfamiglia") && (
        <Section title="Link famiglia">
          <div id="link" className="lg-list"><div className="lg-row" style={{ gridTemplateColumns: "1fr" }}><div className="lg-body"><b>Link personale e segreto</b><span>Per segnalare le assenze e caricare il certificato</span></div></div>
            <div className="lg-row" style={{ gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button type="button" className="lg-btn lg-btn--tinted">Copia link</button>
              {c("rubrica") ? <button type="button" className="lg-btn lg-btn--tinted">WhatsApp</button> : <button type="button" className="lg-btn lg-btn--tinted" disabled aria-disabled>WhatsApp</button>}
            </div>
            {!c("rubrica") && <p className="lg-empty" style={{ textAlign: "left", paddingTop: 0 }}>Senza il permesso «Rubrica genitori» non si apre WhatsApp sul numero del genitore.</p>}
          </div>
        </Section>
      )}
      {c("rubrica") && (
        <Section title="Contatti dei genitori">
          <div id="contatti" className="lg-list"><div className="lg-row"><span className="lg-body"><b>Contatto 1 <Lock size={13} className="lg-lock" aria-label="Dati delicati" /></b><span>Nessun numero inserito (esempio)</span></span></div></div>
        </Section>
      )}
      {c("convocazioni") && (
        <Section title="Convocazioni">
          <div id="conv" className="lg-list"><div className="lg-row"><span className="lg-body"><b>Lignano – Volley Delta</b><span>3 dicembre · convocata</span></span></div></div>
        </Section>
      )}
      {sections.length === 0 && <div className="lg-state"><h2>Nessuna informazione disponibile</h2><p>Il tuo ruolo vede l&apos;anagrafica ma nessuna delle sezioni collegate.</p></div>}
    </main>
  );
}
