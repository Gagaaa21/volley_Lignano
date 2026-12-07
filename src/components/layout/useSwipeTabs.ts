"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  SWIPE_EDGE,
  directionBetween,
  dragOffset,
  isHorizontal,
  neighbourTab,
  swipeResult,
  tabIndex,
  type SwipeDir,
} from "@/lib/swipe-tabs";

/**
 * Cambiare scheda scorrendo di lato, come nelle app del telefono: il contenuto segue il dito, e se si lascia dopo un tratto
 * sufficiente (o con un gesto rapido) si passa alla scheda accanto, che entra dal lato giusto. Anche il tocco sulla barra fa
 * entrare la pagina dal lato giusto, secondo l'ordine delle schede. Con il movimento ridotto non c'è animazione, ma lo
 * scorrimento funziona lo stesso.
 */

/** La direzione dell'ultima navigazione tra schede: la pagina che arriva se la legge una sola volta. */
let pending: { dir: SwipeDir; at: number } | null = null;

export function markTabNav(hrefs: string[], from: string, to: string) {
  const dir = directionBetween(hrefs, from, to);
  pending = dir ? { dir, at: Date.now() } : null;
}

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Il gesto parte da un punto dove scorrere di lato ha un altro significato (testo da scrivere, tabelle larghe, finestre aperte…)? */
function blocked(start: EventTarget | null): boolean {
  let node = start instanceof Element ? start : null;
  while (node && node !== document.body) {
    if (node.matches('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="slider"], [aria-modal="true"], dialog, canvas, video, [data-no-swipe], [data-sections-panel]')) {
      return true;
    }
    const style = getComputedStyle(node);
    if ((style.overflowX === "auto" || style.overflowX === "scroll") && node.scrollWidth > node.clientWidth + 1) return true;
    node = node.parentElement;
  }
  // Una finestra o un menù aperti bloccano la pagina sotto: lì non si cambia scheda.
  return document.body.style.overflow === "hidden" || Boolean(document.querySelector('[role="dialog"], [aria-modal="true"], dialog[open]'));
}

/**
 * `onPastEnd`: se c'è, scorrere verso sinistra oltre l'ultima scheda non è a vuoto ma fa qualcosa (nell'area riservata apre
 * «Altro», da cui si raggiungono tutte le altre sezioni).
 */
export function useSwipeTabs(hrefs: string[], pathname: string, onPastEnd?: () => void) {
  const router = useRouter();
  const key = hrefs.join("|");
  const pastEnd = useRef(onPastEnd);
  useEffect(() => {
    pastEnd.current = onPastEnd;
  });

  // La pagina che arriva entra dal lato da cui si «arriva» nell'ordine delle schede.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const arrival = pending;
      pending = null;
      if (!arrival || Date.now() - arrival.at > 4000 || reducedMotion()) return;
      const shift = arrival.dir === "next" ? 36 : -36;
      document.querySelector("main")?.animate(
        [
          { opacity: 0, transform: `translateX(${shift}px)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      );
    });
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  useEffect(() => {
    const list = key.split("|");
    if (tabIndex(list, pathname) < 0) return;

    let startX = 0;
    let startY = 0;
    let startAt = 0;
    let state: "idle" | "watching" | "dragging" | "ignored" = "idle";
    let main: HTMLElement | null = null;

    const setOffset = (dx: number, hasTarget: boolean) => {
      if (!main || reducedMotion()) return;
      const offset = dragOffset(dx, hasTarget);
      main.style.transition = "none";
      main.style.transform = `translate3d(${offset}px, 0, 0)`;
      main.style.opacity = String(1 - Math.min(Math.abs(offset) / 260, 0.35));
    };
    const settle = (el: HTMLElement | null, ms = 220) => {
      if (!el) return;
      el.style.transition = `transform ${ms}ms cubic-bezier(0.2, 0.8, 0.2, 1), opacity ${ms}ms ease`;
      el.style.transform = "";
      el.style.opacity = "";
      window.setTimeout(() => {
        el.style.transition = "";
      }, ms + 40);
    };

    const onStart = (e: TouchEvent) => {
      state = "ignored";
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      // Il bordo dello schermo è del gesto «indietro» del telefono.
      if (t.clientX < SWIPE_EDGE || t.clientX > window.innerWidth - SWIPE_EDGE) return;
      if (blocked(e.target)) return;
      startX = t.clientX;
      startY = t.clientY;
      startAt = Date.now();
      main = document.querySelector("main");
      state = "watching";
    };
    const onMove = (e: TouchEvent) => {
      if (state === "idle" || state === "ignored") return;
      if (e.touches.length !== 1) {
        if (state === "dragging") settle(main);
        state = "ignored";
        return;
      }
      const t = e.touches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      if (state === "watching") {
        if (Math.abs(dy) > 10 && !isHorizontal({ dx, dy })) {
          state = "ignored"; // è una scorsa in verticale: la pagina scorre e basta
          return;
        }
        if (!isHorizontal({ dx, dy })) return;
        state = "dragging";
      }
      const dirNow: SwipeDir = dx < 0 ? "next" : "prev";
      setOffset(dx, Boolean(neighbourTab(list, pathname, dirNow)) || (dirNow === "next" && Boolean(pastEnd.current)));
    };
    const onEnd = (e: TouchEvent) => {
      const was = state;
      state = "idle";
      if (was !== "dragging") return;
      const t = e.changedTouches[0];
      const sample = { dx: t.clientX - startX, dy: t.clientY - startY, ms: Date.now() - startAt };
      const dir = swipeResult(sample);
      const target = dir ? neighbourTab(list, pathname, dir) : null;
      const el = main;
      if (dir === "next" && !target && pastEnd.current) {
        settle(el);
        pastEnd.current();
        return;
      }
      if (!dir || !target) {
        settle(el);
        return;
      }
      pending = { dir, at: Date.now() };
      // La pagina che parte scivola via dal lato opposto, poi si cambia scheda.
      if (el && !reducedMotion()) {
        el.style.transition = "transform 120ms ease-in, opacity 120ms ease-in";
        el.style.transform = `translate3d(${dir === "next" ? -48 : 48}px, 0, 0)`;
        el.style.opacity = "0.35";
        window.setTimeout(() => settle(el, 200), 700); // se la pagina non cambiasse, torna a posto
      }
      router.push(target);
    };
    const onCancel = () => {
      if (state === "dragging") settle(main);
      state = "idle";
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", onCancel, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
    };
  }, [key, pathname, router]);
}
