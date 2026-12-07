import Image from "next/image";
import Link from "next/link";
import crest from "@/assets/lignano-crest.png";
import { lg } from "../base";

/** Accesso staff 2.0 (ANTEPRIMA: i campi non inviano nulla; il vero accesso resta /login). */
export default function LoginNuovo() {
  return (
    <main className="lg-col lg-page" style={{ paddingTop: "max(48px, env(safe-area-inset-top))", maxWidth: 460 }}>
      <div className="lg-stack" style={{ gap: 20 }}>
        <div style={{ display: "grid", justifyItems: "center", gap: 12, textAlign: "center" }}>
          <span className="lg-brand-mark" style={{ width: 72, height: 72, borderRadius: 20 }}>
            <Image src={crest} alt="" width={52} height={52} className="h-[52px] w-[52px] object-contain" />
          </span>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.02em" }}>Area tecnici</h1>
          <p style={{ color: "var(--lg-ink-2)" }}>Accedi per gestire allenamenti, partite e presenze.</p>
        </div>
        <p className="lg-note">Anteprima grafica · i campi non inviano nulla</p>
        <form className="lg-list" onSubmit={undefined} aria-label="Accesso">
          <div className="lg-field"><label htmlFor="u">Nome utente</label><input id="u" autoComplete="username" autoCapitalize="none" /></div>
          <div className="lg-field"><label htmlFor="p">Password</label><input id="p" type="password" autoComplete="current-password" /></div>
        </form>
        <button type="button" className="lg-btn lg-btn--block" disabled>Accedi</button>
        <p style={{ textAlign: "center", fontSize: "0.875rem", color: "var(--lg-ink-2)" }}>Maiuscole e minuscole della password contano; il nome utente no.</p>
        <Link href={lg()} className="lg-btn lg-btn--tinted lg-btn--block">Torna al sito</Link>
        </div>
    </main>
  );
}
