import type { Metadata } from "next";
import Link from "next/link";
import { NotificationSettings } from "@/components/pwa/NotificationSettings";
import { LargeTitle } from "../LargeTitle";
import { SiteChrome } from "../SiteChrome";

export const metadata: Metadata = {
  title: "Notifiche",
  description: "Le notifiche di Volley Lignano su questo dispositivo.",
  robots: { index: false, follow: false },
};

/** Le notifiche di questo dispositivo, con le schede e i colori del resto del sito. */
export default function Notifiche() {
  return (
    <>
      <SiteChrome />
      <main className="lg-col lg-page lgx-text">
        <LargeTitle title="Notifiche" />
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          Un avviso su questo telefono o computer quando un allenamento o una partita cambia. Under 14/15 e Minivolley si attivano
          separatamente, su ogni dispositivo. Su iPhone e iPad apri questa pagina dall&apos;app sulla schermata Home.
        </p>
        <div className="mt-6">
          <NotificationSettings team="u14u15" />
        </div>
        <p className="mt-8 text-center text-[13px] text-muted-foreground">
          <Link href="/privacy" prefetch={false} className="hover:underline" data-footer-privacy>
            Privacy e cookie
          </Link>
        </p>
      </main>
    </>
  );
}
