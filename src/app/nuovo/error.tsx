"use client";

import { TriangleAlert } from "lucide-react";

/** Qualcosa è andato storto: messaggio chiaro e un solo pulsante (nessun dato tecnico mostrato). */
export default function ErrorState({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="lg-col lg-page" style={{ paddingTop: 80 }}>
      <div className="lg-state" role="alert">
        <span className="lg-lead lg-lead--icon lg-bg-orange">
          <TriangleAlert size={24} aria-hidden />
        </span>
        <h2>Qualcosa è andato storto</h2>
        <p>Probabilmente un problema di connessione. Riprova tra qualche istante.</p>
        <button type="button" className="lg-btn" onClick={reset}>
          Riprova
        </button>
      </div>
    </main>
  );
}
