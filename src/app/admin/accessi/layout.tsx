import { requireDev } from "@/lib/auth/guard";

/** Gestione accessi: solo il Developer (come Centro di controllo). Controllo ripetuto in ogni azione. */
export default async function AccessiLayout({ children }: { children: React.ReactNode }) {
  await requireDev();
  return children;
}
