/** Le novità del sito, in un solo posto: le leggono il Centro di controllo
 * («Novità») e la Guida (per tutto lo staff). Quando si aggiunge una funzione,
 * si scrive qui una riga: così il sito racconta da solo cosa è cambiato. */
export interface ChangelogEntry {
  id: string;
  /** Giorno di pubblicazione, AAAA-MM-GG. */
  date: string;
  title: string;
  body: string;
  /** Solo per il Developer (es. cose del Centro di controllo). */
  devOnly?: boolean;
}

/** Dalla più recente alla più vecchia. */
export const CHANGELOG: ChangelogEntry[] = [
  {
    id: "privacy-informativa",
    date: "2026-12-10",
    title: "Nuova pagina «Privacy e cookie»",
    body: "In fondo a ogni pagina pubblica c'è il link «Privacy»: spiega in parole semplici che dati usa il sito (assenze, certificato medico, notifiche, diretta di YouTube) e che non c'è nessuno strumento di tracciamento. I caratteri di scrittura sono già dentro il sito, quindi non serve nessun avviso sui cookie.",
  },
  {
    id: "scout-punteggio-sempre",
    date: "2026-12-07",
    title: "Scout: il punteggio resta sempre in vista",
    body: "Nello Scout il punteggio del set e i set vinti restano visibili in alto anche quando si apre una finestra, a cominciare dalla ricezione: non serve più chiuderla per vedere com'è la partita. Sono solo numeri di squadra.",
  },
  {
    id: "scorri-schede",
    date: "2026-12-07",
    title: "Scorri per cambiare scheda",
    body: "Sul telefono basta scorrere il dito a sinistra o a destra per passare alla scheda accanto (Oggi, Calendario, Classifica e le schede della barra in basso nell'area riservata). La pagina segue il dito ed entra dal lato giusto; passata l'ultima scheda lo scorrimento apre «Altro», da cui escono tutte le altre sezioni; nelle tabelle larghe, nei campi di testo e nelle finestre aperte lo scorrimento non cambia scheda.",
  },
  {
    id: "presenze-tessere",
    date: "2026-12-07",
    title: "Presenze a tessere",
    body: "Registra presenze, Minivolley e Storico hanno lo stesso stile nuovo: tessere grandi da toccare con il dito, un registro per riga nello storico. Il funzionamento è identico a prima.",
  },
  {
    id: "barra-adattiva",
    date: "2026-12-07",
    title: "Barra in basso che si adatta",
    body: "La barra, il tasto ＋ e «Altro» cambiano in base ai permessi dell'account (chi ha poche funzioni non vede il ＋) e mettono davanti le sezioni che usi di più; «Le tue più usate» compare in «Altro».",
  },
  {
    id: "navigazione-fluida",
    date: "2026-12-07",
    title: "Navigazione più fluida",
    body: "Passando da una scheda all'altra la pagina entra con una dissolvenza leggera, dal lato giusto, e il tocco dà subito un segnale di caricamento. Chi ha il movimento ridotto sul telefono non vede animazioni.",
  },
  {
    id: "squadra-schede",
    date: "2026-12-07",
    title: "Schede atlete per tutto lo staff",
    body: "Nella scheda Squadra ogni atleta ha la sua scheda, visibile a tutto lo staff. Nella diretta e nelle pagine pubbliche restano solo le statistiche di squadra.",
  },
  {
    id: "nuovo-aspetto",
    date: "2026-12-07",
    title: "Nuovo aspetto dell'area riservata",
    body: "Intestazione blu, contorni ben definiti, carta «prossima partita» blu e arancio, impegni sopra la classifica, tema chiaro e scuro, Minivolley compreso.",
  },
];

export function changelogFor(isDev: boolean): ChangelogEntry[] {
  return CHANGELOG.filter((e) => isDev || !e.devOnly);
}
