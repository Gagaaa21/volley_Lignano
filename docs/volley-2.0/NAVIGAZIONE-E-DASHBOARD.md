# Volley Lignano 2.0 — Mappa della navigazione e dashboard (permessi individuali)

Documento per il proprietario. Solo progettazione: nessun permesso, azione, API o schema è stato toccato. **Aggiornato all'handover dell'8 dicembre 2026:** la navigazione dipende dalle **funzioni realmente disponibili alla persona** (permessi individuali), **non dalla sua qualifica** né da un ruolo.

> **Attenzione — l'anteprima è ancora a ruoli.** Nell'anteprima privata (ramo `claude/volley-2-0`) l'area riservata di prova ha ancora la striscia «Anteprima: vedi come» con nove ruoli di esempio (`/nuovo/admin?ruolo=allenatore`, …). **Quella parte è superata** e non va valutata come progetto: serve solo a vedere come si adattano barra, «Altro» e dashboard quando le funzioni disponibili sono poche o molte. Verrà rifatta con persone di esempio e permessi individuali dopo l'approvazione (A2/A5). Il resto dell'anteprima (pubblico, calendario, classifica, Diretta, Minivolley, componenti, stati) resta valido.
Indirizzi di prova: `/nuovo` (pubblico) · `/nuovo/admin?ruolo=…` (**vecchio modello**) · `/nuovo/stati` (libreria degli stati).

---

## 1. Navigazione pubblica

```
Sito pubblico U14/U15                         Sito pubblico Minivolley
├─ Oggi          /                            ├─ Oggi          /minivolley
├─ Calendario    /  (vista mese + agenda)     ├─ Calendario    (mese + agenda, solo allenamenti e tornei)
│    ├─ filtro Tutte · Under 14 · Under 15    ├─ Presenze      /minivolley/presenze
│    ├─ dettaglio evento (foglio dal basso)   └─ 🔔 Notifiche  /minivolley/notifiche (icona in alto)
│    └─ menu ⋯: Aggiungi al calendario (.ics), Scarica le partite (PDF)
├─ Classifica    selettore «Classifica | Bilancio» + Tutte/U14/U15
└─ Diretta       video + punteggio, camere, ritardo del punteggio
Icona persona (in alto) → Area tecnici (/login)
Pagina della famiglia  /disponibilita/[codice]   (link personale: assenze e certificato)
```

- **Quattro schede** nella barra di vetro in basso (tre per il Minivolley); su computer le stesse voci stanno nella barra in alto.
- Con una diretta in corso, «Diretta» riceve un pallino rosso e il widget di «Oggi» mostra «In diretta».
- **Mai** in pubblico: statistiche di singole atlete, telefoni, certificati, assenze, trasferte, formazioni nascoste, note interne.
- Pagine speciali **fuori dal guscio**: `/diretta/grafica`, `/tabellone`, `/tabellone/[chiave]`.

## 2. Navigazione area riservata

### 2.1 Struttura per lavoro (non per storia)
```
Oggi                               ← dashboard (sempre)
Gare
├─ Partite  (centro delle operazioni)
│    schede: Panoramica · Convocate · Formazioni · Assenze · Trasferta · Scout · Live score · Documenti · Pronostico
│    + «Federazione» (riconciliazione con il portale)
├─ Scout · Live score · Pulsantiera      (strumenti di gara)
├─ Trasferte  🔒  · Pronostici
Squadra
├─ Allenamenti (calendario, regole, schede collegate)
├─ Presenze (registra, storico)
├─ Atlete → scheda unica: Presenze · Test fisici 🔒 · Certificato 🔒 · Link famiglia · Contatti 🔒 · Convocazioni (· Statistiche, solo Developer)
├─ Schede allenamento · Test fisici 🔒 · Certificati 🔒
Famiglie
├─ Assenze · Rubrica genitori 🔒
Società
├─ Gestione accessi 🔒 (solo Developer) · Notifiche (vedi proposta tecnica) · Guida
Sistema (solo Developer)
└─ Centro di controllo · Manutenzione · Modalità prova
```
🔒 = dati delicati (minorenni): indicati con un lucchetto in «Altro» e protetti anche lato server.

