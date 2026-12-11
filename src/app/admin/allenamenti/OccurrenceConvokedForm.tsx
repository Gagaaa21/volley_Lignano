"use client";

import { useActionState } from "react";
import { RotateCcw, Save, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ConvokedPicker, type ConvokedPickerAthlete } from "@/components/forms/ConvokedPicker";
import { saveOccurrenceConvokedAction, type OccurrenceConvokedState } from "./actions";

const initialState: OccurrenceConvokedState = {};

/** Chi è convocato solo a questo allenamento: le altre date della serie restano come sono. */
export function OccurrenceConvokedForm({
  ruleId,
  date,
  athletes,
  current,
  changed,
}: {
  ruleId: string;
  date: string;
  athletes: ConvokedPickerAthlete[];
  /** Convocate di questo giorno (vuoto = nessuna). */
  current: string[];
  /** Questo giorno ha convocate diverse da quelle della serie. */
  changed: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveOccurrenceConvokedAction, initialState);
  // Dopo un salvataggio la pagina arriva con i valori nuovi: la scelta riparte da lì.
  const key = `${changed}|${[...current].sort().join(",")}`;

  return (
    <form action={formAction} className="space-y-4" data-occurrence-convoked>
      <input type="hidden" name="ruleId" value={ruleId} />
      <input type="hidden" name="date" value={date} />

      <div className="flex items-start gap-3">
        <span className="icon-chip">
          <Users className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-[15px] font-bold leading-tight text-foreground">
            Chi è convocato solo questo giorno
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Scegli le atlete (o un&apos;intera categoria): le altre date della serie restano come sono. Senza nessuna
            spunta non è convocata nessuna.
          </p>
        </div>
      </div>

      {changed && (
        <p className="rounded-xl bg-warning-soft px-3.5 py-2.5 text-sm text-warning" data-occurrence-convoked-changed>
          <span className="font-semibold">Convocate cambiate solo per questo giorno.</span>
        </p>
      )}

      <ConvokedPicker key={key} athletes={athletes} initial={current} />

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" name="intent" value="save" disabled={pending}>
          <Save className="h-4 w-4" />
          {pending ? "Salvo…" : "Salva solo per questo giorno"}
        </Button>
        {changed && (
          <Button type="submit" name="intent" value="reset" variant="outline" disabled={pending}>
            <RotateCcw className="h-4 w-4" />
            Torna alle convocate di sempre
          </Button>
        )}
      </div>

      {state.error && <p className="text-sm font-medium text-destructive">{state.error}</p>}
      {state.message && (
        <p className="text-sm font-medium text-success" role="status">
          {state.message}
        </p>
      )}
    </form>
  );
}
