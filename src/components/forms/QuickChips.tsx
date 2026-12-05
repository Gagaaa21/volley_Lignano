"use client";

import { cn } from "@/lib/cn";

export interface QuickChip {
  /** Valore proposto (la data, l'ora, la durata in minuti…): serve anche a riconoscere quale è già scelto. */
  key: string;
  label: string;
}

/**
 * Scelte rapide sotto un campo: un tocco scrive il valore nel campo, che resta quello vero e si può sempre scrivere a mano.
 * Pensate per il telefono (alte almeno 40 px), dove i selettori di data e ora del sistema sono lenti.
 */
export function QuickChips({
  label,
  chips,
  selectedKey,
  onPick,
  name,
}: {
  label: string;
  chips: QuickChip[];
  selectedKey?: string | null;
  onPick: (key: string) => void;
  /** Per le prove: `data-quick="<name>"` sul gruppo e `data-quick-value` su ogni tocco. */
  name: string;
}) {
  if (chips.length === 0) return null;
  return (
    <div className="mt-2.5" role="group" aria-label={label} data-quick={name}>
      <p className="mb-1.5 text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {chips.map((chip) => {
          const active = selectedKey === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              aria-pressed={active}
              data-quick-value={chip.key}
              onClick={() => onPick(chip.key)}
              className={cn(
                "press inline-flex h-10 items-center rounded-full border px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:h-8 sm:px-3",
                active
                  ? "border-primary/40 bg-primary-soft text-primary"
                  : "border-input bg-surface text-foreground/80 hover:border-border-strong hover:text-foreground",
              )}
            >
              <span className="tabular">{chip.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
