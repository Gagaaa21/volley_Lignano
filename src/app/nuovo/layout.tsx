import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Baloo_2, Saira_Condensed, Sora } from "next/font/google";
import "./lg.css";
import "./tribuna.css";
import "./palazzetto.css";
import "./feste.css";

// Anteprima del nuovo design (Volley Lignano 2.0): non esiste in produzione e non si indicizza.
export const metadata: Metadata = {
  title: "Volley Lignano 2.0 — anteprima",
  robots: { index: false, follow: false },
};

// Area sicura di iPhone (tacca, barra Home) solo per le pagine nuove: il vecchio sito non cambia.
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#05080f" },
  ],
};

// Titoli e numeri del sito pubblico (proposta «Mosaico»).
const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["600", "700", "800"] });

// Titoli e numeri del sito U14/U15 (stile «Tribuna»): un condensato sportivo, parente della scritta «LIGNANO» dello stemma.
const saira = Saira_Condensed({ variable: "--font-saira", subsets: ["latin"], weight: ["600", "700", "800"] });

// Il carattere rotondo dei titoli del Minivolley (già usato dal sito di oggi).
const baloo = Baloo_2({ variable: "--font-baloo-lg", subsets: ["latin"], weight: ["600", "700", "800"] });

export default function NuovoLayout({ children }: { children: React.ReactNode }) {
  // In produzione il nuovo design non si vede, salvo nel progetto dedicato al sito 2.0 (VL_NEW_DESIGN=1, protetto da Vercel).
  if (process.env.VERCEL_ENV === "production" && process.env.VL_NEW_DESIGN !== "1") notFound();
  return <div className={`lg ${baloo.variable} ${sora.variable} ${saira.variable}`}>{children}</div>;
}
