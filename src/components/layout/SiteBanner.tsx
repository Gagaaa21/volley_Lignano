import { Info, TriangleAlert, CircleCheck, Siren, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { isSafeHref, type BannerTone, type SiteContent } from "@/lib/siteEditor/content";

const TONES: Record<BannerTone, { className: string; icon: LucideIcon }> = {
  info: { className: "bg-sea-600 text-white", icon: Info },
  success: { className: "bg-[#15803d] text-white", icon: CircleCheck },
  warning: { className: "bg-[#fbbf24] text-[#3b2604]", icon: TriangleAlert },
  danger: { className: "bg-[#b91c1c] text-white", icon: Siren },
};

/**
 * L'avviso scritto dal Developer nell'Editor del sito: una striscia colorata in cima alla home pubblica. Solo testo (niente HTML)
 * e un collegamento facoltativo verso il sito stesso o un indirizzo web.
 */
export function SiteBannerView({ banner }: { banner: SiteContent["banner"] }) {
  const tone = TONES[banner.tone] ?? TONES.info;
  const Icon = tone.icon;
  const href = banner.linkHref.trim();
  const external = /^https?:/i.test(href);
  return (
    <div role="status" data-site-banner className={cn("w-full", tone.className)}>
      <div className="mx-auto flex max-w-6xl items-start gap-2.5 px-4 py-2.5 text-sm font-semibold sm:items-center sm:px-6 lg:px-8">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden />
        <p className="min-w-0 flex-1 whitespace-pre-line">
          <span data-site-text="banner">{banner.text}</span>
          {banner.linkLabel.trim() && isSafeHref(href) && (
            <>
              {" "}
              <a
                href={href}
                className="underline underline-offset-2 hover:no-underline"
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {banner.linkLabel}
              </a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
