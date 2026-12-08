import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";

/** «Oggi», «Domani» o la data breve: come nelle app, il giorno vicino si dice a parole. `date` è «AAAA-MM-GG». */
export function relativeDay(date: string, now = new Date(), pattern = "EEE d MMM"): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const day = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (date === day(now)) return "Oggi";
  if (date === day(tomorrow)) return "Domani";
  return format(parseISO(date), pattern, { locale: it });
}
