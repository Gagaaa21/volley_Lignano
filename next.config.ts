import type { NextConfig } from "next";

// Volley Lignano 2.0: nelle ANTEPRIME di Vercel (VERCEL_ENV=preview) il nuovo design si mostra agli indirizzi veri del sito pubblico
// (/, /calendario, /classifica, /diretta, /minivolley…). In produzione e in locale (prove comprese) non cambia nulla: il sito di oggi
// resta agli stessi indirizzi e il nuovo design vive solo su /nuovo (che in produzione risponde 404). Vedi src/app/nuovo/base.ts.
// Il progetto Vercel dedicato al sito 2.0 imposta anche VL_NEW_DESIGN=1: vale pure se un giorno quel ramo diventa la sua «produzione».
// (Quel progetto ha le stesse variabili per «Production» e «Preview»: i rami diversi dalla produzione sono anteprime.)
const NEW_DESIGN_AT_REAL_URLS = process.env.VERCEL_ENV === "preview" || process.env.VL_NEW_DESIGN === "1";

const nextConfig: NextConfig = {
  // Base dei collegamenti del nuovo design: «» agli indirizzi veri, «/nuovo» altrove.
  env: { NEXT_PUBLIC_LG_BASE: NEW_DESIGN_AT_REAL_URLS ? "" : "/nuovo" },
  // Non serve dire a tutti con che cosa è fatto il sito (l'intestazione «X-Powered-By: Next.js»).
  poweredByHeader: false,
  // La foto del certificato medico arriva con un'azione del modulo: il telefono la rimpicciolisce prima (di solito qualche
  // centinaio di KB, al massimo 2,5 MB: vedi src/lib/medical/photo.ts), ma il limite di serie di 1 MB non basterebbe.
  experimental: {
    serverActions: {
      bodySizeLimit: "3mb",
    },
  },
  // Il manuale dello Scout legge dal disco le sue schermate, i font e lo stemma:
  // si dice a Next di portarli nella funzione che genera il PDF.
  outputFileTracingIncludes: {
    "/api/scout/manuale": ["src/assets/pdf/**/*", "src/assets/fonts/**/*"],
  },
  // Spazio su Vercel: ogni pubblicazione conserva le sue funzioni, e il piano gratuito ha 10 GB in tutto («Functions
  // Storage»). Da solo Next metterebbe in quasi ogni funzione sharp (circa 48 MB, in tre versioni) per ottimizzare le
  // immagini, ma su Vercel le ottimizza il suo servizio e il sito non lo usa altrove; e il motore delle immagini di
  // anteprima (@vercel/og, circa 3 MB), che serve solo a /opengraph-image. Le chiavi sono confrontate «contenute» nel
  // percorso: per questo la home non è nell'elenco («/» le prenderebbe tutte, /opengraph-image compresa) e se lo tiene.
  outputFileTracingExcludes: {
    "/**": ["node_modules/sharp/**/*", "node_modules/@img/**/*"],
    "next-server": ["node_modules/sharp/**/*", "node_modules/@img/**/*"],
    ...Object.fromEntries(
      ["/_not-found", "/admin/**", "/diretta/**", "/disponibilita/**", "/login/**", "/minivolley/**", "/notifiche/**", "/nuovo/privacy", "/nuovo/notifiche"].map((route) => [
        route,
        ["node_modules/next/dist/compiled/@vercel/og/**/*"],
      ]),
    ),
  },
  async rewrites() {
    if (!NEW_DESIGN_AT_REAL_URLS) return [];
    return {
      beforeFiles: [
        { source: "/", destination: "/nuovo" },
        { source: "/calendario", destination: "/nuovo/calendario" },
        { source: "/classifica", destination: "/nuovo/classifica" },
        { source: "/diretta", destination: "/nuovo/diretta" },
        { source: "/locandina", destination: "/nuovo/locandina" },
        { source: "/squadra/:cat", destination: "/nuovo/squadra/:cat" },
        { source: "/privacy", destination: "/nuovo/privacy" },
        { source: "/notifiche", destination: "/nuovo/notifiche" },
        { source: "/minivolley", destination: "/nuovo/minivolley" },
        { source: "/minivolley/calendario", destination: "/nuovo/minivolley/calendario" },
        { source: "/minivolley/presenze", destination: "/nuovo/minivolley/presenze" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  // La gestione delle assenze ora è una sezione a sé: i vecchi indirizzi (anche quelli salvati nei preferiti) portano lì.
  async redirects() {
    // Nuovo design: i vecchi indirizzi con parametri (/?vista=bilancio, /?month=… delle notifiche già mandate) portano alla pagina
    // giusta, con il suo indirizzo: così anche la barra in basso accende la scheda giusta. I parametri restano.
    const oldPublic = NEW_DESIGN_AT_REAL_URLS
      ? [
          { source: "/", has: [{ type: "query" as const, key: "vista", value: "(?:classifica|bilancio)" }], destination: "/classifica", permanent: false },
          { source: "/", has: [{ type: "query" as const, key: "month" }], destination: "/calendario", permanent: false },
        ]
      : [];
    return [
      ...oldPublic,
      { source: "/admin/partite/assenze", destination: "/admin/assenze", permanent: false },
      { source: "/admin/presenze/atlete/link-genitori", destination: "/admin/assenze/link", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        // Per tutto il sito: le pagine non si possono inserire dentro altri siti (protezione contro chi le «incornicia» per far
        // toccare pulsanti all'insaputa), il browser non indovina il tipo dei file, e agli altri siti si manda solo il dominio di
        // provenienza. La grafica della diretta in Streamlabs/OBS è una pagina a sé, non incorniciata: non cambia niente.
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // In più, senza toccare script e stili: nessun «base» che sposti gli indirizzi relativi, nessun plugin/oggetto incorporato.
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // I suoni della pulsantiera della diretta (vedi src/lib/diretta/cues.ts): si chiamano sempre con la versione (?v=), quindi
        // la rete e la grafica di Streamlabs / OBS li tengono per un anno senza richiederli.
        source: "/diretta/suoni/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // La pagina del genitore ha il codice segreto nell'indirizzo: non deve finire nei motori di ricerca né nell'«indirizzo di
        // provenienza» che il browser manda ad altri siti (vedi anche i metadati della pagina).
        source: "/disponibilita/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};

export default nextConfig;
