import type { Metadata } from "next";
import { PrivacyText } from "@/app/privacy/PrivacyText";
import { LargeTitle } from "../LargeTitle";
import { SiteChrome } from "../SiteChrome";

export const metadata: Metadata = {
  title: "Privacy e cookie",
  description: "Quali dati usa il sito di Volley Lignano, a cosa servono e per quanto tempo.",
  robots: { index: false, follow: false },
};

/** Privacy con le schede e i colori del resto del sito (il testo è uno solo: src/app/privacy/PrivacyText.tsx). */
export default function Privacy() {
  return (
    <>
      <SiteChrome />
      <main className="lg-col lg-page lgx-text" data-privacy-page>
        <LargeTitle title="Privacy e cookie" />
        <PrivacyText />
      </main>
    </>
  );
}
