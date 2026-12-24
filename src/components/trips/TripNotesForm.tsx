"use client";

import { useActionState, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Label, Textarea } from "@/components/ui/Field";
import { saveTripNotesAction, type TripNotesState } from "@/app/admin/trasferte/actions";

const initialState: TripNotesState = {};

/** Le note riservate della trasferta. Dice se ha salvato (o perché no); se il salvataggio non riesce, il testo scritto resta. */
export function TripNotesForm({ matchId, notes }: { matchId: string; notes: string }) {
  const [state, formAction, pending] = useActionState(saveTripNotesAction, initialState);
  const [text, setText] = useState(() => notes.replace(/\r\n?/g, "\n"));
  const saved = !pending && state.saved !== undefined && state.saved === text.trim();

  return (
    <form action={formAction} className="space-y-3" data-trip-notes-form>
      <input type="hidden" name="matchId" value={matchId} />
      <Label htmlFor="trip-notes" className="sr-only">
        Note sulla trasferta
      </Label>
      <Textarea
        id="trip-notes"
        name="notes"
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={2000}
        placeholder="Es. pranzo al sacco, rientro verso le 20"
      />
      <div className="flex flex-wrap items-center justify-end gap-3">
        {state.error && !pending && (
          <p role="alert" className="text-sm font-medium text-danger">
            {state.error}
          </p>
        )}
        <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-success" data-trip-notes-saved={saved || undefined}>
          {saved && (
            <>
              <Check className="h-4 w-4" aria-hidden />
              Note salvate
            </>
          )}
        </p>
        <Button type="submit" size="sm" variant="outline" disabled={pending} data-trip-notes-save>
          {pending ? "Salvataggio…" : "Salva le note"}
        </Button>
      </div>
    </form>
  );
}
