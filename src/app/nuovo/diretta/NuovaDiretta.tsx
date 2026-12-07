"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { CalendarClock, ExternalLink, Home, MapPin, Maximize2, Minimize2, Minus, Plane, Plus, Radio } from "lucide-react";
import { cn } from "@/lib/cn";
import { clampDelaySeconds } from "@/lib/diretta/delay";
import { OPTIONS_MESSAGE, READY_MESSAGE } from "@/lib/diretta/overlayEvents";
import { CatPill } from "../Parts";
import { DEFAULT_DELAY_SECONDS, embedUrl, watchUrl, type Camera, type NextMatch } from "@/lib/diretta/streams";

const ENDPOINT = "/api/diretta";
/** Con la diretta in corso si rilegge l'elenco delle camere ogni minuto, senza: ogni 20 secondi, per vederla partire. */
const LIVE_REFRESH_MS = 60_000;
const IDLE_REFRESH_MS = 20_000;
const CAMERA_KEY = "vl-diretta-camera";
const DELAY_KEY = "vl-diretta-ritardo";
/** Ogni quanti secondi la grafica rilegge il punteggio (la rete di Vercel lo tiene 3: il database non se ne accorge). */
const SCORE_POLL_SECONDS = 8;

interface Config {
  cameras: Camera[];
  delaySeconds: number;
  /** Il video ha già la grafica dentro (Streamlabs): niente punteggio sopra, niente ritardo da regolare. */
  graphicInVideo?: boolean;
  next?: NextMatch | null;
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Memoria del telefono non disponibile: la scelta vale solo per questa visita.
  }
}

/** (Copia della logica di /diretta con un altro aspetto: nel porting definitivo resta un solo file.) Quanto ingrandire la barra del punteggio: su un telefono in verticale il video è stretto e la barra, in proporzione, minuscola. */
function scaleForWidth(width: number): number {
  return width >= 900 ? 100 : width >= 600 ? 140 : 180;
}

type FullscreenElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void };
type FullscreenDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void };

