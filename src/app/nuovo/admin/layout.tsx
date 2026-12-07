import { Suspense, type ReactNode } from "react";
import { AdminBar, AdminSide, AdminTabBar, RoleSwitcher, TeamScope } from "./AdminChrome";

/**
 * Cornice dell'area riservata 2.0 (ANTEPRIMA, dati di esempio): elenco laterale su computer, barra di vetro in basso su telefono.
 * Le voci seguono i permessi del ruolo scelto in alto: stessa regola che avrà il server (nessuna voce che non si può usare).
 */
export default function NuovoAdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <TeamScope>
      <div className="lg-admin">
        <AdminSide />
        <div style={{ minWidth: 0 }}>
          <RoleSwitcher />
          <AdminBar />
          {children}
        </div>
        <AdminTabBar />
      </div>
      </TeamScope>
    </Suspense>
  );
}
