# Volley Lignano 2.0 — Revisione dell'anteprima iOS e proposte (Fasi A e B)

Documento per il proprietario. **Nessun codice del sito è stato modificato per scriverlo** e nessuna pagina è stata portata. Si attende la tua approvazione prima di ogni passo successivo.
Data: 7 dicembre 2026. Anteprima esaminata: ramo `claude/volley-2-0`, schermate in `/nuovo` (Oggi, Calendario, Classifica, Minivolley) e `/nuovo/admin` (Oggi, Partita, Altro).
Misure fatte davvero: tocchi e dimensioni del testo letti dal browser a 390 px; controllo sbordi a 320/390 px; confronto con le pagine vere (dashboard e calendario di oggi).

---

## 1. Valutazione della qualità grafica

**Giudizio complessivo: 6,5 / 10.** Buona base e direzione giusta, ma ancora **non** «qualità elevata»: manca la rifinitura che separa una bella bozza da un prodotto.

| Aspetto | Voto | Perché |
|---|---|---|
| Direzione e identità iOS | 8 | Titoli grandi, elenchi raggruppati, widget blu, barra in basso di vetro, interruttori, icone colorate tipo Impostazioni: riconoscibile e coerente |
| Gerarchia e leggibilità | 8 | Una cosa per schermata; l'elemento principale (prossimo appuntamento) domina; Vinta/Persa con parola |
| Materiali Liquid Glass | 6 | Il vetro c'è solo su 2 barre e con un solo livello. Mancano bordo di luce differenziato, riflesso, livelli (barra / pannello / foglio), fallback senza `backdrop-filter` |
| Stati e dettagli (caricamento, errore, disabilitato, vuoto) | 3 | Praticamente assenti: solo uno «stato vuoto» di testo |
| Movimento e transizioni | 4 | Ingresso dei widget e barre del grafico; **nessuna transizione tra schermate**, nessun feedback al tocco oltre alla riduzione di scala |
| Tocchi e testi (accessibilità) | 6 | 7 elementi sotto i 44 px, un testo a 9,6 px (vedi sezione 2) |
| Fedeltà alle funzioni esistenti | 5 | Mancano pezzi che oggi esistono (calendario mensile, PDF, esportazione, pagina Diretta) e ci sono pezzi **inventati** (vedi P1–P3) |
| Desktop | 5 | È una colonna da telefono centrata: funziona ma non «si adatta con una migliore distribuzione dello spazio» |
| Colori di categoria | 4 | U14 verde acqua e U15 viola, che il sito ha già, nell'anteprima **non compaiono** |

**Cosa tenere così com'è:** palette navy/blu/grigio iOS, tipografia di sistema con Inter di riserva e numeri «rounded», titolo grande + barra compatta, elenchi raggruppati con icona, widget del prossimo appuntamento, barra in basso adattiva ai permessi, pagina «Altro» in stile Impostazioni, interruttori per le convocate.

---

## 2. Problemi ancora presenti (con evidenza)

**Fedeltà e onestà dei dati (i più gravi: la regola è «non inventare e non perdere»)**
- **P1 — Statistiche inventate nella Dashboard.** L'anteprima mostra «Presenza media 84%», «Vinte–perse 5–2» e il grafico «Presenze per mese». La dashboard vera mostra invece **quattro conteggi**: Allenamenti attivi, Partite in calendario, Atlete attive, Presenze da registrare. Il grafico mensile e la percentuale **non esistono oggi** → vanno tolti, oppure proposti come funzione nuova da approvare (non lo sono).
- **P2 — «Cosa vuoi fare?» con 4 azioni scelte da me.** La dashboard vera ha azioni rapide già definite e filtrate per permesso: vanno collegate a quelle, non inventate.
- **P3 — «Da fare» in parte inventato.** Oggi esistono: avviso certificati, blocco «Oggi», «Prossimi impegni», «Da registrare» (ultimi 21 giorni). «Convocazioni confermate 9/12» è un numero che non esiste come blocco.
- **P4 — Calendario pubblico ridotto.** Oggi la home ha **calendario mensile + agenda**, navigazione per mese, filtri, **PDF delle partite**, **esportazione ICS**, dettaglio dell'evento (piano, presenze, convocate). L'anteprima ha solo l'agenda a 30 giorni e il pulsante «Aggiungi».
- **P5 — Pagina Diretta non progettata.** È una delle 4 schede, ma nell'anteprima il tasto porta alla pagina di oggi.
- **P6 — Bilancio assorbito senza dirlo.** Oggi è una scheda a parte; nell'anteprima sta dentro Classifica. Va deciso (vedi sezione 3).
- **P7 — Colori U14/U15 spariti** (sopra) e **Minivolley** che cambia solo il tono del blu: l'identità deve restare riconoscibile (carattere Baloo e stemma già presenti).

