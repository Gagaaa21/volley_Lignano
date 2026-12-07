# Volley Lignano 2.0 — Pagina «Gestione accessi» e matrice dei permessi (modello individuale)

Documento per il proprietario e per il consulente. **Solo progettazione e documentazione:** nulla è stato salvato, nessun permesso attuale è cambiato, nessun SQL è stato lanciato.
Sostituisce il documento «Persone e ruoli» (stesso file, rinominato): **non esistono più ruoli fissi**, esistono **permessi individuali**.
Aggiornato all'handover dell'8 dicembre 2026 e alla **valutazione del consulente** dello stesso giorno (gruppi esclusi, rollback sicuro, cronologia senza chiavi esterne, salvataggio combinato tutto-o-niente, notifiche distinte).

> **Attenzione — anteprima grafica da non usare per questa parte.** Le pagine dell'anteprima privata `/nuovo/admin/persone…` e la striscia «Anteprima: vedi come» con i ruoli **mostrano ancora il vecchio modello a ruoli** (Allenatore, Segreteria, …). Sono state costruite prima dell'handover dell'8 dicembre; in questa fase il codice non si tocca. **Non vanno valutate come progetto della Gestione accessi:** il disegno valido è quello descritto qui. Verranno rifatte dopo l'approvazione (Filone A5 / B5).

---

## 1. Principi (dall'handover dell'8 dicembre)
1. **Nessun ruolo obbligatorio.** «Presidente», «Allenatore», «Aiuto allenatore», «Segreteria», «Collaboratore», «Preparatore atletico» possono essere al massimo una **descrizione** (testo libero accanto al nome), **senza alcun effetto automatico**. Due persone con la stessa qualifica possono avere permessi completamente diversi.
2. **Ogni amministratore ha permessi propri**, impostati dal Developer: **vedere · creare · modificare · eliminare · esportare · notificare**, per funzione, per squadra (U14, U15, Minivolley) e per categoria **solo dove il dato la contiene davvero** (§4).
3. **Il Developer** ha sempre accesso completo, vede e modifica tutti i permessi, **non può essere declassato dalla normale interfaccia**, e **deve esisterne almeno uno**. I suoi privilegi derivano da `staff.role`, non da righe modificabili.
4. **«Copia permessi»** da un amministratore a un altro: azione **esplicita**, con anteprima delle differenze, **nessun legame successivo** e nessuna modifica automatica agli altri.
5. **Il controllo resta sempre sul server.** Nascondere una voce non protegge: pagine, API, azioni, PDF e notifiche verificano il permesso.
6. **La migrazione conserva esattamente i permessi di oggi** (nulla di aggiunto, nulla tolto, account non toccati); si può tornare indietro; ogni modifica ha una **cronologia**.

## 2. Modello tecnico in una riga
**Persona × Funzione × Azione × Ambito**, con **sei azioni**. **Togliere un permesso significa non concederlo:** non esistono divieti espliciti né gruppi (eventuali eccezioni esplicite, in futuro, solo se servono davvero e con approvazione a parte).
- **Funzione:** 18 (elenco in §3). **Azione:** `view · create · update · delete · export · notify`. **Ambito:** `u14u15` (tutta la squadra) · `U14` · `U15` · `minivolley`.
- **Ogni permesso è una riga** (persona, funzione, azione, ambito). L'ambito sta **sul permesso**, non sulla persona: la stessa persona può avere «Partite: tutta U14·U15» e «Presenze: solo U15».
- **Calcolo:** il Developer può sempre (tranne ciò che per il Minivolley non esiste). Per gli altri: c'è una riga che copre la squadra e la categoria del dato → sì; altrimenti no. Un dato **senza categoria** è coperto solo da «Tutta U14·U15».
- **Catalogo delle azioni sensate:** non ogni funzione ha tutte e sei le azioni (§3). Nella pagina compaiono **solo** le azioni che esistono davvero: nessun interruttore finto.

## 3. Le funzioni e il catalogo delle azioni (V = vedere, C = creare, M = modificare, E = eliminare, X = esportare, N = notificare)
Raggruppate come nella pagina. «—» = azione **non applicabile** (non compare, non è concedibile).

