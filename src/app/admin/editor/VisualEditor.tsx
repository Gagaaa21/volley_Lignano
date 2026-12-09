"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { EyeOff, Eye, Megaphone, MousePointerClick, Navigation, RotateCw, Save, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { lg } from "@/app/nuovo/base";
import { HIDEABLE_PARTS, TEXT_FIELDS, type HideablePart, type TextKey } from "@/lib/siteEditor/content";
import { saveTextAction, setPartHiddenAction, type EditorState } from "./actions";
import { StateMessage } from "./StateMessage";

// Le pagine del sito pubblicato (il 2.0): agli indirizzi veri in produzione, sotto /nuovo nelle prove.
const PAGES = [
  { path: lg(), label: "Home" },
  { path: lg("/calendario"), label: "Calendario" },
  { path: lg("/classifica"), label: "Classifica" },
  { path: lg("/squadra/U14"), label: "Under 14" },
  { path: lg("/squadra/U15"), label: "Under 15" },
];

/** Lo stile messo dentro l'anteprima (foglio «adottato»: nessun elemento aggiunto alla pagina, che React non riconoscerebbe). */
const EDIT_CSS = `
[data-site-text]{outline:2px dashed rgba(37,99,235,.7)!important;outline-offset:3px;cursor:text!important;border-radius:4px}
[data-site-text]:hover{outline-style:solid!important;background:rgba(37,99,235,.12)!important}
[data-site-part]{position:relative;outline:2px dashed rgba(234,88,12,.55)!important;outline-offset:6px;border-radius:10px;cursor:pointer}
[data-site-part]::after{content:"Tocca per nascondere";position:absolute;top:-12px;right:6px;z-index:60;font:600 11px/1 system-ui,sans-serif;background:#ea580c;color:#fff;border-radius:999px;padding:5px 9px;pointer-events:none}
`;

/**
 * Accende o spegne lo stile della modifica in una pagina dell'anteprima e, la prima volta, le aggiunge l'ascoltatore dei tocchi.
 * Restituisce true se la pagina è stata preparata adesso. (Fuori dal componente: lavora sul documento dell'anteprima, non su React.)
 */
function setupPreview(
  win: Window,
  doc: Document,
  edit: boolean,
  sheets: WeakMap<Document, CSSStyleSheet>,
  prepared: WeakSet<Document>,
  onClick: (event: MouseEvent) => void,
): boolean {
  let sheet = sheets.get(doc);
  if (!sheet) {
    sheet = new (win as unknown as typeof globalThis).CSSStyleSheet();
    sheet.replaceSync(EDIT_CSS);
    sheets.set(doc, sheet);
  }
  const others = doc.adoptedStyleSheets.filter((item) => item !== sheet);
  doc.adoptedStyleSheets = edit ? [...others, sheet] : others;
  if (prepared.has(doc)) return false;
  prepared.add(doc);
  doc.addEventListener("click", onClick, true);
  return true;
}

interface Editing {
  key: string;
  label: string;
  value: string;
  placeholder: string;
  long: boolean;
}

/**
 * Il sito vero dentro una finestra: in modalità «Modifica» un tocco su un testo sottolineato apre il riquadro per cambiarlo, e ogni
 * parte arancione ha il tasto «Nascondi». In modalità «Naviga» il sito funziona normalmente (link, schede…). Ogni salvataggio
 * passa dalle stesse azioni dell'editor (solo Developer, con lo Storico).
 */
