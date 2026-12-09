import type { EditorState } from "./actions";

/** Esito di un salvataggio: errore in rosso, riuscita in verde, avviso in giallo. */
export function StateMessage({ state }: { state: EditorState }) {
  return (
    <div className="min-w-0 text-sm" role="status">
      {state.error && <p className="font-medium text-destructive">{state.error}</p>}
      {state.success && <p className="font-medium text-success">{state.success}</p>}
      {state.warning && <p className="font-medium text-warning">{state.warning}</p>}
    </div>
  );
}
