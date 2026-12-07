import Link from "next/link";
import { Lock } from "lucide-react";
import { href, type Ctx } from "./ctx";

/** Quello che vede chi apre un indirizzo senza averne diritto: nessun indizio su ciò che contiene la pagina. */
export function Denied({ ctx, why }: { ctx: Ctx; why?: string }) {
  return (
    <main className="lg-col lg-page" style={{ paddingTop: 80 }}>
      <div className="lg-state" data-no-access>
        <span className="lg-lead lg-lead--icon lg-bg-gray"><Lock size={22} aria-hidden /></span>
        <h2>Non hai accesso a questa pagina</h2>
        <p>{why ?? "Il tuo ruolo non comprende questa sezione. Se ti serve, chiedi al Developer."}</p>
        <Link href={href("/nuovo/admin", ctx)} className="lg-btn">Torna a Oggi</Link>
      </div>
    </main>
  );
}
