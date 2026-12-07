import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LargeTitle } from "../../LargeTitle";
import { Denied } from "../Denied";
import { adminCtx, href } from "../ctx";
import { can } from "../roles";

const ATHLETES = [
  { id: "1", name: "Atleta 1", n: 7, cat: "U15" },
  { id: "2", name: "Atleta 2", n: 4, cat: "U15" },
  { id: "3", name: "Atleta 3", n: 12, cat: "U14" },
  { id: "4", name: "Atleta 4", n: 9, cat: "U14" },
];

export default async function AtleteElenco({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  if (!can(ctx.role, "atlete", "v", ctx.team)) return <Denied ctx={ctx} />;
  const mini = ctx.team === "minivolley";
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <LargeTitle title="Atlete" eyebrow={mini ? "Minivolley" : "U14 · U15"} />
      <p className="lg-note">Anteprima grafica · atlete di esempio · ruolo: <b>{ctx.role.name}</b></p>
      <div className="lg-list">
        {ATHLETES.map((a) => (
          <Link key={a.id} href={href(`/nuovo/admin/atlete/${a.id}`, ctx)} className="lg-row" data-cat={mini ? undefined : a.cat}>
            <span className="lg-lead lg-lead--match"><b>{a.n}</b></span>
            <span className="lg-body"><b>{a.name}</b><span>{mini ? "Gruppo di esempio" : `Under ${a.cat.slice(1)}`}</span></span>
            <span className="lg-trail"><ChevronRight size={18} aria-hidden /></span>
          </Link>
        ))}
      </div>
      {can(ctx.role, "atlete", "c", ctx.team) && <button type="button" className="lg-btn lg-btn--tinted lg-btn--block">Aggiungi un&apos;atleta</button>}
    </main>
  );
}
