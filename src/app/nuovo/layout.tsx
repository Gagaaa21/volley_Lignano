import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Barlow_Condensed, Manrope } from "next/font/google";
import "./lg.css";

// Anteprima del nuovo design (Volley Lignano 2.0): non esiste in produzione e non si indicizza.
const display = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  style: ["normal", "italic"],
});
const body = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Volley Lignano 2.0 — anteprima",
  robots: { index: false, follow: false },
};

export default function NuovoLayout({ children }: { children: React.ReactNode }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <div className={`lg ${display.variable} ${body.variable}`}>{children}</div>;
}
