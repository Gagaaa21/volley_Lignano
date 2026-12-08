"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Download, Image as ImageIcon, RotateCw, Share2, X } from "lucide-react";
import { ShareButton, toast } from "./Extras";

/**
 * Gesti e piccole comodità da telefono del sito pubblico 2.0: il foglio che si chiude trascinandolo giù, il mese del calendario
 * che si cambia scorrendo di lato, «tira giù per aggiornare» nell'app sulla schermata Home, una vibrazione leggera ai tocchi
 * importanti (dove il telefono la permette) e la finestra con l'immagine da condividere di una partita.
 */

/** Una vibrazione brevissima di conferma (Android; su iPhone il browser non la permette e non succede niente). */
export function haptic(ms = 8) {
  try {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(ms);
  } catch {
    // Nessuna vibrazione: va bene così.
  }
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Il foglio di un appuntamento si chiude anche trascinandolo verso il basso (dalla maniglia o quando è in cima). */
export function SheetDrag({ closeHref }: { closeHref: string }) {
  const router = useRouter();
  useEffect(() => {
    const sheet = document.querySelector<HTMLElement>("[data-nuovo-sheet] .lg-sheet");
    const backdrop = document.querySelector<HTMLElement>("[data-nuovo-sheet] .lg-sheet-close");
    if (!sheet) return;
    let startY = 0;
    let startAt = 0;
    let dy = 0;
    let state: "idle" | "maybe" | "drag" = "idle";

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || sheet.scrollTop > 0) return;
      startY = e.touches[0].clientY;
      startAt = Date.now();
      dy = 0;
      state = "maybe";
    };
    const onMove = (e: TouchEvent) => {
      if (state === "idle") return;
      const d = e.touches[0].clientY - startY;
      if (state === "maybe") {
        if (Math.abs(d) < 6) return;
        if (d < 0 || sheet.scrollTop > 0) {
          state = "idle"; // si scorre il contenuto del foglio
          return;
        }
        state = "drag";
        sheet.style.animation = "none";
      }
      e.preventDefault();
      dy = Math.max(0, d);
      sheet.style.transition = "none";
      sheet.style.transform = `translate(-50%, ${dy}px)`;
      if (backdrop) backdrop.style.opacity = String(1 - Math.min(dy / 500, 0.7));
    };
    const onEnd = () => {
      if (state !== "drag") {
        state = "idle";
        return;
      }
      state = "idle";
      const speed = dy / Math.max(1, Date.now() - startAt);
      if (dy > 110 || (speed > 0.6 && dy > 30)) {
        haptic();
        sheet.style.transition = reduced() ? "none" : "transform .2s ease-in";
        sheet.style.transform = "translate(-50%, 105%)";
        if (backdrop) backdrop.style.transition = "opacity .2s";
        if (backdrop) backdrop.style.opacity = "0";
        window.setTimeout(() => router.push(closeHref, { scroll: false }), reduced() ? 0 : 170);
      } else {
        sheet.style.transition = "transform .28s cubic-bezier(.2,.9,.25,1)";
        sheet.style.transform = "";
        if (backdrop) backdrop.style.opacity = "";
      }
    };
    sheet.addEventListener("touchstart", onStart, { passive: true });
    sheet.addEventListener("touchmove", onMove, { passive: false });
    sheet.addEventListener("touchend", onEnd);
    sheet.addEventListener("touchcancel", onEnd);
    return () => {
      sheet.removeEventListener("touchstart", onStart);
      sheet.removeEventListener("touchmove", onMove);
      sheet.removeEventListener("touchend", onEnd);
      sheet.removeEventListener("touchcancel", onEnd);
    };
  }, [closeHref, router]);
  return null;
}

