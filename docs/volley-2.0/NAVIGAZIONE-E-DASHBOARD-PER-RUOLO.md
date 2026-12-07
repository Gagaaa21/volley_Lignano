# Volley Lignano 2.0 — Mappa della navigazione e dashboard per ruolo

Documento per il proprietario (punti 1 e 2 del «prossimo risultato richiesto»). Solo progettazione: nessun permesso, azione, API o schema è stato toccato.
**Come vederla dal vivo:** nell'anteprima privata (ramo `claude/volley-2-0`) l'area riservata di prova ha in alto una striscia «Anteprima: vedi come» con i ruoli. Scegliendo un ruolo, barra in basso, «Altro», dashboard e pagina partita cambiano come cambierebbero per quella persona. Dati e nomi sono **di esempio**; non si scrive nulla.
Indirizzi di prova: `/nuovo` (pubblico) · `/nuovo/admin?ruolo=allenatore` (e `segreteria`, `respmini`, `preparatore`, `dirigente`, `presidente`, `developer`, …) · `/nuovo/stati` (libreria degli stati).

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
├─ Persone e ruoli 🔒 (solo Developer) · Guida
Sistema (solo Developer)
└─ Centro di controllo · Manutenzione · Modalità prova
```
🔒 = dati delicati (minorenni): indicati con un lucchetto in «Altro» e protetti anche lato server.

### 2.2 Barra in basso (regola identica a quella di oggi, `TAB_BAR_FIT = 5`)
1. Si calcolano le voci che **l'account può usare** (permesso + squadra attiva + regole del Minivolley).
2. **Fino a 5 voci** (Oggi compresa): tutte in barra, la capsula si stringe.
3. **Più di 5:** **Oggi + 3 voci frequenti + Altro**. Le 3 «frequenti» sono quelle del ruolo (modificabili da «Persone e ruoli»); se il ruolo non le prevede, le prime disponibili.
4. «Altro» = elenco raggruppato come le Impostazioni di iOS: **Gare, Squadra, Famiglie, Società, Sistema**, icona colorata, titolo, **descrizione di una riga**, chevron, lucchetto sulle voci delicate. Le voci già in barra non si ripetono.
5. **Nessuna voce vuota** e nessun pulsante inutilizzabile: se manca anche un solo permesso necessario, la voce non compare.
6. **Squadra attiva** (U14·U15 / Mini): selettore in alto, solo per chi ha entrambe le squadre. Per il Minivolley spariscono da sole Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati (regola attuale, vale anche per il Developer).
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
| `/admin/staff`, `/admin/centro-controllo` | sì | «Persone e ruoli» e «Sistema» (la matrice permessi attuale resta finché non c'è la V2) |
| `/admin/guida` + tour | sì | «Guida» unica in Altro |
| `/disponibilita/[codice]`, `/diretta`, `/tabellone*`, `/calendario.ics`, `/calendario-partite.pdf`, `/api/*` | sì, **identici** | invariati |
Le notifiche già inviate e i segnalibri continuano a funzionare.

### 2.5 Accesso diretto a un indirizzo non consentito
**Oggi:** chi apre una sezione senza permesso viene riportato alla dashboard, senza spiegazioni. **Proposta (da decidere):** stesso comportamento, ma con un breve avviso «Non hai accesso a quella sezione» (e per le API: 403 con messaggio). Nell'anteprima si vede la variante «Non hai accesso a questa pagina» con pulsante «Torna a Oggi». In ogni caso **il controllo resta sul server**: nascondere il pulsante non protegge.

---

## 3. Dashboard amministrativa: i blocchi (tutti già esistenti oggi)
| Blocco | Condizione per vederlo |
|---|---|
| **Prossima partita** (conto alla rovescia) con le scorciatoie | squadra U14·U15 e permesso Partite |
| · Convocazioni | permesso Convocazioni |
| · Assenze (N) | permesso Assenze |
| · Trasferta (solo fuori casa) | permesso Trasferte |
| · Scout (solo partite scoutabili) | permesso Scout |
| **Crea** (azioni rapide: Nuovo allenamento · Nuova partita · Nuova scheda) | «creare» sulla rispettiva funzione |
| **Avviso certificati in scadenza** | permesso Certificati (solo U14·U15) |
| **Oggi** (allenamenti di oggi) + «Registra» | Allenamenti; «Registra» con «creare» Presenze |
| **Prossimi impegni** | Allenamenti o Partite |
| **Da registrare** (ultimi 21 giorni) | «creare» Presenze |
| **Numeri**: Allenamenti attivi · Partite in calendario · Atlete attive · Presenze da registrare | ognuno col suo permesso |
Niente statistiche o grafici nuovi: **solo** questi blocchi, con nuova disposizione.

## 4. Esempi per ruolo (ciò che si vede nell'anteprima)
*(ruoli = modelli iniziali, mai assegnati da soli; barra = «voci frequenti» di esempio)*

| Ruolo | Barra in basso | Pulsanti della prossima partita | Crea | Altri blocchi |
|---|---|---|---|---|
| **Allenatore** (U15) | Oggi · Partite · Presenze · Allenam. · Altro | Convocazioni · Assenze (3) · Trasferta · Scout | Nuovo allenamento · Nuova scheda | Oggi + Registra · Prossimi impegni · Da registrare · Numeri (4). **Niente** avviso certificati |
| **Viceallenatore** | come l'allenatore | Convocazioni · Assenze (3) · Scout (niente Trasferta) | Nuovo allenamento · Nuova scheda | Oggi + Registra · Prossimi impegni · Da registrare · Numeri (4) |
| **Preparatore atletico** | Oggi · Test · Presenze · Schede · Altro | *(nessuna: non vede le partite)* | Nuova scheda | Oggi (senza «Registra») · Prossimi impegni · Numeri (3: Allenamenti, Atlete, Presenze da registrare). **Niente** «Da registrare» (ha solo «vedere» sulle presenze) |
| **Responsabile Minivolley** | Oggi · Allenam. · Presenze · Atlete · Altro | *(widget «Prossimo torneo»: nel Minivolley non ci sono partite)* | Nuovo allenamento · Nuova scheda | Oggi + Registra · Prossimi impegni · Da registrare · Numeri (3) |
| **Segreteria** | Oggi · Atlete · Assenze · Certif. · Altro | Convocazioni · Assenze (3) · Trasferta | *(nessuna)* | **Avviso certificati** · Oggi (senza «Registra») · Prossimi impegni · Numeri (4) |
| **Dirigente** | Oggi · Partite · Trasf. · Allenam. · Altro | Convocazioni · Assenze (3) · Trasferta | Nuovo allenamento · Nuova partita | **Avviso certificati** · Oggi (senza «Registra») · Prossimi impegni · Numeri (4) |
| **Presidente** | Oggi · Partite · Allenam. · Presenze · Altro | Convocazioni · Assenze (3) · Trasferta · Scout *(sola lettura: aprono le pagine in visualizzazione)* | *(nessuna)* | **Avviso certificati** · Oggi (senza «Registra») · Prossimi impegni · Numeri (4) |
| **Collaboratore** | Oggi · Allenam. · Presenze · Partite · Altro | Convocazioni · Assenze (3) | *(nessuna)* | Oggi + Registra · Prossimi impegni · Da registrare · Numeri (4) |
| **Developer** | Oggi · Partite · Presenze · Allenam. · Altro | Convocazioni · Assenze (3) · Trasferta · Scout | Nuovo allenamento · Nuova partita · Nuova scheda | **Avviso certificati** · Oggi + Registra · Prossimi impegni · Da registrare · Numeri (4); in più Persone e ruoli, Sistema |

*(Tabella ricavata **dall'anteprima stessa** con un controllo automatico su tutti e 9 i ruoli, non a mano. Il pulsante «Trasferta» compare solo per una partita fuori casa: la partita d'esempio lo è. Ruoli = modelli iniziali, mai assegnati da soli.)*

> Scorciatoie aggiuntive «per ruolo» (ad es. «Nuovo test» per il preparatore) **non esistono oggi**: non sono incluse. Si possono proporre dopo, come funzione nuova da approvare.

## 5. Che cosa cambia per chi usa il sito oggi
- Ogni persona vede **solo** ciò che può usare; la dashboard parla del suo lavoro.
- Tutto ciò che riguarda una partita si raggiunge **dalla partita**.
- Un'atleta ha **una scheda** invece di cinque posti diversi.
- Niente funzione eliminata, niente indirizzo rotto, nessun cambio ai permessi attuali finché non si approva la V2.
