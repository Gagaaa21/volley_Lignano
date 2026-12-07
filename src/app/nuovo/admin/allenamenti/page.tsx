import { Bell } from "lucide-react";
import { LargeTitle } from "../../LargeTitle";
import { Section } from "../../Parts";
import { Denied } from "../Denied";
import { adminCtx } from "../ctx";
import { can } from "../roles";

// ANTEPRIMA GRAFICA (modello «Modulo»): gli stessi campi del modulo di oggi (titolo, luogo, colore, ripetizione, giorni, orari,
// date, note, attivo, notifica), con scelte rapide e barra «Salva» fissa. Nulla viene salvato.
export default async function NuovoAllenamento({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  if (!can(ctx.role, "allenamenti", "c", ctx.team)) return <Denied ctx={ctx} why="Il tuo ruolo può vedere gli allenamenti ma non crearne di nuovi." />;
  const notify = can(ctx.role, "allenamenti", "n", ctx.team);
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <LargeTitle title="Nuovo allenamento" eyebrow={ctx.team === "minivolley" ? "Minivolley" : "U14 · U15"} />
      <p className="lg-note">Anteprima grafica · nulla viene salvato · ruolo: <b>{ctx.role.name}</b></p>
      <Section title="Informazioni">
        <div className="lg-list">
          <div className="lg-field"><label htmlFor="t">Titolo</label><input id="t" defaultValue="Allenamento" /></div>
          <div className="lg-field"><label htmlFor="l">Luogo</label><input id="l" placeholder="Es. Palestra comunale" /></div>
        </div>
      </Section>
      <Section title="Quando">
        <div className="lg-list">
          <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}><div className="lg-body"><b>Ogni settimana nei giorni scelti</b></div></div>
          <div className="lg-days-pick" role="group" aria-label="Giorni della settimana">
            {["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"].map((d, i) => <span key={d} data-on={i === 0 || i === 2 ? "" : undefined}>{d}</span>)}
          </div>
          <div className="lg-field"><label htmlFor="s">Ora inizio</label><input id="s" type="time" defaultValue="18:00" /></div>
          <div className="lg-quickchips" aria-label="Inizio">{["17:00", "17:30", "18:00", "18:30", "19:00"].map((t) => <span key={t} data-on={t === "18:00" ? "" : undefined}>{t}</span>)}</div>
          <div className="lg-field"><label htmlFor="e">Ora fine</label><input id="e" type="time" defaultValue="19:30" /></div>
          <div className="lg-quickchips" aria-label="Durata">{["1 ora", "1 ora e mezza", "2 ore"].map((t) => <span key={t} data-on={t === "1 ora e mezza" ? "" : undefined}>{t}</span>)}</div>
        </div>
      </Section>
      <Section title="Altro">
        <div className="lg-list">
          <div className="lg-row"><span className="lg-body"><b>Allenamento attivo</b><span>Visibile nel calendario pubblico</span></span><label className="lg-trail"><input type="checkbox" className="lg-switch" defaultChecked aria-label="Attivo" /></label></div>
          <div className="lg-row"><span className="lg-body"><b style={{ display: "flex", gap: 6, alignItems: "center" }}><Bell size={15} aria-hidden /> Invia notifica push</b><span>{notify ? "A chi segue il calendario" : "Il tuo ruolo non può inviare notifiche"}</span></span><label className="lg-trail"><input type="checkbox" className="lg-switch" defaultChecked={notify} disabled={!notify} aria-label="Notifica" /></label></div>
        </div>
      </Section>
      <div className="lg-savebar"><button type="button" className="lg-btn lg-btn--block" disabled>Salva allenamento</button><small>Anteprima: il salvataggio è spento</small></div>
    </main>
  );
}
