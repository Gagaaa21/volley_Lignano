import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ADMIN_ITEMS, visibleItems } from "../adminItems";

export default function AltroPage() {
  const items = visibleItems();
  const groups = ["Squadra", "Gare", "Sistema"] as const;
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 20 }}>
      <div className="lg-title">
        <h1>Altro</h1>
      </div>
      <p className="lg-note">Anteprima · si vedono solo le voci che l&apos;account può usare ({items.length} di {ADMIN_ITEMS.length})</p>
      {groups.map((g) => {
        const list = items.filter((i) => i.group === g);
        if (list.length === 0) return null;
        return (
          <section key={g} className="lg-sec">
            <div className="lg-sec-head">
              <h2>{g}</h2>
            </div>
            <ul className="lg-list">
              {list.map((i) => (
                <Link key={i.href} href={i.href} className="lg-row">
                  <span className={`lg-lead lg-lead--icon ${i.color}`}>
                    <i.icon size={18} aria-hidden />
                  </span>
                  <span className="lg-body">
                    <b>{i.label}</b>
                  </span>
                  <span className="lg-trail">
                    <ChevronRight size={18} aria-hidden />
                  </span>
                </Link>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
