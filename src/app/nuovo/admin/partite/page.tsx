import { ChevronLeft, Download, Pencil } from "lucide-react";
import Link from "next/link";
import { Section } from "../../Parts";

// Anteprima grafica: nomi e punteggi sono di ESEMPIO, non vengono dal database.
const SETS = [
  { us: 25, them: 19 },
  { us: 25, them: 21 },
  { us: 22, them: 25 },
  { us: 25, them: 17 },
];
const ROSTER = [
  { n: 1, name: "Atleta 1", role: "Palleggio", called: true, cert: "ok" },
  { n: 4, name: "Atleta 2", role: "Opposto", called: true, cert: "ok" },
  { n: 6, name: "Atleta 3", role: "Schiacciatrice", called: true, cert: "scade" },
  { n: 7, name: "Atleta 4", role: "Centrale", called: true, cert: "ok" },
  { n: 9, name: "Atleta 5", role: "Libero", called: false, cert: "ok" },
  { n: 11, name: "Atleta 6", role: "Schiacciatrice", called: false, cert: "scaduto" },
  { n: 12, name: "Atleta 7", role: "Centrale", called: true, cert: "ok" },
  { n: 14, name: "Atleta 8", role: "Palleggio", called: true, cert: "ok" },
];

export default function PartitaPreview() {
  const won = SETS.filter((s) => s.us > s.them).length;
  const lost = SETS.length - won;
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <Link href="/nuovo/admin" className="lg-btn lg-btn--tinted" style={{ justifySelf: "start", minHeight: 40 }}>
        <ChevronLeft size={18} aria-hidden /> Oggi
      </Link>
      <div className="lg-title">
        <small>Campionato · Under 15 · Casa</small>
        <h1>Lignano – Volley Delta</h1>
      </div>
      <p className="lg-note">Anteprima grafica · dati di esempio</p>

      <article className="lg-widget" aria-label="Risultato">
        <div className="lg-widget-top">
          <span className="lg-cap lg-cap--glass">Vinta</span>
          <span className="lg-widget-count">Sabato 3 dicembre · 17:30</span>
        </div>
        <h2 style={{ fontSize: "3rem" }}>
          {won}–{lost}
        </h2>
        <p className="lg-widget-meta">Palestra comunale</p>
        <div className="lg-widget-actions">
          <Link href="#" className="lg-btn lg-btn--white">
            <Pencil size={18} aria-hidden /> Modifica
          </Link>
          <Link href="#" className="lg-btn lg-btn--glass">
            <Download size={18} aria-hidden /> Tabellino
          </Link>
        </div>
      </article>

      <nav className="lg-seg" aria-label="Sezioni della partita">
        <a href="#" aria-current="true">
          Convocate
        </a>
        <a href="#">Set</a>
        <a href="#">Scout</a>
      </nav>

      <Section title={`Convocate · ${ROSTER.filter((r) => r.called).length} su ${ROSTER.length}`}>
        <ul className="lg-list">
          {ROSTER.map((r) => (
            <li key={r.n} className="lg-row">
              <span className="lg-lead lg-lead--match">
                <b>{r.n}</b>
              </span>
              <span className="lg-body">
                <b>{r.name}</b>
                <span>
                  {r.role}
                  {r.cert === "scade" ? " · certificato in scadenza" : r.cert === "scaduto" ? " · certificato scaduto" : ""}
                </span>
              </span>
              <label className="lg-trail">
                <input type="checkbox" className="lg-switch" defaultChecked={r.called} aria-label={`Convoca ${r.name}`} />
              </label>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Set per set">
        <div className="lg-list">
          <div className="lg-sets">
            {SETS.map((s, i) => (
              <div key={i} className={`lg-set ${s.us > s.them ? "lg-set--won" : "lg-set--lost"}`}>
                <small>Set {i + 1}</small>
                <b>
                  {s.us}–{s.them}
                </b>
              </div>
            ))}
          </div>
        </div>
      </Section>
    </main>
  );
}
