import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { PublicChrome } from "../Chrome";
import { LargeTitle } from "../LargeTitle";
import { norm, one, parseCat } from "../data";
import { CatPill, CatSeg, Seg, Section } from "../Parts";
import { TeamBadge } from "../TeamBadge";
import { standingLogo } from "../logos";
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
              const mine = s.rows.find((row) => aliases.has(norm(row.team)));
              // Barra dei punti: quanto manca alla prima (la capolista ha la barra piena).
              const top = Math.max(1, ...s.rows.map((row) => row.points));
              return (
                <Section key={s.category} title={CATEGORY_LABELS[s.category]}>
                  {mine && (
                    <div className="lgt-me" data-cat={s.category} data-nuovo-me>
                      <TeamBadge name="Volley Lignano" ours size="lg" />
                      <span className="lgt-me-pos">
                        <b>{mine.position}</b>
                        <sup>°</sup>
                        <small>posto · <CatPill category={s.category} /></small>
                      </span>
                      <span className="lgt-me-rec">
                        <b>{mine.points}</b>
                        <small>punti · {mine.won}V {mine.lost}P</small>
                      </span>
                    </div>
                  )}
                  <ul className="lg-list lgt-table">
                    {s.rows.map((row) => {
                      const us = aliases.has(norm(row.team));
                      return (
                        <li key={row.team} className={`lg-row lg-row--table ${us ? "lg-row--us" : ""}`} data-cat={us ? s.category : undefined} data-us={us ? "" : undefined}>
                          <span className="lgt-pos" data-pos={row.position}>{row.position}</span>
                          <TeamBadge name={row.team} ours={us} src={standingLogo(row.team, row.logoUrl)} size="sm" />
                          <div className="lg-body">
                            <b>{row.team}</b>
                            <span>
                              {row.played} giocate · {row.won}V {row.lost}P · <span className="lgt-nowrap">set {row.setsFor}-{row.setsAgainst}</span>
                            </span>
                            <i className="lgt-bar" aria-hidden style={{ ["--p" as string]: `${Math.round((100 * row.points) / top)}%` }} />
                          </div>
                          <span className="lgt-pts"><strong>{row.points}</strong> pt</span>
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
                  <article className="lg-stat lgt-stat" data-won data-nuovo-record><span>Vinte</span><b>{r.wins}</b></article>
                  <article className="lg-stat lgt-stat"><span>Perse</span><b>{r.losses}</b></article>
                </div>
                <div className="lg-list" data-cat={r.category}>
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
