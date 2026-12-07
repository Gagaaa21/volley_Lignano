"use client";

import { startTransition, useActionState, useState } from "react";
import { CheckCircle2, Eye, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Field";
import { saveAccessAction, type AccessFormState } from "../actions";

export interface AccessRow {
  /** Funzione e ambito di questa riga (es. «Partite» · «solo U14»). */
  resource: string;
  label: string;
  scope: string;
  scopeLabel: string;
  actions: { action: string; label: string; grant: string; checked: boolean }[];
}
export interface AccessGroup { title: string; rows: AccessRow[] }

const initial: AccessFormState = {};

/** Matrice dei permessi di una persona: una riga per (funzione, ambito) con le sole azioni applicabili. In sola lettura le caselle non si toccano. */
export function AccessForm({ staffId, groups, editable, copiedFrom }: { staffId: string; groups: AccessGroup[]; editable: boolean; copiedFrom: string | null }) {
  const [state, formAction, pending] = useActionState(saveAccessAction, initial);
  // Le caselle sono controllate dallo stato: dopo ogni invio React azzera i moduli, e «Vedi cosa cambia» non deve far perdere le scelte.
  const [checked, setChecked] = useState<Set<string>>(
    () => new Set(groups.flatMap((g) => g.rows.flatMap((r) => r.actions.filter((a) => a.checked).map((a) => a.grant)))),
  );
  /** Si invia lo stato delle scelte, non il modulo del browser: React azzera le caselle dopo ogni invio di un modulo e le scelte andrebbero perse. */
  const send = (intent: "anteprima" | "salva") => {
    const data = new FormData();
    data.set("staffId", staffId);
    data.set("intent", intent);
    if (copiedFrom) data.set("copiedFrom", copiedFrom);
    for (const grant of [...checked].sort()) data.append("grant", grant);
    startTransition(() => formAction(data));
  };
  const toggle = (grant: string) =>
    setChecked((previous) => {
      const next = new Set(previous);
      if (!next.delete(grant)) next.add(grant);
      return next;
    });

  return (
    <form onSubmit={(event) => event.preventDefault()} className="space-y-6" data-access-form>

      {groups.map((group) => (
        <section key={group.title}>
          <h3 className="eyebrow mb-2">{group.title}</h3>
          <ul className="divide-y divide-border/60 rounded-2xl border border-border/60 bg-card">
            {group.rows.map((row) => (
              <li key={`${row.resource}:${row.scope}`} className="px-3.5 py-3" data-access-row={`${row.resource}:${row.scope}`}>
                <p className="text-[15px] font-semibold text-foreground">
                  {row.label} <span className="font-normal text-muted-foreground">· {row.scopeLabel}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {row.actions.map((a) => (
                    <label
                      key={a.grant}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border bg-background px-3.5 text-sm font-medium has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:text-primary has-[:disabled]:cursor-default has-[:disabled]:opacity-80"
                    >
                      <input type="checkbox" name="grant" value={a.grant} checked={checked.has(a.grant)} onChange={() => toggle(a.grant)} disabled={!editable} className="h-4 w-4 accent-[var(--primary)]" />
                      {a.label}
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {state.error && (
        <div className="rounded-xl bg-destructive/8 px-3.5 py-2.5" role="alert">
          <FieldError>{state.error}</FieldError>
        </div>
      )}

      {(state.added || state.removed) && (
        <div className="rounded-2xl border border-border/60 bg-card px-4 py-3 text-sm" data-access-diff>
          <p className="flex items-center gap-2 font-semibold text-foreground">
            {state.saved ? <CheckCircle2 className="h-4 w-4 text-success" /> : <Eye className="h-4 w-4" />}
            {state.saved ? "Salvato. Ecco che cosa è cambiato" : "Che cosa sta cambiando"}
          </p>
          <ul className="mt-2 space-y-1">
            {state.added?.map((line) => <li key={`a${line}`} className="text-success">+ {line} — aggiunto</li>)}
            {state.removed?.map((line) => <li key={`r${line}`} className="text-destructive">− {line} — tolto</li>)}
          </ul>
        </div>
      )}

      {editable ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => send("anteprima")} variant="secondary" disabled={pending}>
            <Eye className="h-4 w-4" /> Vedi cosa cambia
          </Button>
          <Button type="button" onClick={() => send("salva")} disabled={pending}>
            <Save className="h-4 w-4" /> {pending ? "Salvataggio…" : "Salva"}
          </Button>
        </div>
      ) : (
        <p className="rounded-xl bg-muted px-3.5 py-2.5 text-sm text-muted-foreground" data-access-readonly>
          Sola lettura: i permessi individuali non sono ancora attivi. Qui vedi i permessi generati da quelli di oggi; il sito continua a usare questi ultimi.
        </p>
      )}
    </form>
  );
}
