import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarCheck, ClipboardCheck, Dumbbell, Radio, Trophy, Users } from "lucide-react";
import { TopBar } from "./TopBar";

// Anteprima grafica: i numeri e i nomi sono di ESEMPIO, non vengono dal database.
const BARS = [
  { l: "Set", v: 62 },
  { l: "Ott", v: 78 },
  { l: "Nov", v: 84 },
  { l: "Dic", v: 71 },
  { l: "Gen", v: 90 },
  { l: "Feb", v: 86 },
];

export default function DashboardPreview() {
  return (
    <>
      <TopBar title="Dashboard" />
      <div className="lg-content">
        <p className="lg-ribbon">Anteprima grafica · dati di esempio</p>

        <section className="lg-spot lg-rise" aria-label="Prossima partita">
          <span className="lg-pill lg-pill--volt">Tra 2 giorni · Under 15</span>
          <h2>Lignano – Squadra Alfa</h2>
          <p className="lg-spot-meta">Mercoledì 9 dicembre · 17:30 · Palestra comunale · Casa</p>
          <div className="lg-spot-actions">
            <Link href="/nuovo/admin/partite" className="lg-btn lg-btn--volt">
              <Users size={18} aria-hidden /> Convocazioni
            </Link>
            <Link href="/nuovo/admin/scout" className="lg-btn lg-btn--ghost">
              <Radio size={18} aria-hidden /> Scout e diretta
            </Link>
          </div>
        </section>

        <section className="lg-tiles" aria-label="Numeri">
          <article className="lg-card lg-tile">
            <Users size={18} aria-hidden style={{ color: "var(--lg-blue-600)" }} />
            <b>58</b>
            <small>Atlete in rosa</small>
          </article>
          <article className="lg-card lg-tile">
            <ClipboardCheck size={18} aria-hidden style={{ color: "var(--lg-blue-600)" }} />
            <b>84%</b>
            <small>Presenza media</small>
          </article>
          <article className="lg-card lg-tile">
            <Trophy size={18} aria-hidden style={{ color: "var(--lg-blue-600)" }} />
            <b>5–2</b>
            <small>Vinte–perse</small>
          </article>
          <article className="lg-card lg-tile lg-tile--alert">
            <AlertTriangle size={18} aria-hidden />
            <b>3</b>
            <small>Certificati in scadenza</small>
          </article>
        </section>

        <div className="lg-cols">
          <section className="lg-card lg-panel" aria-label="Presenze">
            <header>
              <h2>Presenze agli allenamenti</h2>
              <Link href="/nuovo/admin/presenze" className="lg-btn lg-btn--line lg-btn--sm">
                Dettaglio <ArrowRight size={14} aria-hidden />
              </Link>
            </header>
            <div className="lg-bars" role="img" aria-label="Presenze per mese: 62, 78, 84, 71, 90, 86 per cento">
              {BARS.map((b) => (
                <div key={b.l}>
                  <span>{b.v}%</span>
                  <i style={{ "--h": b.v } as React.CSSProperties} />
                  {b.l}
                </div>
              ))}
            </div>
          </section>

          <div style={{ display: "grid", gap: 20 }}>
            <section className="lg-card lg-panel" aria-label="Oggi">
              <header>
                <h2>Oggi</h2>
                <span className="lg-pill lg-pill--blue">Lun 7 dic</span>
              </header>
              <ul className="lg-rows">
                <li>
                  <span className="lg-ico lg-ico--blue">
                    <Dumbbell size={18} aria-hidden />
                  </span>
                  <span className="grow">
                    <strong>Allenamento U14</strong>
                    <small>18:00 – 19:30 · Palestra comunale</small>
                  </span>
                </li>
                <li>
                  <span className="lg-ico">
                    <CalendarCheck size={18} aria-hidden />
                  </span>
                  <span className="grow">
                    <strong>Registra le presenze</strong>
                    <small>Da fare dopo l’allenamento</small>
                  </span>
                </li>
              </ul>
            </section>

            <section className="lg-card lg-panel" aria-label="Da fare">
              <header>
                <h2>Da fare</h2>
              </header>
              <ul className="lg-rows">
                <li>
                  <span className="lg-ico lg-ico--warn">
                    <AlertTriangle size={18} aria-hidden />
                  </span>
                  <span className="grow">
                    <strong>3 certificati scadono entro 30 giorni</strong>
                    <small>Avvisa le famiglie</small>
                  </span>
                </li>
                <li>
                  <span className="lg-ico lg-ico--blue">
                    <Users size={18} aria-hidden />
                  </span>
                  <span className="grow">
                    <strong>Convocazioni di mercoledì</strong>
                    <small>9 su 12 confermate</small>
                  </span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