**Qualità e accessibilità (misurate a 390 px)**
- **P8 — Tocchi sotto i 44 px:** logo/titolo nella barra (32 px), «Vedi tutto/Calendario/Classifica» nelle sezioni (21 px di altezza), «Tutto» (21 px), controllo segmentato Tutte/U14/U15 (36 px), pulsante «‹ Oggi» (40 px), schede «Convocate / Set / Scout» (36 px).
- **P9 — Testi troppo piccoli:** sigla del giorno nelle date (9,6 px), etichette della barra in basso e piccole etichette (10,6–10,9 px).
- **P10 — Area sicura iPhone:** il viewport del sito non dichiara `viewport-fit=cover`, quindi i margini della tacca/barra Home **non** sono gestiti né in alto né in basso (nell'app installata la barra di vetro e le intestazioni potrebbero finire sotto la barra di stato). Il sito vecchio gestisce solo una parte (c'è un margine in alto in un punto).
- **P11 — Vetro senza rete di sicurezza:** nessun `@supports not (backdrop-filter)`; su dispositivi senza supporto la barra diventa un velo quasi trasparente e poco leggibile. Nessun contrasto verificato in scuro sul vetro.
- **P12 — Nessun feedback di operazione:** salvataggio, errore, attesa non hanno ancora una resa (toast / barra di avanzamento / pulsante «in corso»).
- **P13 — Navigazione amministrativa solo simulata:** i permessi nell'anteprima sono una costante nel codice; nella versione vera devono arrivare dal server per ciascun account.
- **P14 — «Altro» senza descrizioni** (richieste: «descrizioni brevi») e senza indicazione di cosa è riservato.

**Di coerenza**
- **P15 — Barra in alto cambia in base alla pagina** (titolo grande scompare/ricompare senza animazione): manca il comportamento iOS «titolo grande → titolo compatto allo scorrere».
- **P16 — Due sistemi grafici convivono** nel repository (vecchio `globals.css` e nuovo `lg.css`): è voluto durante la costruzione, ma va chiuso alla fine del porting.

---

## 3. Miglioramenti consigliati (uno per problema)

