"use client";

import { useCountdownParts, WINDOW_MIN } from "./RingCountdown";

/**
 * Conto alla rovescia «Sabbiadoro»: la spirale del sole dello stemma. La parte piena cresce man mano che l'appuntamento si avvicina
 * (finestra di 7 giorni, come l'anello di prima): a una settimana è appena accennata, il giorno della partita è tutta disegnata.
 * Al centro i giorni (o le ore il giorno stesso). Prima del primo disegno nel browser niente cifre, come il resto dei conti.
 */

// Spirale di Archimede da fuori verso dentro: un giro e mezzo abbondante tra raggio 46 e 31 (centro libero per la cifra).
const TURNS = 1.7;
const R_OUT = 46;
const R_IN = 31;
const STEPS = 180;
const SPIRAL = (() => {
  const pts: string[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const a = -Math.PI / 2 + t * TURNS * 2 * Math.PI;
    const r = R_OUT - (R_OUT - R_IN) * t;
    pts.push(`${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}`;
})();

export function SunCountdown({ at }: { at: string }) {
  const { left, days, hours, mins, live, ready } = useCountdownParts(at);
  // Quanto della spirale è disegnato: 0 a una settimana o più, 1 all'inizio. Prima del primo calcolo nel browser: niente.
  const wound = ready ? 1 - left / WINDOW_MIN : 0;

  let big: string | null = null;
  let small: string | null = null;
  if (live) big = "ora";
  else if (days !== null && days > 0) {
    big = String(days);
    small = days === 1 ? "giorno" : "giorni";
  } else if (days === 0 && hours !== null) {
    big = `${hours}h`;
    small = `${mins} min`;
  }

  return (
    <div className="lgs-sun" data-countdown data-live={live ? "" : undefined}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <path d={SPIRAL} pathLength={1} className="lgs-sun-track" />
        {/* Rimontata quando arriva il primo calcolo: la spirale si avvolge una volta sola, fino al punto giusto. */}
        {ready && (
          <path
            key="fill"
            d={SPIRAL}
            pathLength={1}
            className="lgs-sun-fill"
            style={{ strokeDasharray: `${Math.max(0.02, wound)} 2`, ["--w" as string]: Math.max(0.02, wound) }}
          />
        )}
      </svg>
      <span className="lgs-sun-in">
        {big && <b>{big}</b>}
        {small && <small>{small}</small>}
      </span>
    </div>
  );
}
