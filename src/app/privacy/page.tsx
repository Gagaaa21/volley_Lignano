import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { PrivacyText } from "./PrivacyText";

export const metadata: Metadata = {
  title: "Privacy e cookie",
  description: "Quali dati usa il sito di Volley Lignano, a cosa servono e per quanto tempo.",
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pt-10" data-privacy-page>
        <h1 className="font-display text-2xl font-extrabold text-foreground">Privacy e cookie</h1>
        <PrivacyText />
      </main>
      <PublicFooter />
    </div>
  );
}
