"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUp, CircleCheck, Navigation, Share2 } from "lucide-react";

/**
 * Piccole funzioni del sito pubblico 2.0 che lo fanno sembrare (ed essere) curato: avvisi brevi, «torna su», barra di caricamento
 * tra una pagina e l'altra, pulsanti Condividi e Indicazioni, scorciatoie da tastiera nel calendario. Nessun dato in più: solo
 * quello che la pagina già mostra.
 */

const TOAST_EVENT = "lgx-toast";

/** Mostra per un paio di secondi un avviso breve in basso (es. «Link copiato»). */
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent<string>(TOAST_EVENT, { detail: message }));
}

function Toaster() {
  const [message, setMessage] = useState<{ text: string; id: number } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onToast = (e: Event) => {
      const text = (e as CustomEvent<string>).detail;
      setMessage({ text, id: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(null), 2400);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, onToast);
      clearTimeout(timer);
    };
  }, []);
  return (
    <div role="status" aria-live="polite">
      {message && (
        <div key={message.id} className="lgx-toast" data-toast>
          <CircleCheck size={18} aria-hidden /> {message.text}
        </div>
      )}
    </div>
  );
}

/** Il tondo «Torna su»: compare dopo un po' che si scorre. */
function BackToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <button
      type="button"
      className="lgx-top"
      data-show={show ? "" : undefined}
      aria-label="Torna su"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={() => window.scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" })}
      data-back-to-top
    >
      <ArrowUp size={20} aria-hidden />
    </button>
  );
}

/** Barra sottile in cima mentre si apre un'altra pagina del sito: parte al tocco di un collegamento interno, finisce quando cambia l'indirizzo. */
function NavProgressInner() {
  const path = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");
  const started = useRef(false);

  useEffect(() => {
    if (!started.current) return;
    started.current = false;
    setState("done");
    const t = setTimeout(() => setState("idle"), 500);
    return () => clearTimeout(t);
  }, [path, search]);

  useEffect(() => {
    let safety: ReturnType<typeof setTimeout> | undefined;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      // I file (calendario .ics, PDF) non cambiano pagina: niente barra.
      if (/\.(ics|pdf)$/.test(url.pathname) || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      started.current = true;
      setState("loading");
      clearTimeout(safety);
      // Se per qualche motivo la pagina non cambia, la barra non resta lì per sempre.
      safety = setTimeout(() => {
        started.current = false;
        setState("idle");
      }, 10_000);
    };
    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      clearTimeout(safety);
    };
  }, []);

  return <div className="lgx-progress" data-state={state} aria-hidden />;
}

/** Le funzioni di contorno di ogni pagina pubblica (montate da PublicChrome). */
export function PageExtras() {
  return (
    <>
      <Suspense fallback={null}>
        <NavProgressInner />
      </Suspense>
      <BackToTop />
      <Toaster />
    </>
  );
}

/** Condividi un appuntamento: il foglio di condivisione del telefono oppure, dove non c'è, il testo copiato con un avviso. */
export function ShareButton({
  title,
  text,
  path,
  className = "lg-btn lg-btn--glass lg-btn--icon",
  children,
}: {
  title: string;
  text: string;
  path?: string;
  className?: string;
  children?: ReactNode;
}) {
  async function share() {
    // Senza `path` si condivide la pagina così com'è (con l'appuntamento aperto).
    const url = path ? new URL(path, location.origin).toString() : location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch {
        // Annullata da chi stava condividendo: niente da fare.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      toast("Link copiato");
    } catch {
      toast("Non è stato possibile copiare il link");
    }
  }
  return (
    <button type="button" className={className} onClick={share} aria-label={children ? undefined : "Condividi"} title="Condividi" data-share>
      <Share2 size={19} aria-hidden />
      {children}
    </button>
  );
}

/** L'indirizzo di Google Maps per un luogo (si apre l'app delle mappe sul telefono). */
export function mapsUrl(location: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
}

/** Indicazioni per arrivare al luogo dell'appuntamento. */
export function DirectionsLink({ location, className = "lg-btn lg-btn--glass lg-btn--icon", children }: { location: string; className?: string; children?: ReactNode }) {
  return (
    <a href={mapsUrl(location)} target="_blank" rel="noopener noreferrer" className={className} aria-label={children ? undefined : `Indicazioni per ${location}`} title="Indicazioni" data-directions>
      <Navigation size={19} aria-hidden />
      {children}
    </a>
  );
}

/** Calendario sul computer: ← e → cambiano mese, «T» torna a oggi. Non si attiva mentre si scrive o con un foglio aperto. */
export function CalendarKeys({ prev, next, today }: { prev: string; next: string; today: string }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.querySelector("[data-nuovo-sheet]")) return;
      const go = e.key === "ArrowLeft" ? prev : e.key === "ArrowRight" ? next : e.key === "t" || e.key === "T" ? today : null;
      if (!go) return;
      e.preventDefault();
      router.push(go, { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [prev, next, today, router]);
  return null;
}

/** Il foglio di un appuntamento si chiude anche con il tasto Esc (come ogni finestra). */
export function SheetEscape({ closeHref }: { closeHref: string }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      router.push(closeHref, { scroll: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeHref, router]);
  return null;
}
