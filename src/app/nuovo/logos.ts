import { manualLogoFor } from "@/components/calendar/manualTeamLogos";
import { getRepo } from "@/lib/db";
import { logoProxyUrl, opponentLogoFor } from "@/lib/federation/teamLogos";
import type { CalendarEvent, Category } from "@/lib/types";
import { logoKey, type LogoMap } from "./logoKey";

const manual = (team: string) => manualLogoFor(team)?.src ?? null;

/** Il logo di una squadra della classifica: prima quello scelto a mano, poi quello del portale della federazione. */
export function standingLogo(team: string, logoUrl?: string | null): string | null {
  return manual(team) ?? (logoUrl ? logoProxyUrl(logoUrl) : null);
}

/** I loghi delle avversarie delle partite date (una sola ricerca per avversaria). Se qualcosa va storto: nessun logo, restano le iniziali. */
export async function opponentLogos(events: readonly CalendarEvent[]): Promise<LogoMap> {
  const wanted = new Map<string, CalendarEvent & { kind: "match" }>();
  for (const e of events) if (e.kind === "match" && e.opponent.trim()) wanted.set(logoKey(e.category, e.opponent), e);
  if (wanted.size === 0) return {};
  try {
    const repo = await getRepo();
    const found = await Promise.all([...wanted.entries()].map(async ([key, e]) => [key, await opponentLogoFor(repo, e.category, e.opponent, { manualLogo: manual })] as const));
    return Object.fromEntries(found);
  } catch {
    return {};
  }
}

/** Come opponentLogos, ma da coppie categoria/avversaria (per i risultati, che non sono eventi del calendario). */
export async function logosFor(pairs: readonly { category: Category | null; opponent: string }[]): Promise<LogoMap> {
  return opponentLogos(pairs.map((p) => ({ kind: "match", category: p.category, opponent: p.opponent }) as CalendarEvent));
}
