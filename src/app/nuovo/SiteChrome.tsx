import { SiteBannerView } from "@/components/layout/SiteBanner";
import { getSiteContent } from "@/lib/siteEditor/content.server";
import { isBannerVisible, lookCss2, type SiteContent } from "@/lib/siteEditor/content";
import { PublicChrome } from "./Chrome";

/**
 * PublicChrome con le scelte dell'Editor del sito (solo per le pagine lette a ogni visita): l'avviso in cima, il colore principale
 * e le schede nascoste. Il Minivolley resta com'è (l'editor riguarda il sito U14/U15). Le pagine statiche usano PublicChrome da solo.
 */
export async function SiteChrome({ mini = false, content }: { mini?: boolean; content?: SiteContent }) {
  if (mini) return <PublicChrome mini />;
  const site = content ?? (await getSiteContent());
  // Solo un colore valido (#rrggbb) arriva qui: vedi lookCss2().
  const css = lookCss2(site);
  return (
    <>
      {css && <style>{css}</style>}
      {isBannerVisible(site) && <SiteBannerView banner={site.banner} />}
      <PublicChrome hidden={site.look.hidden} />
    </>
  );
}
