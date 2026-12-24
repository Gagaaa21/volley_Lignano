import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export const metadata: Metadata = {
  title: "Privacy e cookie",
  description: "Quali dati usa il sito di Volley Lignano, a cosa servono e per quanto tempo.",
  robots: { index: false, follow: false },
};

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Chi gestisce il sito",
    body: [
      "Il sito è della società sportiva Volley Lignano (Lignano Sabbiadoro). Per qualsiasi domanda sui dati, o per chiedere di vederli, correggerli o cancellarli, scrivi o parla con l'allenatore o con un dirigente della società.",
    ],
  },
  {
    title: "Cosa NON facciamo",
    body: [
      "Il sito non usa strumenti di statistica sui visitatori (niente Google Analytics o simili), non ha pubblicità e non mostra alle famiglie contenuti di social network.",
      "I caratteri di scrittura (font) sono dentro il sito stesso: il tuo telefono non chiede nulla a Google per mostrarli.",
      "Il sito non ti chiede di accettare cookie, perché usa solo quelli strettamente necessari qui sotto, che la legge non sottopone a consenso.",
    ],
  },
  {
    title: "Pagine pubbliche (calendario, risultati, classifica)",
    body: [
      "Nel calendario e nei risultati ci sono solo informazioni di squadra: date, avversarie, palestre, punteggi. Delle nostre atlete si vede al massimo il numero di maglia e, se lo staff lo decide, il nome in formazione. Mai statistiche di una singola atleta.",
    ],
  },
  {
    title: "Atlete minorenni",
    body: [
      "La squadra è fatta di ragazze minorenni: per questo il sito pubblico mostra il meno possibile su di loro. Assenze e certificato medico li inseriscono la famiglia, dal proprio link personale, o lo staff, e li vedono solo loro. Presenze, test fisici e statistiche di gioco di ogni atleta li vede solo lo staff.",
    ],
  },
  {
    title: "La diretta video",
    body: [
      "Il video della diretta arriva da YouTube (in modalità a privacy rafforzata). Il video parte solo quando premi «Guarda il video»: da quel momento il tuo dispositivo si collega ai server di YouTube (Google), che riceve il tuo indirizzo IP e i dati tecnici del collegamento. Se non lo premi, nessun dato va a Google e il punteggio resta visibile comunque.",
    ],
  },
  {
    title: "Assenze e certificato medico (area famiglie)",
    body: [
      "Ogni famiglia ha un link personale dal quale può segnalare le partite a cui l'atleta non ci sarà e scrivere la data della visita del certificato medico sportivo, con la foto del certificato se vuole. La data e la foto sono dati sulla salute: li vedono solo l'allenatore e lo staff, servono solo a controllare che l'atleta sia in regola per giocare e non vengono mai mostrati nelle pagine pubbliche.",
      "La foto sta in un archivio privato, non raggiungibile da un indirizzo pubblico. I dati si conservano finché l'atleta fa parte della squadra e si cancellano su richiesta.",
      "Il link personale non va condiviso: chi lo possiede può vedere e modificare quelle informazioni. Se pensi che sia finito in mani sbagliate, chiedi allo staff di sostituirlo con uno nuovo.",
    ],
  },
  {
    title: "Notifiche sul telefono",
    body: [
      "Le notifiche sono facoltative: partono solo se le attivi tu, dal tuo dispositivo, e le puoi spegnere quando vuoi dalla pagina «Notifiche di questo dispositivo». Per farle funzionare il sito conserva l'indirizzo tecnico che il tuo telefono o il tuo browser mette a disposizione per ricevere gli avvisi e la squadra che hai scelto. Nessun nome o numero di telefono. Gli avvisi arrivano attraverso il servizio del tuo telefono o browser (Apple, Google, Mozilla o Microsoft).",
    ],
  },
  {
    title: "Area riservata allo staff",
    body: [
      "Allenatori e dirigenti accedono con nome utente e password. Per restare collegati il sito salva un cookie di sessione tecnico, valido 14 giorni, che serve solo a riconoscere l'accesso e viene tolto quando esci. Un secondo cookie tecnico, con la stessa durata, ricorda quale squadra si sta gestendo.",
      "Lo staff può salvare il nome e il telefono dei familiari (per le trasferte e per mandare il link personale) e di chi guida il giorno della trasferta. Li vede solo lo staff autorizzato.",
      "Quando lo staff incolla il testo di un allenamento, il testo può essere inviato a Google (Gemini) perché lo divida in parti. Non deve contenere nomi o altre informazioni sulle atlete.",
    ],
  },
  {
    title: "Cosa resta sul tuo dispositivo",
    body: [
      "Il sito ricorda sul tuo telefono alcune scelte (tema chiaro o scuro, formato del calendario, avvisi già letti, suoni). Restano solo lì, non vengono inviate a nessuno e le cancelli dalle impostazioni del browser.",
    ],
  },
  {
    title: "Dove sono i dati",
    body: [
      "Il sito è ospitato da Vercel e i dati sono su Supabase, fornitori che trattano i dati per conto della società. Non vendiamo né cediamo dati a nessuno.",
    ],
  },
  {
    title: "I tuoi diritti",
    body: [
      "Quando un'atleta viene eliminata si cancellano anche i suoi contatti, le assenze, i test fisici, il certificato medico e la foto. Il nome può restare nelle formazioni e nei referti delle partite già giocate: per farlo togliere basta chiederlo.",
      "Puoi chiedere alla società di vedere i dati che ti riguardano, correggerli, cancellarli o limitarne l'uso. Se non sei soddisfatto puoi rivolgerti al Garante per la protezione dei dati personali (garanteprivacy.it).",
    ],
  },
];

/** L'informativa: scritta su quello che il sito fa davvero (se cambia cosa raccoglie, si cambia anche questa pagina). */
export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pt-10" data-privacy-page>
        <h1 className="font-display text-2xl font-extrabold text-foreground">Privacy e cookie</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          In breve: usiamo solo i dati che servono per far funzionare il sito e la squadra, e nessuno strumento di
          tracciamento.
        </p>
        <div className="mt-6 space-y-6">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="font-display text-base font-bold text-foreground">{section.title}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
