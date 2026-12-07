import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { PublicChrome } from "../Chrome";
import { LargeTitle } from "../LargeTitle";
import { norm, one, parseCat } from "../data";
import { CatSeg, Seg, Section } from "../Parts";
import { lg } from "../base";

export const maxDuration = 60;

export default async function Classifica({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const cat = parseCat(params.cat);
  const vista = one(params.vista) === "bilancio" ? "bilancio" : "classifica";
  const catQ = cat === "all" ? "" : `cat=${cat}`;
  const href = (v: string) => `${lg("/classifica")}?${[v === "bilancio" ? "vista=bilancio" : "", catQ].filter(Boolean).join("&")}`.replace(/\?$/, "");

  const [standings, records] = await Promise.all([vista === "classifica" ? getPublicStandings() : [], vista === "bilancio" ? getPublicSeasonRecord() : []]);
  const shown = standings.filter((s) => cat === "all" || s.category === cat);
  const shownRecords = records.filter((r) => (cat === "all" || r.category === cat) && r.played > 0);

  return (
    <>
      <PublicChrome />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <LargeTitle title={vista === "bilancio" ? "Bilancio" : "Classifica"} eyebrow="Dati federali e stagione" />
        <Seg
          label="Vista"
          current={vista}
          items={[
            { key: "classifica", label: "Classifica", href: href("classifica") },
            { key: "bilancio", label: "Bilancio", href: href("bilancio") },
          ]}
        />
        <CatSeg base={lg("/classifica")} cat={cat} extra={vista === "bilancio" ? "vista=bilancio" : ""} />

        {vista === "classifica" ? (
          shown.length === 0 ? (
            <div className="lg-list"><p className="lg-empty">La classifica non è ancora disponibile.</p></div>
          ) : (
            shown.map((s) => {
              const aliases = new Set(s.teamAliases.map(norm));
              return (
                <Section key={s.category} title={CATEGORY_LABELS[s.category]}>
                  <ul className="lg-list">
                    {s.rows.map((row) => {
                      const us = aliases.has(norm(row.team));
                      return (
                        <li key={row.team} className={`lg-row ${us ? "lg-row--us" : ""}`} data-cat={us ? s.category : undefined} data-us={us ? "" : undefined}>
                          <div className="lg-body" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span className="lg-rank" style={{ fontSize: "1.1rem", color: "var(--lg-ink-3)" }}>{row.position}</span>
                            <div style={{ minWidth: 0 }}>
                              <b>{row.team}</b>
                              <span>{row.played} giocate · {row.won}V {row.lost}P · set {row.setsFor}-{row.setsAgainst}</span>
                            </div>
                          </div>
                          <span className="lg-trail"><strong>{row.points}</strong> pt</span>
                        </li>
                      );
                    })}
                  </ul>
                  <p style={{ padding: "0 4px", fontSize: "0.8125rem", color: "var(--lg-ink-2)" }}>
                    {s.stale ? "Dati non aggiornati da più di una settimana. " : ""}Fonte: portale della federazione.
                  </p>
                </Section>
              );
            })
          )
        ) : shownRecords.length === 0 ? (
          <div className="lg-list"><p className="lg-empty">Ancora nessuna partita di campionato giocata.</p></div>
        ) : (
          <>
            {shownRecords.length === 2 && (
              <Section title="Confronto">
                <div className="lg-list">
                  {(["wins", "setsWon"] as const).map((k) => (
                    <div key={k} className="lg-row" style={{ gridTemplateColumns: "1fr auto 1fr" }}>
                      {shownRecords.map((r, i) => (
                        <div key={r.category} className="lg-body" style={{ textAlign: i === 0 ? "left" : "right", gridColumn: i === 0 ? 1 : 3 }}>
                          <b style={{ fontFamily: "var(--lg-round)", fontSize: "1.5rem" }}>{r[k]}</b>
                          <span>{r.category}</span>
                        </div>
                      ))}
                      <span className="lg-cap" style={{ gridColumn: 2, gridRow: 1 }}>{k === "wins" ? "Vittorie" : "Set vinti"}</span>
                    </div>
                  ))}
                </div>
              </Section>
            )}
            {shownRecords.map((r) => (
              <Section key={r.category} title={CATEGORY_LABELS[r.category as Category]}>
                <div className="lg-stats">
                  <article className="lg-stat" data-nuovo-record><span>Vinte</span><b style={{ color: "var(--lg-green)" }}>{r.wins}</b></article>
                  <article className="lg-stat"><span>Perse</span><b style={{ color: "var(--lg-red)" }}>{r.losses}</b></article>
                </div>
                <div className="lg-list">
                  <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}>
                    <div className="lg-body">
                      <b>Set vinti {r.setsWon} · persi {r.setsLost}</b>
                      <span>{r.played} {r.played === 1 ? "partita giocata" : "partite giocate"}</span>
                      {r.setsWon + r.setsLost > 0 && (
                        <div className="lg-bar2" role="img" aria-label={`Set vinti ${r.setsWon}, persi ${r.setsLost}`}>
                          <i style={{ flexGrow: r.setsWon }} />
                          <i data-lost style={{ flexGrow: r.setsLost }} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Section>
            ))}
            <p style={{ padding: "0 4px", fontSize: "0.8125rem", color: "var(--lg-ink-2)" }}>Solo partite di campionato con risultato; amichevoli e tornei non contano. Dato informale, non ufficiale.</p>
          </>
        )}
      </main>
    </>
  );
}
