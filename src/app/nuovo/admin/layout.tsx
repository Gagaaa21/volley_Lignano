import type { ReactNode } from "react";
import { AdminSide, AdminTabBar } from "./AdminChrome";

/** Cornice dell'area riservata 2.0: elenco laterale su computer, barra di vetro in basso su telefono. Anteprima con dati di esempio. */
export default function NuovoAdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lg-admin">
      <AdminSide />
      <div>{children}</div>
      <AdminTabBar />
    </div>
  );
}
