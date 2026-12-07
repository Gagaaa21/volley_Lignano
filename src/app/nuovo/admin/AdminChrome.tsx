"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { Ellipsis, House, LogOut } from "lucide-react";
import Image from "next/image";
import crest from "@/assets/lignano-crest.png";
import { Bar } from "../Chrome";
import { adminCtx, href as hrefOf, qs } from "./ctx";
import { ADMIN_ITEMS, GROUPS, barFor, visibleFor } from "./adminItems";
import { ROLES } from "./roles";

function useCtx() {
  const sp = useSearchParams();
  const params: Record<string, string> = {};
  sp.forEach((v, k) => (params[k] = v));
  return adminCtx(params);
}
function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/nuovo/admin" ? path === href : path === href || path.startsWith(href + "/"));
}

/** Barra in alto dell'area riservata: titolo che si riduce, squadra attiva (se l'account ne ha più d'una), iniziali. */
export function AdminBar() {
  const ctx = useCtx();
  const path = usePathname();
  const both = ctx.role.teams.length > 1;
  return (
    <Bar
      brand="Area tecnici"
      home={hrefOf("/nuovo/admin", ctx)}
      right={
        <>
          {both && (
            <nav className="lg-seg lg-seg--mini" aria-label="Squadra">
              <Link href={`${path}${qs({ ...ctx, team: "u14u15" })}`} aria-current={ctx.team === "u14u15"} scroll={false}>U14·U15</Link>
              <Link href={`${path}${qs({ ...ctx, team: "minivolley" })}`} aria-current={ctx.team === "minivolley"} scroll={false}>Mini</Link>
            </nav>
          )}
          <span className="lg-avatar" aria-hidden>{ctx.role.name.slice(0, 2).toUpperCase()}</span>
        </>
      }
    />
  );
}

/** Solo anteprima: come si vedrebbe l'area riservata con i permessi di un certo ruolo. */
export function RoleSwitcher() {
  const ctx = useCtx();
  const path = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [ctx.role.id]);
  return (
    <div className="lg-roles" role="navigation" aria-label="Anteprima: vedi come" ref={ref}>
      <b>Anteprima: vedi come</b>
      {ROLES.map((r) => (
        <Link key={r.id} href={`${path}?ruolo=${r.id}`} aria-current={r.id === ctx.role.id} scroll={false} prefetch={false}>
          {r.name}
        </Link>
      ))}
    </div>
  );
}

export function AdminSide() {
  const ctx = useCtx();
  const active = useActive();
  const items = visibleFor(ctx.role, ctx.team);
  return (
    <aside className="lg-side" aria-label="Navigazione">
      <Link href={hrefOf("/nuovo/admin", ctx)} className="lg-brand">
        <span className="lg-brand-mark">
          <Image src={crest} alt="" width={24} height={24} className="h-6 w-6 object-contain" />
        </span>
        Area tecnici
      </Link>
      <Link href={hrefOf("/nuovo/admin", ctx)} className="lg-navitem" aria-current={active("/nuovo/admin") ? "page" : undefined}>
        <House size={18} aria-hidden /> Oggi
      </Link>
      {GROUPS.map((g) => {
        const list = items.filter((i) => i.group === g);
        if (list.length === 0) return null;
        return (
          <div key={g}>
            <h4>{g}</h4>
            {list.map((i) => (
              <Link key={i.href} href={hrefOf(i.href, ctx)} className="lg-navitem" aria-current={active(i.href) ? "page" : undefined}>
                <i.icon size={18} aria-hidden /> {i.label}
              </Link>
            ))}
          </div>
        );
      })}
      <Link href="/login" className="lg-navitem" style={{ marginTop: 18 }}>
        <LogOut size={18} aria-hidden /> Esci
      </Link>
    </aside>
  );
}

export function AdminTabBar() {
  const ctx = useCtx();
  const active = useActive();
  const { items, more } = barFor(ctx.role, ctx.team);
  return (
    <nav className="lg-tabbar" aria-label="Sezioni" data-count={items.length + 1 + (more ? 1 : 0)}>
      <Link href={hrefOf("/nuovo/admin", ctx)} aria-current={active("/nuovo/admin") ? "page" : undefined}>
        <span className="lg-tab-ico"><House size={22} aria-hidden /></span>
        <span className="lg-tab-label">Oggi</span>
      </Link>
      {items.map((t) => (
        <Link key={t.href} href={hrefOf(t.href, ctx)} aria-current={active(t.href) ? "page" : undefined}>
          <span className="lg-tab-ico"><t.icon size={22} aria-hidden /></span>
          <span className="lg-tab-label">{t.short}</span>
        </Link>
      ))}
      {more && (
        <Link href={hrefOf("/nuovo/admin/altro", ctx)} aria-current={active("/nuovo/admin/altro") ? "page" : undefined}>
          <span className="lg-tab-ico"><Ellipsis size={22} aria-hidden /></span>
          <span className="lg-tab-label">Altro</span>
        </Link>
      )}
    </nav>
  );
}

export { ADMIN_ITEMS };

/** Il Minivolley ha la sua identità (corallo e turchese) anche nell'area riservata. */
export function TeamScope({ children }: { children: ReactNode }) {
  const ctx = useCtx();
  return <div className={ctx.team === "minivolley" ? "lg-mini" : undefined}>{children}</div>;
}
