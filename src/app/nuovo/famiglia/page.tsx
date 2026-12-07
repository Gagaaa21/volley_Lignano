import { Camera } from "lucide-react";
import { LargeTitle } from "../LargeTitle";
import { Section } from "../Parts";

/**
 * Pagina della famiglia 2.0 (ANTEPRIMA con dati di esempio, nessun codice vero, niente viene inviato): oggi si apre dal link
 * personale `/disponibilita/[codice]`. Due cose sole: dire «Non ci sarà» a una partita e inviare data e foto del certificato.
 */
export default function FamigliaNuovo() {
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: "max(20px, env(safe-area-inset-top))" }}>
      <LargeTitle title="Atleta 1" eyebrow="Volley Lignano · Under 15" />
      <p className="lg-note">Anteprima grafica · dati di esempio · nulla viene inviato</p>

      <Section title="Prossime partite">
        <ul className="lg-list">
          {[
            ["Mer 9 dic · 17:30", "Squadra Alfa – Lignano", true],
            ["Sab 12 dic · 15:00", "Lignano – Volley Beta", false],
          ].map(([when, what, absent]) => (
            <li key={String(what)} className="lg-row">
              <span className="lg-body"><b>{what}</b><span>{when}{absent ? " · segnalata: non ci sarà" : " · ci sarà"}</span></span>
              <label className="lg-trail" style={{ gap: 10 }}>
                <span style={{ fontSize: "0.875rem" }}>Non ci sarà</span>
                <input type="checkbox" className="lg-switch" defaultChecked={Boolean(absent)} aria-label={`Non ci sarà: ${what}`} />
              </label>
            </li>
          ))}
        </ul>
        <p style={{ padding: "0 4px", fontSize: "0.875rem", color: "var(--lg-ink-2)" }}>Chi non segnala niente ci sarà. Puoi segnalarlo o annullarlo fino alla scadenza indicata per ogni partita.</p>
      </Section>

      <Section title="Certificato medico">
        <div className="lg-list">
          <div className="lg-row"><span className="lg-body"><b>Valido</b><span>Visita del 14 ottobre · scade tra 311 giorni</span></span><span className="lg-trail"><span className="lg-cap lg-cap--win">Valido</span></span></div>
          <div className="lg-field"><label htmlFor="d">Giorno della nuova visita</label><input id="d" type="date" /></div>
        </div>
        <button type="button" className="lg-btn lg-btn--tinted lg-btn--block"><Camera size={18} aria-hidden /> Scatta o scegli la foto del certificato</button>
        <p style={{ padding: "0 4px", fontSize: "0.875rem", color: "var(--lg-ink-2)" }}>La foto la vede solo lo staff autorizzato; dopo l&apos;invio non è più visibile da qui.</p>
      </Section>
    </main>
  );
}
