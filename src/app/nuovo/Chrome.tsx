import Image from "next/image";
import Link from "next/link";
import { LogIn, Menu } from "lucide-react";
import crest from "@/assets/lignano-crest.png";
import crestMini from "@/assets/minivolley-crest.png";

const LINKS = [
  { href: "/nuovo#squadre", label: "Squadre" },
  { href: "/nuovo#calendario", label: "Calendario" },
  { href: "/nuovo#risultati", label: "Risultati" },
  { href: "/nuovo#classifica", label: "Classifica" },
  { href: "/diretta", label: "Diretta" },
];

export function Brand({ subtitle = "U14 · U15", mini = false }: { subtitle?: string; mini?: boolean }) {
  return (
    <Link href={mini ? "/nuovo/minivolley" : "/nuovo"} className="lg-brand" aria-label="Volley Lignano — home">
      <span className="lg-brand-mark">
        <Image src={mini ? crestMini : crest} alt="" width={30} height={30} className="h-[30px] w-[30px] object-contain" />
      </span>
      <span className="lg-brand-name">
        Volley Lignano
        <small>{subtitle}</small>
      </span>
    </Link>
  );
}

const MINI_LINKS = [
  { href: "/nuovo/minivolley#calendario", label: "Calendario" },
  { href: "/minivolley/presenze", label: "Presenze" },
  { href: "/minivolley/notifiche", label: "Notifiche" },
];

export function PublicNav({ mini = false }: { mini?: boolean }) {
  const links = mini ? MINI_LINKS : LINKS;
  return (
    <header className="lg-nav">
      <div className="lg-wrap lg-nav-inner">
        <Brand mini={mini} subtitle={mini ? "Minivolley" : undefined} />
        <nav className="lg-links" aria-label="Principale">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Link href="/login" className="lg-btn lg-btn--ghost lg-btn--sm" aria-label="Area tecnici">
          <LogIn size={16} aria-hidden />
          <span className="hidden sm:inline">Area tecnici</span>
        </Link>
        <details className="lg-menu">
          <summary aria-label="Apri il menu">
            <Menu size={22} aria-hidden />
          </summary>
          <nav className="lg-menu-panel" aria-label="Menu">
            {links.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

export function PublicFooter({ mini = false }: { mini?: boolean }) {
  return (
    <footer className="lg-footer">
      <div className="lg-wrap lg-footer-grid">
        <div>
          <Brand mini={mini} subtitle={mini ? "Minivolley" : undefined} />
          <p style={{ marginTop: 14, maxWidth: "26rem" }}>
            {mini
              ? "Minivolley di Lignano Sabbiadoro. Allenamenti, tornei e presenze, aggiornati dallo staff."
              : "Settore giovanile femminile di Lignano Sabbiadoro. Allenamenti, partite e risultati, aggiornati dallo staff."}
          </p>
        </div>
        <div>
          <h4>Il sito</h4>
          <ul>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Altro</h4>
          <ul>
            <li>
              <Link href="/minivolley">Minivolley</Link>
            </li>
            <li>
              <Link href="/notifiche">Notifiche</Link>
            </li>
            <li>
              <Link href="/login">Area tecnici</Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
