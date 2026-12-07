"use client";

import { useEffect, useState } from "react";

/**
 * Anello del conto alla rovescia (proposta «Mosaico»): giorni mancanti al centro, l'arco si accorcia man mano che l'appuntamento si avvicina
 * (finestra di 7 giorni). Si calcola nel browser e si aggiorna ogni mezzo minuto; prima del primo disegno si mostra l'anello pieno e nessuna cifra,
 * così server e browser non discordano sull'ora. `at` è «YYYY-MM-DDTHH:mm» nell'ora locale.
 */
const WINDOW_MIN = 7 * 24 * 60;
const R = 41;
const C = 2 * Math.PI * R;

export function RingCountdown({ at }: { at: string }) {
  const [minutes, setMinutes] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => {
      const start = new Date(at.slice(0, 16)).getTime();
      setMinutes(Number.isNaN(start) ? null : Math.round((start - Date.now()) / 60_000));
    };
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, [at]);

  const left = minutes === null ? WINDOW_MIN : Math.max(0, Math.min(WINDOW_MIN, minutes));
  const days = minutes === null ? null : Math.floor(Math.max(0, minutes) / 1440);
  const hours = minutes === null ? null : Math.floor((Math.max(0, minutes) % 1440) / 60);
  const mins = minutes === null ? null : Math.max(0, minutes) % 60;
  const live = minutes !== null && minutes <= 0;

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
        ) : days === 0 ? (
          <>
            <b>{hours}h</b>
            <small>{mins} MIN</small>
          </>
        ) : null}
      </div>
    </div>
  );
}
