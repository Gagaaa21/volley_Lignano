import type { HolidayGreeting } from "@/lib/holidays";
import { Snow } from "./Snow";

/**
 * Le feste sul palco di «Oggi»: una ghirlanda d'abete con le luci e le palline a forma di pallone, la neve che cade e si posa sul
 * bordo, gli auguri. I testi e i giorni stanno in lib/holidays.ts, lo stile in feste.css; si spengono dall'Editor del sito.
 */

const SWAG = 180; // larghezza di un festone
const DIP = 30; // quanto scende
const COUNT = 13; // dispari: al centro c'è la pancia di un festone; bastano per 2340 px
const num = (n: number) => Number(n.toFixed(1));
const curve = (t: number) => ({ x: t * SWAG, y: 6 + 4 * DIP * t * (1 - t) });

/** Gli aghi di un festone: trattini ai due lati del filo, con lunghezze e angoli che variano (sempre gli stessi, niente a caso). */
function needles(offset: number) {
  let d = "";
  for (let i = 0; i <= 62; i++) {
    const t = i / 62;
    const { x, y } = curve(t);
    const along = Math.atan2(4 * DIP * (1 - 2 * t), SWAG);
    const wobble = Math.sin(i * 12.9898 + offset * 78.233);
    for (const side of [-1, 1]) {
      const angle = along + side * (0.95 + wobble * 0.35);
      const length = 8.5 + 3.5 * Math.sin(i * 4.1 + side + offset);
      d += `M${num(x)} ${num(y)}l${num(Math.cos(angle) * length)} ${num(Math.sin(angle) * length)}`;
    }
  }
  return d;
}

const LIGHTS = [0.12, 0.37, 0.63, 0.88];
const BALLS = ["red", "gold", "white"] as const;

/** Una pallina-pallone: le cuciture del pallone da pallavolo su una pallina di vetro. */
function Ball({ tone, drop }: { tone: (typeof BALLS)[number]; drop: number }) {
  return (
    <g className="lgn-ball" data-tone={tone}>
      <path d={`M0 0V${drop}`} className="lgn-thread" />
      <rect x={-4} y={drop - 1} width={8} height={6} rx={1.5} className="lgn-cap" />
      <g transform={`translate(0 ${drop + 22})`}>
        <circle r={18} fill={`url(#lgn-${tone})`} />
        <g transform="scale(1.8) translate(-12 -12)" className="lgn-seams">
          <path d="M11.1 7.1a16.55 16.55 0 0 1 10.9 4M12 12a12.6 12.6 0 0 1-8.7 5M16.8 13.6a16.55 16.55 0 0 1-9 7.5M20.7 17a12.8 12.8 0 0 0-8.7-5 13.3 13.3 0 0 1 0-10M6.3 3.8a16.55 16.55 0 0 0 1.9 11.5" />
        </g>
        <ellipse cx={-6.5} cy={-8} rx={5} ry={3} transform="rotate(-38 -6.5 -8)" className="lgn-shine" />
      </g>
    </g>
  );
}

function Garland() {
  const swags = Array.from({ length: COUNT }, (_, i) => i);
  return (
    <svg className="lgn-garland" width={SWAG * COUNT} height={96} viewBox={`0 0 ${SWAG * COUNT} 96`} aria-hidden focusable="false">
      <defs>
        {(
          [
            ["red", "#ff7a6b", "#d3202f", "#7d0d1f"],
            ["gold", "#ffe9a8", "#e9b13c", "#94600f"],
            ["white", "#ffffff", "#dfe8fb", "#93a9d6"],
          ] as const
        ).map(([tone, light, mid, dark]) => (
          <radialGradient key={tone} id={`lgn-${tone}`} cx="35%" cy="28%" r="80%">
            <stop offset="0" stopColor={light} />
            <stop offset="0.5" stopColor={mid} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        ))}
        {(["#ffc24d", "#fff1cc"] as const).map((color, i) => (
          <radialGradient key={color} id={`lgn-glow-${i}`}>
            <stop offset="0" stopColor={color} stopOpacity="0.75" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
        <g id="lgn-swag">
          <path d={needles(0)} className="lgn-fir lgn-fir--dark" />
          <path d={needles(1)} className="lgn-fir" />
          <path d={needles(2)} className="lgn-fir lgn-fir--light" />
        </g>
      </defs>
      {/* Le palline pendono dai punti alti, dietro al verde. */}
      {swags.slice(1).map((i) => (
        <g key={i} transform={`translate(${i * SWAG} 4)`} style={{ "--lgn-i": i % 4 } as React.CSSProperties}>
          <Ball tone={BALLS[i % 3]} drop={i % 2 ? 26 : 38} />
        </g>
      ))}
      {swags.map((i) => (
        <use key={i} href="#lgn-swag" x={i * SWAG} />
      ))}
      {swags.flatMap((i) =>
        LIGHTS.map((t, j) => {
          const { x, y } = curve(t);
          return (
            <g key={`${i}-${j}`} className="lgn-light" data-warm={(i + j) % 2 ? "" : undefined} style={{ "--lgn-i": (i * 3 + j * 5) % 7 } as React.CSSProperties}>
              <circle cx={num(i * SWAG + x)} cy={num(y + 5)} r={15} fill={`url(#lgn-glow-${(i + j) % 2})`} />
              <circle cx={num(i * SWAG + x)} cy={num(y + 5)} r={3.4} />
            </g>
          );
        }),
      )}
    </svg>
  );
}

export function HolidayStage({ greeting }: { greeting: HolidayGreeting }) {
  return (
    <>
      <Snow />
      <Garland />
      <svg className="lgn-drift" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden focusable="false">
        <path d="M0 20C90 -2 190 4 300 18S520 30 640 12 860 -4 960 10s160 16 240 0V60H0Z" className="lgn-drift-back" />
        <path d="M0 30C80 30 130 14 240 14S430 32 560 30 740 12 850 14s150 18 220 16 90-14 130-14V60H0Z" />
      </svg>
      <div className="lg-col lgn-greeting" data-holiday-greeting data-site-part="holidays">
        <p className="lgn-title">{greeting.title}</p>
        <p className="lgn-text">{greeting.text}</p>
      </div>
    </>
  );
}
