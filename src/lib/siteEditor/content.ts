import { z } from "zod";

/**
 * Editor del sito (solo Developer): testi, avviso e aspetto del sito pubblico U14/U15, salvati in `app_settings` sotto una sola
 * chiave (JSON). Un campo vuoto vuol dire «come prima»: il sito usa il testo di serie, quindi l'editor non può mai lasciare una
 * pagina senza titolo. Modulo puro (niente server): lo usano il sito pubblico, l'editor e le prove.
 */
export const SITE_CONTENT_KEY = "site_editor_content";

export const BANNER_TONES = ["info", "success", "warning", "danger"] as const;
export type BannerTone = (typeof BANNER_TONES)[number];
export const BANNER_TONE_LABELS: Record<BannerTone, string> = {
  info: "Blu (informazione)",
  success: "Verde (buona notizia)",
  warning: "Giallo (attenzione)",
  danger: "Rosso (urgente)",
};

/**
 * I testi che si possono cambiare, con il testo di serie (quello che il sito mostrava prima dell'editor). `site` dice dove si
 * vedono: «nuovo» = il sito 2.0 (quello in produzione), «classico» = la versione di prima (ancora agli indirizzi di prova).
 */
export const TEXT_FIELDS = {
  upcomingTitle: { label: "Titolo «In programma»", default: "In programma", long: false, site: "nuovo" },
  teamsTitle: { label: "Titolo «Le squadre»", default: "Le squadre", long: false, site: "nuovo" },
  resultsTitle: { label: "Titolo «Risultati»", default: "Risultati", long: false, site: "nuovo" },
  noEventsTitle: { label: "Quando non c'è nessun impegno: titolo", default: "Nessun impegno in programma", long: false, site: "nuovo" },
  noEventsText: {
    label: "Quando non c'è nessun impegno: testo",
    default: "Quando lo staff inserisce un allenamento o una partita compare qui, con il conto alla rovescia.",
    long: true,
    site: "nuovo",
  },
  noResultsText: { label: "Quando non ci sono risultati", default: "Ancora nessun risultato.", long: false, site: "nuovo" },
  heroEyebrow: { label: "Sopratitolo della home", default: "Settore giovanile femminile", long: false, site: "classico" },
  heroTitle: { label: "Titolo grande della home", default: "Allenamenti & partite", long: false, site: "classico" },
  heroSubtitle: {
    label: "Sottotitolo della home",
    default: "Under 14 e Under 15 di Lignano Sabbiadoro: orari, luoghi, convocazioni e risultati, sempre aggiornati dallo staff.",
    long: true,
    site: "classico",
  },
  classificaSubtitle: { label: "Sottotitolo della Classifica", default: "Il girone di campionato, con i dati ufficiali della federazione.", long: true, site: "classico" },
  bilancioSubtitle: { label: "Sottotitolo del Bilancio", default: "Vinte e perse delle partite di campionato con il risultato registrato.", long: true, site: "classico" },
  classificaEmpty: {
    label: "Classifica non ancora disponibile",
    default: "La classifica non è ancora disponibile: compare appena la federazione pubblica il girone.",
    long: true,
    site: "classico",
  },
  bilancioEmpty: {
    label: "Bilancio non ancora disponibile",
    default: "Il bilancio compare dopo le prime partite di campionato con il risultato registrato.",
    long: true,
    site: "classico",
  },
  footerName: { label: "Nome in fondo alla pagina", default: "Settore giovanile femminile", long: false, site: "classico" },
  footerTagline: { label: "Riga in fondo alla pagina", default: "Under 14 & Under 15 · Lignano Sabbiadoro", long: false, site: "classico" },
} as const;
export type TextKey = keyof typeof TEXT_FIELDS;
export type TextSite = (typeof TEXT_FIELDS)[TextKey]["site"];
export const TEXT_KEYS = Object.keys(TEXT_FIELDS) as TextKey[];

/** Le parti del sito pubblico che si possono nascondere. */
export const HIDEABLE_PARTS = {
  classifica: "Classifica (scheda e collegamenti)",
  bilancio: "Bilancio della stagione",
  upcoming: "Prossimi impegni della home («In programma»)",
  teams: "Le squadre (riquadri della home)",
  recentResults: "Ultimi risultati",
  icsButton: "Pulsanti «Aggiungi» / «Calendario sul telefono»",
  pdfButton: "Pulsante «Partite in PDF»",
  diretta: "Collegamento «Diretta» (versione classica)",
  liveBanner: "Riquadro del punteggio in diretta",
  holidays: "Auguri e neve delle feste (sito, Minivolley e area tecnici, fino al 6 gennaio)",
} as const;
export type HideablePart = keyof typeof HIDEABLE_PARTS;
export const HIDEABLE_KEYS = Object.keys(HIDEABLE_PARTS) as HideablePart[];

const HEX = /^#[0-9a-f]{6}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const textSchema = z.string().max(400).transform((value) => value.trim());

