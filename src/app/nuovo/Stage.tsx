"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Il «palco» della home del sito 2.0: il campo da pallavolo disegnato in prospettiva dietro alla prossima partita, il conto
 * alla rovescia a caselle (giorni, ore, minuti, secondi) e la barra in alto che resta trasparente finché il palco è in vista.
 */

/** Il campo visto dalla tribuna: linee di fondo, laterali, linee dei 3 metri e la rete con i pali. Solo disegno. */
export function Court() {
  // Prospettiva semplice: il fondo lontano è più stretto. Profondità 0 (lontano) → 1 (vicino).
  const far = 64;
  const near = 262;
  const y = (t: number) => far + (near - far) * (t * t * 0.35 + t * 0.65);
  const x = (t: number, side: -1 | 1) => 200 + side * (92 + 108 * t);
  const line = (t: number) => `M${x(t, -1)} ${y(t)} L${x(t, 1)} ${y(t)}`;
  const net = 0.42;
  return (
    <svg className="lgp-court" viewBox="0 0 400 280" preserveAspectRatio="xMidYMax slice" aria-hidden focusable="false">
      <path d={`M${x(0, -1)} ${y(0)} L${x(0, 1)} ${y(0)} L${x(1, 1)} ${y(1)} L${x(1, -1)} ${y(1)} Z`} className="lgp-court-floor" />
      <path d={`M${x(0, -1)} ${y(0)} L${x(1, -1)} ${y(1)} M${x(0, 1)} ${y(0)} L${x(1, 1)} ${y(1)}`} className="lgp-court-line" />
      <path d={`${line(0)} ${line(1)}`} className="lgp-court-line" />
      <path d={`${line(net - 0.16)} ${line(net + 0.2)}`} className="lgp-court-line lgp-court-line--3m" />
      <path d={line(net)} className="lgp-court-line lgp-court-line--mid" />
      {/* La rete: una fascia a maglie sopra la linea di metà campo, tra due pali. */}
      <g className="lgp-net">
        <path d={`M${x(net, -1) - 6} ${y(net)} V${y(net) - 46} M${x(net, 1) + 6} ${y(net)} V${y(net) - 46}`} className="lgp-net-post" />
        <rect x={x(net, -1) - 6} y={y(net) - 44} width={x(net, 1) - x(net, -1) + 12} height={20} className="lgp-net-mesh" />
        <path d={`M${x(net, -1) - 6} ${y(net) - 44} H${x(net, 1) + 6}`} className="lgp-net-band" />
      </g>
    </svg>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Il conto alla rovescia a caselle; quando l'evento è in corso dice «In corso». Prima che la pagina sia pronta mostra trattini. */
export function ClockCountdown({ at, durationMinutes = 120 }: { at: string; durationMinutes?: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  const start = new Date(at).getTime();
  const left = now === null ? null : Math.max(0, Math.floor((start - now) / 1000));
  const live = now !== null && now >= start && now < start + durationMinutes * 60_000;
  if (live) {
    return (
      <div className="lgp-clock" data-live role="timer" aria-label="In corso">
        <span className="lgp-live">
          <i aria-hidden /> In corso
        </span>
      </div>
    );
  }
  const parts =
    left === null
      ? null
      : { d: Math.floor(left / 86400), h: Math.floor((left % 86400) / 3600), m: Math.floor((left % 3600) / 60), s: left % 60 };
  const cells: [string, string][] = [
    [parts ? String(parts.d) : "–", parts?.d === 1 ? "giorno" : "giorni"],
    [parts ? pad(parts.h) : "–", "ore"],
    [parts ? pad(parts.m) : "–", "min"],
    [parts ? pad(parts.s) : "–", "sec"],
  ];
  const label = parts ? `Mancano ${parts.d} ${parts.d === 1 ? "giorno" : "giorni"}, ${parts.h} ore e ${parts.m} minuti` : "Conto alla rovescia";
  return (
    <div className="lgp-clock" role="timer" aria-label={label} data-countdown>
      {cells.map(([value, unit]) => (
        <span key={unit} className="lgp-cell" aria-hidden>
          <b key={value}>{value}</b>
          <small>{unit}</small>
        </span>
      ))}
    </div>
  );
}

/** Finché il palco è in vista la barra in alto è trasparente (sul colore del palco); poi torna di vetro con il titolo. */
export function StageWatch({ title }: { title: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const stage = ref.current?.closest(".lgp-stage");
    const target = document.getElementById("lg-bar-title");
    if (!stage) return;
    if (target) target.textContent = title;
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Se il fondo del palco è ancora più sotto dello schermo (telefoni piccoli) il palco è in vista: conta solo quando esce in alto.
        const gone = !entry.isIntersecting && entry.boundingClientRect.top < 60;
        root.toggleAttribute("data-lg-compact", gone);
        root.toggleAttribute("data-lg-stage", !gone);
      },
      { rootMargin: "-60px 0px 0px 0px", threshold: 0 },
    );
    // Si osserva la parte bassa del palco: la barra cambia quando il palco è quasi uscito.
    const probe = stage.querySelector(".lgp-probe") ?? stage;
    observer.observe(probe);
    const onScroll = () => root.toggleAttribute("data-lg-scrolled", window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      root.removeAttribute("data-lg-scrolled");
      root.removeAttribute("data-lg-compact");
      root.removeAttribute("data-lg-stage");
      if (target) target.textContent = "";
    };
  }, [title]);
  return <span ref={ref} hidden />;
}
