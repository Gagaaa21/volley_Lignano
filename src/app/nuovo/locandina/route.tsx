import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { CATEGORY_LABELS } from "@/lib/category";
import { initialsOf, manualLogoKey } from "@/lib/federation/teamName";
import { fetchLogo } from "@/lib/federation/portale";
import { isAllowedLogoUrl } from "@/lib/federation/url";
import type { CalendarEvent } from "@/lib/types";
import { loadMonth } from "../data";
import { opponentLogos } from "../logos";
import { logoKey } from "../logoKey";

/**
 * L'immagine da condividere di una partita (1080×1350, il formato verticale di WhatsApp e Instagram):
 * - prima della partita la «locandina» (squadre, giorno, ora, luogo);
 * - a partita giocata il «risultato» (punteggio in set, parziali, punti in classifica).
 * Solo dati di squadra già pubblici nel calendario: mai nomi o statistiche di una singola atleta.
 * Indirizzo: `/locandina?e=<id della partita>&d=<aaaa-mm-gg>` (nelle anteprime) oppure `/nuovo/locandina?…`.
 */

const W = 1080;
const H = 1350;
const ASSETS = path.join(process.cwd(), "src/assets");

const files = Promise.all([
  readFile(path.join(ASSETS, "fonts/SairaCondensed-ExtraBold.woff")),
  readFile(path.join(ASSETS, "fonts/SairaCondensed-SemiBold.woff")),
  readFile(path.join(ASSETS, "fonts/LiberationSans-Bold.ttf")),
  readFile(path.join(ASSETS, "lignano-crest.png")),
]);

const png = (buf: Buffer, type = "image/png") => `data:${type};base64,${buf.toString("base64")}`;

/** Il logo dell'avversaria come immagine incorporata: quello scelto a mano o quello del portale (solo indirizzi ammessi). Se manca: null. */
async function opponentLogo(match: CalendarEvent & { kind: "match" }): Promise<string | null> {
  try {
    const key = manualLogoKey(match.opponent);
    if (key) return png(await readFile(path.join(ASSETS, "team-logos", `${key}.png`)));
    const src = (await opponentLogos([match]))[logoKey(match.category, match.opponent)];
    if (!src || !src.startsWith("/api/federation/logo?")) return null;
    const target = new URL(src, "http://x").searchParams.get("u") ?? "";
    if (!isAllowedLogoUrl(target)) return null;
    const logo = await Promise.race([fetchLogo(target), new Promise<null>((r) => setTimeout(() => r(null), 3500))]);
    if (!logo || !/^image\/(png|jpe?g)$/.test(logo.contentType)) return null;
    return png(Buffer.from(await new Response(logo.body).arrayBuffer()), logo.contentType);
  } catch {
    return null;
  }
}

/** Punti in classifica di un risultato (3-0/3-1 → 3, 3-2 → 2, 2-3 → 1, il resto 0). */
function leaguePoints(won: number, lost: number): number {
  if (won === 3) return lost === 2 ? 2 : 3;
  return won === 2 && lost === 3 ? 1 : 0;
}

function Badge({ ours, name, src, crest }: { ours: boolean; name: string; src: string | null; crest: string }) {
  return (
    <div style={{ width: 270, height: 270, borderRadius: 135, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 30px 60px -20px rgba(8,12,40,.55)" }}>
      {ours || src ? (
        // eslint-disable-next-line @next/next/no-img-element -- ImageResponse disegna solo <img>
        <img src={ours ? crest : (src as string)} alt="" width={196} height={196} style={{ objectFit: "contain" }} />
      ) : (
        <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 800, fontSize: 96, color: "#3b3fd6" }}>{initialsOf(name)}</div>
      )}
    </div>
  );
}

function fit(name: string) {
  // Nomi lunghi su due righe, più piccoli: mai fuori dall'immagine.
  return name.length > 16 ? 58 : name.length > 11 ? 70 : 84;
}

