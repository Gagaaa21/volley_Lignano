"use client";

import { useEffect, useState } from "react";
import { differenceInCalendarDays } from "date-fns";

/**
 * Anello del conto alla rovescia (proposta «Mosaico»): giorni mancanti al centro, l'arco si accorcia man mano che l'appuntamento si avvicina
 * (finestra di 7 giorni). Si calcola nel browser e si aggiorna ogni mezzo minuto; prima del primo disegno si mostra l'anello pieno e nessuna cifra,
 * così server e browser non discordano sull'ora. `at` è «YYYY-MM-DDTHH:mm» nell'ora locale.
 */
export const WINDOW_MIN = 7 * 24 * 60;
const R = 41;
const C = 2 * Math.PI * R;

/** Le parti del conto alla rovescia (minuti, giorni di calendario, ore e minuti rimasti, «ora»): calcolate nel browser ogni mezzo minuto. */
export function useCountdownParts(at: string) {
  const [minutes, setMinutes] = useState<number | null>(null);
  // I giorni sono quelli del calendario («Tra 2 giorni» sopra, «2 giorni» nell'anello): prima l'anello divideva i minuti per 1440
  // e nella stessa carta le due scritte potevano discordare.
  const [calendarDays, setCalendarDays] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const startDate = new Date(at.slice(0, 16));
      const start = startDate.getTime();
      setMinutes(Number.isNaN(start) ? null : Math.round((start - Date.now()) / 60_000));
      setCalendarDays(Number.isNaN(start) ? null : differenceInCalendarDays(startDate, new Date()));
    };
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, [at]);

  const left = minutes === null ? WINDOW_MIN : Math.max(0, Math.min(WINDOW_MIN, minutes));
  const days = minutes === null ? null : calendarDays;
  const hours = minutes === null ? null : Math.floor((Math.max(0, minutes) % 1440) / 60);
  const mins = minutes === null ? null : Math.max(0, minutes) % 60;
  // «ora» solo per le tre ore dopo l'inizio (come il conto in cima alla carta): poi l'anello si spegne invece di restare «ora» per sempre.
  const live = minutes !== null && minutes <= 0 && minutes > -180;
  return { minutes, left, days, hours, mins, live, ready: minutes !== null };
}

export function RingCountdown({ at }: { at: string }) {
  const { minutes, left, days, hours, mins, live } = useCountdownParts(at);

  return (
    <div className="lgc-ring" data-countdown>
      <svg viewBox="0 0 96 96" aria-hidden>
        <defs>
          <linearGradient id="lgc-ring-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#ffe9a8" />
          </linearGradient>
        </defs>
        <circle cx="48" cy="48" r={R} fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="9" />
        <circle cx="48" cy="48" r={R} fill="none" stroke="url(#lgc-ring-g)" strokeWidth="9" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - left / WINDOW_MIN)} transform="rotate(-90 48 48)" />
      </svg>
      <div className="lgc-ring-in">
        {live ? (
          <b>ora</b>
        ) : days !== null && days > 0 ? (
          <>
            <b>{days}</b>
            <small>{days === 1 ? "GIORNO" : "GIORNI"}</small>
          </>
        ) : days === 0 && minutes !== null && minutes > 0 ? (
          <>
            <b>{hours}h</b>
            <small>{mins} MIN</small>
          </>
        ) : null}
      </div>
    </div>
  );
}