1. **Allineare la Dashboard al vero:** usare solo i 4 conteggi esistenti, le azioni rapide esistenti, l'avviso certificati, «Oggi», «Prossimi impegni», «Da registrare». Il grafico presenze mensili e la % media: **solo se li approvi** come funzione nuova (i dati ci sono già in forma di conteggio presenze, ma la visualizzazione è nuova).
2. **Calendario completo, non ridotto:** vista mensile «a pallini» (come l'app Calendario di iOS) con l'agenda sotto; selezione del giorno; filtro categoria; PDF e ICS come azioni nel menu «⋯» in alto; dettaglio evento come **foglio** che sale dal basso (sheet) con convocate/presenze/scheda.
3. **Classifica + Bilancio:** tenere **Classifica** con segmentato in alto «Classifica | Bilancio» (le due viste esistenti, una scheda). Riga di Lignano evidenziata e sempre visibile (aggancio in cima se scorri); colonne Pt/V/P/Set; dettaglio al tocco.
4. **Diretta:** player in alto (16:9), stato («In diretta», «Prima del via», «Terminata») con pallino, punteggio e set in carta, informazioni partita sotto; nessuna logica nuova.
5. **Colori di categoria:** pillole e fili colorati U14 (verde acqua) / U15 (viola) in elenchi, calendario e classifica; Minivolley con carattere e stemma suoi.
6. **Tocchi:** tutti i controlli ≥ 44 px (si ingrandisce l'area di tocco anche se il disegno resta piccolo, come fa iOS); segmentati a 44 px; link di sezione con area estesa.
7. **Testi:** minimo 12 px dappertutto (sigla del giorno 12 px; etichette barra 11–12 px con titolo non tagliato).
8. **Area sicura:** `viewport-fit=cover` + margini `env(safe-area-inset-*)` su barra alta, barra in basso, fogli e pulsanti fissi. *(Tocca il layout radice: modifica di presentazione, ma la annoto perché è un file condiviso.)*
9. **Materiali (sistema a 4 livelli):**
   - **Livello 0 — nessun vetro:** schede e contenuti (bianco/superficie piena).
   - **Livello 1 — barre:** alta e bassa, blur 22–26 px + saturazione, bordo di luce da 0,5 px, ombra ambientale.
   - **Livello 2 — fogli e menu:** più opachi (84%) per leggere testo lungo.
   - **Livello 3 — controlli sovrapposti** (pulsanti su widget blu): velo bianco, bordo luminoso.
   - Fallback senza `backdrop-filter`: sfondo pieno al 94%. Contrasto verificato in chiaro e scuro. Niente vetro su più di 2 livelli contemporaneamente. Nessun effetto pesante su elenchi lunghi.
10. **Transizioni:** View Transitions tra schermate (dissolvenza + spostamento breve), titolo grande che si riduce, feedback al tocco (scala + luminosità), animazioni spente con `prefers-reduced-motion`.
11. **Stati:** componente unico per caricamento (scheletri), vuoto, errore, successo («Salvato» con spunta), pulsante «in corso», disabilitato.
12. **Permessi veri nella navigazione:** il server calcola le voci visibili e le passa alla barra (vedi documento «Audit funzionale e ruoli»).
13. **«Altro» con descrizioni** (una riga) e icone colorate per gruppo.
14. **Titolo grande → compatto** allo scorrere (iOS).
15. **Chiusura del doppio sistema grafico** a fine porting.

---

## 4. Navigazione mobile — proposta definitiva

### Sito pubblico (famiglie e atlete)
Barra in basso di vetro, **4 schede**: **Oggi · Calendario · Classifica · Diretta**. Icona **persona** in alto a destra → Area tecnici. Durante una diretta la scheda «Diretta» ha un **pallino rosso** pulsante e il widget di «Oggi» mostra «In diretta ora».
**Minivolley** (sito distinto): **Oggi · Calendario · Presenze** (e la campanella Notifiche in alto).
Su computer: stesse schede nella barra in alto, contenuto più largo (due colonne dove serve: widget + calendario).

### Area riservata (staff)
Regola (identica a quella già in uso, `TAB_BAR_FIT = 5`):
- **≤ 5 voci visibili** → tutte in barra (la capsula si stringe attorno alle voci).
- **> 5 voci** → **Oggi + 3 voci frequenti + «Altro»**.
- Le 3 voci frequenti dipendono dal **ruolo** (modificabile): ad es. allenatore = Partite, Presenze, Allenamenti; dirigente = Calendario, Staff… (esempi nel documento ruoli). *Aggiornamento 8 dicembre: non dipendono più dal ruolo ma dalle funzioni realmente disponibili alla persona, con ordine fisso (vedi `NAVIGAZIONE-E-DASHBOARD.md`).*
- **«Altro»**: elenco raggruppato in stile Impostazioni (sezioni **Gare, Squadra, Società, Sistema**) con icona colorata, titolo, **descrizione di una riga** e chevron.
- **Nessuna voce che l'account non può usare**, nessuna sezione vuota. Se si apre un indirizzo non consentito: pagina «Non hai accesso» (o 404, da decidere).
- **Squadra attiva** (U14/U15 ↔ Minivolley) come segmentato in cima a «Oggi» e nella barra alta; le voci che per il Minivolley non esistono (Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati) spariscono da sole.
- **Su computer:** barra laterale con gli stessi gruppi.
- **Azioni contestuali:** dentro una partita, una striscia di schede «Panoramica · Convocate · Formazioni · Assenze · Trasferta · Scout · Documenti» (solo quelle consentite).

---

## 5. Dashboard pubblica («Oggi») — proposta

```
[barra compatta vetro]  stemma  Volley Lignano            (persona)

  GIOVEDÌ 10 DICEMBRE
  Volley Lignano                         ← titolo grande

 ┌──────── widget blu ────────────────┐
 │ Prossima partita · U15   Tra 2 gg │   ← «In diretta ora» se c'è la diretta
 │ Lignano – Avversaria               │
 │ mer 9 dic · 17:30 · Casa           │
 │ 📍 Palestra …                      │
 │ [ Diretta ]  [ Aggiungi ]          │   ← Diretta solo se disponibile
 └────────────────────────────────────┘
 ULTIMI RISULTATI                 Classifica
 ┌ elenco: partita · data · Vinta 3–1 ┐
 PROSSIMI IMPEGNI                  Calendario
 ┌ elenco: giorno · titolo · ora      ┐
 LE SQUADRE
 ┌ Under 14 · 1V 1P · set 4-3   2° › ┐   ← filo verde acqua
 ┌ Under 15 · 2V 0P · set 6-1   2° › ┐   ← filo viola
```
Contenuti = quelli già richiesti e già presenti (prossimo appuntamento, conto alla rovescia, Diretta, aggiunta al calendario, risultati, impegni, squadre). Nessun dato nuovo.

## 6. Dashboard amministrativa («Oggi») — proposta (solo blocchi esistenti)

```
 LUNEDÌ 7 DICEMBRE             [U14·U15 | Mini]
 Buonasera, <nome>

 ┌ widget blu: Prossima partita (conto alla rovescia) ┐
 │ [Convocazioni] [Assenze (N)] [Trasferta*] [Scout]  │  ← i pulsanti oggi già presenti, filtrati per permesso
 └────────────────────────────────────────────────────┘
 ⚠ Certificati in scadenza (solo con permesso)
 CHE COSA FAI ORA            ← azioni rapide esistenti (max 4, per permesso)
 OGGI                         ← blocco «Oggi» esistente
 PROSSIMI IMPEGNI    Calendario
 DA REGISTRARE   ultimi 21 giorni
 NUMERI   Allenamenti attivi · Partite in calendario · Atlete attive · Presenze da registrare
```
Tutto è già presente oggi: cambia solo disposizione, gerarchia e presentazione. Dashboard diverse a seconda delle funzioni disponibili: vedi `NAVIGAZIONE-E-DASHBOARD.md` *(i «ruoli» di `AUDIT-FUNZIONALE-E-RUOLI.md` sono superati dall'8 dicembre: permessi individuali)*.

---

## 7. Piano di estensione del design system alle ~62 pagine

Pagine: **52 dell'area riservata + 11 pubbliche** (totale 63 con la home).

### 7.1 Sette modelli di pagina (invece di 62 disegni singoli)
| Modello | Cosa è | Pagine tipiche |
|---|---|---|
| **M1 Elenco** | titolo grande, ricerca/filtro in cima, elenco raggruppato, azione principale | Partite, Allenamenti, Atlete, Staff, Schede, Storico presenze, Certificati, Trasferte, Pronostici |
| **M2 Dettaglio/Hub** | intestazione + striscia di schede + sezioni (gruppi) | Partita, Atleta, Allenamento, Trasferta, Scheda, Pronostico |
| **M3 Modulo** | gruppi di campi stile iOS, scelte rapide, barra «Salva» fissa, errori in linea | Nuova/modifica partita, allenamento, atleta, staff, test, scheda |
| **M4 Registro rapido** | lista con interruttori + contatore + salvataggio fisso | Registra presenze, convocazioni, assenze, Minivolley presenze |
| **M5 Strumento a schermo pieno** | controlli grandi, nessun vetro sopra i contenuti operativi | Scout, Pulsantiera, Live score (**solo aspetto dei comandi, logica intatta**) |
| **M6 Sistema** | gruppi tipo Impostazioni | Centro di controllo, Manutenzione, Modalità prova, Guida, Cambio password |
| **M7 Documento** | foglio di condivisione per PDF/CSV/ICS | tutte le esportazioni |
| **Speciali** | non cambiano il guscio | `/diretta/grafica`, `/tabellone`, `/tabellone/[chiave]` |

### 7.2 Componenti condivisi da costruire (una volta sola)
Barra alta + titolo grande che si riduce · barra in basso (pubblica e admin, con regola dei 5) · barra laterale (computer) · widget · elenco raggruppato + riga (icona, titolo, descrizione, valore, chevron) · pillole (stato/categoria) · segmentato · interruttore · campo (testo, data, ora, numero, area) con errore · selettore a ruota/calendario · foglio (sheet) · menu «⋯» · toast · stati vuoto/caricamento/errore · pulsante (pieno, tinta, vetro, distruttivo) · barra «Salva» fissa · scheletro.

### 7.3 Ondate (si approva ogni ondata prima della successiva)
| Ondata | Contenuto | Pagine | Verifica |
|---|---|---|---|
| **0** | Componenti condivisi + area sicura + stati + transizioni | — | prove di componenti, 320/375/390/430, scuro, movimento ridotto |
| **1 Pubblico** | Oggi, Calendario (mese+agenda+dettaglio foglio), Classifica+Bilancio, Diretta; Minivolley (Oggi, Presenze, Notifiche); Notifiche; Login; **pagina del genitore `/disponibilita/[codice]`** (molto usata da telefono) | 11 | e2e pubblici, ICS/PDF, notifiche, PWA |
| **2 Admin base** | Navigazione adattiva vera, Oggi, Partite (5 pagine) con hub, Allenamenti (5), Presenze (9) | ~20 | e2e di creazione/modifica, permessi, Minivolley |
| **3 Admin secondario** | Assenze (4), Schede (3), Test fisici (7), Certificati, Pronostici (2), Trasferte (4), Staff (2), Schede atlete, Guida, Cambio password | ~25 | e2e per sezione, protezioni sensibili |
| **4 Strumenti di gara** | Scout (4 pagine), Live score, Pulsantiera: **solo disposizione e stile dei comandi** | 6 | tutte le prove Scout/Live/diretta/tabellone verdi, prova «mai le statistiche di una singola atleta» |
| **5 Sistema** | Centro di controllo, Manutenzione, Modalità prova | 3 | backup/ripristino invariati |
| **6 Speciali e PDF** | `/diretta/grafica`, `/tabellone`: verifica che restino **identici** (nessun guscio); PDF invariati nel contenuto | 3 | verifica visiva + prove |
| **7 Chiusura** | Eliminare il vecchio CSS, pulizia, prove complete, test su telefoni veri, preparazione alla pubblicazione | — | **solo con tua approvazione esplicita** |

### 7.4 Regole di lavoro in ogni ondata
Si riscrivono solo `src/components/**`, layout, CSS e il JSX delle pagine; **`src/lib/**`, API, azioni, schema, permessi non si toccano** (salvo proposte approvate). Si mantengono gli attributi `data-*` usati dalle prove. Prove unitarie ed e2e restano verdi (non si indeboliscono). Anteprima privata; per le prove grafiche si usa la **modalità demo locale**: nessuna scrittura sul database vero.

---

## 8. Cosa mi serve da te per procedere (decisioni)
1. Approvi la **valutazione e i miglioramenti** (sezioni 1–3)?
2. **Dashboard admin:** solo blocchi esistenti (consigliato), o vuoi aggiungere «presenze per mese» come funzione nuova?
3. **Classifica e Bilancio** in un'unica scheda con segmentato — ok?
4. **Pagina non autorizzata:** «Non hai accesso» oppure 404?
5. Ordine delle ondate: ok, o vuoi anticipare l'area riservata?
6. Il **riordino funzionale e i ruoli** sono nel documento separato: `AUDIT-FUNZIONALE-E-RUOLI.md`.
