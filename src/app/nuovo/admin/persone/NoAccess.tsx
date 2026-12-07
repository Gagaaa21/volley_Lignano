import Link from "next/link";
import { Lock } from "lucide-react";
import { href, type Ctx } from "../ctx";

/** Quello che vede chi apre l'indirizzo senza averne diritto (la pagina non rivela cosa contiene). */
export function NoAccess({ ctx }: { ctx: Ctx }) {
  return (
    <main className="lg-col lg-page" style={{ paddingTop: 80 }}>
      <div className="lg-state" data-no-access>
        <span className="lg-lead lg-lead--icon lg-bg-gray"><Lock size={22} aria-hidden /></span>
        <h2>Non hai accesso a questa pagina</h2>
        <p>Solo il Developer può gestire persone e ruoli.</p>
        <Link href={href("/nuovo/admin", ctx)} className="lg-btn">Torna a Oggi</Link>
      </div>
    </main>
  );
}