export async function GET(request: Request) {
  if (process.env.VERCEL_ENV === "production" && process.env.VL_NEW_DESIGN !== "1") return new Response("Non trovato.", { status: 404 });
  const params = new URL(request.url).searchParams;
  const id = params.get("e") ?? "";
  const date = params.get("d") ?? "";
  if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return new Response("Partita non indicata.", { status: 400 });

  const data = await loadMonth(date.slice(0, 7), "all");
  const match = data.events.find((e): e is CalendarEvent & { kind: "match" } => e.kind === "match" && e.id === id && e.date === date);
  if (!match || match.isTournament) return new Response("Partita non trovata.", { status: 404 });

  const [[saira800, saira600, sansBold, crestBuf], logo] = await Promise.all([files, opponentLogo(match)]);
  const crest = png(crestBuf);
  const played = match.resultSetsWon !== null && match.resultSetsLost !== null;
  const won = played && (match.resultSetsWon as number) > (match.resultSetsLost as number);
  const home = { name: match.isHome ? "Lignano" : match.opponent, ours: match.isHome };
  const away = { name: match.isHome ? match.opponent : "Lignano", ours: !match.isHome };
  const homeScore = match.isHome ? match.resultSetsWon : match.resultSetsLost;
  const awayScore = match.isHome ? match.resultSetsLost : match.resultSetsWon;
  const sets = (match.setScores ?? []).map((s) => (match.isHome ? `${s.us}-${s.them}` : `${s.them}-${s.us}`));
  const day = format(parseISO(match.date), "EEEE d MMMM", { locale: it });
  const cat = match.category ? CATEGORY_LABELS[match.category] : "";
  const pts = played && !match.isFriendly ? leaguePoints(match.resultSetsWon as number, match.resultSetsLost as number) : null;

  const background = played && !won ? "linear-gradient(160deg, #0b1730 0%, #18264a 100%)" : "linear-gradient(150deg, #1f5fd9 0%, #5b3fe0 55%, #7c3aed 100%)";

  const team = (t: { name: string; ours: boolean }) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 360, gap: 26 }}>
      <Badge ours={t.ours} name={t.name} src={logo} crest={crest} />
      <div style={{ display: "flex", textAlign: "center", justifyContent: "center", fontFamily: "Saira", fontWeight: 800, fontSize: fit(t.name), lineHeight: 0.95, textTransform: "uppercase", color: "#fff", maxWidth: 360 }}>
        {t.name}
      </div>
    </div>
  );

  return new ImageResponse(
    (
      <div style={{ width: W, height: H, display: "flex", flexDirection: "column", background, color: "#fff", padding: "70px 70px 60px", fontFamily: "Liberation Sans", position: "relative" }}>
        {/* Spirale dello stemma, grande e tenue, dietro a tutto. */}
        <div style={{ position: "absolute", right: -260, top: 330, width: 820, height: 820, borderRadius: 410, border: "70px solid rgba(255,255,255,.06)", display: "flex" }} />
        <div style={{ position: "absolute", right: -120, top: 470, width: 540, height: 540, borderRadius: 270, border: "50px solid rgba(255,255,255,.05)", display: "flex" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={crest} alt="" width={84} height={84} style={{ objectFit: "contain" }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 800, fontSize: 46, lineHeight: 1 }}>VOLLEY LIGNANO</div>
            <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 600, fontSize: 30, opacity: 0.8 }}>{cat}{match.isFriendly ? " · amichevole" : ""}</div>
          </div>
          <div style={{ display: "flex", marginLeft: "auto", padding: "12px 30px", borderRadius: 40, background: "rgba(255,255,255,.16)", border: "2px solid rgba(255,255,255,.35)", fontFamily: "Saira", fontWeight: 800, fontSize: 34 }}>
            {played ? (won ? "VITTORIA" : "SCONFITTA") : match.isHome ? "IN CASA" : "IN TRASFERTA"}
          </div>
        </div>

        <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 800, fontSize: 140, lineHeight: 0.9, marginTop: 64, letterSpacing: -2 }}>
          {played ? "RISULTATO" : "PROSSIMA PARTITA"}
        </div>

        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginTop: played ? "auto" : 70 }}>
          {team(home)}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 220, height: 270 }}>
            {played ? (
              <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 800, fontSize: 160, lineHeight: 1, letterSpacing: -4 }}>
                {homeScore}–{awayScore}
              </div>
            ) : (
              <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 600, fontSize: 50, opacity: 0.85 }}>contro</div>
            )}
          </div>
          {team(away)}
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", borderTop: "4px dashed rgba(255,255,255,.4)", paddingTop: 40, gap: 18 }}>
          {played ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
              {sets.length > 0 && (
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
                  {sets.map((s, i) => (
                    <div key={i} style={{ display: "flex", padding: "8px 24px", borderRadius: 18, background: "rgba(255,255,255,.14)", fontFamily: "Saira", fontWeight: 800, fontSize: 44 }}>
                      {s}
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: "flex", fontSize: 38, fontWeight: 700, opacity: 0.9 }}>
                {day.charAt(0).toUpperCase() + day.slice(1)}
                {pts !== null ? ` · +${pts} ${pts === 1 ? "punto" : "punti"} in classifica` : ""}
              </div>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 800, fontSize: 88, lineHeight: 1, textTransform: "uppercase" }}>{day}</div>
              <div style={{ display: "flex", fontFamily: "Saira", fontWeight: 800, fontSize: 88, lineHeight: 1 }}>ORE {match.time}</div>
              {match.location && <div style={{ display: "flex", fontSize: 38, fontWeight: 700, opacity: 0.9, marginTop: 8 }}>{match.location}</div>}
            </div>
          )}
        </div>
      </div>
    ),
    {
      width: W,
      height: H,
      fonts: [
        { name: "Saira", data: saira800, weight: 800, style: "normal" },
        { name: "Saira", data: saira600, weight: 600, style: "normal" },
        { name: "Liberation Sans", data: sansBold, weight: 700, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=3600" },
    },
  );
}
