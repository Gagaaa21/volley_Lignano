import { Check, ChevronRight, Inbox, TriangleAlert, WifiOff } from "lucide-react";
import { LargeTitle } from "../LargeTitle";
import { PublicChrome } from "../Chrome";
import { CatPill, Section } from "../Parts";

/** Libreria dei componenti e degli stati (solo anteprima): serve a controllare, in un colpo d'occhio, ogni stato dell'interfaccia. */
export default function Stati() {
  return (
    <>
      <PublicChrome />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <LargeTitle title="Stati" eyebrow="Libreria dei componenti" />

        <Section title="Pulsanti">
          <div className="lg-list">
            <div className="lg-row" style={{ gridTemplateColumns: "1fr", gap: 10 }}>
              <button type="button" className="lg-btn lg-btn--block">Normale</button>
              <button type="button" className="lg-btn lg-btn--block" aria-busy="true">Salvataggio…</button>
              <button type="button" className="lg-btn lg-btn--block" disabled>Disabilitato</button>
              <button type="button" className="lg-btn lg-btn--tinted lg-btn--block">Secondario</button>
              <button type="button" className="lg-btn lg-btn--danger lg-btn--block">Elimina</button>
            </div>
          </div>
        </Section>

        <Section title="Avvisi">
          <div className="lg-toast lg-toast--ok" role="status"><Check size={20} aria-hidden /> Salvato</div>
          <div className="lg-toast lg-toast--err" role="alert"><TriangleAlert size={20} aria-hidden /> Non sono riuscito a salvare. Riprova.</div>
        </Section>

        <Section title="Campo con errore">
          <div className="lg-list">
            <div className="lg-field"><label htmlFor="s1">Data e ora</label><input id="s1" defaultValue="" placeholder="gg/mm/aaaa" /></div>
            <div className="lg-field" data-error><label htmlFor="s2">Squadra avversaria</label><input id="s2" defaultValue="" aria-invalid /><small>Scrivi il nome della squadra avversaria.</small></div>
          </div>
        </Section>

        <Section title="Controlli">
          <div className="lg-list">
            <div className="lg-row"><span className="lg-body"><b>Interruttore</b></span><label className="lg-trail"><input type="checkbox" className="lg-switch" defaultChecked aria-label="Acceso" /></label></div>
            <div className="lg-row"><span className="lg-body"><b>Interruttore spento</b></span><label className="lg-trail"><input type="checkbox" className="lg-switch" aria-label="Spento" /></label></div>
            <div className="lg-row"><span className="lg-body"><b>Non modificabile</b><span>Puoi vedere ma non cambiare</span></span><label className="lg-trail"><input type="checkbox" className="lg-switch" defaultChecked disabled aria-label="Bloccato" /></label></div>
          </div>
          <div className="lg-chips">
            <CatPill category="U14" /><CatPill category="U15" />
            <span className="lg-cap lg-cap--win">Vinta</span><span className="lg-cap lg-cap--loss">Persa</span><span className="lg-cap lg-cap--warn">In scadenza</span><span className="lg-cap lg-cap--blue">Casa</span>
          </div>
        </Section>

        <Section title="Vuoto, errore, caricamento">
          <div className="lg-state"><span className="lg-lead lg-lead--icon lg-bg-gray"><Inbox size={24} aria-hidden /></span><h2>Niente da mostrare</h2><p>Quando ci sarà qualcosa comparirà qui.</p></div>
          <div className="lg-state"><span className="lg-lead lg-lead--icon lg-bg-orange"><WifiOff size={24} aria-hidden /></span><h2>Non riesco a collegarmi</h2><p>Riprovo da solo tra poco.</p><button type="button" className="lg-btn">Riprova</button></div>
          <div className="lg-list" aria-busy="true"><div className="lg-row"><span className="lg-skel" style={{ height: 40, width: 40 }} /><span style={{ display: "grid", gap: 6 }}><span className="lg-skel" style={{ height: 14, width: "70%" }} /><span className="lg-skel" style={{ height: 12, width: "45%" }} /></span></div></div>
        </Section>

        <Section title="Diretta: in corso">
          <div className="lg-stack" style={{ gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span className="lg-live-pill"><i /> In diretta</span><span className="lg-cap">Camera 1</span></div>
            <div className="lg-stage" style={{ aspectRatio: "16 / 9", display: "grid", placeItems: "center", color: "#fff" }}><span style={{ opacity: 0.7 }}>Video YouTube con il punteggio sopra</span></div>
            <div className="lg-list"><div className="lg-row" style={{ gridTemplateColumns: "1fr auto" }}><div className="lg-body"><b>Punteggio non allineato al video?</b><span>Se compare prima del punto, aumenta.</span></div><div className="lg-stepper"><button type="button" aria-label="Meno ritardo">−</button><output>12 s</output><button type="button" aria-label="Più ritardo">+</button></div></div></div>
          </div>
        </Section>

        <Section title="Riga con collegamento">
          <div className="lg-list"><a className="lg-row" href="#"><span className="lg-body"><b>Titolo</b><span>Descrizione di una riga</span></span><span className="lg-trail"><ChevronRight size={18} aria-hidden /></span></a></div>
        </Section>
      </main>
    </>
  );
}
