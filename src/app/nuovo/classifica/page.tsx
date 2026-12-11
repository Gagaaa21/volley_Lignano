import { CATEGORY_LABELS } from "@/lib/category";
import { getPublicSeasonRecord, getPublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { redirect } from "next/navigation";
import { SiteChrome } from "../SiteChrome";
import { getSiteContent } from "@/lib/siteEditor/content.server";
import { isHidden } from "@/lib/siteEditor/content";
import { LargeTitle } from "../LargeTitle";
import { norm, one, parseCat } from "../data";
import { CatSeg, Seg, Section } from "../Parts";
import { TeamBadge } from "../TeamBadge";
import { standingLogo } from "../logos";
import { lg } from "../base";
import { StandingsTable } from "../Standings";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { PublicStandings } from "@/lib/publicCalendarData";

export const maxDuration = 60;

export default async function Classifica({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const cat = parseCat(params.cat);
  // Classifica e Bilancio si possono nascondere dall'Editor del sito: chi arriva a una vista nascosta va all'altra, o alla home.
  const site = await getSiteContent();
  const hideStandings = isHidden(site, "classifica");
  const hideRecord = isHidden(site, "bilancio");
  if (hideStandings && hideRecord) redirect(lg());
  const vista = hideRecord ? "classifica" : hideStandings || one(params.vista) === "bilancio" ? "bilancio" : "classifica";
  const catQ = cat === "all" ? "" : `cat=${cat}`;
  const href = (v: string) => `${lg("/classifica")}?${[v === "bilancio" ? "vista=bilancio" : "", catQ].filter(Boolean).join("&")}`.replace(/\?$/, "");

  const [standings, records] = await Promise.all([
    vista === "classifica" ? getPublicStandings() : [],
    vista === "bilancio" ? getPublicSeasonRecord() : [],
  ]);
  const shown = standings.filter((s) => cat === "all" || s.category === cat);
  const shownRecords = records.filter((r) => (cat === "all" || r.category === cat) && r.played > 0);

  return (
    <>
      <SiteChrome content={site} />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <LargeTitle title={vista === "bilancio" ? "Bilancio" : "Classifica"} eyebrow="Dati federali e stagione" />
        <Seg
          label="Vista"
          current={vista}
          items={[
            { key: "classifica", label: "Classifica", href: href("classifica") },
            { key: "bilancio", label: "Bilancio", href: href("bilancio") },
          ].filter((item) => (item.key === "classifica" ? !hideStandings : !hideRecord))}
        />
        <CatSeg base={lg("/classifica")} cat={cat} extra={vista === "bilancio" ? "vista=bilancio" : ""} />

        {vista === "classifica" ? (
          shown.length === 0 ? (
            <div className="lg-list">
              <p className="lg-empty">La classifica non è ancora disponibile.</p>
            </div>
          ) : (
            <div className="lgp-cols">
            {shown.map((s) => {
              const aliases = new Set(s.teamAliases.map(norm));
              const mine = s.rows.find((row) => aliases.has(norm(row.team)));
              return (
                <Section key={s.category} title={CATEGORY_LABELS[s.category]}>
                  <Podium category={s.category} rows={s.rows} aliases={aliases} />
                  {mine && (
                    <Link href={lg(`/squadra/${s.category}`)} className="lgt-me" data-cat={s.category} data-nuovo-me>
                      <TeamBadge name="Volley Lignano" ours size="md" />
                      <span className="lgt-me-pos">
                        <b>{mine.position}</b>
                        <sup>°</sup>
                        <small>posto</small>
                      </span>
                      <span className="lgt-me-rec">
                        <b>{mine.points}</b>
                        <small>
                          punti · {mine.won}V {mine.lost}P
                        </small>
                      </span>
                      <ChevronRight size={20} aria-hidden />
                    </Link>
                  )}
                  <StandingsTable rows={s.rows} aliases={aliases} category={s.category} detail />
                  <p style={{ padding: "0 4px", fontSize: "0.8125rem", color: "var(--lg-ink-2)" }}>
                    {s.stale ? "Dati non aggiornati da più di una settimana. " : ""}Fonte: portale della federazione.
                  </p>
                </Section>
              );
            })}
            </div>
          )
        ) : shownRecords.length === 0 ? (
          <div className="lg-list">
            <p className="lg-empty">Ancora nessuna partita di campionato giocata.</p>
          </div>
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
                      <span className="lg-cap" style={{ gridColumn: 2, gridRow: 1 }}>
                        {k === "wins" ? "Vittorie" : "Set vinti"}
                      </span>
                    </div>
                  ))}
                </div>
              </Section>
            )}
            <div className="lgp-cols">
            {shownRecords.map((r) => (
              <Section key={r.category} title={CATEGORY_LABELS[r.category as Category]}>
                <div className="lg-stats">
                  <article className="lg-stat lgt-stat" data-won data-nuovo-record>
                    <span>Vinte</span>
                    <b>{r.wins}</b>
                  </article>
                  <article className="lg-stat lgt-stat">
                    <span>Perse</span>
                    <b>{r.losses}</b>
                  </article>
                </div>
                <div className="lg-list" data-cat={r.category}>
                  <div className="lg-row" style={{ gridTemplateColumns: "1fr" }}>
                    <div className="lg-body">
                      <b>
                        Set vinti {r.setsWon} · persi {r.setsLost}
                      </b>
                      <span>
                        {r.played} {r.played === 1 ? "partita giocata" : "partite giocate"}
                      </span>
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
            </div>
            <p style={{ padding: "0 4px", fontSize: "0.8125rem", color: "var(--lg-ink-2)" }}>
              Solo partite di campionato con risultato; amichevoli e tornei non contano. Dato informale, non ufficiale.
            </p>
          </>
        )}
      </main>
    </>
  );
}

/** Il podio delle prime tre: seconda, prima, terza, ognuna sul suo gradino, col suo stemma. */
function Podium({ category, rows, aliases }: { category: Category; rows: PublicStandings["rows"]; aliases: Set<string> }) {
  const top = [rows[1], rows[0], rows[2]].filter(Boolean);
  if (rows.length < 3) return null;
  return (
    <ol className="lgr-podium" data-cat={category} aria-label={`Prime tre della classifica ${CATEGORY_LABELS[category]}`}>
      {top.map((row) => {
        const us = aliases.has(norm(row.team));
        return (
          <li key={row.team} className="lgr-step" data-pos={row.position} data-us={us ? "" : undefined}>
            <TeamBadge name={row.team} ours={us} src={standingLogo(row.team, row.logoUrl)} size={row.position === 1 ? "lg" : "md"} />
            <b className="lgr-name">{us ? "Lignano" : row.team}</b>
            <span className="lgr-pts">
              <strong>{row.points}</strong> punti
            </span>
            <span className="lgr-block" aria-hidden>
              {row.position}
            </span>
            <span className="sr-only">{row.position}° posto</span>
          </li>
        );
      })}
    </ol>
  );
}
