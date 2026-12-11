"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { isTabBarPage } from "@/components/layout/AdminHeader";

/**
 * Il contenuto di ogni pagina dell'area tecnici. Nelle pagine con la barra in basso (da telefono e iPad in verticale) lascia lo
 * spazio sotto, perché la barra non copra il fondo, e a ogni cambio di pagina il contenuto entra dal basso. Lo Scout con una
 * partita aperta e il Live score non hanno né l'uno né l'altro: lì conta ogni millimetro e ogni misura.
 */
export function AdminMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const bar = isTabBarPage(pathname);
  return (
    <main
      key={bar ? pathname : "senza-barra"}
      className={cn(
        "mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-9 xl:max-w-7xl 2xl:max-w-[88rem]",
        bar ? "tab-panel pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] lg:pb-16" : "pb-16",
      )}
    >
      {children}
    </main>
  );
}
