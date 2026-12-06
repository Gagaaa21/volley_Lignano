"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, House } from "lucide-react";
import crest from "@/assets/lignano-crest.png";

import { BAR_FIT, visibleItems } from "./adminItems";

function useActive() {
  const path = usePathname();
  return (href: string) => (href === "/nuovo/admin" ? path === href : path === href || path.startsWith(href + "/"));
}

export function AdminSide() {
  const active = useActive();
  const items = visibleItems();
  return (
    <aside className="lg-side" aria-label="Navigazione">
      <Link href="/nuovo/admin" className="lg-brand">
        <span className="lg-brand-mark">
          <Image src={crest} alt="" width={24} height={24} className="h-6 w-6 object-contain" />
        </span>
        Area tecnici
      </Link>
      <Link href="/nuovo/admin" className="lg-navitem" aria-current={active("/nuovo/admin") ? "page" : undefined}>
        <House size={18} aria-hidden /> Oggi
      </Link>
      {(["Squadra", "Gare", "Sistema"] as const).map((g) => {
        const list = items.filter((i) => i.group === g);
        if (list.length === 0) return null;
        return (
          <div key={g}>
            <h4>{g}</h4>
            {list.map((i) => (
              <Link key={i.href} href={i.href} className="lg-navitem" aria-current={active(i.href) ? "page" : undefined}>
                <i.icon size={18} aria-hidden /> {i.label}
              </Link>
            ))}
          </div>
        );
      })}
    </aside>
  );
}

export function AdminTabBar() {
  const active = useActive();
  const items = visibleItems();
  const all = [{ href: "/nuovo/admin", label: "Oggi", icon: House }, ...items];
  const fits = all.length <= BAR_FIT;
  const shown = fits ? all : all.slice(0, BAR_FIT - 1);
  return (
    <nav className="lg-tabbar" aria-label="Sezioni">
      {shown.map((t) => (
        <Link key={t.href} href={t.href} aria-current={active(t.href) ? "page" : undefined}>
          <t.icon size={22} aria-hidden />
          {t.label}
        </Link>
      ))}
      {!fits && (
        <Link href="/nuovo/admin/altro" aria-current={active("/nuovo/admin/altro") ? "page" : undefined}>
          <Ellipsis size={22} aria-hidden />
          Altro
        </Link>
      )}
    </nav>
  );
}


