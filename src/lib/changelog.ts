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
    id: "auguri-feste-2026",
    date: "2026-12-25",
    title: "Gli auguri di Natale sul sito",
    body: "In cima a «Oggi», sul sito pubblico, nel Minivolley e nell'area tecnici, ci sono la ghirlanda con le luci e i palloni, la neve e gli auguri: «Buon Natale», poi «Buone feste» e «Buon 2027». Spariscono da soli dopo il 6 gennaio. Per toglierli prima: Editor del sito, parti nascoste, «Auguri e neve delle feste».",
  },
  {
    id: "punteggio-diretta-sito-nuovo",
    date: "2026-12-24",
    title: "Il punteggio in diretta torna sul sito",
    body: "Quando accendi la diretta dallo Scout o dal Live score, il punteggio si vede di nuovo sul sito pubblico: in cima a «Oggi», nel Calendario e nella pagina Diretta. Con il nuovo design era rimasto fuori. Tornano anche il pulsante «Calendario» nei dettagli di un impegno, per aggiungere al telefono solo quello e, in Classifica, la data dell'ultimo aggiornamento, le penalizzazioni e la data d'inizio quando il campionato non è ancora partito.",
  },
  {
    id: "colori-puliti",
    date: "2026-12-24",
    title: "Colori più semplici",
    body: "Un solo colore di marca, il blu del club, per testate, pulsanti e scheda attiva: via l'arancione e il viola che si mescolavano. Verde acqua e viola restano solo per riconoscere Under 14 e Under 15 (un filo o un'etichetta, non più riquadri interi). Giallo e rosso compaiono solo quando c'è qualcosa da sistemare, così gli avvisi si notano. Vale per il sito pubblico e per l'area tecnici, con tema chiaro e scuro.",
  },
  {
    id: "menu-pagine",
    date: "2026-12-24",
    title: "Più facile trovare le pagine",
    body: "Il menu dell'area tecnici ora ha tutte le pagine in un posto solo, divise per argomento (Allenamenti, Partite, Atlete, Sito e account), ognuna con una riga che dice che cosa c'è dentro. Sul telefono si apre da «Menu», in basso a destra; da computer è la colonna a sinistra. C'è anche la ricerca: scrivi «maglia», «telefono» o «visita» e trovi la pagina giusta (da computer basta Ctrl+K). Pagine prima nascoste, come «Link per i genitori», «Rubrica genitori» e «Storico presenze», ora sono nell'elenco. Ogni pagina ha lo stesso nome dappertutto e «Oggi» mostra solo quello che puoi aprire. Sul sito pubblico «Area tecnici» è scritto per esteso anche sul telefono, e in fondo alla home ci sono Diretta video, Vittorie e sconfitte e Notifiche.",
  },
  {
    id: "categoria-u12-13",
    date: "2026-12-11",
    title: "Under 12/13 dall'elenco del Minivolley",
    body: "Le atlete dell'Under 12/13 restano nel Minivolley: nella loro scheda (Atlete, Minivolley) c'è l'interruttore «Under 12/13». Compaiono solo nelle convocate dell'allenamento U12/13 e nelle sue presenze, mai nelle convocazioni delle partite né altrove. Le liste U14/U15 sono tornate com'erano.",
  },
  {
    id: "diretta-video-su-tocco",
    date: "2026-12-10",
    title: "Diretta: il video parte con un tocco",
    body: "Nella pagina della diretta il video di YouTube ora si carica solo quando premi «Guarda il video»: finché non lo fai, nessun dato del tuo telefono va a Google. Il punteggio resta sempre visibile, anche prima del tocco. Vale per la diretta del sito e per quella del nuovo design.",
  },
  {
    id: "allenamento-convocate",
    date: "2026-12-10",
    title: "Allenamenti con poche convocate",
    body: "Nel modulo dell'allenamento c'è la nuova sezione «Chi è convocato»: scegli le atlete e nelle Presenze di quell'allenamento compaiono solo loro (senza nessuna spunta sono convocate tutte, come prima). Serve per gruppi piccoli come l'U12/13 (atlete del Minivolley con l'interruttore «Under 12/13»), che stanno nel calendario U14/U15: le percentuali di presenza delle altre atlete non cambiano. Le atlete sono raggruppate per categoria e con «Tutta la categoria» le scegli in blocco con un tocco. Le convocate si possono cambiare anche per un solo allenamento della serie (scheda del giorno, «Chi è convocato solo questo giorno»), senza toccare le altre date. L'elenco delle convocate non si vede mai sul sito pubblico.",
  },
  {
    id: "privacy-informativa",
    date: "2026-12-10",
    title: "Nuova pagina «Privacy e cookie»",
    body: "In fondo a ogni pagina pubblica c'è il link «Privacy»: spiega in parole semplici che dati usa il sito (assenze, certificato medico, notifiche, diretta di YouTube) e che non c'è nessuno strumento di tracciamento. I caratteri di scrittura sono già dentro il sito, quindi non serve nessun avviso sui cookie.",
  },
  {
    id: "editor-sul-sito-regole",
    date: "2026-12-10",
    title: "Editor del sito: modifica sul sito e regole",
    body: "Nell'Editor del sito ci sono due schede nuove. «Sul sito»: il sito vero in una finestra; tocchi un testo sottolineato e lo cambi, tocchi una parte arancione e la nascondi, e da lì metti anche l'avviso in cima. «Regole»: durata del certificato medico e da quando diventa rosso, minuti per i pronostici dopo l'inizio, attesa tra due richieste di notifiche, classifica «vecchia», rilettura dalla federazione, archivio dello Scout. Ogni modifica va nello Storico. Avviso, colore, testi e parti nascoste ora valgono anche sul sito 2.0, quello pubblicato.",
    devOnly: true,
  },
  {
    id: "editor-del-sito",
    date: "2026-12-09",
    title: "Editor del sito",
    body: "Nel Centro di controllo c'è l'Editor del sito, solo per il Developer. «Testi e avvisi»: una striscia colorata in cima alla home (con data di fine e collegamento) e i testi principali del sito pubblico. «Aspetto»: il colore principale e le parti da nascondere (Classifica, Bilancio, Diretta, pulsanti…). «Dati»: tutte le tabelle del database come un foglio, da cercare, modificare, riempire o svuotare riga per riga. «Storico»: ogni modifica fatta dall'editor, com'era prima e com'è dopo, con il tasto per annullarla. Le password non si vedono e non si toccano da qui.",
    devOnly: true,
  },
  {
    id: "sito-pubblico-palazzetto",
    date: "2026-12-09",
    title: "Sito 2.0 rifatto: il palazzetto",
    body: "Ogni pagina si apre su un palco scuro con il campo da pallavolo disegnato e il foglio dei contenuti che sale sopra. «Oggi»: la prossima partita con le due squadre faccia a faccia e il conto alla rovescia a cifre (giorni, ore, minuti, secondi), poi gli impegni in arrivo da scorrere di lato, le squadre, i risultati e le scorciatoie. Nuova scheda «Squadre»: la pagina di Under 14 e Under 15 nel loro colore, con piazzamento, punti, ultime partite, prossima partita, classifica del girone e allenamenti. Classifica: il podio delle prime tre con gli stemmi e una tabella più compatta. Calendario: il mese sul palco con i giorni delle partite nel colore della squadra e l'agenda come un palinsesto, con le partite a biglietto.",
  },
  {
    id: "sito-pubblico-telefono",
    date: "2026-12-08",
    title: "Sito 2.0 sul telefono: locandine da condividere e gesti da app",
    body: "Per ogni partita c'è l'immagine da mandare nei gruppi: prima la locandina (squadre, giorno, ora, luogo), dopo il risultato con i parziali e i punti; si condivide o si salva dalla partita e dal biglietto di «Oggi». Sul telefono: il foglio di un appuntamento si chiude trascinandolo giù, il mese del calendario si cambia scorrendo di lato e un tasto «Oggi» riporta al mese corrente, la barra in basso si fa da parte mentre si legge e la sua pillola scivola da una scheda all'altra, in classifica la riga di Lignano resta sempre in vista, i risultati di «Oggi» si aprono con un tocco e nell'app sulla schermata Home si aggiorna tirando giù.",
  },
  {
    id: "sito-pubblico-tribuna",
    date: "2026-12-08",
    title: "Sito 2.0: nuove forme e funzioni in più",
    body: "Nel sito pubblico 2.0 la prossima partita è un «biglietto» con le due squadre in grande, la spirale dello stemma che conta i giorni e sotto giorno, ora e categoria; i risultati come sul tabellone, con i punti guadagnati; le squadre con la forma delle ultime partite e la prossima avversaria; in classifica la barra dei punti rispetto alla prima. In più: Indicazioni (mappe) e Condividi per ogni appuntamento, «Torna su», giorni del calendario che restano in vista mentre si scorre, tasti ← → e T sul computer, Esc per chiudere. Colori blu e viola come prima.",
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
