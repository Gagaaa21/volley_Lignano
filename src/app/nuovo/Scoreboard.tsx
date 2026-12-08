import Link from "next/link";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import type { PublicRecentResult } from "@/lib/publicCalendarData";
import type { Category } from "@/lib/types";
import { TeamBadge } from "./TeamBadge";
import { lg } from "./base";
import { leaguePoints, pointsLabel } from "./sport";

/**
 * Un risultato come sul tabellone: le due squadre una sotto l'altra (casa sopra), i set vinti a destra, chi vince in evidenza.
 * Tutta la scheda si tocca e apre la partita nel calendario (parziali e immagine del risultato).
 */
export function ScoreCard({ r, category, logo }: { r: PublicRecentResult; category: Category; logo?: string | null }) {
  const won = r.resultSetsWon > r.resultSetsLost;
  const home = { name: r.isHome ? "Lignano" : r.opponent, ours: r.isHome, sets: r.isHome ? r.resultSetsWon : r.resultSetsLost };
  const away = { name: r.isHome ? r.opponent : "Lignano", ours: !r.isHome, sets: r.isHome ? r.resultSetsLost : r.resultSetsWon };
  const pts = leaguePoints(r.resultSetsWon, r.resultSetsLost);
  return (
    <li className="lgp-score" data-won={won} data-nuovo-result>
      <Link
        href={`${lg("/calendario")}?month=${r.date.slice(0, 7)}&e=${encodeURIComponent(`${r.id}|${r.date}`)}`}
        scroll={false}
        prefetch={false}
        className="lgx-stretch"
        aria-label={`${home.name} ${home.sets}, ${away.name} ${away.sets}: ${won ? "vinta" : "persa"}, dettagli`}
      />
      <span className="lgp-score-meta">
        <span>
          {format(parseISO(r.date), "EEE d MMM", { locale: it })} · {category}
        </span>
        <b data-pts={pts}>{won ? `Vinta · ${pointsLabel(pts)}` : pts > 0 ? `Persa · ${pointsLabel(pts)}` : "Persa"}</b>
      </span>
      {[home, away].map((t, i) => (
        <span key={i} className="lgp-score-team" data-win={t.sets > (i === 0 ? away.sets : home.sets) ? "" : undefined}>
          <TeamBadge name={t.ours ? "Volley Lignano" : t.name} ours={t.ours} src={t.ours ? null : logo} size="sm" />
          <span>{t.name}</span>
          <b>{t.sets}</b>
        </span>
      ))}
    </li>
  );
}
