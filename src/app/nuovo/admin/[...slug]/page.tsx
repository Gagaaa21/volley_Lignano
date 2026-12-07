import Link from "next/link";
import { ArrowUpRight, Hammer } from "lucide-react";
import { LargeTitle } from "../../LargeTitle";
import { Denied } from "../Denied";
import { ADMIN_ITEMS } from "../adminItems";
import { adminCtx } from "../ctx";
import { can } from "../roles";

/** Dove si apre oggi ogni schermata non ancora ridisegnata, e in quale ondata del piano arriva. Nessun indirizzo si perde. */
const CURRENT: Record<string, { to: string; wave: string }> = {
  scout: { to: "/admin/scout", wave: "A4 · strumenti di gara" },
  diretta: { to: "/admin/livescore", wave: "A4 · strumenti di gara" },
  trasferte: { to: "/admin/trasferte", wave: "A3 · area riservata secondaria" },
  pronostici: { to: "/admin/pronostici", wave: "A3 · area riservata secondaria" },
  schede: { to: "/admin/schede", wave: "A3 · area riservata secondaria" },
  test: { to: "/admin/test-fisici", wave: "A3 · area riservata secondaria" },
  certificati: { to: "/admin/certificati", wave: "A3 · area riservata secondaria" },
  assenze: { to: "/admin/assenze", wave: "A3 · area riservata secondaria" },
  rubrica: { to: "/admin/trasferte/rubrica", wave: "A3 · area riservata secondaria" },
  guida: { to: "/admin/guida", wave: "A3 · area riservata secondaria" },
  manutenzione: { to: "/admin/manutenzione", wave: "A5 · sistema" },
  utenti: { to: "/admin/staff", wave: "B5 · Persone e ruoli" },
};

export default async function NonAncoraDisegnata({ params, searchParams }: { params: Promise<{ slug: string[] }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = adminCtx(await searchParams);
  const { slug } = await params;
  const key = slug[0];
  const item = ADMIN_ITEMS.find((i) => i.href.endsWith(`/${key}`));
  const current = CURRENT[key];
  if (!item || !current) return <Denied ctx={ctx} why="Questa schermata non esiste." />;
  if (item.res && !can(ctx.role, item.res, "v", ctx.team)) return <Denied ctx={ctx} />;
  return (
    <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
      <LargeTitle title={item.label} eyebrow={item.group} />
      <div className="lg-state">
        <span className="lg-lead lg-lead--icon lg-bg-gray"><Hammer size={24} aria-hidden /></span>
        <h2>Schermata non ancora ridisegnata</h2>
        <p>Arriva nell&apos;ondata <b>{current.wave}</b> del piano. Fino ad allora si usa quella di oggi, identica nelle funzioni.</p>
        <Link href={current.to} className="lg-btn"><ArrowUpRight size={18} aria-hidden /> Apri la pagina attuale</Link>
      </div>
    </main>
  );
}
