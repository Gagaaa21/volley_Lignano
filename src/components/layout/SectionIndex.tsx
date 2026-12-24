"use client";

import Link from "next/link";
import { useId, useMemo, useState, type ReactNode, type Ref } from "react";
import { ChevronRight, Search } from "lucide-react";
import { navSections, plain, searchEntries, type NavEntry } from "./adminNav";

/**
 * «Tutte le pagine»: l'elenco completo, con la ricerca in cima. Ogni pagina ha il nome e una riga che dice che cosa si trova lì; sotto,
 * le sue pagine interne (prima si raggiungevano solo aprendo la sezione). È lo stesso nel «Menu» del telefono, nella finestra del
 * computer e nel menu dello Scout. Le voci hanno come nome solo il titolo (`aria-label`): la descrizione è a parte per chi usa un
 * lettore di schermo.
 */
export function SectionIndex({
  entries,
  currentHref,
  favourites = [],
  onPick,
  inputRef,
}: {
  entries: NavEntry[];
  /** La pagina in cui ci si trova. */
  currentHref?: string;
  favourites?: NavEntry[];
  onPick?: (href: string) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const [query, setQuery] = useState("");
  const uid = useId();
  const searching = plain(query).trim().length > 0;
  const found = useMemo(() => searchEntries(entries, query), [entries, query]);

  // `tour`: la guida guidata cerca la voce per data-tour; una sola per pagina (non nelle più usate, né in quelle del Developer, che ha nel menu dell'account).
  const row = (entry: NavEntry, key: string, tour: boolean, below?: ReactNode) => {
    const Icon = entry.icon;
    return (
      <li key={key} className="vl2-ix-item">
        <Link
          prefetch={false}
          href={entry.href}
          className="vl2-ix-row"
          aria-label={entry.label}
          aria-describedby={`${uid}-${key}`}
          aria-current={currentHref === entry.href ? "page" : undefined}
          data-tour={tour && !entry.dev ? entry.tourId : undefined}
          onClick={() => onPick?.(entry.href)}
        >
          <span className="vl2-ix-ico">
            <Icon aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <b>{entry.label}</b>
            <small id={`${uid}-${key}`}>{entry.desc}</small>
          </span>
          <ChevronRight className="vl2-ix-go" aria-hidden />
        </Link>
        {below}
      </li>
    );
  };

  return (
    <div className="vl2-ix">
      <form
        role="search"
        className="vl2-ix-search"
        onSubmit={(event) => {
          event.preventDefault();
          // Invio apre la prima trovata.
          if (searching && found[0]) event.currentTarget.parentElement?.querySelector<HTMLAnchorElement>("[data-ix-results] a")?.click();
        }}
      >
        <Search aria-hidden />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Cerca una pagina…"
          aria-label="Cerca una pagina"
          autoComplete="off"
          enterKeyHint="go"
        />
      </form>

      {searching ? (
        <div data-ix-results>
          <p className="vl2-ix-title" role="status">
            {found.length === 0 ? "Nessuna pagina trovata" : found.length === 1 ? "1 pagina" : `${found.length} pagine`}
          </p>
          {found.length === 0 ? (
            <p className="px-1 text-sm text-muted-foreground">Prova con una parola più semplice, per esempio «maglia», «genitori» o «risultati».</p>
          ) : (
            <ul className="vl2-ix-list">{found.map((entry) => row(entry, `r-${entry.href}`, false))}</ul>
          )}
        </div>
      ) : (
        <>
          {favourites.length > 0 && (
            <div data-sections-favourites>
              <p className="vl2-ix-title">Le tue più usate</p>
              <div className="vl2-ix-chips">
                {favourites.map((entry) => (
                  <Link prefetch={false} key={entry.href} href={entry.href} className="vl2-ix-chip" onClick={() => onPick?.(entry.href)}>
                    <entry.icon aria-hidden />
                    {entry.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
          <div className="vl2-ix-groups">
            {navSections(entries).map((section) => (
              <section key={section.title}>
                {section.title !== "Oggi" && <h3 className="vl2-ix-title">{section.title}</h3>}
                <ul className="vl2-ix-list">
                  {section.items.map(({ entry, children }) =>
                    row(
                      entry,
                      entry.href,
                      true,
                      children.length > 0 && (
                        <div className="vl2-ix-subs">
                          {children.map((child) => (
                            <Link
                              prefetch={false}
                              key={child.href}
                              href={child.href}
                              className="vl2-ix-sub"
                              aria-current={currentHref === child.href ? "page" : undefined}
                              onClick={() => onPick?.(child.href)}
                            >
                              {child.label}
                            </Link>
                          ))}
                        </div>
                      ),
                    ),
                  )}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
