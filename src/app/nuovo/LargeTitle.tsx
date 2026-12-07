"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Titolo grande in stile iOS: quando esce dallo schermo il titolo compatto compare al centro della barra in alto
 * (`#lg-bar-title`). Solo presentazione: nessun dato, nessuna logica del sito.
 */
export function LargeTitle({ title, eyebrow, children }: { title: string; eyebrow?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = document.getElementById("lg-bar-title");
    const node = ref.current;
    if (!target || !node) return;
    target.textContent = title;
    const observer = new IntersectionObserver(([entry]) => {
      document.documentElement.toggleAttribute("data-lg-compact", !entry.isIntersecting);
    }, { rootMargin: "-56px 0px 0px 0px", threshold: 0 });
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.removeAttribute("data-lg-compact");
      target.textContent = "";
    };
  }, [title]);
  return (
    <div className="lg-title" ref={ref}>
      {eyebrow && <small>{eyebrow}</small>}
      <h1>{title}</h1>
      {children}
    </div>
  );
}
