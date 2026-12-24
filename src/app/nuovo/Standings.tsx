import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import type { PublicStandings } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { norm } from "./data";
import { standingLogo } from "./logos";
import { TeamBadge } from "./TeamBadge";

/**
 * La classifica del girone in righe compatte: posizione, stemma, nome con la barra dei punti (piena per la capolista),
 * vinte-perse e punti. La nostra riga è evidenziata. Con `detail` sotto il nome compaiono partite giocate e set.
 * Prima della prima giornata (`started` falso) si leggono solo le squadre iscritte: posizioni e punti sarebbero tutti zeri.
 */
export function StandingsTable({
  rows,
  aliases,
  category,
  detail = false,
  started,
}: {
  rows: PublicStandings["rows"];
  aliases: Set<string>;
  category: Category;
  detail?: boolean;
  started: boolean;
}) {
  const top = Math.max(1, ...rows.map((row) => row.points));
  if (!started) {
    return (
      <ul className="lgq-table" data-cat={category} data-not-started>
        {rows.map((row) => {
          const us = aliases.has(norm(row.team));
          return (
            <li key={row.team} data-us={us ? "" : undefined} data-nuovo-row>
              <TeamBadge name={row.team} ours={us} src={standingLogo(row.team, row.logoUrl)} size="sm" />
              <span className="lgq-team">
                <b>{us ? "Lignano" : row.team}</b>
              </span>
            </li>
          );
        })}
      </ul>
    );
  }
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
              {row.penalty !== 0 && <small data-penalty>Penalizzazione −{Math.abs(row.penalty)}</small>}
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

/** «Il campionato inizia il 17 ottobre.»: al posto del podio, finché nessuna gara del girone è stata giocata. */
export function SeasonStart({ standings }: { standings: PublicStandings }) {
  if (standings.started) return null;
  return (
    <p className="lgq-start">
      {standings.firstMatchDate
        ? `Il campionato inizia il ${format(parseISO(standings.firstMatchDate), "d MMMM", { locale: it })}.`
        : "Il campionato non è ancora iniziato."}
    </p>
  );
}

/** Quando sono stati letti i dati e da dove arrivano. */
export function StandingsSource({ standings }: { standings: PublicStandings }) {
  const when = standings.fetchedAt
    ? new Date(standings.fetchedAt).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })
    : null;
  return (
    <p className="lgq-source" data-stale={standings.stale ? "" : undefined}>
      {when ? `${standings.stale ? "Dati non aggiornati dal" : "Aggiornata il"} ${when}` : "Non ancora aggiornata"}
      {" · "}
      <a href={standings.sourceUrl} target="_blank" rel="noopener noreferrer">
        Fonte: FIPAV
      </a>
    </p>
  );
}
