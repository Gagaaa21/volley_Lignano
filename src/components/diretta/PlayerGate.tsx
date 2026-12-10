"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { embedUrl, type Camera } from "@/lib/diretta/streams";

const CONSENT_KEY = "vl-diretta-video";

function alreadyAccepted(): boolean {
  try {
    return sessionStorage.getItem(CONSENT_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Il video di YouTube parte solo dopo un tocco: finché non lo si preme il dispositivo non contatta Google (né il suo IP
 * gli arriva). La scelta vale fino alla chiusura della scheda; il punteggio, che è nostro, si vede comunque.
 */
export function PlayerGate({ camera }: { camera: Camera }) {
  const [accepted, setAccepted] = useState(alreadyAccepted);

  if (accepted) {
    return (
      <iframe
        key={camera.id}
        src={embedUrl(camera.id)}
        title={`Diretta: ${camera.name}`}
        className="absolute inset-0 h-full w-full border-0"
        allow="autoplay; encrypted-media; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        data-diretta-player={camera.id}
      />
    );
  }

  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-neutral-900 px-5 text-center text-white"
      data-diretta-gate
    >
      <button
        type="button"
        onClick={() => {
          try {
            sessionStorage.setItem(CONSENT_KEY, "1");
          } catch {
            // Senza memoria del browser la scelta vale solo per questa visita.
          }
          setAccepted(true);
        }}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-neutral-900 shadow-lg active:scale-95"
        data-diretta-play
      >
        <Play className="h-4 w-4 fill-current" />
        Guarda il video
      </button>
      <p className="max-w-xs text-xs leading-snug text-white/70">
        Il video è di YouTube: premendo, il tuo dispositivo si collega a Google. Il punteggio resta visibile comunque.
      </p>
    </div>
  );
}
