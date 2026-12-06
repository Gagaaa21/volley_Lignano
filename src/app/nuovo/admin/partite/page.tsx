import Link from "next/link";
import { Download, MapPin, Pencil } from "lucide-react";
import { TopBar } from "../TopBar";

// Anteprima grafica: nomi e punteggi sono di ESEMPIO, non vengono dal database.
const SETS = [
  { us: 25, them: 19 },
  { us: 25, them: 21 },
  { us: 22, them: 25 },
  { us: 25, them: 17 },
];

const ROSTER = [
  { n: 1, name: "Atleta 1", role: "Palleggio", cert: "ok", called: true },
  { n: 4, name: "Atleta 2", role: "Opposto", cert: "ok", called: true },
  { n: 6, name: "Atleta 3", role: "Schiacciatrice", cert: "scade", called: true },
  { n: 7, name: "Atleta 4", role: "Centrale", cert: "ok", called: true },
  { n: 9, name: "Atleta 5", role: "Libero", cert: "ok", called: false },
  { n: 11, name: "Atleta 6", role: "Schiacciatrice", cert: "scaduto", called: false },
  { n: 12, name: "Atleta 7", role: "Centrale", cert: "ok", called: true },
  { n: 14, name: "Atleta 8", role: "Palleggio", cert: "ok", called: true },
];

const CERT = {
  ok: { label: "Valido", cls: "lg-pill--win" },
  scade: { label: "In scadenza", cls: "lg-pill--volt" },
  scaduto: { label: "Scaduto", cls: "lg-pill--loss" },
} as const;

export default function MatchDetailPreview() {
  const won = SETS.filter((s) => s.us > s.them).length;
  const lost = SETS.length - won;
  return (
    <>
      <TopBar title="Partita" />
      <div className="lg-content">
        <p className="lg-ribbon">Anteprima grafica · dati di esempio</p>

        <section className="lg-spot" aria-label="Riepilogo">
          <span className="lg-pill lg-pill--volt">Campionato · Under 15 · Casa</span>
          <h2>
            Lignano {won}–{lost} Volley Delta
          </h2>
          <p className="lg-spot-meta" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            Sabato 3 dicembre · 17:30 · <MapPin size={14} aria-hidden /> Palestra comunale
          </p>
          <div className="lg-spot-actions">
            <Link href="#" className="lg-btn lg-btn--volt lg-btn--sm">
              <Pencil size={16} aria-hidden /> Modifica
            </Link>
            <Link href="#" className="lg-btn lg-btn--ghost lg-btn--sm">
              <Download size={16} aria-hidden /> Tabellino PDF
            </Link>
          </div>
        </section>

        <nav className="lg-tabs" aria-label="Sezioni della partita">
          <a href="#" aria-current="true">
            Panoramica
          </a>
          <a href="#">Convocate</a>
          <a href="#">Scout</a>
          <a href="#">Trasferta</a>
          <a href="#">Pronostici</a>
        </nav>

        <section className="lg-card lg-panel" aria-label="Set per set">
          <header>
            <h2>Set per set</h2>
          </header>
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
        </section>

        <section className="lg-card lg-panel" aria-label="Convocate">
          <header>
            <h2>Convocate · {ROSTER.filter((r) => r.called).length} su {ROSTER.length}</h2>
            <span className="lg-pill lg-pill--blue">Esempio</span>
          </header>
          <div className="lg-table-wrap">
            <table className="lg-data">
              <thead>
                <tr>
                  <th>Conv.</th>
                  <th>N°</th>
                  <th>Atleta</th>
                  <th>Ruolo</th>
                  <th>Certificato</th>
                </tr>
              </thead>
              <tbody>
                {ROSTER.map((r) => (
                  <tr key={r.n}>
                    <td>
                      <input type="checkbox" className="lg-check" defaultChecked={r.called} aria-label={`Convoca ${r.name}`} />
                    </td>
                    <td>
                      <span className="lg-jersey">{r.n}</span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{r.name}</td>
                    <td style={{ color: "var(--lg-ink-2)" }}>{r.role}</td>
                    <td>
                      <span className={`lg-pill ${CERT[r.cert as keyof typeof CERT].cls}`}>{CERT[r.cert as keyof typeof CERT].label}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
