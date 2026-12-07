import Link from "next/link";
import { ChevronLeft, ChevronRight, FileDown, Lock, Pencil } from "lucide-react";
import { LargeTitle } from "../../LargeTitle";
import { Section } from "../../Parts";
import { adminCtx, href } from "../ctx";
import { can, type Res } from "../roles";

// ANTEPRIMA GRAFICA: nomi e punteggi sono di ESEMPIO. La pagina partita è il CENTRO: ogni scheda è un collegamento a uno strumento
// che esiste già (nessuna copia), e compare solo se il ruolo ha il permesso.
const SETS = [{ us: 25, them: 19 }, { us: 25, them: 21 }, { us: 22, them: 25 }, { us: 25, them: 17 }];
const ROSTER = [
  { n: 1, name: "Atleta 1", role: "Palleggio", called: true, flag: "" },
  { n: 4, name: "Atleta 2", role: "Opposto", called: true, flag: "" },
  { n: 6, name: "Atleta 3", role: "Schiacciatrice", called: true, flag: "Certificato in scadenza" },
  { n: 9, name: "Atleta 4", role: "Libero", called: false, flag: "Non ci sarà (malata)" },
  { n: 12, name: "Atleta 5", role: "Centrale", called: true, flag: "" },
];

export default async function PartitaHub({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const ctx = adminCtx(params);
  const { role, team } = ctx;
  const c = (res: Res, act: Parameters<typeof can>[2] = "v") => can(role, res, act, team);

  if (!c("partite")) {
    return (
      <main className="lg-col lg-page" style={{ paddingTop: 80 }}>
        <div className="lg-state" data-no-access>
          <span className="lg-lead lg-lead--icon lg-bg-gray"><Lock size={22} aria-hidden /></span>
          <h2>Non hai accesso a questa pagina</h2>
          <p>{team === "minivolley" ? "Il Minivolley non ha partite di campionato." : "Il tuo ruolo non comprende le partite. Se ti serve, chiedi al Developer."}</p>
          <Link href={href("/nuovo/admin", ctx)} className="lg-btn">Torna a Oggi</Link>
        </div>
      </main>
    );
  }

  const tabs = [
    { key: "panoramica", label: "Panoramica", ok: true },
    { key: "convocate", label: "Convocate", ok: c("convocazioni") },
    { key: "formazioni", label: "Formazioni", ok: c("formazioni") },
    { key: "assenze", label: "Assenze", ok: c("assenze") },
    { key: "trasferta", label: "Trasferta", ok: c("trasferte") },
    { key: "scout", label: "Scout", ok: c("scout") },
    { key: "live", label: "Live score", ok: c("livescore") },
    { key: "documenti", label: "Documenti", ok: c("partite", "x") || c("convocazioni", "x") },
    { key: "pronostico", label: "Pronostico", ok: c("pronostici") },
  ].filter((t) => t.ok);
  const reqTab = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const tab = tabs.find((t) => t.key === reqTab)?.key ?? "panoramica";
  const won = SETS.filter((s) => s.us > s.them).length;

  const link = (title: string, desc: string, to: string) => (
    <Link href={href(to, ctx)} className="lg-row">
      <span className="lg-body"><b>{title}</b><span>{desc}</span></span>
      <span className="lg-trail"><ChevronRight size={18} aria-hidden /></span>
    </Link>
  );

  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <Link href={href("/nuovo/admin", ctx)} className="lg-btn lg-btn--tinted" style={{ justifySelf: "start" }}>
        <ChevronLeft size={18} aria-hidden /> Oggi
      </Link>
      <LargeTitle title="Lignano – Volley Delta" eyebrow="Campionato · Under 15 · Casa" />
      <p className="lg-note">Anteprima grafica · dati di esempio · ruolo: <b>{role.name}</b></p>

      <article className="lg-widget" aria-label="Risultato">
        <div className="lg-widget-top">
          <span className="lg-cap lg-cap--glass">Vinta</span>
          <span className="lg-widget-count">Sabato 3 dicembre · 17:30</span>
        </div>
        <h2 style={{ fontSize: "3rem" }}>{won}–{SETS.length - won}</h2>
        <p className="lg-widget-meta">Palestra comunale</p>
        {c("partite", "m") && (
          <div className="lg-widget-actions">
            <Link href="#" className="lg-btn lg-btn--white"><Pencil size={18} aria-hidden /> Modifica</Link>
          </div>
        )}
      </article>

      <nav className="lg-tabs" aria-label="Sezioni della partita">
        {tabs.map((t) => (
          <Link key={t.key} href={href("/nuovo/admin/partite", ctx, { tab: t.key })} aria-current={tab === t.key} scroll={false} prefetch={false}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "panoramica" && (
        <Section title="Set per set">
          <div className="lg-list">
            <div className="lg-sets">
              {SETS.map((s, i) => (
                <div key={i} className={`lg-set ${s.us > s.them ? "lg-set--won" : "lg-set--lost"}`}>
                  <small>Set {i + 1}</small>
                  <b>{s.us}–{s.them}</b>
                </div>
              ))}
            </div>
          </div>
        </Section>
      )}

      {tab === "convocate" && (
        <Section title={`Convocate · ${ROSTER.filter((r) => r.called).length} su ${ROSTER.length}`}>
          <ul className="lg-list">
            {ROSTER.map((r) => (
              <li key={r.n} className="lg-row">
                <span className="lg-lead lg-lead--match"><b>{r.n}</b></span>
                <span className="lg-body">
                  <b>{r.name}</b>
                  <span>{r.role}{r.flag ? ` · ${r.flag}` : ""}</span>
                </span>
                <label className="lg-trail">
                  <input type="checkbox" className="lg-switch" defaultChecked={r.called} disabled={!c("convocazioni", "m")} aria-label={`Convoca ${r.name}`} />
                </label>
              </li>
            ))}
          </ul>
          {!c("convocazioni", "m") && <p style={{ padding: "0 4px", fontSize: "0.875rem", color: "var(--lg-ink-2)" }}>Puoi vedere le convocate ma non modificarle.</p>}
        </Section>
      )}

      {tab === "assenze" && (
        <Section title="Chi non ci sarà">
          <ul className="lg-list">
            <li className="lg-row">
              <span className="lg-body"><b>Atleta 4</b><span>Segnalata dalla famiglia · malata</span></span>
              <span className="lg-trail"><span className="lg-cap lg-cap--warn">Assente</span></span>
            </li>
          </ul>
          {c("assenze", "m") && <button type="button" className="lg-btn lg-btn--tinted lg-btn--block">Segna un&apos;assenza</button>}
        </Section>
      )}

      {tab === "documenti" && (
        <Section title="Documenti di questa partita">
          <ul className="lg-list">
            {c("convocazioni", "x") && (
              <li className="lg-row"><span className="lg-lead lg-lead--icon lg-bg-blue"><FileDown size={18} aria-hidden /></span><span className="lg-body"><b>Convocazioni (PDF)</b><span>Da mandare a famiglie e atlete</span></span><span className="lg-trail"><ChevronRight size={18} aria-hidden /></span></li>
            )}
            {c("formazioni", "x") && (
              <li className="lg-row"><span className="lg-lead lg-lead--icon lg-bg-navy"><FileDown size={18} aria-hidden /></span><span className="lg-body"><b>Formazioni (PDF)</b><span>Solo staff</span></span><span className="lg-trail"><ChevronRight size={18} aria-hidden /></span></li>
            )}
            {c("scout", "x") && (
              <li className="lg-row"><span className="lg-lead lg-lead--icon lg-bg-green"><FileDown size={18} aria-hidden /></span><span className="lg-body"><b>Tabellino Scout (PDF)</b><span>Statistiche di squadra</span></span><span className="lg-trail"><ChevronRight size={18} aria-hidden /></span></li>
            )}
            {c("trasferte", "x") && (
              <li className="lg-row"><span className="lg-lead lg-lead--icon lg-bg-gray"><FileDown size={18} aria-hidden /></span><span className="lg-body"><b>Riepilogo trasferta (PDF)</b><span>Dati delicati</span></span><span className="lg-trail"><ChevronRight size={18} aria-hidden /></span></li>
            )}
          </ul>
        </Section>
      )}

      {["formazioni", "trasferta", "scout", "live", "pronostico"].includes(tab) && (
        <Section title={tabs.find((t) => t.key === tab)?.label ?? ""}>
          <div className="lg-list">
            {tab === "formazioni" && link("Formazioni a 5 set", "Si apre lo strumento esistente, già su questa partita", "/nuovo/admin/partite")}
            {tab === "trasferta" && link("Mezzi e passaggi", "Si apre la trasferta di questa partita", "/nuovo/admin/trasferte")}
            {tab === "scout" && link("Segna la partita", "Livello Base / Con ricezioni, tabellino e diretta", "/nuovo/admin/scout")}
            {tab === "live" && link("Tabellone punteggio", "Live score collegato a questa partita", "/nuovo/admin/diretta")}
            {tab === "pronostico" && link("Pronostico dei set", "Il gioco dello staff su questa partita", "/nuovo/admin/pronostici")}
          </div>
          <p style={{ padding: "0 4px", fontSize: "0.875rem", color: "var(--lg-ink-2)" }}>Un collegamento, non una copia: la funzione resta una sola.</p>
        </Section>
      )}
    </main>
  );
}
