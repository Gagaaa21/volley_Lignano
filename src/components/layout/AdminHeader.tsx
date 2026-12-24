"use client";

import Link, { useLinkStatus } from "next/link";
import Image from "next/image";
import { markTabNav, useSwipeTabs } from "@/components/layout/useSwipeTabs";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  CalendarClock,
  ChevronDown,
  ClipboardCheck,
  FlaskConical,
  Globe,
  KeyRound,
  LayoutGrid,
  LogOut,
  Menu,
  Plus,
  Puzzle,
  Search,
  Swords,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { logoutAction } from "@/lib/auth/actions";
import { enterTestModeAction } from "@/app/admin/test-mode/actions";
import { setActiveTeamAction } from "@/app/admin/actions";
import type { SessionPayload } from "@/lib/auth/session";
import type { AdminPage, TrainingTeam } from "@/lib/types";
import { InstallButton } from "@/components/pwa/InstallButton";
import { ThemeSegmented } from "@/components/theme/ThemeSwitcher";
import { Avatar } from "@/components/ui/Avatar";
import { currentEntry, currentTopHref, dockEntries, navSections, visibleEntries, type NavEntry } from "./adminNav";
import { SectionIndex } from "./SectionIndex";
import crest from "@/assets/lignano-crest.png";

const TEAM_OPTIONS: { value: TrainingTeam; label: string }[] = [
  { value: "u14u15", label: "U14/U15" },
  { value: "minivolley", label: "Minivolley" },
];

/** Sceglie la squadra attiva per tutta la sessione: Allenamenti, Partite,
 * Schede e Presenze mostrano da qui in poi i dati della squadra scelta.
 * Riporta sulla stessa pagina da cui è stato aperto, per non perdere il
 * punto in cui si era. Mostra solo le squadre che l'account può gestire
 * (Centro di controllo → Permessi): se ne resta solo una, lo switcher non
 * ha senso e sparisce del tutto. */
