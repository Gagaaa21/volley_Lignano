import Link from "next/link";
import { AlertTriangle, Binoculars, Bus, CalendarPlus, ClipboardCheck, ClipboardList, Swords, Users, CalendarX2, CalendarDays } from "lucide-react";
import { LargeTitle } from "../LargeTitle";
import { rise, Section } from "../Parts";
import { adminCtx, href } from "./ctx";
import { can } from "./roles";

// ANTEPRIMA GRAFICA: nomi e numeri sono di ESEMPIO (non vengono dal database). I BLOCCHI sono quelli della dashboard vera di oggi:
// prossima partita con le sue scorciatoie, azioni rapide (Nuovo allenamento / Nuova partita / Nuova scheda), avviso certificati,
// «Oggi», «Prossimi impegni», «Da registrare» e i quattro conteggi. Ognuno compare solo se il ruolo può usarlo.

export default async function OggiAdmin({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  const { role, team } = ctx;
  const mini = team === "minivolley";
  const c = (res: Parameters<typeof can>[1], act: Parameters<typeof can>[2] = "v") => can(role, res, act, team);

  const showMatch = !mini && c("partite");
  const quick = [
    c("allenamenti", "c") && { label: "Nuovo allenamento", icon: CalendarPlus, color: "lg-bg-orange", to: "/nuovo/admin/allenamenti" },
    !mini && c("partite", "c") && { label: "Nuova partita", icon: Swords, color: "lg-bg-blue", to: "/nuovo/admin/partite" },
    c("schede", "c") && { label: "Nuova scheda", icon: ClipboardList, color: "lg-bg-teal", to: "/nuovo/admin/schede" },
  ].filter(Boolean) as { label: string; icon: typeof Users; color: string; to: string }[];
  const showUpcoming = c("allenamenti") || showMatch;
  const toRecord = c("presenze", "c");
  const tiles = [
    c("allenamenti") && { label: "Allenamenti attivi", value: mini ? 4 : 18 },
    showMatch && { label: "Partite in calendario", value: 20 },
    c("atlete") && { label: "Atlete attive", value: mini ? 36 : 22 },
    c("presenze") && { label: "Presenze da registrare", value: mini ? 1 : 2 },
  ].filter(Boolean) as { label: string; value: number }[];
  const showCerts = !mini && c("certificati");

  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <LargeTitle title="Buonasera" eyebrow="Lunedì 7 dicembre" />
      <p className="lg-note">
        Anteprima grafica · dati di esempio · stai vedendo l&apos;area come <b>{role.name}</b>
        {mini ? " (Minivolley)" : ""}
      </p>

      {showMatch ? (
        <article className="lg-widget lg-rise" style={rise(0)} aria-label="Prossima partita" data-dashboard-next-match>
          <div className="lg-widget-top">
            <span className="lg-cap lg-cap--glass">Prossima partita · Under 15 · Trasferta</span>
            <span className="lg-widget-count">Tra 2 giorni</span>
          </div>
          <h2>Squadra Alfa – Lignano</h2>
          <p className="lg-widget-meta">Mercoledì 9 dicembre · 17:30</p>
          <div className="lg-widget-actions">
            {c("convocazioni") && (
              <Link href={href("/nuovo/admin/partite", ctx)} className="lg-btn lg-btn--white">
                <Users size={18} aria-hidden /> Convocazioni
              </Link>
            )}
            {c("assenze") && (
              <Link href={href("/nuovo/admin/partite", ctx, { tab: "assenze" })} className="lg-btn lg-btn--glass">
                <CalendarX2 size={18} aria-hidden /> Assenze (3)
              </Link>
            )}
            {c("trasferte") && (
              <Link href={href("/nuovo/admin/partite", ctx, { tab: "trasferta" })} className="lg-btn lg-btn--glass">
                <Bus size={18} aria-hidden /> Trasferta
              </Link>
            )}
            {c("scout") && (
              <Link href={href("/nuovo/admin/partite", ctx, { tab: "scout" })} className="lg-btn lg-btn--glass">
                <Binoculars size={18} aria-hidden /> Scout
              </Link>
            )}
          </div>
        </article>
      ) : mini && c("allenamenti") ? (
        <article className="lg-widget lg-rise" style={rise(0)} aria-label="Prossimo impegno">
          <div className="lg-widget-top">
            <span className="lg-cap lg-cap--glass">Prossimo torneo</span>
            <span className="lg-widget-count">Tra 6 giorni</span>
          </div>
          <h2>Torneo di esempio</h2>
          <p className="lg-widget-meta">Sabato 13 dicembre · 09:30–12:30</p>
        </article>
      ) : null}

      {quick.length > 0 && (
        <Section title="Crea">
          <nav className="lg-quick" aria-label="Azioni rapide" data-dashboard-quick>
            {quick.map((q) => (
              <Link key={q.label} href={href(q.to, ctx)}>
                <span className={`lg-lead lg-lead--icon ${q.color}`}><q.icon size={18} aria-hidden /></span>
                {q.label}
              </Link>
            ))}
          </nav>
        </Section>
      )}

      {showCerts && (
        <Link href={href("/nuovo/admin/certificati", ctx)} className="lg-list" data-dashboard-certificates>
          <span className="lg-row">
            <span className="lg-lead lg-lead--icon lg-bg-orange"><AlertTriangle size={18} aria-hidden /></span>
            <span className="lg-body"><b>3 certificati scadono entro un mese</b><span>Avvisa le famiglie</span></span>
            <span className="lg-trail"><span className="lg-cap lg-cap--warn">3</span></span>
          </span>
        </Link>
      )}

      <div className="lg-split">
        <div className="lg-stack">
          {(c("allenamenti") || toRecord) && (
            <Section title="Oggi">
              <div className="lg-list" data-dashboard-today>
                <div className="lg-row">
                  <span className="lg-lead lg-lead--icon lg-bg-orange"><CalendarDays size={18} aria-hidden /></span>
                  <span className="lg-body"><b>Allenamento {mini ? "Minivolley" : "U14"}</b><span>18:00 – 19:30 · Palestra comunale</span></span>
                  {toRecord && (
                    <span className="lg-trail">
                      <Link href={href("/nuovo/admin/presenze", ctx)} className="lg-cap lg-cap--blue" style={{ minHeight: 44, padding: "0 14px" }}>
                        <ClipboardCheck size={16} aria-hidden /> Registra
                      </Link>
                    </span>
                  )}
                </div>
              </div>
            </Section>
          )}
          {showUpcoming && (
            <Section title="Prossimi impegni" href={href("/nuovo/admin/allenamenti", ctx)} more="Calendario">
              <div className="lg-list">
                {[
                  ["8", "mar", "Allenamento", "17:30"],
                  ...(showMatch ? [["9", "mer", "Squadra Alfa – Lignano", "17:30"]] : []),
                  ["10", "gio", "Allenamento", "18:00"],
                ].map(([d, w, t, h]) => (
                  <div key={d + t} className="lg-row">
                    <span className={`lg-lead ${t.includes("–") ? "lg-lead--match" : ""}`}><div><b>{d}</b><span>{w}</span></div></span>
                    <span className="lg-body"><b>{t}</b><span>Palestra comunale</span></span>
                    <span className="lg-trail"><strong>{h}</strong></span>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
        <div className="lg-stack">
          {toRecord && (
            <Section title="Da registrare" href={href("/nuovo/admin/presenze", ctx)} more="Presenze">
              <div className="lg-list">
                <p className="lg-empty" style={{ textAlign: "left", paddingBottom: 0, fontSize: "0.8125rem" }}>Ultimi 21 giorni</p>
                {[["Allenamento", "ven 4 dicembre · 17:30"], ["Allenamento", "mer 2 dicembre · 18:00"]].map(([t, w]) => (
                  <div key={w} className="lg-row">
                    <span className="lg-body"><b>{t}</b><span>{w}</span></span>
                    <span className="lg-trail"><span className="lg-cap lg-cap--warn">Da fare</span></span>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {tiles.length > 0 && (
            <Section title="Numeri">
              <div className="lg-stats">
                {tiles.map((t) => (
                  <article key={t.label} className="lg-stat"><span>{t.label}</span><b>{t.value}</b></article>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </main>
  );
}
