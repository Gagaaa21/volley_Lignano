/** Scorrere di lato per cambiare scheda: la parte «che decide», senza browser dentro (così si prova con le prove unitarie). */

export type SwipeDir = "next" | "prev";

/** Toglie l'eventuale «/» finale (tranne per la radice) per confrontare i percorsi. */
export function normalizePath(path: string): string {
  const clean = path.split("?")[0].split("#")[0];
  return clean.length > 1 && clean.endsWith("/") ? clean.slice(0, -1) : clean;
}

/** Posizione della pagina tra le schede della barra, o -1 se non è una pagina «radice» di una scheda (una pagina interna non scorre). */
export function tabIndex(hrefs: string[], pathname: string): number {
  const here = normalizePath(pathname);
  return hrefs.findIndex((href) => normalizePath(href) === here);
}

/** La scheda accanto, nella direzione richiesta; nessuna oltre la prima e l'ultima. */
export function neighbourTab(hrefs: string[], pathname: string, dir: SwipeDir): string | null {
  const index = tabIndex(hrefs, pathname);
  if (index < 0) return null;
  return hrefs[dir === "next" ? index + 1 : index - 1] ?? null;
}

/** Da una scheda all'altra: «next» se la destinazione sta più a destra nella barra (il contenuto entra da destra). */
export function directionBetween(hrefs: string[], from: string, to: string): SwipeDir | null {
  const a = tabIndex(hrefs, from);
  const b = tabIndex(hrefs, to);
  if (a < 0 || b < 0 || a === b) return null;
  return b > a ? "next" : "prev";
}

export interface SwipeSample {
  dx: number;
  dy: number;
  /** Millisecondi dall'inizio del tocco. */
  ms: number;
}

/** Quanto deve scorrere il dito, in pixel, perché il gesto valga come cambio scheda. */
export const SWIPE_DISTANCE = 72;
/** Con un gesto veloce basta meno strada. */
export const SWIPE_FAST_DISTANCE = 40;
export const SWIPE_FAST_SPEED = 0.45; // px per millisecondo
/** Quanto spazio al bordo dello schermo è riservato al gesto «indietro» del telefono. */
export const SWIPE_EDGE = 24;

/** Il gesto è orizzontale (e non una scorsa verso il basso con un po' di sbandamento)? */
export function isHorizontal(s: Pick<SwipeSample, "dx" | "dy">): boolean {
  return Math.abs(s.dx) > 10 && Math.abs(s.dx) > Math.abs(s.dy) * 1.6;
}

/** A fine gesto: dove porta (verso sinistra = scheda successiva), oppure nulla se è stato troppo corto o storto. */
export function swipeResult(s: SwipeSample): SwipeDir | null {
  if (!isHorizontal(s)) return null;
  const far = Math.abs(s.dx) >= SWIPE_DISTANCE;
  const fast = Math.abs(s.dx) >= SWIPE_FAST_DISTANCE && Math.abs(s.dx) / Math.max(s.ms, 1) >= SWIPE_FAST_SPEED;
  if (!far && !fast) return null;
  return s.dx < 0 ? "next" : "prev";
}

/** Quanto muovere il contenuto mentre il dito scorre: segue ma con resistenza, e dove non c'è altra scheda frena di più. */
export function dragOffset(dx: number, hasTarget: boolean): number {
  const k = hasTarget ? 0.42 : 0.14;
  const max = hasTarget ? 90 : 28;
  return Math.max(-max, Math.min(max, dx * k));
}
