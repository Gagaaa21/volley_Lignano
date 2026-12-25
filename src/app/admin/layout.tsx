import type { ReactNode } from "react";
import { Saira_Condensed } from "next/font/google";
import { FlaskConical, LogOut } from "lucide-react";
import { requireStaff, activeTeam, getOwnStaff, getVisiblePages } from "@/lib/auth/guard";
import { AdminHeader } from "@/components/layout/AdminHeader";
import { AdminMain } from "@/components/layout/AdminMain";
import { Tour } from "@/components/tour/Tour";
import { isDemoMode } from "@/lib/db";
import { exitTestModeAction } from "@/app/admin/test-mode/actions";
import { TEAMS } from "@/lib/types";
import "./admin-2.css";
import "@/app/nuovo/palazzetto.css";
import "@/app/nuovo/feste.css";
import "./admin-palazzetto.css";

const saira = Saira_Condensed({ variable: "--font-saira", subsets: ["latin"], weight: ["600", "700", "800"] });

// Nel progetto del sito 2.0 (anteprime Vercel o VL_NEW_DESIGN=1) l'area riservata prende il nuovo stile; in produzione resta com'è.
const NEW_DESIGN = process.env.VERCEL_ENV === "preview" || process.env.VL_NEW_DESIGN === "1";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await requireStaff();
  const demo = isDemoMode();

  const allowedPages = await getVisiblePages(session);
  let allowedTeams = TEAMS;
  if (session.role !== "dev") {
    const staff = await getOwnStaff(session.sub);
    allowedTeams = staff?.allowedTeams ?? TEAMS;
  }

  // Se la squadra scelta nello switcher non è (più) tra quelle permesse
  // (es. il Developer ha appena tolto l'accesso al Minivolley, ma il
  // cookie di sessione la ricorda ancora), ricade sulla prima permessa.
  const requestedTeam = activeTeam(session);
  const team = allowedTeams.includes(requestedTeam) ? requestedTeam : (allowedTeams[0] ?? "u14u15");

  return (
    <div data-team={team} className={NEW_DESIGN ? `vl2-admin vl2-pal ${saira.variable} app-surface flex min-h-screen flex-col` : "app-surface ambient flex min-h-screen flex-col"}>
      <AdminHeader session={session} allowedPages={allowedPages} allowedTeams={allowedTeams} activeTeam={team} design2={NEW_DESIGN} />
      <Tour session={session} allowedPages={allowedPages} allowedTeams={allowedTeams} activeTeam={team} />
      {session.testMode && (
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 bg-[var(--color-u15)] px-4 py-2 text-center text-xs font-semibold text-white sm:text-[13px]">
          <span className="flex items-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5 shrink-0" />
            Modalità prova: stai lavorando su una copia dei dati. Niente notifiche, nessuna modifica
            verrà salvata.
          </span>
          <form action={exitTestModeAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-full bg-white/18 px-2.5 py-1 text-xs font-bold transition-colors hover:bg-white/28"
            >
              <LogOut className="h-3 w-3" />
              Esci dalla modalità prova
            </button>
          </form>
        </div>
      )}
      {demo && (
        <div className="border-b border-accent-foreground/20 bg-accent px-4 py-1.5 text-center text-xs font-medium text-accent-foreground">
          Modalità demo: dati salvati solo in memoria. Configura Supabase per l&apos;uso reale.
        </div>
      )}
      <AdminMain>{children}</AdminMain>
    </div>
  );
}
