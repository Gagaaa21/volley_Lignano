import Link from "next/link";
import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Brand } from "../Chrome";
import { SideNav, TabBar } from "./AdminNav";

/** Cornice dell'area riservata 2.0: barra laterale su computer, barra in basso su telefono. Anteprima grafica con dati di esempio. */
export default function NuovoAdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lg-admin">
      <aside className="lg-side" aria-label="Navigazione">
        <Brand subtitle="Area tecnici" />
        <SideNav />
        <div className="lg-side-foot">
          <Link href="/login" className="lg-navitem lg-btn lg-btn--ghost lg-btn--sm" style={{ width: "100%", justifyContent: "flex-start" }}>
            <LogOut size={16} aria-hidden /> Esci
          </Link>
        </div>
      </aside>
      <div className="lg-main">{children}</div>
      <TabBar />
    </div>
  );
}
