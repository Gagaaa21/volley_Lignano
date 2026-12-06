import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "./lg.css";

// Anteprima del nuovo design (Volley Lignano 2.0): non esiste in produzione e non si indicizza.
export const metadata: Metadata = {
  title: "Volley Lignano 2.0 — anteprima",
  robots: { index: false, follow: false },
};

export default function NuovoLayout({ children }: { children: React.ReactNode }) {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <div className="lg">{children}</div>;
}
