import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "quiet"
  | "soft"
  | "danger"
  | "danger-ghost"
  | "onDark"
  | "onDarkSolid";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon" | "icon-sm";

const base =
  "hit-area relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold tracking-[-0.006em] select-none transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out active:translate-y-px active:scale-[0.985] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background [&_svg]:shrink-0";

/* Vetro liquido (stile iOS, vedi globals.css): i pulsanti sono capsule di vetro, quello principale è vetro colorato. */
const variants: Record<ButtonVariant, string> = {
  primary: "glass-tint text-primary-foreground hover:brightness-110",
  secondary: "glass-tint [--tint:var(--color-sand-400)] text-sea-950 hover:brightness-105",
  outline: "glass text-foreground hover:brightness-[1.03]",
  ghost: "text-primary hover:bg-primary-soft",
  quiet: "text-muted-foreground hover:bg-muted hover:text-foreground",
  soft: "glass text-primary hover:brightness-[1.03]",
  danger: "glass-tint [--tint:var(--destructive)] text-destructive-foreground hover:brightness-110",
  "danger-ghost": "text-destructive hover:bg-destructive/8",
  onDark: "glass-on-dark hover:brightness-110",
  onDarkSolid: "glass-on-dark-solid hover:brightness-[0.97]",
};

const sizes: Record<ButtonSize, string> = {
  xs: "h-8 px-3 text-xs",
  sm: "h-9 px-3.5 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
  icon: "h-10 w-10 p-0",
  "icon-sm": "h-8 w-8 p-0",
};

export function buttonVariants({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(base, variants[variant], sizes[size], className);
}
