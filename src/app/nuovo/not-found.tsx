import Link from "next/link";
import { SearchX } from "lucide-react";
import { lg } from "./base";

export default function NotFound() {
  return (
    <main className="lg-col lg-page" style={{ paddingTop: 80 }}>
      <div className="lg-state">
        <span className="lg-lead lg-lead--icon lg-bg-gray">
          <SearchX size={24} aria-hidden />
        </span>
        <h2>Pagina non trovata</h2>
        <p>L&apos;indirizzo non esiste, oppure non hai accesso a questa pagina.</p>
        <Link href={lg()} className="lg-btn">
          Torna a Oggi
        </Link>
      </div>
    </main>
  );
}
