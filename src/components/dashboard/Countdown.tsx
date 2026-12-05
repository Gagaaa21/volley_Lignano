"use client";

import { useEffect, useState } from "react";
import { differenceInCalendarDays, differenceInMinutes } from "date-fns";

/**
 * Quanto manca a un appuntamento, a parole («Domani», «Tra 3 giorni», «Tra 2 ore», «In corso»). Si calcola nel browser e si
 * aggiorna da solo ogni mezzo minuto: niente richieste al server. `at` è «YYYY-MM-DDTHH:mm» nell'ora locale, come le partite.
 */
export function countdownText(at: string, now: Date): string | null {
  const start = new Date(at.slice(0, 16));
  if (Number.isNaN(start.getTime())) return null;
  const minutes = differenceInMinutes(start, now);
  if (minutes < -180) return null;
  if (minutes <= 0) return "In corso adesso";
  if (minutes < 60) return `Tra ${minutes} ${minutes === 1 ? "minuto" : "minuti"}`;
  const days = differenceInCalendarDays(start, now);
  if (days === 0) {
    const hours = Math.round(minutes / 60);
    return `Tra ${hours} ${hours === 1 ? "ora" : "ore"}`;
  }
  if (days === 1) return "Domani";
  return `Tra ${days} giorni`;
}

export function Countdown({ at, className }: { at: string; className?: string }) {
  // Prima del primo disegno nel browser non si scrive niente (il server e il browser non devono discordare sull'ora).
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => setText(countdownText(at, new Date()));
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, [at]);
  if (!text) return null;
  return (
    <span className={className} data-countdown>
      {text}
    </span>
  );
}
