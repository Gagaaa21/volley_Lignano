import { addMonths, format, parse } from "date-fns";

/** Primo giorno del mese, alle 12 e non a mezzanotte: la data passa dal server al
 * browser (componenti client) e con un fuso orario diverso la mezzanotte
 * cadrebbe nel mese prima («novembre» al posto di «dicembre»). A mezzogiorno il
 * giorno resta lo stesso in qualunque fuso ragionevole. */
export function parseMonthParam(value?: string): Date {
  if (value) {
    const parsed = parse(value, "yyyy-MM", new Date());
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), 1, 12);
    }
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1, 12);
}

export function formatMonthParam(date: Date): string {
  return format(date, "yyyy-MM");
}

export function shiftMonth(date: Date, delta: number): Date {
  return addMonths(date, delta);
}
