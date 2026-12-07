import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Baloo_2 } from "next/font/google";
import "./lg.css";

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

// Il carattere rotondo dei titoli del Minivolley (già usato dal sito di oggi).
const baloo = Baloo_2({ variable: "--font-baloo-lg", subsets: ["latin"], weight: ["600", "700", "800"] });

export default function NuovoLayout({ children }: { children: React.ReactNode }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <div className={`lg ${baloo.variable}`}>{children}</div>;
}
