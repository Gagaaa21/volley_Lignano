import Link from "next/link";
import { ChevronRight, Lock } from "lucide-react";
import { LargeTitle } from "../../LargeTitle";
import { adminCtx, href } from "../ctx";
import { GROUPS, barFor, visibleFor } from "../adminItems";

export default async function AltroPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  const items = visibleFor(ctx.role, ctx.team);
  const inBar = new Set(barFor(ctx.role, ctx.team).items.map((i) => i.href));
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <LargeTitle title="Altro" eyebrow={ctx.role.name} />
      <p className="lg-note">Anteprima · si vedono solo le voci che questo ruolo può usare ({items.length}). Il lucchetto indica dati delicati.</p>
      {GROUPS.map((g) => {
        const list = items.filter((i) => i.group === g && !inBar.has(i.href));
        if (list.length === 0) return null;
        return (
          <section key={g} className="lg-sec">
            <div className="lg-sec-head"><h2>{g}</h2></div>
            <div className="lg-list">
              {list.map((i) => (
                <Link key={i.href} href={href(i.href, ctx)} className="lg-row">
                  <span className={`lg-lead lg-lead--icon ${i.color}`}><i.icon size={18} aria-hidden /></span>
                  <span className="lg-body">
                    <b>{i.label}{i.sensitive && <Lock size={13} className="lg-lock" aria-label="Dati delicati" />}</b>
                    <span>{i.desc}</span>
                  </span>
                  <span className="lg-trail"><ChevronRight size={18} aria-hidden /></span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