export function VisualEditor({ hidden, bannerOn, bannerText }: { hidden: string[]; bannerOn: boolean; bannerText: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [path, setPath] = useState(PAGES[0].path);
  const [mode, setMode] = useState<"edit" | "browse">("edit");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [state, setState] = useState<EditorState>({});
  const [hiddenNow, setHiddenNow] = useState(hidden);
  const [asking, setAsking] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const reload = () => frame.current?.contentWindow?.location.reload();

  const openText = useCallback((key: string, current: string) => {
    if (key === "banner") {
      setEditing({ key, label: "Testo dell'avviso in cima", value: current, placeholder: "Vuoto = avviso spento", long: true });
      return;
    }
    const field = TEXT_FIELDS[key as TextKey];
    if (!field) return;
    setEditing({ key, label: field.label, value: current === field.default ? "" : current, placeholder: field.default, long: field.long });
  }, []);

  const hidePart = useCallback(
    (part: string, hide: boolean) =>
      startTransition(async () => {
        const result = await setPartHiddenAction(part, hide);
        setState(result);
        if (!result.error) {
          setHiddenNow((now) => (hide ? [...now, part] : now.filter((p) => p !== part)));
          reload();
        }
      }),
    [],
  );

  // Le pagine dell'anteprima già preparate (una per caricamento): lo stile e l'ascoltatore dei tocchi si mettono una volta sola.
  const prepared = useRef(new WeakSet<Document>());
  const sheets = useRef(new WeakMap<Document, CSSStyleSheet>());
  const [ready, setReady] = useState(0);

  const prepare = useCallback(() => {
    const win = frame.current?.contentWindow;
    const doc = frame.current?.contentDocument;
    if (!win || !doc || doc.readyState === "loading" || doc.location.href === "about:blank") return;
    setPath(win.location.pathname);
    const fresh = setupPreview(win, doc, modeRef.current === "edit", sheets.current, prepared.current, (event) => {
      if (modeRef.current !== "edit") return;
      const target = event.target as HTMLElement | null;
      const text = target?.closest<HTMLElement>("[data-site-text]");
      const part = target?.closest<HTMLElement>("[data-site-part]");
      if (!text && !part && !target?.closest("a, button, summary")) return;
      // In modifica nessun link porta altrove: si cambia pagina con il menu sopra o passando a «Naviga».
      event.preventDefault();
      event.stopPropagation();
      if (text) openText(text.dataset.siteText ?? "", (text.textContent ?? "").trim());
      else if (part && part.dataset.sitePart && part.dataset.sitePart in HIDEABLE_PARTS) setAsking(part.dataset.sitePart);
    });
    if (!fresh) return;
    setReady((n) => n + 1);
  }, [openText]);

  // L'evento «load» arriva solo a pagina finita (immagini comprese): si controlla anche prima, appena la pagina è leggibile.
  useEffect(() => {
    const timer = window.setInterval(prepare, 400);
    return () => window.clearInterval(timer);
  }, [prepare]);

  useEffect(() => {
    // Il cambio di modalità accende o spegne i segni nell'anteprima già caricata.
    prepare();
  }, [mode, prepare]);

  const go = (target: string) => {
    if (frame.current) frame.current.src = target;
  };

  const save = () =>
    startTransition(async () => {
      if (!editing) return;
      const result = await saveTextAction(editing.key, editing.value);
      setState(result);
      if (!result.error) {
        setEditing(null);
        reload();
      }
    });

  return (
    <div className="space-y-3">
      <Card className="flex flex-wrap items-center gap-2 px-3 py-2.5">
        <div className="inline-flex rounded-full bg-muted p-1" role="group" aria-label="Modalità">
          {(
            [
              { id: "edit", label: "Modifica", icon: MousePointerClick },
              { id: "browse", label: "Naviga", icon: Navigation },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold",
                mode === id ? "bg-card text-foreground shadow" : "text-muted-foreground",
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
        <select
          aria-label="Pagina"
          value={PAGES.some((page) => page.path === path) ? path : ""}
          onChange={(event) => go(event.target.value)}
          className="h-9 rounded-full border border-input bg-surface px-3 text-sm"
        >
          {!PAGES.some((page) => page.path === path) && <option value="">{path}</option>}
          {PAGES.map((page) => (
            <option key={page.path} value={page.path}>
              {page.label}
            </option>
          ))}
        </select>
        <Button type="button" variant="outline" size="sm" onClick={() => openText("banner", bannerText)}>
          <Megaphone className="h-4 w-4" /> {bannerOn ? "Cambia avviso" : "Metti un avviso"}
        </Button>
        <Button type="button" variant="quiet" size="sm" onClick={reload} aria-label="Ricarica l'anteprima">
          <RotateCw className="h-4 w-4" />
        </Button>
        <StateMessage state={state} />
      </Card>

      <p className="text-sm text-muted-foreground">
        {mode === "edit" ? (
          <>
            Tocca un testo <span className="rounded px-1 outline-2 outline-dashed outline-blue-600/70">sottolineato in blu</span> per
            cambiarlo; le parti <span className="rounded px-1 outline-2 outline-dashed outline-orange-600/60">in arancione</span> hanno il tasto
            «Tocca per nascondere». I link non portano altrove: passa a «Naviga» per usare il sito.
          </>
        ) : (
          "Il sito funziona come per chi lo visita: torna a «Modifica» per cambiare i testi."
        )}
      </p>

      {hiddenNow.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-semibold text-foreground/80">Nascoste:</span>
          {hiddenNow.map((part) => (
            <button
              key={part}
              type="button"
              disabled={pending}
              onClick={() => hidePart(part, false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-semibold hover:bg-primary-soft"
            >
              <EyeOff className="h-3.5 w-3.5" /> {HIDEABLE_PARTS[part as HideablePart] ?? part}
              <span className="text-primary">
                <Eye className="ml-1 inline h-3.5 w-3.5" /> Rimetti
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card" data-preview-ready={ready}>
        <iframe ref={frame} src={PAGES[0].path} title="Anteprima del sito" className="h-[78vh] w-full" data-visual-editor />
      </div>

      {asking && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Nascondi una parte">
          <div className="w-full max-w-md rounded-t-2xl bg-card p-5 shadow-xl sm:rounded-2xl">
            <h2 className="font-display text-base font-bold text-foreground">Nascondere «{HIDEABLE_PARTS[asking as HideablePart]}»?</h2>
            <p className="mt-1 text-sm text-muted-foreground">Sparisce dal sito pubblico; la rimetti quando vuoi da «Nascoste», qui sopra.</p>
            <div className="mt-4 flex gap-2">
              <Button
                type="button"
                variant="danger"
                disabled={pending}
                onClick={() => {
                  hidePart(asking, true);
                  setAsking(null);
                }}
              >
                <EyeOff className="h-4 w-4" /> Nascondi
              </Button>
              <Button type="button" variant="quiet" onClick={() => setAsking(null)}>
                Annulla
              </Button>
            </div>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Cambia il testo">
          <div className="w-full max-w-lg rounded-t-2xl bg-card p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center gap-2">
              <h2 className="mr-auto font-display text-base font-bold text-foreground">{editing.label}</h2>
              <button type="button" onClick={() => setEditing(null)} className="rounded-full p-1.5 hover:bg-muted" aria-label="Chiudi">
                <X className="h-4 w-4" />
              </button>
            </div>
            {editing.long ? (
              <textarea
                autoFocus
                value={editing.value}
                placeholder={editing.placeholder}
                onChange={(event) => setEditing({ ...editing, value: event.target.value })}
                maxLength={editing.key === "banner" ? 300 : 400}
                className="min-h-28 w-full rounded-xl border border-input bg-surface px-3 py-2 text-base focus:border-primary focus:outline-none sm:text-sm"
                aria-label={editing.label}
              />
            ) : (
              <input
                autoFocus
                value={editing.value}
                placeholder={editing.placeholder}
                onChange={(event) => setEditing({ ...editing, value: event.target.value })}
                maxLength={400}
                className="w-full rounded-xl border border-input bg-surface px-3 py-2 text-base focus:border-primary focus:outline-none sm:text-sm"
                aria-label={editing.label}
              />
            )}
            <p className="mt-1.5 text-xs text-muted-foreground">
              {editing.key === "banner" ? "Vuoto = avviso spento. Colore, data di fine e link si scelgono in «Testi e avvisi»." : "Vuoto = torna il testo di serie (in grigio)."}
            </p>
            <div className="mt-4 flex gap-2">
              <Button type="button" onClick={save} disabled={pending}>
                <Save className="h-4 w-4" /> {pending ? "Salvo…" : "Salva"}
              </Button>
              <Button type="button" variant="quiet" onClick={() => setEditing(null)}>
                Annulla
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
