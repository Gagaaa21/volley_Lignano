import { addDays, format, parseISO } from "date-fns";
import { it } from "date-fns/locale";

/** Una scelta rapida per la data: «Oggi», «Domani», il prossimo sabato, la prossima domenica. */
export interface QuickDate {
  label: string;
  /** "YYYY-MM-DD" */
  date: string;
}

const WEEKDAY_NAMES = { 0: "Domenica", 6: "Sabato" } as const;

/**
 * Le date che si propongono con un tocco, a partire da `today` ("YYYY-MM-DD", l'ora locale): oggi, domani, poi il primo sabato e la
 * prima domenica da domani in poi (se coincidono con domani, non si ripetono). Sabato e domenica sono i giorni delle partite.
 */
export function quickDates(today: string): QuickDate[] {
  const start = parseISO(today);
  if (Number.isNaN(start.getTime())) return [];
  const list: QuickDate[] = [
    { label: "Oggi", date: today },
    { label: "Domani", date: format(addDays(start, 1), "yyyy-MM-dd") },
  ];
  for (const weekday of [6, 0] as const) {
    // Il primo giorno di quella settimana da domani in poi (se è domani, ha già il suo tocco).
    let day = addDays(start, 1);
    while (day.getDay() !== weekday) day = addDays(day, 1);
    const date = format(day, "yyyy-MM-dd");
    if (!list.some((entry) => entry.date === date)) {
      list.push({ label: `${WEEKDAY_NAMES[weekday]} ${format(day, "d MMM", { locale: it })}`, date });
    }
  }
  return list;
}

/** Cambia solo il giorno di un «YYYY-MM-DDTHH:mm»; se l'ora non c'è ancora, mette `fallbackTime`. */
export function withDatePart(dateTime: string, date: string, fallbackTime: string): string {
  const time = /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.exec(dateTime)?.[1] ?? fallbackTime;
  return `${date}T${time}`;
}

/** Cambia solo l'ora di un «YYYY-MM-DDTHH:mm»; se il giorno non c'è ancora, mette `fallbackDate`. */
export function withTimePart(dateTime: string, time: string, fallbackDate: string): string {
  const date = /^(\d{4}-\d{2}-\d{2})/.exec(dateTime)?.[1] ?? fallbackDate;
  return `${date}T${time}`;
}

/** "HH:MM" più `minutes` minuti, nello stesso giorno; null se si arriverebbe a mezzanotte o oltre (o l'ora non è valida). */
export function clockTimePlusMinutes(time: string, minutes: number): string | null {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const mins = Number(match[2]);
  if (hours > 23 || mins > 59) return null;
  const total = hours * 60 + mins + minutes;
  if (total < 0 || total >= 24 * 60) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** Minuti tra due «HH:MM» dello stesso giorno (null se non sono valide o la fine non viene dopo l'inizio). */
export function minutesBetween(start: string, end: string): number | null {
  const toMinutes = (value: string) => {
    const match = /^(\d{2}):(\d{2})$/.exec(value);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };
  const from = toMinutes(start);
  const to = toMinutes(end);
  if (from === null || to === null || to <= from) return null;
  return to - from;
}
