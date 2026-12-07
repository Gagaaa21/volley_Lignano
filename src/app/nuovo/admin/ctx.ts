import { roleOf, type Role } from "./roles";

export type Team = "u14u15" | "minivolley";
export interface Ctx { role: Role; team: Team }

/** Ruolo e squadra scelti nell'anteprima (parametri `ruolo` e `sq` dell'indirizzo). Solo per mostrare i disegni. */
export function adminCtx(params: Record<string, string | string[] | undefined>): Ctx {
  const role = roleOf(params.ruolo);
  const sq = Array.isArray(params.sq) ? params.sq[0] : params.sq;
  const team: Team = sq === "mini" && role.teams.includes("minivolley") ? "minivolley" : role.teams[0];
  return { role, team };
}
export function qs(ctx: Ctx, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams();
  q.set("ruolo", ctx.role.id);
  if (ctx.team === "minivolley") q.set("sq", "mini");
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  return `?${q.toString()}`;
}
export const href = (path: string, ctx: Ctx, extra: Record<string, string> = {}) => `${path}${qs(ctx, extra)}`;
