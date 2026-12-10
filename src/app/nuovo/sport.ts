/** Regole di pallavolo usate dal sito pubblico 2.0 (nessun dato: solo conti). */

/** I punti in classifica di un risultato: 3-0 e 3-1 valgono 3, 3-2 vale 2, 2-3 vale 1, il resto 0. */
export function leaguePoints(won: number, lost: number): number {
  if (won === 3) return lost === 2 ? 2 : 3;
  return won === 2 && lost === 3 ? 1 : 0;
}

/** «+3 punti», «+1 punto», «+0 punti». */
export function pointsLabel(points: number): string {
  return `+${points} ${points === 1 ? "punto" : "punti"}`;
}
