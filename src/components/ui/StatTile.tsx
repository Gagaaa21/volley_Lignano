import Link from "next/link";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** Il colore vuol dire una cosa sola: «qui c'è da fare». Tutti gli altri riquadri sono uguali tra loro. */
const toneClass = {
  neutral: "bg-primary-soft text-primary",
  warning: "bg-warning-soft text-warning",
  danger: "bg-destructive/10 text-destructive",
} as const;

const barClass = { neutral: null, warning: "bg-warning", danger: "bg-destructive" } as const;

/** Riquadro numero + etichetta: il numero è il protagonista (grottesco
 * largo, cifre tabellari), l'icona è un accento piccolo in alto a destra. */
export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
  href,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: keyof typeof toneClass;
  href?: string;
  className?: string;
}) {
  // Numero e etichetta sono paragrafi fratelli (numero prima): alcuni test
  // e2e leggono il valore come "il <p> che precede l'etichetta".
  const content = (
    <>
      {/* Il filo colorato in cima: solo quando il riquadro chiede attenzione. */}
      {barClass[tone] && <span className={cn("absolute inset-x-0 top-0 h-[3px]", barClass[tone])} aria-hidden />}
      {Icon && (
        <span className={cn("absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-xl sm:right-5 sm:top-5", toneClass[tone])}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
      )}
      <p className="display-wide tabular text-[2.4rem] leading-none text-foreground">{value}</p>
      <p className="mt-2 pr-8 text-[13px] font-semibold leading-snug text-muted-foreground">{label}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </>
  );
  const base = cn("stat-card block p-4 pt-5 sm:p-5 sm:pt-6", className);
  if (href) {
    return (
      <Link prefetch={false} href={href} className={cn(base, "hover:-translate-y-0.5 hover:border-border-strong hover:shadow-raised")}>
        {content}
      </Link>
    );
  }
  return <div className={base}>{content}</div>;
}
