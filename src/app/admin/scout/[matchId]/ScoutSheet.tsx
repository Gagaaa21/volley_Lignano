"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

/** Il punteggio che resta in vista sopra ogni finestra (ricezione compresa): solo di squadra, mai di una singola atleta. */
export type ScoutScoreGlance = { set: number; us: number; opp: number; setsUs: number; setsOpp: number; over: boolean };
export const ScoutScoreContext = createContext<ScoutScoreGlance | null>(null);

function ScoreGlance({ glance }: { glance: ScoutScoreGlance }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-2 flex justify-center px-3 sm:top-3"
      data-scout-score-glance
      aria-label={`Punteggio: noi ${glance.us}, loro ${glance.opp}`}
      role="status"
    >
      <div className="flex items-center gap-3 rounded-full bg-sea-950 px-4 py-1.5 text-white shadow-lg ring-1 ring-white/10">
        <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-white/60">
          {glance.over ? "Finita" : `${glance.set}° set`}
        </span>
        <span className="tabular flex items-baseline gap-1.5 font-display text-xl font-extrabold leading-none" data-scout-score-glance-score>
          <span>{glance.us}</span>
          <span aria-hidden className="text-white/35">–</span>
          <span>{glance.opp}</span>
        </span>
        <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-white/60">
          Set <b className="tabular text-white">{glance.setsUs}–{glance.setsOpp}</b>
        </span>
      </div>
    </div>
  );
}

/**
 * La finestra dello Scout: dal basso sul telefono, al centro dallo schermo medio in su. Si chiude con la X, con Esc o
 * toccando fuori. Ci stanno le scelte dei tasti dei punti («chi?», l'errore) e la ricezione, che si apre da sola.
 * `wide` la allarga per chi ha due colonne (per esempio il campo e i voti affiancati); `closeOnBackdrop={false}` non la chiude
 * toccando fuori (la ricezione, che si apre da sola: un tocco di troppo non deve cancellarla).
 */
export function Sheet({
  title,
  subtitle,
  onClose,
  children,
  testId,
  wide = false,
  closeOnBackdrop = true,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  testId: string;
  wide?: boolean;
  closeOnBackdrop?: boolean;
}) {
  useEffect(() => {
    // Esc chiude solo la finestra: in cattura e fermando l'evento, lo schermo intero simulato che sta sotto (che si chiude con
    // Esc) resta com'è. Fermarlo serve anche perché lo schermo intero, ridisegnandosi, cambierebbe questo ascolto a metà
    // dell'evento e la finestra non vedrebbe più il tasto.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const glance = useContext(ScoutScoreContext);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-sea-950/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={closeOnBackdrop ? onClose : undefined}
    >
      {glance && <ScoreGlance glance={glance} />}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === "string" ? title : undefined}
        data-scout-sheet={testId}
        className={cn(
          "max-h-[calc(100dvh-4rem)] w-full overflow-y-auto rounded-t-2xl border border-border-subtle bg-surface p-4 shadow-[0_24px_60px_-20px_rgba(9,26,38,0.55)] sm:rounded-2xl sm:p-5",
          wide ? "max-w-3xl" : "max-w-xl",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight text-foreground">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-muted-foreground">{subtitle}</p>}
          </div>
          <Button variant="quiet" size="icon-sm" onClick={onClose} aria-label="Chiudi">
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}
