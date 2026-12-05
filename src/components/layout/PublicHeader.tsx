import type { ReactNode } from "react";
import { ClipboardCheck, LogIn } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { LinkButton } from "@/components/ui/LinkButton";
import { InstallButton } from "@/components/pwa/InstallButton";
import { ThemePopover } from "@/components/theme/ThemeSwitcher";
import type { TrainingTeam } from "@/lib/types";

/** Header dei siti pubblici: U14/U15 e Minivolley sono due siti distinti di
 * proposito (loghi e pagine separati), senza collegamento diretto tra loro
 * qui. Chi passa da uno all'altro è lo staff dall'area riservata, che ha lo
 * switcher squadra.
 *
 * Fascia blu del club con lo stemma su riquadro bianco, il nome in bianco e una riga dorata sotto; `nav` sono le schede
 * (da computer, al centro). Il blu è lo stesso del colore della barra del telefono (`themeColor`, in layout.tsx). Gli stili sono
 * in `site-header` (globals.css): l'area riservata ha la sua intestazione e non cambia. */
export function PublicHeader({ team = "u14u15", nav }: { team?: TrainingTeam; nav?: ReactNode } = {}) {
  const isMinivolley = team === "minivolley";
  return (
    <header className="site-header">
      {/* Tra le pagine del sito pubblico la pagina cambia con una dissolvenza (stili in globals.css); dove il browser non lo sa fare non cambia niente. */}
      <style>{"@view-transition{navigation:auto}"}</style>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Logo team={team} href={isMinivolley ? "/minivolley" : "/"} variant="inverted" />
        {nav}
        <div className="flex items-center gap-1">
          {isMinivolley && (
            <LinkButton
              href="/minivolley/presenze"
              variant="quiet"
              size="sm"
              data-tour="public-nav-presenze"
              aria-label="Presenze"
              className="text-white/90 hover:bg-white/15 hover:text-white"
            >
              <ClipboardCheck className="h-4 w-4" />
              <span className="hidden sm:inline">Presenze</span>
            </LinkButton>
          )}
          <ThemePopover />
          <InstallButton />
          <LinkButton
            href="/login"
            variant="outline"
            size="sm"
            data-tour="public-nav-area-tecnici"
            aria-label="Area tecnici"
            className="border-white/30 bg-white/12 text-white shadow-none hover:border-white/45 hover:bg-white/22 hover:text-white"
          >
            <LogIn className="h-4 w-4" />
            <span className="hidden sm:inline">Area tecnici</span>
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
