"use client";

import { useState } from "react";
import { CATEGORY_LABELS, NO_CATEGORY_LABEL } from "@/lib/category";
import type { Category } from "@/lib/types";

export interface ConvokedPickerAthlete {
  id: string;
  fullName: string;
  category?: Category | null;
  /** Atleta del Minivolley segnata «U12/13»: ha un gruppo tutto suo. */
  u1213?: boolean;
}

/**
 * Scelta delle atlete convocate a un allenamento: gruppi per categoria, con «Tutta la categoria» per spuntarla
 * in blocco. I campi si chiamano «convokedAthleteIds». Chiave diversa = selezione riparte da `initial`.
 */
export function ConvokedPicker({
  athletes,
  initial,
}: {
  athletes: ConvokedPickerAthlete[];
  initial: string[];
}) {
  const [convoked, setConvoked] = useState<Set<string>>(() => new Set(initial));

  function toggleGroup(ids: string[], on: boolean) {
    setConvoked((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }
  const groups = (["U14", "U15", "U12", null] as const)
    .map((c) => ({
      key: c ?? "none",
      label: c === "U12" ? "Under 12/13" : c ? CATEGORY_LABELS[c] : NO_CATEGORY_LABEL,
      athletes: athletes.filter((a) => (a.u1213 ? "U12" : (a.category ?? null)) === c),
    }))
    .filter((g) => g.athletes.length > 0);

  return (
    <div className="space-y-4" data-convoked-picker>
      {groups.map((g) => {
        const allOn = g.athletes.every((a) => convoked.has(a.id));
        return (
          <div key={g.key} data-convoked-group={g.key}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {g.label} · {g.athletes.length}
              </p>
              <button
                type="button"
                onClick={() => toggleGroup(g.athletes.map((a) => a.id), !allOn)}
                className="rounded-full border border-border px-3 py-1 text-xs font-medium transition-colors hover:bg-surface-muted"
              >
                {allOn ? "Togli tutta la categoria" : "Tutta la categoria"}
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {g.athletes.map((a) => (
                <label
                  key={a.id}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm transition-colors hover:bg-surface-muted has-[:checked]:border-foreground/40 has-[:checked]:bg-surface-muted"
                >
                  <input
                    type="checkbox"
                    name="convokedAthleteIds"
                    value={a.id}
                    checked={convoked.has(a.id)}
                    onChange={(e) => toggleGroup([a.id], e.target.checked)}
                    className="h-4 w-4 accent-foreground"
                  />
                  <span className="font-medium">{a.fullName}</span>
                </label>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
