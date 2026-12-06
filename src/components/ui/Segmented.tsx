import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Controllo segmentato basato su link (filtri via querystring, niente JS):
 * la voce attiva è una "pastiglia" bianca sul binario grigio. Con `stretch`
 * le voci si dividono tutta la larghezza disponibile (utile su mobile). */
export function SegmentedLinks({
  items,
  className,
  ariaLabel,
  stretch = false,
  dataTour,
  transitionName,
}: {
  items: { href: string; label: ReactNode; active: boolean }[];
  className?: string;
  ariaLabel?: string;
  stretch?: boolean;
  dataTour?: string;
  /** Con un nome, la pastiglia della voce attiva scivola da una voce all'altra quando la pagina cambia (transizioni di pagina del sito pubblico). Uno solo per pagina. */
  transitionName?: string;
}) {
  return (
    <nav
      aria-label={ariaLabel}
      data-tour={dataTour}
      className={cn(
        "inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-muted/80 p-1 shadow-[inset_0_1px_3px_rgba(15,35,70,0.14)] ring-1 ring-black/[0.04] no-scrollbar",
        stretch && "flex w-full sm:inline-flex sm:w-auto",
        className,
      )}
    >
      {items.map((item) => (
        <Link prefetch={false}
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          scroll={false}
          style={item.active && transitionName ? { viewTransitionName: transitionName } : undefined}
          className={cn(
            "press whitespace-nowrap rounded-full px-3 py-1.5 text-center text-sm font-semibold transition-colors",
            stretch && "flex-1 sm:flex-none",
            item.active
              ? "bg-white text-foreground shadow-[inset_0_1px_0_#fff,0_3px_8px_-2px_rgba(15,35,70,0.3),0_0_0_0.5px_rgba(15,35,70,0.08)] [:root[data-color-scheme='dark']_&]:bg-white/20 [:root[data-color-scheme='dark']_&]:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_8px_-2px_rgba(0,0,0,0.6)]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Stesso aspetto di SegmentedLinks, ma con pulsanti (stato lato client). */
export function SegmentedButtons<T extends string>({
  items,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  items: { value: T; label: ReactNode; title?: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn("inline-flex items-center gap-0.5 rounded-full bg-muted/80 p-1 shadow-[inset_0_1px_3px_rgba(15,35,70,0.14)] ring-1 ring-black/[0.04]", className)}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            title={item.title}
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "hit-area relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-semibold transition-colors",
              active
                ? "bg-white text-foreground shadow-[inset_0_1px_0_#fff,0_3px_8px_-2px_rgba(15,35,70,0.3),0_0_0_0.5px_rgba(15,35,70,0.08)] [:root[data-color-scheme='dark']_&]:bg-white/20 [:root[data-color-scheme='dark']_&]:shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_3px_8px_-2px_rgba(0,0,0,0.6)]"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