| Gruppo | Funzione | V | C | M | E | X | N | Note |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|---|
| **Gare** | Partite | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | X = PDF/CSV partite; N = interruttore «Invia notifica push» |
| | Convocazioni | ✓ | — | ✓ | — | ✓ | ✓ | X = PDF convocazioni; N = avviso alle famiglie sulle convocate; salvate insieme alle formazioni (tutto o niente, vedi documento tecnico §3.2) |
| | Formazioni | ✓ | — | ✓ | — | ✓ | — | X = PDF formazioni |
| | Scout | ✓ | — | ✓ | — | ✓ | — | M = registrare/modificare lo scout; include pulsantiera e diretta |
| | Live Score | ✓ | — | ✓ | — | — | — | |
| | Pronostici | ✓ | ✓ | ✓ | — | — | — | |
| **Allenamenti e squadra** | Allenamenti | ✓ | ✓ | ✓ | ✓ | — | ✓ | N = avviso alle famiglie |
| | Presenze | ✓ | ✓ | ✓ | ✓ | ✓ | — | X = CSV/PDF presenze e storico |
| | Atlete (anagrafica) | ✓ | ✓ | ✓ | ✓ | ✓ | — | oggi sotto «presenze»; **X = CSV dell'anagrafica, con filtro di categoria obbligatorio per record** (approvato l'8 dicembre) |
| | Schede allenamento | ✓ | ✓ | ✓ | ✓ | — | — | |
| | Test fisici | ✓ | ✓ | ✓ | ✓ | ✓ | — | X = PDF riepilogo |
| | Certificati medici | ✓ | — | ✓ | ✓ | — | — | M = inserire/aggiornare data e foto (la scheda dell'atleta esiste già: non si «crea»); E = togliere |
| **Famiglie** | Assenze | ✓ | — | ✓ | — | — | — | oggi protetta da «partite» |
| | Link famiglia | ✓ | ✓ | ✓ | — | — | — | oggi protetto da «partite» |
| | Trasferte | ✓ | ✓ | ✓ | ✓ | ✓ | — | **X = PDF della trasferta** (approvato l'8 dicembre): serve anche l'ambito della categoria della partita |
| | Rubrica genitori | ✓ | ✓ | ✓ | — | — | — | **dati sensibili (telefoni di minorenni)**; oggi legata a «trasferte» |
| **Società** | Staff | ✓ | — | — | — | — | — | solo elenco. **Attenzione:** oggi chi ha la pagina «staff» può anche **creare** account (`createStaffAction` non richiede il Developer): la migrazione **non** concede la creazione, in linea con la decisione «account solo Developer» (N-1). Eliminare/modificare account e permessi sono già del Developer |
| | Guida | ✓ | — | — | — | — | — | |
| | *Notifiche* | | | | | | | non è una pagina di oggi: vedi §3.1 (decisione aperta) |

*Esclusi dalla delega, sempre e solo del Developer:* **Gestione accessi**, Centro di controllo, Manutenzione, Modalità prova, Schede atlete (hub con statistiche).

### 3.1 «Notifiche»: tre operazioni diverse
Oggi **non esiste** una pagina o un permesso «Notifiche»: l'invio parte dai moduli (dettaglio e prove nel documento tecnico, §3.1):
1. **Avvisi alle famiglie/iscritti** (modifica di partite, risultati, convocate, allenamenti, con l'interruttore «Invia notifica push»). Proposta: è l'azione **Notificare** di Partite, Convocazioni e Allenamenti, **controllata sul server prima dell'invio**. Senza il permesso l'interruttore non compare. *Caso particolare:* eliminare un allenamento oggi avvisa **sempre**; con i permessi individuali chi può eliminare ma non notificare elimina **senza avviso** (decisione da confermare).
2. **Avvisi automatici allo staff** (es. una scheda assegnata): li scatena chi ha il permesso sull'azione; i destinatari sono chi può **vedere** quella funzione per quella squadra. Non è un permesso da concedere.
3. **Invio manuale** (Centro di controllo): **solo Developer**, non delegabile (da confermare).
**Decisione aperta:** «Notificare» come azione sulle funzioni (consigliato) oppure funzione «Notifiche» a parte nel gruppo Società.

---

## 4. Squadra e categoria: che cosa è davvero possibile
Verificato **in sola lettura** sul codice e sul database (7 dicembre 2026).

| Dato | Ha una categoria U14/U15? | Limite per categoria |
|---|---|---|
| **Partite** (e Convocazioni, Formazioni, Scout, Pronostici, Trasferte) | **Sì**: `matches.category` (facoltativa, valori ammessi U14/U15) | **possibile** |
| **Atlete** (e Test fisici, Certificati, Link famiglia, Rubrica genitori, che passano dall'atleta) | **Sì**: `athletes.category` (facoltativa, U14/U15) | **possibile** |
| Allenamenti (regole e sedute), Schede, **Presenze** (sedute) | **No**: hanno solo la squadra | **solo squadra intera** |
| Live Score (stato della partita in corso) | **No** (la partita sì, lo stato no) | **solo squadra intera** |
| Assenze (miste: partita + atleta + staff) | mista | **solo squadra intera** finché non si verifica caso per caso |
| Minivolley | le atlete **non hanno categoria** (normale) | **solo squadra** |

**Dati reali (conteggi, nessun nome):** atlete attive U14·U15: 15 U14 + 7 U15 (nessuna senza categoria); Minivolley: 36 (senza categoria, normale); partite: 8 U14 + 12 U15 (nessuna senza categoria).

### 4.1 Regole
- **`u14u15` = tutta la squadra, compresi i dati senza categoria.** I permessi di oggi si traducono così: **nessun cambiamento**.
- **`U14` o `U15`** valgono **solo** per i dati con **quella** categoria. **Un dato senza categoria, o la cui categoria non si può verificare, non diventa mai accessibile a una persona limitata.**
- **Due categorie spuntate non equivalgono a «tutta la squadra»:** nella pagina le scelte sono «**Tutta U14·U15**» / «**Solo U14**» / «**Solo U15**» e, se si spuntano entrambe le categorie, l'interfaccia lo segnala (un dato senza categoria resterebbe escluso).
- **Dove la categoria non è verificabile** (allenamenti, schede, presenze, live score, assenze), la pagina mostra **solo** la scelta di squadra; il controllo è anche nel salvataggio.
- **Esportazioni:** il CSV delle atlete filtra **per record** (categoria dell'atleta) e il PDF della trasferta usa la **categoria della partita**; mai il cookie o il client.
- **Costo di un limite per categoria sulle Presenze:** vorrebbe dire filtrare le atlete **dentro** la stessa seduta (una persona vede solo le U15 di una seduta comune): cambierebbe il comportamento dell'azione. Per questo **non** lo prevediamo, finché il proprietario non lo chiede.

---

## 5. La pagina «Gestione accessi» (solo Developer)

### 5.1 Struttura (telefono per primo)
**Titolo grande «Gestione accessi»** (nome nuovo, al posto di «Persone e ruoli»). Non è un'area ereditata dallo staff: la pagina Staff attuale resta, finché non si approva, e viene assorbita qui.

**① Persone — elenco**
- In cima la riga fissa «Developer — tutti i permessi, sempre — non modificabile».
- Una riga per persona: iniziali, nome, **descrizione libera** («Allenatrice U15», senza effetto), **stato dell'account** (attivo · deve cambiare la password · nascosto agli Admin), **squadre accessibili** (U14·U15 · Minivolley), **numero di funzioni autorizzate** («7 su 18»), tocco → scheda persona.
- «Nuova persona» in fondo (oggi si crea dalla pagina Staff: stessa operazione e stessa password temporanea).

**② Scheda persona** (foglio dal basso, a tutto schermo sul telefono)
Funzioni **raggruppate come in §3**: **Gare · Allenamenti e squadra · Famiglie · Società**. Per ogni funzione una riga con le sole azioni applicabili (**Vedere · Creare · Modificare · Eliminare · Esportare · Notificare**, pulsanti ≥ 44 px) e, dove la categoria è verificabile, **Ambito: Tutta U14·U15 / Solo U14 / Solo U15 / Minivolley**. Funzioni che per il Minivolley non esistono: barrate.

**Modifica rapida** (barra in cima alla scheda):
| Comando | Effetto |
|---|---|
| **Seleziona tutto / Deseleziona tutto** | per il gruppo o per tutta la persona (con conferma) |
| **Copia permessi da…** | sceglie un'altra persona; **mostra la differenza** («+12 aggiunti, −3 tolti») prima di applicare; **sovrascrive** i permessi della persona; **non copia** l'attributo «nascosto agli Admin» e **non lascia alcun legame** |
| **Ripristina configurazione precedente** | torna all'ultima configurazione salvata (dal registro, §5.3) |
| **Salva** | applica **subito** (i permessi si leggono a ogni richiesta) e scrive la cronologia |

**«Perché può?»** — toccando una funzione si apre un riquadro che spiega **perché quella persona può** (o non può): elenca le **righe di permesso** che la coprono («Presenze · Modificare · tutta U14·U15»), **chi le ha concesse e quando** (dalla cronologia) e, se non può, **che cosa manca** («serve Convocazioni · Modificare per U15»). Non esistono ruoli o gruppi da cui «ereditare»: la spiegazione è sempre l'elenco delle righe.

**Persone senza permessi:** nell'elenco un filtro «Senza permessi» mostra le persone che non possono usare alcuna funzione (avviso anche in scheda).

**Che cosa sta cambiando:** prima di salvare, un riquadro elenca in chiaro **ciò che si aggiunge e ciò che si toglie** (in parole: «Presenze — Eliminare — tutta U14·U15 — tolto»), e la riga cambiata ha un segno. **Non si salva** se non è cambiato nulla.

### 5.2 Sicurezze della pagina
- Non si può declassare un Developer da qui; non si elimina l'ultimo Developer; un Admin **non** può modificare i propri permessi né quelli altrui (solo il Developer, con `requireDev`).
- Conferma esplicita prima di **togliere** permessi a una persona che sta usando il sito; avviso se una persona resta **senza alcun permesso**.
- «Vedi come questa persona»: apre un'**anteprima in sola lettura** con i suoi permessi (non è un accesso al suo account).
- **Il permesso non si dà per qualifica:** la descrizione libera («Presidente») non cambia nulla.

### 5.3 Cronologia (registro)
Ogni salvataggio scrive una riga con **chi, quando, a chi, istantanea completa dei permessi prima e dopo**. Solo aggiunta (nessuno può modificarla o cancellarla), leggibile solo dal Developer. L'istantanea intera è ciò che rende possibile «Ripristina configurazione precedente».

### 5.4 Stati dell'interfaccia
Caricamento (scheletri), vuoto («nessun permesso»), errore di salvataggio (avviso + «Riprova»), conferma, pulsante «in corso»: già in libreria (`/nuovo/stati`).

---

## 6. Esempio di matrice individuale (solo illustrativo)
**Non è un modello, non è assegnato, non è un ruolo.** Mostra come **due persone con la stessa qualifica** («Allenatrice») possano avere permessi diversi. Sigle come in §3.

| Funzione | Persona 1 (descrizione: «Allenatrice U15») | Persona 2 (descrizione: «Allenatrice U14») |
|---|---|---|
| Partite | V·M · **Solo U15** | V · **Solo U14** |
| Convocazioni | V·M·X · **Solo U15** | V·M · **Solo U14** |
| Formazioni | V·M·X · **Solo U15** | V · **Solo U14** |
| Scout | V·M·X · **Solo U15** | V · **Solo U14** |
| Presenze | V·C·M · U14·U15 | V·C·M·E · U14·U15 |
| Test fisici | V · **Solo U15** | — |
| Certificati medici | — | V · **Solo U14** |
| Rubrica genitori | — | — |
*(Esempio inventato per spiegare il meccanismo; non rappresenta persone reali.)*

---

## 7. Come si traducono i permessi di oggi (per la migrazione)
Oggi una pagina assegnata = **tutte le azioni** su quella pagina, per le squadre consentite, su **tutte** le categorie. Si ricrea esattamente questo, con **ambito = squadra intera** (`u14u15` e/o `minivolley`):

| Pagina di oggi | Funzioni che riceve (azioni del catalogo, §3) | Nota |
|---|---|---|
| allenamenti | Allenamenti | — |
| partite | Partite, Convocazioni, Formazioni, **Assenze, Link famiglia** | oggi Assenze e Link famiglia sono protette da «partite»: si conserva, poi il Developer le separa |
| presenze | Presenze, Atlete (anagrafica) | l'anagrafica è oggi sotto «presenze» |
| schede | Schede allenamento | — |
| testfisici | Test fisici | — |
| livescore | Live Score | — |
| scout | Scout | include pulsantiera e diretta |
| pronostici | Pronostici | — |
| trasferte | Trasferte, **Rubrica genitori** | la rubrica e la visibilità dei numeri in Certificati/Link seguono «trasferte» |
| certificati | Certificati medici | — |
| staff | Staff (elenco, sola lettura) | **la creazione di account oggi è possibile a chi ha «staff»**: non si trasferisce (N-1); eliminazione e modifica sono già Developer |
| guida | Guida | sempre disponibile |
Per la squadra Minivolley non si crea nessuna riga per le funzioni che per il Minivolley non esistono (è già così oggi, anche per il Developer). `hidden_from_admins` **non è un permesso**: è un attributo della persona e **non si tocca**.

### 7.1 Le 7 configurazioni reali dei 10 Admin (anonime, lette in sola lettura il 7 dicembre 2026)
| Cfg | Persone | Squadre | Pagine di oggi | Nascosto agli Admin | Risultato della traduzione |
|---|:-:|---|---|:-:|---|
| **A** | 3 | U14·U15 + Minivolley | allenamenti, partite, schede, presenze, test fisici, live score, scout, trasferte, certificati, guida | no | Allenamenti, Partite, Convocazioni, Formazioni, Assenze, Link famiglia, Schede, Presenze, Atlete, Test fisici, Live Score, Scout, Trasferte, Rubrica, Certificati, Guida (U14·U15); per il Minivolley solo Allenamenti, Schede, Presenze, Atlete, Live Score, Guida |
| **B** | 2 | U14·U15 | live score, pronostici, trasferte | **sì** | Live Score, Pronostici, Trasferte, Rubrica |
| **C** | 1 | Minivolley | come A | no | come A, solo Minivolley (6 funzioni esistenti) |
| **D** | 1 | U14·U15 | live score, pronostici, trasferte | no | come B |
| **E** | 1 | U14·U15 + Minivolley | come A ma con **pronostici** al posto di **certificati** | no | come A senza Certificati, con Pronostici |
| **F** | 1 | U14·U15 + Minivolley | come E **più certificati e staff** | no | come E più Certificati e Staff (elenco) |
| **G** | 1 | U14·U15 | solo trasferte | **sì** | Trasferte, Rubrica |
Sono **quelle del database reale** (nessun nome, nessun identificativo). Servono come **prove fisse**: ogni configurazione si traduce e si verifica contro la decisione di oggi (§8).

---

## 8. Verifica: il modello individuale può conservare esattamente l'accesso di oggi?
**Sì, e lo abbiamo dimostrato su un prototipo** (fuori dal sito: `scripts/permissions-v2/model.ts`, prova `unit/permessi-v2-equivalenza.spec.ts`; **non** usati dal sito):

| Prova | Esito |
|---|---|
| Tutti i sottoinsiemi delle 12 pagine (4096) × 3 insiemi di squadre × ogni funzione × squadra × categoria (U14, U15, senza) × ogni azione sensata: **4.423.680 controlli** | **0 differenze** rispetto alla decisione di oggi |
| **Il catalogo coincide con le azioni reali del sito** (mappa del documento tecnico §9): ogni azione del server, pagina e API di oggi è nel catalogo (la migrazione non toglie nessuna capacità) e ogni voce del catalogo serve a qualcosa (nessun interruttore finto) | verde |
| Nessun permesso in più: nessuna azione non applicabile e nessuna funzione senza la pagina di oggi viene concessa | verde |
| Numero di righe generate = numero atteso, per ogni pagina e per ogni scelta di squadre (nulla in più, nulla in meno) | verde |
| Le **7 configurazioni reali** (anonime): decisioni identiche, «nascosto agli Admin» invariato | verde |
| Regola Minivolley (anche per il Developer) uguale a quella del codice | verde |
| Categoria: limitato a U15 non vede U14 né il dato senza categoria; «tutta la squadra» vede tutto; **due categorie ≠ squadra intera** | verde |
| Solo funzioni con categoria verificabile accettano U14/U15; azioni non applicabili e funzioni inesistenti per il Minivolley sono rifiutate | verde |
| «Copia permessi»: la destinazione riceve esattamente i permessi della sorgente; sorgente e terzi invariati; nessun legame; attributi non copiati | verde |
| Confronto (aggiunti/tolti) e **ripristino da istantanea** = configurazione identica | verde |
| Developer: non declassabile, l'ultimo non si elimina | verde |
| **Rientro sicuro:** andata e ritorno sulle stesse decisioni; **mai più ampio** su 6.000 configurazioni modificate (permessi tolti, ristretti a una categoria, aggiunti); l'esempio «tutte le partite → solo U15» non riottiene le U14 | verde |
| **Salvataggio combinato** convocazioni+formazioni: tutte le 64 combinazioni di permessi, modifiche e avviso — tutto o niente, con il permesso mancante indicato | verde |
| **Navigazione** dalle funzioni disponibili sulle 7 configurazioni reali: nessuna voce inutilizzabile, nessuna voce consentita mancante, ordine fisso | verde |
| **Catalogo = azioni reali** (63 coppie: le 61 iniziali + *Trasferte · esportare* e *Atlete · esportare*) | verde |
| **Manifesto completo** (52 pagine, 26 API, 78 azioni) confrontato con il codice: la prova **fallisce** se manca un punto di accesso | verde |
| **CSV atlete:** U14 → solo U14; U15 → solo U15; squadra intera → tutte (anche senza categoria); U14+U15 separati ≠ squadra intera; Minivolley; senza permesso → rifiuto; stessa intestazione di oggi | verde |
| **PDF trasferta:** categoria della partita, «vedere» non basta, squadra fuori da `allowed_teams`, Minivolley no (anche Developer) | verde |
| **Rollback sulle capacità reali:** la pagina «staff» non si proietta mai (riservata al Developer); senza «esportare» le pagine «trasferte» e «presenze» non si proiettano | verde |
| Invariante **ambito ⊆ `allowed_teams`** | verde |

**Limite dichiarato:** l'equivalenza vale **sul catalogo a 63 coppie**, verificato contro la mappa delle azioni reali e contro il manifesto di tutte le superfici. Il prototipo dimostra le **decisioni «pagina/azione»**. Non prova ancora: dashboard, voci di menu, tour, **destinatari delle notifiche staff** e le **dipendenze incrociate** del documento tecnico (§3: numeri di telefono, salvataggio combinato convocate+formazioni, scorciatoie tra funzioni). Queste sono coperte dalla **mappa** e saranno verificate con le **prove B6** sul sito con account di prova.

## 9. Domande per il proprietario (nessuna implica una modifica ora)
1. ~~Solo permessi individuali o anche gruppi?~~ **Deciso (8 dicembre): solo individuali + «Copia permessi», nessun gruppo.**
2. ~~Limite per categoria~~ **Deciso:** solo dove il dato ha una categoria verificabile (§4); per le altre funzioni solo la squadra.
3. ~~Dato senza categoria~~ **Deciso:** non accessibile a chi è limitato a una categoria (vale anche per API, PDF, foto, identificativi).
4. **«Notificare»:** azione sulle funzioni (consigliato) o funzione «Notifiche» a parte? E `deleteTraining` (avvisa sempre): elimina senza avviso per chi non può notificare? *(ancora da decidere)*
5. ~~Staff~~ **Deciso:** creare/eliminare account e dare permessi restano **solo del Developer**.
6. **Cronologia:** conservata (solo Developer, non modificabile), con istantanee complete; il registro **non** ha chiavi esterne verso lo staff (così l'eliminazione di un account funziona: verificato, documento tecnico §5.1).
7. ~~Descrizione libera~~ **Deciso:** facoltativa, senza effetti (resta da scegliere dove si conserva: colonna `staff.description` o nessuna).

**Decisioni risolte l'8 dicembre (direttive):** creazione account solo Developer (correzione in B4) · *Trasferte · esportare* e *Atlete · esportare* aggiunte al catalogo (63 coppie).
**Elenco aggiornato delle decisioni aperte:** `DECISIONI-E-RIEPILOGO-8-DIC.md`, documento tecnico §14.2 e `RAPPORTO-CONSOLIDAMENTO-HANDOVER.md` §3. *Consolidate dall'handover consolidato: «Notificare» come azione (n. 4, parte), staff solo Developer (n. 5), descrizione libera (n. 7, in linea di principio).*