/** Il video di una camera con il punteggio sopra: due riquadri uno sull'altro, quello del punteggio trasparente e senza tocchi. */
function Stage({ camera, delaySeconds, overlay }: { camera: Camera; delaySeconds: number; overlay: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLIFrameElement>(null);
  const scaleRef = useRef(100);
  // L'indirizzo della grafica si fissa alla prima volta: il resto (ritardo, scala) lo si cambia con i messaggi, senza ricaricarla.
  const [overlaySrc] = useState(() => `/diretta/grafica?ritardo=${delaySeconds}&intervallo=${SCORE_POLL_SECONDS}`);
  const [fullscreen, setFullscreen] = useState(false);
  const [pageFull, setPageFull] = useState(false);

  const sendOptions = useCallback((options: { ritardo?: number; scala?: number }) => {
    overlayRef.current?.contentWindow?.postMessage({ type: OPTIONS_MESSAGE, ...options }, window.location.origin);
  }, []);
  const sendAll = useCallback(() => sendOptions({ ritardo: delaySeconds, scala: scaleRef.current }), [sendOptions, delaySeconds]);

  useEffect(() => {
    sendOptions({ ritardo: delaySeconds });
  }, [delaySeconds, sendOptions]);

  // Quando la grafica dice di essere pronta (un messaggio mandato prima andrebbe perso) le si dà ritardo e scala di adesso.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== overlayRef.current?.contentWindow) return;
      if ((event.data as { type?: string } | null)?.type === READY_MESSAGE) sendAll();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [sendAll]);

  // La barra si ingrandisce sui riquadri stretti (telefono in verticale) e torna normale su quelli larghi.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(([entry]) => {
      const scala = scaleForWidth(entry.contentRect.width);
      if (scala === scaleRef.current) return;
      scaleRef.current = scala;
      sendOptions({ scala });
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [sendOptions]);

  useEffect(() => {
    const onChange = () => {
      const doc = document as FullscreenDocument;
      setFullscreen((doc.fullscreenElement ?? doc.webkitFullscreenElement) === stageRef.current);
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  // Il riquadro a tutta pagina (iPhone, dove lo schermo intero vero c'è solo per il video) non fa scorrere la pagina sotto.
  useEffect(() => {
    if (!pageFull) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [pageFull]);

  async function toggleFullscreen() {
    const stage = stageRef.current as FullscreenElement | null;
    const doc = document as FullscreenDocument;
    if (!stage) return;
    if (pageFull) return setPageFull(false);
    if (fullscreen) {
      await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
      return;
    }
    // Schermo intero del riquadro intero (video + punteggio): quello di YouTube lascerebbe fuori il punteggio.
    const request = stage.requestFullscreen?.bind(stage) ?? stage.webkitRequestFullscreen?.bind(stage);
    if (request) {
      try {
        await request();
        return;
      } catch {
        // Non concesso: si ripiega sul riquadro a tutta pagina.
      }
    }
    setPageFull(true);
  }

  const full = fullscreen || pageFull;
  return (
    <div
      ref={stageRef}
      className={cn(full ? "fixed inset-0 z-50 flex items-center justify-center bg-black" : "relative")}
      data-diretta-stage
      data-diretta-full={full ? "" : undefined}
    >
      <div
        ref={frameRef}
        className={cn("relative w-full overflow-hidden bg-black", !full && "aspect-video lg-stage")}
        style={full ? { aspectRatio: "16 / 9", maxWidth: "calc(100vh * 16 / 9)" } : undefined}
      >
        <iframe
          key={camera.id}
          src={embedUrl(camera.id)}
          title={`Diretta: ${camera.name}`}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; encrypted-media; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          data-diretta-player={camera.id}
        />
        {overlay && (
          <iframe
            ref={overlayRef}
            src={overlaySrc}
            title="Punteggio della partita"
            aria-hidden
            tabIndex={-1}
            onLoad={sendAll}
            className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-transparent"
            style={{ colorScheme: "light" }}
            data-diretta-overlay
          />
        )}
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label={full ? "Esci dallo schermo intero" : "Schermo intero"}
          title={full ? "Esci dallo schermo intero" : "Schermo intero"}
          className="absolute right-2 top-2 z-10 grid h-11 w-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
          data-diretta-fullscreen
        >
          {full ? <Minimize2 className="h-5 w-5" /> : <Maximize2 className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}

/** La prossima partita, nell'attesa: giorno e ora, avversaria, categoria e palestra (quello che il calendario già mostra). */
function NextMatchInfo({ next }: { next: NextMatch }) {
  const when = new Date(next.date);
  const day = format(when, "EEEE d MMMM", { locale: it });
  return (
    <article className="lg-widget" style={{ width: "100%", textAlign: "left" }} data-diretta-next>
      <div className="lg-widget-top">
        <span className="lg-cap lg-cap--glass">Prossima partita</span>
        {next.category && <CatPill category={next.category} />}
      </div>
      <h2>{next.title}</h2>
      <p className="lg-widget-meta" style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <CalendarClock size={16} aria-hidden />
        <span className="lg-first">{day}</span> · ore {next.date.slice(11, 16)}
      </p>
      <p className="lg-widget-meta" style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
        {next.isHome ? <Home size={16} aria-hidden /> : <Plane size={16} aria-hidden />}
        <span style={{ whiteSpace: "nowrap" }}>{next.isHome ? "In casa" : "In trasferta"}</span>
      </p>
      <p className="lg-widget-meta" style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
        <MapPin size={16} aria-hidden style={{ flex: "none" }} /> {next.location}
      </p>
    </article>
  );
}

/**
 * La pagina dei genitori: il video della diretta (YouTube, nessun peso per il sito) con il punteggio dello Scout sopra e, se
 * le camere sono più d'una, i pulsanti per scegliere quale guardare. YouTube mostra il video con 10–20 secondi di ritardo, il
 * punteggio arriverebbe prima: la grafica lo ritarda (di partenza quanto ha scelto lo staff) e ognuno lo può regolare da solo.
 */
export function NuovaDiretta() {
  const [config, setConfig] = useState<Config | null>(null);
  const [failed, setFailed] = useState(false);
  const [cameraName, setCameraName] = useState<string | null>(() => readStored(CAMERA_KEY));
  const [ownDelay, setOwnDelay] = useState<number | null>(() => {
    const stored = readStored(DELAY_KEY);
    return stored === null ? null : clampDelaySeconds(stored);
  });

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    async function load() {
      if (timer) clearTimeout(timer);
      timer = null;
      let next = IDLE_REFRESH_MS;
      try {
        const res = await fetch(ENDPOINT);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Config;
        if (!cancelled) {
          setConfig(data);
          setFailed(false);
        }
        next = data.cameras.length > 0 ? LIVE_REFRESH_MS : IDLE_REFRESH_MS;
      } catch {
        if (!cancelled) setFailed(true);
      }
      if (!cancelled) timer = setTimeout(load, next);
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const cameras = config?.cameras ?? [];
  const selected = cameras.find((camera) => camera.name === cameraName) ?? cameras[0] ?? null;
  const delaySeconds = ownDelay ?? config?.delaySeconds ?? DEFAULT_DELAY_SECONDS;

  function chooseCamera(name: string) {
    setCameraName(name);
    writeStored(CAMERA_KEY, name);
  }
  function chooseDelay(seconds: number) {
    const next = clampDelaySeconds(seconds);
    setOwnDelay(next);
    writeStored(DELAY_KEY, String(next));
  }

  if (!config) {
    return failed ? (
      <div className="lg-state" role="status" data-diretta-offline>
        <span className="lg-lead lg-lead--icon lg-bg-gray"><Radio size={24} aria-hidden /></span>
        <h2>Non riesco a collegarmi</h2>
        <p>Riprovo da solo tra poco.</p>
      </div>
    ) : (
      <div className="lg-skel" style={{ aspectRatio: "16 / 9", borderRadius: 22 }} aria-hidden />
    );
  }

  if (!selected) {
    // Il video lo facciamo solo per le partite in casa; il punteggio live c'è sempre (nel calendario).
    const awayNext = Boolean(config.next && !config.next.isHome);
    return (
      <div className="lg-stack" data-diretta-idle>
        <div className="lg-state">
          <span className="lg-lead lg-lead--icon lg-bg-blue"><Radio size={26} aria-hidden /></span>
          {awayNext ? (
            <>
              <h2>La prossima è in trasferta: niente video</h2>
              <p data-diretta-away>
                Il video lo facciamo solo per le partite in casa. Il punteggio live, invece, c&apos;è sempre: compare nel calendario appena si comincia a giocare.
              </p>
            </>
          ) : (
            <>
              <h2>La diretta non è ancora iniziata</h2>
              <p>Tieni aperta questa pagina: quando comincia, il video compare da solo.</p>
            </>
          )}
        </div>
        {config.next && <NextMatchInfo next={config.next} />}
      </div>
    );
  }

  const overlay = config.graphicInVideo !== true;
  return (
    <div className="lg-stack" style={{ gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <span className="lg-live-pill"><i /> In diretta</span>
        <span className="lg-cap">{selected.name}</span>
      </div>
      <Stage key={overlay ? "punteggio" : "video"} camera={selected} delaySeconds={delaySeconds} overlay={overlay} />

      {cameras.length > 1 && (
        <div className="lg-seg" role="group" aria-label="Scegli la camera" data-diretta-cameras>
          {cameras.map((camera) => (
            <button
              key={camera.id}
              type="button"
              onClick={() => chooseCamera(camera.name)}
              aria-pressed={camera.id === selected.id}
              aria-current={camera.id === selected.id}
              data-diretta-camera={camera.name}
              className="lg-segbtn"
            >
              {camera.name}
            </button>
          ))}
        </div>
      )}

      {overlay && (
        <section className="lg-list" data-diretta-delay-box>
          <div className="lg-row" style={{ gridTemplateColumns: "1fr auto" }}>
            <div className="lg-body">
              <b>Punteggio non allineato al video?</b>
              <span>Se compare prima del punto nel video, aumenta; se dopo, diminuisci.</span>
            </div>
            <div className="lg-stepper">
              <button type="button" onClick={() => chooseDelay(delaySeconds - 1)} aria-label="Meno ritardo" data-diretta-delay-down>
                <Minus size={20} aria-hidden />
              </button>
              <output data-diretta-delay>{delaySeconds} s</output>
              <button type="button" onClick={() => chooseDelay(delaySeconds + 1)} aria-label="Più ritardo" data-diretta-delay-up>
                <Plus size={20} aria-hidden />
              </button>
            </div>
          </div>
        </section>
      )}

      <p style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", padding: "0 4px", fontSize: "0.875rem", color: "var(--lg-ink-2)" }}>
        <span>Risultato non ufficiale. Il video è di YouTube.</span>
        <a
          href={watchUrl(selected.id)}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, fontWeight: 600, color: "var(--lg-tint)" }}
          data-diretta-youtube
        >
          <ExternalLink size={16} aria-hidden />
          Apri su YouTube (chat, TV)
        </a>
      </p>
    </div>
  );
}
