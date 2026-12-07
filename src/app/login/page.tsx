import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Bricolage_Grotesque, DM_Mono } from "next/font/google";
import { ChevronLeft } from "lucide-react";
import crest from "@/assets/lignano-crest.png";
import { ThemePopover } from "@/components/theme/ThemeSwitcher";
import { LoginForm } from "./LoginForm";
import "./login.css";

export const metadata: Metadata = {
  title: "Accedi",
};

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});
const dmMono = DM_Mono({
  variable: "--font-dmmono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

/** Pallone stilizzato di sfondo (solo decorazione). */
function Ball() {
  return (
    <svg
      className="lgb-ball"
      viewBox="0 0 300 300"
      fill="none"
      stroke="#fff"
      strokeWidth="10"
      strokeLinecap="round"
      aria-hidden
    >
      <circle cx="150" cy="150" r="146" />
      <path d="M150 4c40 40 60 90 56 146M150 4c-40 40-60 90-56 146M4 150c50-8 100 0 146 40M296 150c-50-8-100 0-146 40M60 250c40-40 90-60 90-100M240 250c-40-40-90-60-90-100" />
    </svg>
  );
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sessione?: string | string[] }>;
}) {
  // Arriva da /esci: l'account è stato tolto o la password rimessa dal Developer dopo l'ultimo accesso.
  const expired = (await searchParams).sessione === "scaduta";
  return (
    <div className={`lgb ${bricolage.variable} ${dmMono.variable}`}>
      <Ball />
      <div className="lgb-top">
        <span className="lgb-brand">
          <span className="lgb-crest">
            <Image src={crest} alt="Stemma Volley Lignano" loading="eager" />
          </span>
          Volley Lignano
        </span>
        <ThemePopover />
      </div>

      <main className="lgb-main">
        <div className="lgb-head">
          <h1 className="lgb-title">
            Area
            <br />
            <span>tecnici.</span>
          </h1>
          <p className="lgb-lead">
            Accedi per gestire allenamenti, partite e presenze.
          </p>

          {expired && (
            <p className="lgb-expired" data-login-expired>
              La sessione non è più valida (la password è stata cambiata o
              l&apos;account modificato): entra di nuovo.
            </p>
          )}
        </div>

        <div className="lgb-sheet">
          <LoginForm />
          <p className="lgb-help">
            Credenziali dimenticate? Chiedi a un amministratore del club.
          </p>
          <Link prefetch={false} href="/" className="lgb-back">
            <ChevronLeft size={16} aria-hidden />
            Calendario pubblico
          </Link>
        </div>
      </main>
    </div>
  );
}
