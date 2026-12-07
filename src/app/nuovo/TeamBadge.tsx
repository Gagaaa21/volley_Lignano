"use client";

import Image from "next/image";
import { useState } from "react";
import crest from "@/assets/lignano-crest.png";
import { initialsOf } from "@/lib/federation/teamName";

/**
 * Il logo di una squadra in un tondino: il nostro stemma, il logo vero dell'avversaria (servito dal nostro sito) oppure,
 * se manca o non si carica, le iniziali. Mai testo troppo piccolo, mai fuori dal riquadro.
 */
export function TeamBadge({ name, src, ours = false, size = "md" }: { name: string; src?: string | null; ours?: boolean; size?: "sm" | "md" | "lg" }) {
  const [failed, setFailed] = useState<string | null>(null);
  const cls = `lgt lgt--${size}`;
  if (ours) {
    return (
      <span className={`${cls} lgt--ours`} role="img" aria-label="Volley Lignano">
        <Image src={crest} alt="" width={40} height={40} />
      </span>
    );
  }
  if (src && failed !== src) {
    return (
      <span className={cls} role="img" aria-label={name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(src)}
          ref={(img) => {
            if (img && img.complete && img.naturalWidth === 0) setFailed(src);
          }}
        />
      </span>
    );
  }
  return (
    <span className={`${cls} lgt--init`} role="img" aria-label={name}>
      {initialsOf(name)}
    </span>
  );
}