function TeamSwitcher({
  activeTeam,
  allowedTeams,
  pathname,
}: {
  activeTeam: TrainingTeam;
  allowedTeams: TrainingTeam[];
  pathname: string;
}) {
  const options = TEAM_OPTIONS.filter((option) => allowedTeams.includes(option.value));
  if (options.length < 2) return null;

  return (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-xl bg-muted/80 p-1 shadow-[inset_0_1px_3px_rgba(15,35,70,0.14)] ring-1 ring-black/[0.04]"
      role="group"
      aria-label="Squadra attiva"
      data-tour="team-switcher"
    >
      {options.map((option) => {
        const active = activeTeam === option.value;
        return (
          <form key={option.value} action={setActiveTeamAction}>
            <input type="hidden" name="team" value={option.value} />
            <input type="hidden" name="redirectTo" value={pathname} />
            <button
              type="submit"
              disabled={active}
              className={cn(
                "hit-area relative rounded-lg px-2.5 py-1.5 text-xs font-bold tracking-[0.01em] transition-colors sm:px-3",
                active
                  ? "bg-white text-foreground shadow-[inset_0_1px_0_#fff,0_3px_8px_-2px_rgba(15,35,70,0.3),0_0_0_0.5px_rgba(15,35,70,0.08)] [:root[data-color-scheme='dark']_&]:bg-white/20 [:root[data-color-scheme='dark']_&]:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_8px_-2px_rgba(0,0,0,0.6)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          </form>
        );
      })}
    </div>
  );
}

type NavItem = NavEntry;

/** Quante volte, su questo dispositivo, si è toccata ogni sezione: serve solo a mettere in cima al menu «Menu» quelle che si usano di più. */
const USAGE_KEY = "vl-uso-sezioni";

function readUsageRaw(): string {
  try {
    return window.localStorage.getItem(USAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function parseUsage(raw: string): Record<string, number> {
  try {
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

const noSubscribe = () => () => {};

function useUsage() {
  // sul server (e al primo disegno) non c'è memoria locale: niente differenze tra server e browser
  const raw = useSyncExternalStore(noSubscribe, readUsageRaw, () => "");
  const usage = useMemo(() => parseUsage(raw), [raw]);
  const bump = (href: string) => {
    try {
      const next = parseUsage(readUsageRaw());
      next[href] = (next[href] ?? 0) + 1;
      window.localStorage.setItem(USAGE_KEY, JSON.stringify(next));
    } catch {
      /* senza memoria locale il menu resta nell'ordine di sempre */
    }
  };
  return { usage, bump };
}

/** Le sezioni più usate (almeno 3 tocchi), escluse «Oggi» e quelle già in barra: al massimo 3. */
function topUsed(items: NavItem[], usage: Record<string, number>, skip: Set<string>) {
  return items
    .filter((item) => item.href !== "/admin" && !item.parent && !skip.has(item.href) && (usage[item.href] ?? 0) >= 3)
    .sort((a, b) => (usage[b.href] ?? 0) - (usage[a.href] ?? 0))
    .slice(0, 3);
}

/** Dentro un Link: mentre la pagina di destinazione si carica la voce si «accende» a metà, così il tocco ha subito una risposta. */
function LinkPending() {
  const { pending } = useLinkStatus();
  return <i className="vl2-pend" data-pending={pending ? "true" : undefined} aria-hidden />;
}

/** Chiude un pannello con Esc o con un tocco fuori da `ref`. */
function useDismiss(open: boolean, ref: React.RefObject<HTMLElement | null>, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, ref, close]);
}

/**
 * «Tutte le sezioni», nell'intestazione: un pannello con tutte le voci raggruppate. Serve solo nelle pagine senza la barra in
 * basso (lo Scout durante la partita, il Live score), dove su telefono e iPad la barra delle sezioni scorre di lato. Si chiude
 * toccando fuori, con Esc o scegliendo.
 */
function SectionsMenu({ items, pathname }: { items: NavItem[]; pathname: string }) {
  // Aperto «su questa pagina»: cambiando pagina il pannello si chiude da solo.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(open, ref, () => setOpenAt(null));

  return (
    <div ref={ref} className="relative flex shrink-0 items-stretch lg:hidden" data-sections-menu>
      <button
        type="button"
        onClick={() => setOpenAt(open ? null : pathname)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Tutte le sezioni"
        className="hit-area relative mb-2 mt-0.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        data-sections-toggle
      >
        <LayoutGrid className="h-4 w-4" aria-hidden />
        <span className="sr-only">Tutte le sezioni</span>
      </button>
      {open && (
        <div
          className="absolute left-0 top-full z-50 mt-1 max-h-[72dvh] w-[min(94vw,24rem)] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-popover p-3 text-foreground shadow-pop"
          data-sections-panel
        >
          <SectionIndex entries={items} currentHref={currentEntry(items, pathname)?.href} />
        </div>
      )}
    </div>
  );
}

/** Le sezioni che si mettono per prime nella barra in basso (le altre seguono, nell'ordine del menu). */
const TAB_BAR_PRIORITY = ["/admin", "/admin/partite", "/admin/scout", "/admin/presenze", "/admin/allenamenti", "/admin/livescore"];
/** Fino a tante sezioni la barra le mostra tutte, ferme; oltre, scorre di lato e compare «Menu» con l'elenco raggruppato. */
const TAB_BAR_FIT = 5;

/**
 * La barra in basso c'è dove si naviga, non dove si lavora a partita in corso: lo Scout con una partita aperta, la pulsantiera e
 * il Live score usano tutto lo schermo (la barra coprirebbe i pulsanti del punteggio) e lì l'intestazione tiene il suo menu.
 */
export function isTabBarPage(pathname: string): boolean {
  return !(/^\/admin\/scout\/[^/]+/.test(pathname) || pathname.startsWith("/admin/livescore"));
}

/** La pastiglia di vetro dietro l'icona della voce attiva. */
const GLASS_PILL =
  "scale-100 bg-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_5px_12px_-5px_rgba(15,35,70,0.35)] [:root[data-color-scheme='dark']_&]:bg-white/16 [:root[data-color-scheme='dark']_&]:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_5px_12px_-5px_rgba(0,0,0,0.6)]";

/**
 * Da telefono e iPad in verticale: una capsula di vetro fluttuante con le sezioni che l'account può usare. Con poche sezioni sono
 * tutte lì, ferme, e la capsula si stringe attorno a loro (anche una sola o due). Con tante la capsula scorre di lato come la barra
 * di iOS (scorrimento morbido, voci che si agganciano, bordi che sfumano) e «Menu» apre l'elenco raggruppato. La voce attiva si
 * porta da sola al centro.
 */
function AdminTabBar({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const ref = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLUListElement>(null);
  useDismiss(open, ref, () => setOpenAt(null));

  const top = items.filter((item) => !item.parent && !item.dev);
  const activeHref = currentTopHref(items, pathname);
  const priority = TAB_BAR_PRIORITY.flatMap((href) => top.filter((item) => item.href === href));
  const ordered = [...priority, ...top.filter((item) => !priority.includes(item))];
  const scrolls = ordered.length > TAB_BAR_FIT;
  // Scorrere di lato sulla pagina porta alla scheda accanto, nell'ordine della barra.
  const tabHrefs = ordered.map((item) => item.href);
  useSwipeTabs(tabHrefs, pathname, scrolls ? () => setOpenAt(pathname) : undefined);

  // La voce attiva al centro della capsula, con una scorrimento morbido (se la capsula scorre).
  useEffect(() => {
    const list = scroller.current;
    const active = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !active || !scrolls) return;
    list.scrollTo({ left: active.offsetLeft - (list.clientWidth - active.clientWidth) / 2, behavior: "smooth" });
  }, [pathname, scrolls]);

  return (
    <div ref={ref} className="lg:hidden" data-admin-tabs data-admin-tabs-count={ordered.length}>
      {open && (
        <div
          className="fixed inset-x-0 bottom-[calc(5.9rem+env(safe-area-inset-bottom,0px))] z-50 mx-auto max-h-[64vh] w-[min(94vw,26rem)] animate-[sheet-up_260ms_cubic-bezier(0.2,0.8,0.2,1)] space-y-3 overflow-y-auto rounded-[2rem] glass p-3.5 text-foreground"
          data-sections-panel
        >
          <SectionIndex entries={items} currentHref={currentEntry(items, pathname)?.href} />
        </div>
      )}
      <nav
        aria-label="Sezioni principali"
        className={cn(
          "glass fixed inset-x-3 bottom-[calc(0.65rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto flex max-w-lg items-center rounded-[2rem]",
          // Poche voci: la capsula si stringe attorno a loro invece di allargarsi per tutta la riga.
          !scrolls && ordered.length < 4 && "w-fit",
        )}
      >
        <ul
          ref={scroller}
          className={cn(
            "flex min-w-0 gap-1",
            scrolls
              ? "no-scrollbar scroll-fade-x-both flex-1 snap-x snap-proximity overflow-x-auto overscroll-x-contain scroll-smooth px-3 py-1.5"
              : ordered.length < 4
                ? "p-1.5"
                : "flex-1 p-1.5",
          )}
          data-admin-tabs-scroll={scrolls ? "true" : undefined}
        >
          {ordered.map((item) => {
            const Icon = item.icon;
            const active = item.href === activeHref;
            return (
              <li key={item.href} className={cn("snap-center", scrolls ? "w-[4.6rem] shrink-0" : "min-w-[4.6rem] flex-1")}>
                <Link
                  prefetch={false}
                  href={item.href}
                  data-tour={item.tourId}
                  aria-current={active ? "page" : undefined}
                  onClick={() => markTabNav(tabHrefs, pathname, item.href)}
                  className={cn("press flex flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold tracking-[0.01em] transition-colors", active ? "text-primary" : "text-muted-foreground")}
                >
                  <span className={cn("grid h-8 w-14 place-items-center rounded-full transition-[background-color,transform] duration-300", active ? GLASS_PILL : "scale-95 bg-transparent")}>
                    <Icon className={cn("h-[22px] w-[22px] transition-transform duration-300", active && "-translate-y-px scale-110")} aria-hidden strokeWidth={active ? 2.4 : 2} />
                  </span>
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {scrolls && (
          <>
            <span className="h-8 w-px shrink-0 bg-foreground/10" aria-hidden />
            <button
              type="button"
              onClick={() => setOpenAt(open ? null : pathname)}
              aria-expanded={open}
              aria-haspopup="true"
              aria-label="Tutte le sezioni"
              data-sections-toggle
              className={cn("press mx-1.5 flex w-[4.2rem] shrink-0 flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold tracking-[0.01em] transition-colors", open ? "text-primary" : "text-muted-foreground")}
            >
              <span className={cn("grid h-8 w-14 place-items-center rounded-full transition-[background-color,transform] duration-300", open ? GLASS_PILL : "scale-95 bg-transparent")}>
                <LayoutGrid className="h-[22px] w-[22px]" aria-hidden strokeWidth={open ? 2.4 : 2} />
              </span>
              Altro
            </button>
          </>
        )}
      </nav>
    </div>
  );
}

/** Cosa si crea dal pulsante «＋» della barra: (percorso, nome, voce di menu che deve essere visibile). */
const CREATE_ACTIONS: { href: string; label: string; hint: string; icon: LucideIcon; needs: string }[] = [
  { href: "/admin/allenamenti/nuovo", label: "Nuovo allenamento", hint: "Giorno, ora e palestra", icon: CalendarClock, needs: "/admin/allenamenti" },
  { href: "/admin/partite/nuovo", label: "Nuova partita", hint: "Avversario, data e luogo", icon: Swords, needs: "/admin/partite" },
  { href: "/admin/schede/nuova", label: "Nuova scheda", hint: "Gli esercizi della seduta", icon: Puzzle, needs: "/admin/schede" },
  { href: "/admin/presenze", label: "Registra presenze", hint: "Chi c'è all'allenamento", icon: ClipboardCheck, needs: "/admin/presenze" },
];

/** Le azioni del «＋» che questo account può usare. */
function createActionsFor(items: NavItem[]) {
  return CREATE_ACTIONS.filter((action) => items.some((item) => item.href === action.needs));
}

/**
 * Sito 2.0, da telefono: la barra in basso dell'area riservata — Oggi, Partite, il «＋» per creare, Atlete e «Menu». Chi ha poche
 * pagine le trova tutte qui, senza «Menu» (vedi dockEntries). «Menu» apre l'elenco completo con la ricerca, e resta acceso quando si
 * è in una pagina che nella barra non c'è, così si capisce sempre dove ci si trova. «＋» ha le cose che si creano più spesso.
 */
function AdminDock({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const [openAt, setOpenAt] = useState<{ pathname: string; kind: "altro" | "crea" } | null>(null);
  const kind = openAt?.pathname === pathname ? openAt.kind : null;
  const ref = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const close = () => setOpenAt(null);
  useDismiss(kind !== null, ref, close);
  const { usage, bump } = useUsage();
  // Chi usa la tastiera o un lettore di schermo entra subito nel pannello appena aperto (senza aprire la tastiera del telefono).
  useEffect(() => {
    if (kind) sheetRef.current?.focus({ preventScroll: true });
  }, [kind]);

  // Il «＋» offre per prime le azioni che questa persona usa di più su questo dispositivo (a parità, l'ordine di sempre).
  const create = createActionsFor(items)
    .map((action, index) => ({ action, index }))
    .sort((a, b) => (usage[b.action.href] ?? 0) - (usage[a.action.href] ?? 0) || a.index - b.index)
    .map(({ action }) => action);
  const { slots, more: hasMore } = dockEntries(items, create.length > 0);
  const half = create.length ? Math.ceil((slots.length + (hasMore ? 1 : 0)) / 2) : slots.length;
  const activeHref = currentTopHref(items, pathname);
  const shown = new Set(slots.map((item) => item.href));
  const favourites = topUsed(items, usage, shown);
  const count = slots.length + (create.length ? 1 : 0) + (hasMore ? 1 : 0);
  // Si scorre di lato tra le schede della barra (le stesse, nello stesso ordine in cui si vedono).
  const tabHrefs = slots.map((item) => item.href);
  // Oltre l'ultima scheda si scorre su «Menu», da cui escono tutte le altre pagine.
  useSwipeTabs(tabHrefs, pathname, hasMore ? () => setOpenAt({ pathname, kind: "altro" }) : undefined);
  // Una sola voce (la sola pagina Oggi) e niente da creare: la barra non servirebbe a nulla.
  if (count <= 1) return null;
  const elsewhere = Boolean(activeHref && !shown.has(activeHref));

  const tab = (item: NavItem) => {
    const Icon = item.icon;
    const active = item.href === activeHref;
    return (
      <li key={item.href}>
        <Link href={item.href} data-tour={item.tourId} aria-current={active ? "page" : undefined} className="vl2-dock-item" onClick={() => { markTabNav(tabHrefs, pathname, item.href); bump(item.href); close(); }}>
          <Icon aria-hidden strokeWidth={active ? 2.4 : 1.9} />
          <span>{item.short ?? item.label}</span>
          <LinkPending />
        </Link>
      </li>
    );
  };

  return (
    <div ref={ref} className="lg:hidden" data-admin-tabs data-admin-tabs-count={count}>
      {kind && <div className="vl2-scrim" aria-hidden onClick={close} />}
      {kind === "altro" && (
        <div ref={sheetRef} tabIndex={-1} className="vl2-sheet vl2-sheet--menu" data-sections-panel role="dialog" aria-label="Tutte le pagine">
          <span className="vl2-grab" aria-hidden />
          <div className="vl2-sheet-head">
            <h2 className="vl2-sheet-title">Tutte le pagine</h2>
            <button type="button" className="vl2-sheet-close" onClick={close} aria-label="Chiudi">
              <X aria-hidden />
            </button>
          </div>
          <SectionIndex
            entries={items}
            currentHref={currentEntry(items, pathname)?.href}
            favourites={favourites}
            onPick={(href) => {
              bump(href);
              close();
            }}
          />
        </div>
      )}
      {kind === "crea" && (
        <div ref={sheetRef} tabIndex={-1} className="vl2-sheet" role="dialog" aria-label="Crea">
          <span className="vl2-grab" aria-hidden />
          <h2 className="vl2-sheet-title">Cosa vuoi fare?</h2>
          <div className="grid gap-2">
            {create.map((action) => {
              const Icon = action.icon;
              return (
                <Link prefetch={false} key={action.href} href={action.href} className="vl2-create" onClick={() => { bump(action.href); close(); }}>
                  <span className="vl2-create-ico">
                    <Icon aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <b>{action.label}</b>
                    <small>{action.hint}</small>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
      <nav aria-label="Sezioni principali" className="vl2-dock" style={{ "--n": count } as CSSProperties}>
        <ul>
          {slots.slice(0, half).map(tab)}
          {create.length > 0 && (
            <li>
              <button
                type="button"
                className="vl2-fab"
                aria-label="Crea"
                aria-expanded={kind === "crea"}
                aria-haspopup="dialog"
                onClick={() => setOpenAt(kind === "crea" ? null : { pathname, kind: "crea" })}
              >
                <Plus aria-hidden strokeWidth={2.6} />
              </button>
            </li>
          )}
          {slots.slice(half).map(tab)}
          {hasMore && (
            <li>
              <button
                type="button"
                className="vl2-dock-item"
                data-sections-toggle
                data-tour="mobile-menu-toggle"
                data-here={elsewhere ? "" : undefined}
                aria-label="Menu: tutte le pagine"
                aria-expanded={kind === "altro"}
                aria-haspopup="dialog"
                onClick={() => setOpenAt(kind === "altro" ? null : { pathname, kind: "altro" })}
              >
                <Menu aria-hidden strokeWidth={kind === "altro" || elsewhere ? 2.4 : 1.9} />
                <span>Menu</span>
              </button>
            </li>
          )}
        </ul>
      </nav>
    </div>
  );
}

/** Menu dell'account: identità e ruolo, strumenti Developer, modalità prova,
 * sito pubblico, password ed uscita — tutto ciò che prima affollava l'header
 * in pillole separate. Marcato `dev-menu-toggle` per il tour guidato, che lo
 * apre da solo quando deve evidenziare una voce al suo interno. */
function UserMenu({ session, items, activeTeam, design2 }: { session: SessionPayload; items: NavItem[]; activeTeam: TrainingTeam; design2: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const isDev = session.role === "dev";
  const devNavItems = isDev ? items.filter((item) => item.group === "Solo Developer") : [];
  const devActive = devNavItems.some((item) => pathname.startsWith(item.href));

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const itemClass =
    "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium text-foreground/80 transition-colors hover:bg-muted hover:text-foreground";

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menu account"
        data-tour="dev-menu-toggle"
        className={cn(
          "flex items-center gap-2 rounded-full py-1 pl-1 pr-1 transition-colors hover:bg-muted sm:pr-2.5",
          (open || devActive) && "bg-muted",
        )}
      >
        {design2 ? (
          <span className="vl2-g" aria-hidden="true">
            {(session.fullName.trim().charAt(0) || "?").toUpperCase()}
          </span>
        ) : (
          <Avatar name={session.fullName} size="sm" tone={isDev ? "gold" : "primary"} />
        )}
        <span className="hidden max-w-[9rem] truncate text-sm font-semibold text-foreground sm:block">
          {session.fullName}
        </span>
        <ChevronDown
          className={cn("hidden h-4 w-4 text-muted-foreground transition-transform sm:block", open && "rotate-180")}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 origin-top-right animate-[pop-in_140ms_ease-out] rounded-2xl border border-border bg-popover p-1.5 shadow-pop"
        >
          <div className="flex items-center gap-3 px-2.5 pb-3 pt-2">
            <Avatar name={session.fullName} size="md" tone={isDev ? "gold" : "primary"} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-foreground">{session.fullName}</p>
              <p className="text-xs font-medium text-muted-foreground">{isDev ? "Developer" : "Admin"}</p>
            </div>
          </div>

          {isDev && (
            <div className="border-t border-border py-1.5">
              <p className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                Developer
              </p>
              {devNavItems.map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.href);
                return (
                  <Link prefetch={false}
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    data-tour={item.tourId}
                    onClick={() => setOpen(false)}
                    className={cn(itemClass, active && "bg-primary-soft text-primary")}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
              {!session.testMode && (
                <form action={enterTestModeAction}>
                  <button type="submit" role="menuitem" data-tour="test-mode-toggle" className={itemClass}>
                    <FlaskConical className="h-4 w-4" />
                    Modalità prova
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="border-t border-border px-1 py-2">
            <p className="px-1.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Tema
            </p>
            <ThemeSegmented />
          </div>

          <div className="border-t border-border pt-1.5">
            <Link prefetch={false}
              href={activeTeam === "minivolley" ? "/minivolley" : "/"}
              role="menuitem"
              onClick={() => setOpen(false)}
              className={itemClass}
            >
              <Globe className="h-4 w-4" />
              Sito pubblico
            </Link>
            <Link prefetch={false} href="/admin/cambia-password" role="menuitem" onClick={() => setOpen(false)} className={itemClass}>
              <KeyRound className="h-4 w-4" />
              Cambia password
            </Link>
            <form action={logoutAction}>
              <button type="submit" role="menuitem" className={cn(itemClass, "text-destructive hover:bg-destructive/8 hover:text-destructive")}>
                <LogOut className="h-4 w-4" />
                Esci
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/** Da iPad in su, a sinistra nella barra blu: dove si è (sezione e, se ci si trova dentro, pagina interna). Sul telefono non c'è. */
function SectionTitle({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const current = currentEntry(items, pathname);
  const own = pathname.startsWith("/admin/cambia-password") ? "Cambia password" : null;
  if (!current && !own) return null;
  const parent = current?.parent ? items.find((item) => item.href === current.parent) : undefined;
  const Icon = (parent ?? current)?.icon ?? KeyRound;
  return (
    <p className="vl2-section-title" aria-hidden>
      <Icon className="h-5 w-5" />
      {parent && <span className="vl2-section-parent">{parent.label} ›</span>}
      {own ?? current?.label}
    </p>
  );
}

/** Computer e tablet: «Tutte le pagine», la finestra con l'elenco completo e la ricerca. Si apre dal menu laterale o con Ctrl+K / ⌘K. */
function PageFinder({ items, pathname, onClose }: { items: NavItem[]; pathname: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    input.current?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      className="vl2-finder"
      aria-label="Tutte le pagine"
      data-page-finder
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="vl2-finder-in">
        <div className="vl2-sheet-head">
          <h2 className="vl2-sheet-title">Tutte le pagine</h2>
          <button type="button" className="vl2-sheet-close" onClick={() => ref.current?.close()} aria-label="Chiudi">
            <X aria-hidden />
          </button>
        </div>
        <SectionIndex entries={items} currentHref={currentEntry(items, pathname)?.href} inputRef={input} onPick={() => ref.current?.close()} />
      </div>
    </dialog>
  );
}

/**
 * Sito 2.0, da iPad in su: il menu laterale fisso — il modello pensato apposta per lo schermo grande. Dal telefono non si vede
 * (lo nasconde il CSS sotto i 768 px: lì restano la barra in basso e il «＋»). Da 768 a 1279 px è una colonna stretta con l'icona e il
 * nome corto sotto, da 1280 px in su è larga. In cima «Cerca» (tutte le pagine) e «Crea»; della sezione aperta si vedono anche le
 * pagine interne. Le voci del Developer qui non hanno data-tour (la guida guidata le trova nel menu dell'account).
 */
function AdminSidebar({ items, pathname, activeTeam }: { items: NavItem[]; pathname: string; activeTeam: TrainingTeam }) {
  const create = createActionsFor(items);
  const publicHref = activeTeam === "minivolley" ? "/minivolley" : "/";
  const scrollRef = useRef<HTMLDivElement>(null);
  const createRef = useRef<HTMLDivElement>(null);
  const [createAt, setCreateAt] = useState<string | null>(null);
  const createOpen = createAt === pathname;
  useDismiss(createOpen, createRef, () => setCreateAt(null));
  const [finder, setFinder] = useState(false);
  const activeHref = currentTopHref(items, pathname);
  const currentHref = currentEntry(items, pathname)?.href;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setFinder(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // La lista scorre: la voce della pagina aperta deve restare in vista (altrimenti, a schermo basso, finisce sotto il fondo).
  useEffect(() => {
    const box = scrollRef.current;
    const current = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !current) return;
    const b = box.getBoundingClientRect();
    const c = current.getBoundingClientRect();
    // 28 px in fondo: la dissolvenza della lista copre l'ultimo tratto.
    if (c.top < b.top || c.bottom > b.bottom - 28) {
      box.scrollTop += c.top - b.top - b.height / 2 + c.height / 2;
    }
  }, [pathname]);

  return (
    <>
    <aside className="vl2-side" aria-label="Menu laterale">
      <Link prefetch={false} href="/admin" className="vl2-side-brand" aria-label="Volley Lignano — Area tecnici">
        <span className="brand-chip h-10 w-10 shrink-0">
          <Image src={crest} alt="" className="h-full w-full object-contain p-0.5" loading="eager" />
        </span>
        <span className="vl2-side-name min-w-0 leading-tight">
          <span className="block truncate font-display text-[15px] font-extrabold tracking-[-0.01em]">Volley Lignano</span>
          <span className="vl2-side-sub block text-[11px] font-semibold uppercase tracking-[0.08em]">Area tecnici</span>
        </span>
      </Link>

      <div className="vl2-side-top">
        <button type="button" className="vl2-side-find" onClick={() => setFinder(true)} aria-haspopup="dialog" aria-label="Cerca una pagina" data-page-finder-open>
          <Search aria-hidden />
          <span className="vl2-side-label">Cerca</span>
          <span className="vl2-side-long" aria-hidden>
            una pagina…
          </span>
        </button>
        {create.length > 0 && (
          <div ref={createRef} className="relative">
            <button
              type="button"
              className="vl2-side-new"
              aria-expanded={createOpen}
              aria-haspopup="true"
              onClick={() => setCreateAt(createOpen ? null : pathname)}
            >
              <Plus aria-hidden strokeWidth={2.6} />
              <span className="vl2-side-label">Crea</span>
            </button>
            {createOpen && (
              <div className="vl2-side-pop">
                {create.map((action) => (
                  <Link prefetch={false} key={action.href} href={action.href} onClick={() => setCreateAt(null)}>
                    <action.icon aria-hidden />
                    <span>
                      <b>{action.label}</b>
                      <small>{action.hint}</small>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div ref={scrollRef} className="vl2-side-scroll no-scrollbar">
        <nav aria-label="Sezioni area tecnici">
          {navSections(items).map((section) => (
            <div key={section.title} className="vl2-side-group" role="group" aria-label={section.title}>
              {section.title !== "Oggi" && <p className="vl2-side-title" aria-hidden>{section.title}</p>}
              {section.items.map(({ entry, children }) => {
                const Icon = entry.icon;
                const active = entry.href === activeHref;
                return (
                  <Fragment key={entry.href}>
                    <Link
                      prefetch={false}
                      href={entry.href}
                      data-tour={section.title === "Solo Developer" ? undefined : entry.tourId}
                      aria-current={currentHref === entry.href ? "page" : active ? "true" : undefined}
                      aria-label={entry.label}
                      title={entry.desc}
                      className="vl2-side-link"
                    >
                      <Icon className="vl2-side-ic" aria-hidden />
                      <span className="vl2-side-label vl2-side-full">{entry.label}</span>
                      <span className="vl2-side-label vl2-side-short">{entry.short ?? entry.label}</span>
                    </Link>
                    {active &&
                      children.map((child) => (
                        <Link
                          prefetch={false}
                          key={child.href}
                          href={child.href}
                          aria-current={currentHref === child.href ? "page" : undefined}
                          title={child.desc}
                          className="vl2-side-link vl2-side-child"
                        >
                          <span className="vl2-side-label">{child.label}</span>
                        </Link>
                      ))}
                  </Fragment>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <div className="vl2-side-foot">
        <Link prefetch={false} href={publicHref} className="vl2-side-link" title="Il sito che vedono le famiglie">
          <Globe className="vl2-side-ic" aria-hidden />
          <span className="vl2-side-label">Sito pubblico</span>
        </Link>
      </div>
    </aside>
    {/* Fuori dal menu laterale: sotto i 768 px il menu è nascosto, e con lui sparirebbe la finestra (lasciando la pagina bloccata). */}
    {finder && <PageFinder items={items} pathname={pathname} onClose={() => setFinder(false)} />}
    </>
  );
}

export function AdminHeader({
  session,
  allowedPages,
  allowedTeams,
  activeTeam,
  design2 = false,
}: {
  session: SessionPayload;
  allowedPages: AdminPage[];
  allowedTeams: TrainingTeam[];
  activeTeam: TrainingTeam;
  /** Sito 2.0: nuovo vestito dell'area riservata (intestazione blu, barra in basso con «＋»). Le funzioni sono le stesse. */
  design2?: boolean;
}) {
  const pathname = usePathname();
  const showBar = isTabBarPage(pathname);
  // Menu laterale (da 768 px in su, sotto è nascosto dal CSS) su TUTTE le pagine, anche lo Scout della partita e la Diretta:
  // la barra in basso invece manca lì (sul telefono), dove l'intestazione tiene il suo menu come prima.
  const showSide = design2;
  const navRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const visibleNavItems = visibleEntries({ isDev: session.role === "dev", allowedPages, team: activeTeam });
  // La barra che scorre nell'intestazione: solo le sezioni principali (le pagine interne e quelle del Developer sono in «Tutte le pagine»).
  const barItems = visibleNavItems.filter((item) => !item.parent && item.group !== "Solo Developer");
  const activeHref = currentTopHref(visibleNavItems, pathname);

  // Su schermi stretti la barra delle sezioni scorre in orizzontale: porta
  // in vista la sezione attiva invece di lasciarla eventualmente nascosta
  // oltre il bordo destro.
  useEffect(() => {
    const active = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    active?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  // L'altezza dell'intestazione, a disposizione di chi nella pagina deve restare in vista subito sotto di lei
  // (per esempio la fascia «Palla nostra / Palla loro» dello Scout): --admin-header-h.
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--admin-header-h", `${header.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--admin-header-h");
    };
  }, []);

  return (
    <>
    {showSide && <AdminSidebar items={visibleNavItems} pathname={pathname} activeTeam={activeTeam} />}
    <header ref={headerRef} className={cn("page-header", design2 && "vl2-hd")}>
      <div className={cn("mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6 xl:max-w-7xl 2xl:max-w-[88rem]", showSide && "vl2-hd-row")}>
        {showSide && <SectionTitle items={visibleNavItems} pathname={pathname} />}
        <Link prefetch={false} href="/admin" className={cn("flex min-w-0 items-center gap-3", showSide && "md:hidden")}>
          <span className="brand-chip h-10 w-10 shrink-0 transition-transform duration-200 hover:-rotate-3">
            <Image src={crest} alt="Stemma Volley Lignano" className="h-full w-full object-contain p-0.5" loading="eager" />
          </span>
          <span className="hidden min-w-0 leading-tight min-[480px]:block">
            <span className="block truncate font-display text-[15px] font-extrabold tracking-[-0.01em] text-foreground">
              Volley Lignano
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] logo-subtitle">
              Area tecnici
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2.5">
          <TeamSwitcher activeTeam={activeTeam} allowedTeams={allowedTeams} pathname={pathname} />
          <InstallButton />
          <UserMenu session={session} items={visibleNavItems} activeTeam={activeTeam} design2={design2} />
        </div>
      </div>

      <div className={cn("mx-auto max-w-6xl items-stretch px-2 sm:px-4 xl:max-w-7xl 2xl:max-w-[88rem]", showSide ? (showBar ? "hidden" : "flex md:hidden") : showBar ? "hidden lg:flex" : "flex")}>
        {!showBar && <SectionsMenu items={visibleNavItems} pathname={pathname} />}
        <nav
          ref={navRef}
          aria-label="Sezioni area tecnici"
          className="no-scrollbar scroll-fade-x flex min-w-0 flex-1 items-stretch gap-0.5 overflow-x-auto pr-6"
        >
          {barItems.map((item) => {
            const Icon = item.icon;
            const active = item.href === activeHref;
            return (
              <Link prefetch={false}
                key={item.href}
                href={item.href}
                data-tour={item.tourId}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex shrink-0 items-center gap-2 px-3 pb-3 pt-1.5 text-sm font-semibold transition-colors lg:gap-1.5 lg:px-2 lg:text-[13px] xl:px-1 2xl:px-1.5",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("h-4 w-4", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                {item.label}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-2 bottom-0 h-[3px] rounded-t-full transition-colors",
                    active ? "bg-primary" : "bg-transparent group-hover:bg-foreground/20",
                  )}
                />
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
    {showBar && (design2 ? <div className="vl2-dockwrap"><AdminDock items={visibleNavItems} pathname={pathname} /></div> : <AdminTabBar items={visibleNavItems} pathname={pathname} />)}
    </>
  );
}
