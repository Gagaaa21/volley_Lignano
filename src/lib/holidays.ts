/** Gli auguri delle feste in cima a «Oggi» sul sito pubblico: che cosa dire in quel giorno. Fuori dalle feste non c'è niente. */
export interface HolidayGreeting {
  title: string;
  text: string;
}

/** Le feste 2026/27: dal primo all'ultimo giorno compresi (AAAA-MM-GG), poi le decorazioni spariscono da sole. */
export const HOLIDAYS_FROM = "2026-12-08";
export const HOLIDAYS_UNTIL = "2027-01-06";

export function holidayGreeting(day: string): HolidayGreeting | null {
  if (day < HOLIDAYS_FROM || day > HOLIDAYS_UNTIL) return null;
  if (day <= "2026-12-26") return { title: "Buon Natale", text: "e un felice anno nuovo da tutto il Volley Lignano" };
  if (day <= "2026-12-31") return { title: "Buone feste", text: "e un felice 2027 da tutto il Volley Lignano" };
  return { title: "Buon 2027", text: "da tutto il Volley Lignano" };
}
