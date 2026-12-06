import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import { PublicChrome } from "../Chrome";
import { norm, parseCat } from "../data";
import { Section, Segmented } from "../Parts";

export const maxDuration = 60;

export default async function Classifica({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const cat = parseCat((await searchParams).cat);
  const [standings, records] = await Promise.all([getPublicStandings(), getPublicSeasonRecord()]);
  const shown = standings.filter((s) => cat === "all" || s.category === cat);
  const shownRecords = records.filter((r) => cat === "all" || r.category === cat);
  return (
    <>
      <PublicChrome />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <div className="lg-title">
          <small>Dati federali</small>
          <h1>Classifica</h1>
        </div>
        <Segmented base="/nuovo/classifica" cat={cat} />

        {shownRecords.length > 0 && (
          <Section title="Bilancio della stagione">
            <div className="lg-stats">
              {shownRecords.map((r) => (
                <article key={r.category} className="lg-stat" data-nuovo-record>
                  <span>{CATEGORY_LABELS[r.category]}</span>
                  <b>
                    {r.wins}–{r.losses}
                  </b>
                  <span>
                    {r.played} giocate · set {r.setsWon}-{r.setsLost}
                  </span>
                </article>
              ))}
            </div>
          </Section>
        )}

        {shown.length === 0 ? (
          <div className="lg-list">
            <p className="lg-empty">La classifica non è ancora disponibile.</p>
          </div>
        ) : (
          shown.map((s) => {
            const aliases = new Set(s.teamAliases.map(norm));
            return (
              <Section key={s.category} title={CATEGORY_LABELS[s.category]}>
                <ul className="lg-list">
                  {s.rows.map((row) => (
                    <li key={row.team} className={`lg-row ${aliases.has(norm(row.team)) ? "lg-row--us" : ""}`} data-us={aliases.has(norm(row.team)) ? "" : undefined}>
                      <div className="lg-body" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="lg-rank" style={{ fontSize: "1.1rem", color: "var(--lg-ink-3)" }}>
                          {row.position}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <b>{row.team}</b>
                          <span>
                            {row.played} giocate · {row.won}V {row.lost}P · set {row.setsFor}-{row.setsAgainst}
                          </span>
                        </div>
                      </div>
                      <span className="lg-trail">
                        <strong>{row.points}</strong> pt
                      </span>
                    </li>
                  ))}
                </ul>
              </Section>
            );
          })
        )}
      </main>
    </>
  );
}