/** Il mese del calendario si cambia scorrendo di lato sulla griglia dei giorni: il mese segue il dito ed esce dal lato giusto. */
export function MonthSwipe({ prev, next }: { prev: string; next: string }) {
  const router = useRouter();
  useEffect(() => {
    const grid = document.querySelector<HTMLElement>("[data-month-swipe]");
    if (!grid) return;
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let dx = 0;
    let state: "idle" | "maybe" | "drag" = "idle";
    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = Date.now();
      dx = 0;
      state = "maybe";
    };
    const onMove = (e: TouchEvent) => {
      if (state === "idle") return;
      const mx = e.touches[0].clientX - x0;
      const my = e.touches[0].clientY - y0;
      if (state === "maybe") {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        if (Math.abs(my) > Math.abs(mx)) {
          state = "idle";
          return;
        }
        state = "drag";
      }
      e.preventDefault();
      dx = mx;
      if (!reduced()) {
        grid.style.transition = "none";
        grid.style.transform = `translateX(${dx * 0.6}px)`;
        grid.style.opacity = String(1 - Math.min(Math.abs(dx) / 500, 0.4));
      }
    };
    const onEnd = () => {
      if (state !== "drag") {
        state = "idle";
        return;
      }
      state = "idle";
      const fast = Math.abs(dx) / Math.max(1, Date.now() - t0) > 0.5;
      if (Math.abs(dx) > 70 || (fast && Math.abs(dx) > 30)) {
        haptic();
        const dir = dx < 0 ? 1 : -1;
        if (!reduced()) {
          grid.style.transition = "transform .16s ease-in, opacity .16s";
          grid.style.transform = `translateX(${-dir * 60}px)`;
          grid.style.opacity = "0";
        }
        // Il mese nuovo entra dal lato opposto (lo legge la griglia appena arriva).
        sessionStorage.setItem("lg-month-in", String(dir));
        router.push(dir > 0 ? next : prev, { scroll: false });
      } else {
        grid.style.transition = "transform .25s cubic-bezier(.2,.9,.25,1), opacity .25s";
        grid.style.transform = "";
        grid.style.opacity = "";
      }
    };
    grid.addEventListener("touchstart", onStart, { passive: true });
    grid.addEventListener("touchmove", onMove, { passive: false });
    grid.addEventListener("touchend", onEnd);
    grid.addEventListener("touchcancel", onEnd);

    // Arrivo da uno scorrimento: il mese entra dal lato giusto.
    const dir = Number(sessionStorage.getItem("lg-month-in") ?? 0);
    sessionStorage.removeItem("lg-month-in");
    if (dir && !reduced()) {
      grid.animate(
        [
          { transform: `translateX(${dir * 60}px)`, opacity: 0 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
    }
    grid.style.transition = "";
    grid.style.transform = "";
    grid.style.opacity = "";
    return () => {
      grid.removeEventListener("touchstart", onStart);
      grid.removeEventListener("touchmove", onMove);
      grid.removeEventListener("touchend", onEnd);
      grid.removeEventListener("touchcancel", onEnd);
    };
  }, [prev, next, router]);
  return null;
}

/** L'app installata sulla schermata Home non ha il «tira giù per aggiornare» del browser: qui c'è, con lo stemma che gira. */
export function PullToRefresh() {
  const router = useRouter();
  const [pull, setPull] = useState(0);
  const [pending, startTransition] = useTransition();
  const wasPending = useRef(false);

  useEffect(() => {
    if (wasPending.current && !pending) toast("Aggiornato");
    wasPending.current = pending;
  }, [pending]);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (!standalone) return;
    let y0 = 0;
    let d = 0;
    let on = false;
    const onStart = (e: TouchEvent) => {
      on = e.touches.length === 1 && window.scrollY <= 0 && !document.querySelector("[data-nuovo-sheet], dialog[open]");
      y0 = e.touches[0]?.clientY ?? 0;
      d = 0;
    };
    const onMove = (e: TouchEvent) => {
      if (!on) return;
      const raw = e.touches[0].clientY - y0;
      if (raw <= 0 || window.scrollY > 0) {
        d = 0;
        setPull(0);
        return;
      }
      d = Math.min(120, raw * 0.5);
      setPull(d);
    };
    const onEnd = () => {
      if (!on) return;
      on = false;
      if (d >= 70) {
        haptic(12);
        startTransition(() => router.refresh());
      }
      d = 0;
      setPull(0);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", onEnd);
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, [router]);

  const shown = pending ? 70 : pull;
  return (
    <div
      className="lgx-ptr"
      data-state={pending ? "busy" : pull >= 70 ? "ready" : pull > 0 ? "pull" : "idle"}
      style={{ ["--ptr" as string]: `${shown}px` }}
      aria-hidden
    >
      <RotateCw size={20} style={{ transform: pending ? undefined : `rotate(${pull * 3}deg)` }} />
    </div>
  );
}

/**
 * L'immagine da condividere di una partita (locandina prima, risultato dopo): una finestra con l'anteprima e i pulsanti
 * «Condividi» (il foglio di condivisione del telefono, con l'immagine allegata: WhatsApp, Instagram…) e «Salva».
 */
export function PosterButton({
  eventId,
  date,
  name,
  className = "lg-btn lg-btn--tinted",
  link,
  children,
}: {
  /** Se c'è, nella finestra si può condividere anche il collegamento (il pulsante «Condividi» del biglietto apre questa finestra). */
  link?: { title: string; text: string; path: string };
  eventId: string;
  date: string;
  /** Nome del file salvato (senza estensione). */
  name: string;
  className?: string;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // La finestra vive alla radice del sito 2.0 (fuori dal biglietto colorato, che altrimenti le darebbe i suoi colori).
  const [root, setRoot] = useState<Element | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const base = process.env.NEXT_PUBLIC_LG_BASE ?? "/nuovo";
  const src = `${base}/locandina?e=${encodeURIComponent(eventId)}&d=${date}`;
  const fileName = `${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "volley-lignano"}.png`;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    // L'immagine si prepara mentre la si guarda: al tocco di «Condividi» è già pronta (iPhone vuole la condivisione subito dopo il tocco).
    fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => alive && setFile(new File([b], fileName, { type: "image/png" })))
      .catch(() => alive && setFile(null));
    return () => {
      alive = false;
    };
  }, [open, src, fileName]);

  // La finestra si apre appena è stata messa nella pagina.
  useEffect(() => {
    if (open && root && !dialog.current?.open) dialog.current?.showModal();
  }, [open, root]);

  function show() {
    haptic();
    setRoot(document.querySelector(".lg") ?? document.body);
    setOpen(true);
  }
  function close() {
    dialog.current?.close();
  }
  async function share() {
    if (!file) return;
    haptic();
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: name });
      } catch {
        // Annullata: niente da fare.
      }
      return;
    }
    save();
  }
  function save() {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("Immagine salvata");
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={show}
        aria-label={children ? undefined : link ? "Condividi" : "Immagine da condividere"}
        title={link ? "Condividi" : "Immagine da condividere"}
        data-poster
      >
        {link ? <Share2 size={19} aria-hidden /> : <ImageIcon size={19} aria-hidden />}
        {children}
      </button>
      {root &&
        createPortal(
          <dialog
            ref={dialog}
            className="lgx-poster"
            aria-label={`Immagine: ${name}`}
            onClose={() => setOpen(false)}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div className="lgx-poster-in">
              <button type="button" className="lg-iconbtn lgx-poster-x" onClick={close} aria-label="Chiudi">
                <X size={20} aria-hidden />
              </button>
              <div className="lgx-poster-img" data-ready={file ? "" : undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element -- immagine generata dal sito, già della misura giusta */}
                {open && <img src={src} alt={name} width={1080} height={1350} />}
              </div>
              <div className="lgx-poster-actions">
                <button type="button" className="lg-btn lg-btn--white" onClick={share} disabled={!file} data-poster-share>
                  <Share2 size={18} aria-hidden /> Condividi
                </button>
                <button type="button" className="lg-btn lg-btn--glass" onClick={save} disabled={!file}>
                  <Download size={18} aria-hidden /> Salva
                </button>
                {link && (
                  <ShareButton {...link} className="lg-btn lg-btn--glass">
                    Link
                  </ShareButton>
                )}
              </div>
            </div>
          </dialog>,
          root,
        )}
    </>
  );
}