export const siteContentSchema = z.object({
  banner: z
    .object({
      enabled: z.boolean().default(false),
      text: z.string().max(300).default(""),
      tone: z.enum(BANNER_TONES).default("info"),
      linkLabel: z.string().max(60).default(""),
      linkHref: z.string().max(500).default(""),
      /** Ultimo giorno in cui si vede (compreso), AAAA-MM-GG; vuoto = finché non si spegne. */
      until: z.string().default(""),
    })
    .default({ enabled: false, text: "", tone: "info", linkLabel: "", linkHref: "", until: "" }),
  texts: z.partialRecord(z.enum(TEXT_KEYS as [TextKey, ...TextKey[]]), textSchema).default({}),
  look: z
    .object({
      /** Colore principale (pulsanti, link, testata); vuoto = il blu del club. */
      primaryColor: z.string().default(""),
      hidden: z.array(z.enum(HIDEABLE_KEYS as [HideablePart, ...HideablePart[]])).default([]),
    })
    .default({ primaryColor: "", hidden: [] }),
});

export type SiteContent = z.output<typeof siteContentSchema>;

export const EMPTY_SITE_CONTENT: SiteContent = siteContentSchema.parse({});

/** Legge il valore salvato; qualunque cosa rotta o assente torna al sito di serie (mai un errore sul sito pubblico). */
export function parseSiteContent(raw: string | null | undefined): SiteContent {
  if (!raw) return EMPTY_SITE_CONTENT;
  try {
    const parsed = siteContentSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return EMPTY_SITE_CONTENT;
    return sanitize(parsed.data);
  } catch {
    return EMPTY_SITE_CONTENT;
  }
}

/** Toglie i valori che non si possono usare così come sono (colore o data scritti male, collegamenti pericolosi). */
export function sanitize(content: SiteContent): SiteContent {
  const href = content.banner.linkHref.trim();
  return {
    banner: {
      ...content.banner,
      text: content.banner.text.trim(),
      linkLabel: content.banner.linkLabel.trim(),
      linkHref: isSafeHref(href) ? href : "",
      until: DAY.test(content.banner.until) ? content.banner.until : "",
    },
    texts: Object.fromEntries(Object.entries(content.texts).filter(([, value]) => value && value.trim())) as SiteContent["texts"],
    look: {
      primaryColor: HEX.test(content.look.primaryColor) ? content.look.primaryColor.toLowerCase() : "",
      hidden: [...new Set(content.look.hidden)],
    },
  };
}

/** Solo indirizzi del sito («/…») o web («https://…»): niente «javascript:» e simili. */
export function isSafeHref(href: string): boolean {
  if (!href) return false;
  if (href.startsWith("/") && !href.startsWith("//")) return true;
  try {
    const url = new URL(href);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function serializeSiteContent(content: SiteContent): string {
  return JSON.stringify(sanitize(content));
}

/** Il testo da mostrare: quello scritto nell'editor o, se vuoto, quello di serie. */
export function siteText(content: SiteContent, key: TextKey): string {
  return content.texts[key]?.trim() || TEXT_FIELDS[key].default;
}

/** Il titolo grande della home è ancora quello di serie (con la «&» colorata)? */
export function hasDefaultHeroTitle(content: SiteContent): boolean {
  return !content.texts.heroTitle?.trim();
}

export function isHidden(content: SiteContent, part: HideablePart): boolean {
  return content.look.hidden.includes(part);
}

/** L'avviso si vede oggi? (acceso, con un testo, e non oltre l'ultimo giorno scelto, in orario italiano). */
export function isBannerVisible(content: SiteContent, now: Date = new Date()): boolean {
  const { enabled, text, until } = content.banner;
  if (!enabled || !text.trim()) return false;
  if (!until) return true;
  return romeDay(now) <= until;
}

export function romeDay(date: Date): string {
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/Rome" });
}

/**
 * Le regole CSS che ridipingono il sito pubblico con il colore scelto: tutta la scala «sea» (dal più chiaro al più scuro) nasce da
 * un solo colore mescolato con bianco e nero, e nel tema scuro il colore dei pulsanti si schiarisce un po' per restare leggibile.
 * Vuoto se il colore non è valido (il sito resta com'è).
 */
/** Come lookCss(), per il sito 2.0: la tinta delle pagine pubbliche U14/U15 (marcatore .lgc--tribuna). */
export function lookCss2(content: SiteContent): string {
  const color = content.look.primaryColor;
  if (!HEX.test(color)) return "";
  return (
    `html .lg:has(.lgc--tribuna){--lg-tint:${color};--lg-tint-soft:color-mix(in oklab,${color} 12%,transparent);--lg-grad:linear-gradient(135deg,${color},color-mix(in oklab,${color} 75%,black))}` +
    `html[data-color-scheme="dark"] .lg:has(.lgc--tribuna){--lg-tint:color-mix(in oklab,${color} 65%,white);--lg-tint-soft:color-mix(in oklab,${color} 22%,transparent)}`
  );
}

export function lookCss(content: SiteContent): string {
  const color = content.look.primaryColor;
  if (!HEX.test(color)) return "";
  const light: [number, number][] = [
    [50, 7],
    [100, 15],
    [200, 30],
    [300, 50],
    [400, 72],
    [500, 87],
  ];
  const dark: [number, number][] = [
    [700, 82],
    [800, 66],
    [900, 54],
    [950, 32],
  ];
  const vars = [
    ...light.map(([step, pct]) => `--color-sea-${step}:color-mix(in oklab,${color} ${pct}%,white)`),
    `--color-sea-600:${color}`,
    ...dark.map(([step, pct]) => `--color-sea-${step}:color-mix(in oklab,${color} ${pct}%,black)`),
  ];
  return (
    `:root{${vars.join(";")}}` +
    `:root[data-color-scheme="dark"]{--primary:color-mix(in oklab,${color} 70%,white);--primary-hover:color-mix(in oklab,${color} 55%,white)}`
  );
}
