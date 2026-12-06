import Link from "next/link";
import { AlertTriangle, CalendarCheck, ClipboardCheck, Dumbbell, Plus, Radio, Users } from "lucide-react";
import { rise, Section } from "../Parts";

// Anteprima grafica: numeri e nomi sono di ESEMPIO, non vengono dal database.
const BARS = [
  { l: "Set", v: 62 },
  { l: "Ott", v: 78 },
  { l: "Nov", v: 84 },
  { l: "Dic", v: 71, now: true },
];

export default function OggiAdmin() {
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 20 }}>
      <div className="lg-title">
        <small>Lunedì 7 dicembre</small>
        <h1>Buonasera, Gaga</h1>
      </div>
      <p className="lg-note">Anteprima grafica · dati di esempio</p>

      <article className="lg-widget lg-rise" style={rise(0)} aria-label="Prossima partita">
        <div className="lg-widget-top">
          <span className="lg-cap lg-cap--glass">Prossima partita · Under 15</span>
          <span className="lg-widget-count">Tra 2 giorni</span>
        </div>
        <h2>Lignano – Squadra Alfa</h2>
        <p className="lg-widget-meta">Mercoledì 9 dicembre · 17:30 · Casa</p>
        <div className="lg-widget-actions">
          <Link href="/nuovo/admin/partite" className="lg-btn lg-btn--white">
            <Users size={18} aria-hidden /> Convocazioni
          </Link>
          <Link href="/nuovo/admin/scout" className="lg-btn lg-btn--glass">
            <Radio size={18} aria-hidden /> Scout
          </Link>
        </div>
      </article>

      <Section title="Cosa vuoi fare?">
        <nav className="lg-quick" aria-label="Azioni rapide">
          <Link href="/nuovo/admin/presenze">
            <span className="lg-lead lg-lead--icon lg-bg-green">
              <ClipboardCheck size={18} aria-hidden />
            </span>
            Registra presenze
          </Link>
          <Link href="/nuovo/admin/partite">
            <span className="lg-lead lg-lead--icon lg-bg-blue">
              <Plus size={18} aria-hidden />
            </span>
            Nuova partita
          </Link>
          <Link href="/nuovo/admin/calendario">
            <span className="lg-lead lg-lead--icon lg-bg-orange">
              <Dumbbell size={18} aria-hidden />
            </span>
            Nuovo allenamento
          </Link>
          <Link href="/nuovo/admin/diretta">
            <span className="lg-lead lg-lead--icon lg-bg-red">
              <Radio size={18} aria-hidden />
            </span>
            Live score
          </Link>
        </nav>
      </Section>

      <Section title="Da fare" href="#" more="Tutto">
        <ul className="lg-list">
          <li className="lg-row">
            <span className="lg-lead lg-lead--icon lg-bg-orange">
              <AlertTriangle size={18} aria-hidden />
            </span>
            <span className="lg-body">
              <b>3 certificati in scadenza</b>
              <span>Entro 30 giorni · avvisa le famiglie</span>
            </span>
            <span className="lg-trail">
              <span className="lg-cap lg-cap--warn">3</span>
            </span>
          </li>
          <li className="lg-row">
            <span className="lg-lead lg-lead--icon lg-bg-blue">
              <Users size={18} aria-hidden />
            </span>
            <span className="lg-body">
              <b>Convocazioni di mercoledì</b>
              <span>9 su 12 confermate</span>
            </span>
            <span className="lg-trail">
              <span className="lg-cap lg-cap--blue">9/12</span>
            </span>
          </li>
          <li className="lg-row">
            <span className="lg-lead lg-lead--icon lg-bg-green">
              <CalendarCheck size={18} aria-hidden />
            </span>
            <span className="lg-body">
              <b>Presenze di oggi</b>
              <span>Allenamento U14 · 18:00</span>
            </span>
            <span className="lg-trail">
              <span className="lg-cap">Da fare</span>
            </span>
          </li>
        </ul>
      </Section>

      <Section title="Panoramica">
        <div className="lg-stats">
          <article className="lg-stat">
            <span>Atlete</span>
            <b>58</b>
          </article>
          <article className="lg-stat">
            <span>Presenza media</span>
            <b>84%</b>
          </article>
          <article className="lg-stat">
            <span>Vinte–perse</span>
            <b>5–2</b>
          </article>
          <article className="lg-stat lg-stat--alert">
            <span>Certificati in scadenza</span>
            <b>3</b>
          </article>
        </div>
      </Section>

      <Section title="Presenze per mese">
        <div className="lg-list">
          <div className="lg-bars" role="img" aria-label="Presenze per mese: 62, 78, 84, 71 per cento">
            {BARS.map((b) => (
              <div key={b.l}>
                {b.v}%
                <i data-now={b.now ? "" : undefined} style={{ "--h": b.v } as React.CSSProperties} />
                {b.l}
              </div>
            ))}
          </div>
        </div>
      </Section>
    </main>
  );
}
