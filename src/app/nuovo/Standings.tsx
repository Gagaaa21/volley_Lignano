import type { PublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { norm } from "./data";
import { standingLogo } from "./logos";
import { TeamBadge } from "./TeamBadge";

/**
 * La classifica del girone in righe compatte: posizione, stemma, nome con la barra dei punti (piena per la capolista),
 * vinte-perse e punti. La nostra riga è evidenziata. Con `detail` sotto il nome compaiono partite giocate e set.
 */
export function StandingsTable({
  rows,
  aliases,
  category,
  detail = false,
}: {
  rows: PublicStandings["rows"];
  aliases: Set<string>;
  category: Category;
  detail?: boolean;
}) {
  const top = Math.max(1, ...rows.map((row) => row.points));
  return (
    <ol className="lgq-table" data-cat={category}>
      <li className="lgq-th" aria-hidden>
        <span>#</span>
        <span />
        <span>Squadra</span>
        <span className="lgq-wl">V-P</span>
        <span>Pt</span>
      </li>
      {rows.map((row) => {
        const us = aliases.has(norm(row.team));
        return (
          <li key={row.team} data-us={us ? "" : undefined} data-nuovo-row>
            <span className="lgq-pos" data-pos={row.position}>
              {row.position}
            </span>
            <TeamBadge name={row.team} ours={us} src={standingLogo(row.team, row.logoUrl)} size="sm" />
            <span className="lgq-team">
              <b>{us ? "Lignano" : row.team}</b>
              {detail && (
                <small>
                  {row.played} giocate · set {row.setsFor}-{row.setsAgainst}
                </small>
              )}
              <i style={{ ["--p" as string]: `${Math.round((100 * row.points) / top)}%` }} aria-hidden />
            </span>
            <span className="lgq-wl" aria-label={`${row.won} vinte, ${row.lost} perse`}>
              {row.won}-{row.lost}
            </span>
            <strong aria-label={`${row.points} punti`}>{row.points}</strong>
          </li>
        );
      })}
    </ol>
  );
}
