/**
 * Base dei collegamenti del nuovo design (Volley Lignano 2.0).
 * - In produzione e in locale: «/nuovo» (le pagine nuove vivono lì, la produzione risponde 404).
 * - Nelle ANTEPRIME di Vercel (VERCEL_ENV=preview): «» — next.config.ts mostra le pagine nuove agli indirizzi veri del sito
 *   (/, /calendario, /classifica, /diretta, /minivolley…), così si prova il sito come lo vedranno le famiglie.
 * Il valore entra nel codice al momento della costruzione (NEXT_PUBLIC_LG_BASE, vedi next.config.ts).
 */
export const LG_BASE: string = process.env.NEXT_PUBLIC_LG_BASE ?? "/nuovo";

/** `lg("/calendario?month=2026-12")` → «/nuovo/calendario?…» oppure «/calendario?…»; `lg()` → la home del nuovo design. */
export function lg(path = ""): string {
  return `${LG_BASE}${path}` || "/";
}