### 2.2 Barra in basso (regola identica a quella di oggi, `TAB_BAR_FIT = 5`)
1. Si calcolano le voci che **l'account può usare** (permesso + squadra attiva + regole del Minivolley).
2. **Cinque posti in barra, «Oggi» compresa** (come oggi, `TAB_BAR_FIT = 5`): se le voci disponibili sono **al massimo quattro** oltre a Oggi, **tutte** in barra, la capsula si stringe. *(Consolidato dall'handover consolidato, §4.4.)* **L'ordine esatto delle voci resta una proposta** (non risulta una conferma esplicita).
3. **Di più:** **Oggi + 3 voci frequenti + Altro**. Le «frequenti» **non dipendono dalla qualifica**: si prendono **dalle funzioni realmente disponibili alla persona**, secondo **un unico ordine fisso e uguale per tutti** (proposto, da confermare): **Partite · Presenze · Allenamenti · Trasferte · Live Score · Schede · Test fisici · Certificati · Pronostici · Scout · Guida**; si salta ciò che la persona non può usare. *Un ordine personale scelto dal Developer sarebbe una funzione nuova: da proporre a parte, non è introdotto.* Il **Developer** vede tutte le funzioni della sua area.
4. «Altro» = elenco raggruppato come le Impostazioni di iOS: **Gare, Squadra, Famiglie, Società, Sistema**, icona colorata, titolo, **descrizione di una riga**, chevron, lucchetto sulle voci delicate. Le voci già in barra non si ripetono.
5. **Nessuna voce vuota** e nessun pulsante inutilizzabile: se manca anche un solo permesso necessario, la voce non compare. *(Nascondere non è sicurezza: ogni pagina, API e azione ha il suo controllo sul server.)*
6. **Squadra attiva** (U14·U15 / Mini): selettore in alto, solo per chi ha entrambe le squadre. Per il Minivolley spariscono da sole **Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati** (regola attuale: vale **anche per il Developer**; di conseguenza anche Convocazioni, Formazioni, Assenze, Link famiglia e Rubrica, che dipendono da quelle pagine).
7. **Computer:** barra laterale con gli stessi gruppi.
8. **Titolo grande → compatto** allo scorrere (come iOS).

### 2.3 Collegamenti tra funzioni (senza duplicare)
- Dalla **partita**: ogni scheda **apre lo strumento che già esiste**, già filtrato su quella partita (Convocazioni, Formazioni, Assenze, Trasferta, Scout, Live score, Pronostico, PDF). Una scheda compare solo se si ha il permesso.
- Dalla **scheda atleta**: sezioni che portano a presenze, test, certificato, link famiglia, contatti (ognuna visibile solo col permesso giusto).
- Dalla **dashboard**: i pulsanti della prossima partita (Convocazioni, Assenze con il numero, Trasferta se fuori casa, Scout) e «Registra» sull'allenamento di oggi.
- **Esportazioni contestuali:** nel menu «⋯» di ogni pagina (stessi percorsi PDF/CSV di oggi).

### 2.4 Compatibilità dei vecchi indirizzi
**Nessun indirizzo attuale smette di funzionare.** Le nuove schermate sono ingressi in più verso le stesse funzioni; dove una pagina viene assorbita, il vecchio indirizzo resta e rimanda alla vista corrispondente.

| Indirizzo attuale | Resta | Nella nuova organizzazione |
|---|---|---|
| `/admin/allenamenti/elenco` | sì (rimando) | vista «Regole» dentro Allenamenti |
| `/admin/presenze/atlete/elenco` | sì (rimando) | foglio «Aggiungi più atlete» in Atlete |
| `/admin/presenze/atlete/[id]`, `/admin/presenze/atleta/[id]`, `/admin/test-fisici/atleta/[id]` | sì | sezioni della **Scheda atleta** |
| `/admin/certificati`, `/admin/test-fisici`, `/admin/presenze` | sì | restano come viste «per tutte le atlete» |
| `/admin/assenze`, `/admin/assenze/partita/[id]`, `/admin/assenze/link`, `/admin/assenze/regole` | sì | scheda Assenze della partita; «Link famiglia» nella scheda atleta; regole in Famiglie |
| `/admin/trasferte`, `/admin/trasferte/[matchId]`, `/admin/trasferte/rubrica` | sì | scheda Trasferta della partita; Rubrica in Famiglie |
| `/admin/scout/[matchId]`, `/admin/livescore`, `/admin/pronostici/[matchId]` | sì | schede Scout / Live score / Pronostico della partita |
| `/admin/partite/portale` | sì | «Federazione» dentro Partite |
| `/admin/staff`, `/admin/centro-controllo` | sì | «Gestione accessi» e «Sistema» (la matrice permessi attuale resta finché il nuovo sistema non è attivo) |
| `/admin/guida` + tour | sì | «Guida» unica in Altro |
| `/disponibilita/[codice]`, `/diretta`, `/tabellone*`, `/calendario.ics`, `/calendario-partite.pdf`, `/api/*` | sì, **identici** | invariati |
Le notifiche già inviate e i segnalibri continuano a funzionare.

### 2.5 Accesso diretto a un indirizzo non consentito
**Oggi:** chi apre una sezione senza permesso viene riportato alla dashboard, senza spiegazioni. **Proposta (da decidere):** stesso comportamento, ma con un breve avviso «Non hai accesso a quella sezione» (e per le API: 403 con messaggio). Nell'anteprima si vede la variante «Non hai accesso a questa pagina» con pulsante «Torna a Oggi». In ogni caso **il controllo resta sul server**: nascondere il pulsante non protegge.

---

## 3. Dashboard amministrativa: i blocchi (tutti già esistenti oggi)
| Blocco | Condizione per vederlo |
|---|---|
| **Prossima partita** (conto alla rovescia) con le scorciatoie | squadra U14·U15 e «vedere» Partite |
| · Convocazioni | permesso Convocazioni |
| · Assenze (N) | permesso Assenze |
| · Trasferta (solo fuori casa) | permesso Trasferte |
| · Scout (solo partite scoutabili) | permesso Scout |
| **Crea** (azioni rapide: Nuovo allenamento · Nuova partita · Nuova scheda) | «creare» sulla rispettiva funzione (e squadra) |
| **Avviso certificati in scadenza** | permesso Certificati (solo U14·U15) |
| **Oggi** (allenamenti di oggi) + «Registra» | Allenamenti; «Registra» con «creare» Presenze |
| **Prossimi impegni** | Allenamenti o Partite |
| **Da registrare** (ultimi 21 giorni) | «creare» Presenze |
| **Numeri**: Allenamenti attivi · Partite in calendario · Atlete attive · Presenze da registrare | ognuno col suo permesso |
Niente statistiche o grafici nuovi: **solo** questi blocchi, con nuova disposizione.

## 4. Verifica con le configurazioni reali (non con utenti dimostrativi)
La barra è **calcolata** dalla regola del §2.2 sulle **7 configurazioni reali** dei 10 Admin (anonime, lette in sola lettura il 7 dicembre 2026), con una prova automatica sul prototipo (`unit/permessi-v2-equivalenza.spec.ts`, fuori dal sito): per ogni configurazione e squadra si verifica che **ogni voce sia consentita dal sistema di oggi**, che **nessuna voce consentita manchi** (in barra o in «Altro») e che l'**ordine sia quello fisso**. *Non è misurata sull'anteprima grafica, che ha ancora il vecchio modello a ruoli.* Si assume «vedere» sulla funzione principale di ogni pagina.

| Configurazione (cfr. «Gestione accessi», §7.1) | Squadra attiva | Voci di menu | Barra in basso | In «Altro» |
|---|---|:-:|---|---|
| **A** (3 persone): allenamenti, partite, schede, presenze, test fisici, live score, scout, trasferte, certificati, guida | U14·U15 | 10 | **Oggi · Partite · Presenze · Allenamenti · Altro** | Trasferte, Live Score, Schede, Test fisici, Certificati, Scout, Guida |
| | Minivolley | 5 | **Oggi · Presenze · Allenamenti · Live Score · Altro** | Schede, Guida |
| **B** (2, nascoste agli Admin) e **D** (1): live score, pronostici, trasferte | U14·U15 | 3 | **Oggi · Trasferte · Live Score · Pronostici** (tutte in barra) | — |
| **C** (1): come A, solo Minivolley | Minivolley | 5 | come A in Minivolley | Schede, Guida |
| **E** (1): come A senza certificati, con pronostici | U14·U15 | 10 | **Oggi · Partite · Presenze · Allenamenti · Altro** | Trasferte, Live Score, Schede, Test fisici, Pronostici, Scout, Guida |
| **F** (1): come E più certificati e staff | U14·U15 | 12 | come E | in più Certificati e Staff |
| **G** (1, nascosta agli Admin): solo trasferte | U14·U15 | 1 | **Oggi · Trasferte** | — |
| **Developer** | U14·U15 | tutte | **Oggi · Partite · Presenze · Allenamenti · Altro** | le altre (+ Gestione accessi e Sistema) |
| | Minivolley | quelle esistenti | **Oggi · Presenze · Allenamenti · Live Score · Altro** | Schede, Guida, Staff (+ Gestione accessi e Sistema) |
Due persone con la stessa qualifica ma funzioni diverse avranno **barre diverse**; due persone con le stesse funzioni avranno la stessa barra, qualunque sia la loro qualifica o descrizione. Per il Minivolley spariscono Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati **e** ciò che ne dipende (Convocazioni, Formazioni, Assenze, Link famiglia, Rubrica), **anche per il Developer**.
**Ancora da verificare sul sito (B6):** i blocchi della dashboard per ogni configurazione, con account di prova; qui valgono le condizioni del §3.

> Scorciatoie aggiuntive «per qualifica» (ad es. «Nuovo test» per il preparatore) **non esistono oggi**: non sono incluse. Si possono proporre dopo, come funzione nuova da approvare.

## 5. Che cosa cambia per chi usa il sito oggi
- Ogni persona vede **solo** ciò che può usare; la dashboard parla del suo lavoro.
- Tutto ciò che riguarda una partita si raggiunge **dalla partita**.
- Un'atleta ha **una scheda** invece di cinque posti diversi.
- Niente funzione eliminata, niente indirizzo rotto, nessun cambio ai permessi attuali finché non si approva e non si verifica il nuovo sistema.
