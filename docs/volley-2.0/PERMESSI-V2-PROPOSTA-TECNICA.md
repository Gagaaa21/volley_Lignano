# Permessi individuali (Gestione accessi) — Proposta tecnica dettagliata

**Stato: SOLO PROPOSTA.** Nessuna migrazione è stata eseguita, nessuno schema è stato modificato, `requireStaffPage` e il sistema di autenticazione sono invariati, nessun permesso in produzione è cambiato, nessuna API o azione del server è stata toccata. Gli SQL qui sotto sono **testo da approvare**, non sono stati lanciati.
Data: 8 dicembre 2026 (revisione dell'handover aggiornato: **al posto dei ruoli fissi, permessi individuali**). Verifiche fatte sul codice del ramo di produzione e con conteggi in sola lettura sul database (10 Admin + 1 Developer).
*(Il file mantiene il nome storico «PERMESSI-V2»; «V2» = secondo sistema di permessi. Documento gemello per la pagina e la matrice: `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md`.)*

---

## 1. Obiettivi e limiti
**Obiettivo:** passare da «pagina concessa o negata» a **permessi individuali**: per ogni amministratore, per funzione e per azione (vedere · creare · modificare · eliminare · esportare · notificare), per squadra (U14, U15, Minivolley) e per categoria **solo dove il dato la contiene davvero**; gestiti **solo dal Developer** nella pagina «Gestione accessi». **Senza** cambiare ciò che ogni persona può fare oggi.

**Nessun ruolo obbligatorio.** Qualifiche come Presidente, Allenatore, Aiuto allenatore, Segreteria, Collaboratore, Preparatore atletico possono comparire solo come **descrizione libera** (nessun effetto). Due persone con la stessa qualifica possono avere permessi diversi.

**Non fa parte di questa proposta (resta com'è):** autenticazione e sessioni (bcrypt + cookie firmato di 14 giorni), API pubbliche, motori Scout/Live score, schema dei dati di gioco, notifiche (comportamento), federazione, backup. Il Developer ha sempre tutti i privilegi, **derivati da `staff.role = 'dev'`** e non da righe modificabili.

## 1.1 Vincolo trasversale: conservazione integrale dei dati (criterio di BLOCCO)
**Ribadito dal proprietario (direttive dell'8 dicembre):** tutti gli utenti già creati, tutte le atlete già inserite e **tutti i dati presenti** devono restare intatti, in **ogni** fase (sviluppo, migrazione, attivazione, rollback, pulizia). Non è negoziabile e **ferma la fase** se non si può dimostrare.
- **Da preservare** (elenco non limitativo): account (identificativi, credenziali, stato), atlete e anagrafiche, partite, risultati, convocazioni, formazioni, dati federali, allenamenti, presenze, assenze, registri storici, certificati e file, schede, test fisici, pronostici, Scout e Live Score, trasferte, rubriche, link alle famiglie, storici, documenti, impostazioni.
- **Divieti:** non cancellare, ricreare, duplicare o sovrascrivere account o atlete · non rigenerare identificativi · non azzerare tabelle o registri · non adattare retroattivamente i dati al nuovo modello · non eliminare dati perché una persona perde un'autorizzazione · nessun seed o reset su dati reali · nessuna prova di interfaccia o di scrittura sul database reale · **un backup non autorizza operazioni distruttive**.
- **Che cosa fa (e non fa) questa proposta ai dati esistenti:** M1 crea solo oggetti nuovi; M2 **scrive solo nelle tabelle nuove**; nessuna riga di `staff`, `athletes` o di altre tabelle viene riscritta, tranne **un solo punto da approvare esplicitamente (N-6)**: dall'attivazione (M6) e nel rientro si scrive **`allowed_pages`** (campo di permesso, non identificativo né credenziale) per tenere la proiezione prudente; **non** si toccano identificativi, credenziali, `allowed_teams`, `hidden_from_admins`.
- **Prima di una migrazione (obbligatorio):** (1) backup verificabile e procedura di ripristino documentata; (2) conteggi e **identificativi tecnici di riferimento** di ogni tabella e degli oggetti di storage (nessun dato personale: solo conteggi e impronte degli elenchi di id); (3) integrità referenziale, file e collegamenti allo storage; (4) **prova a secco** e piano di rientro; (5) **fermarsi** se non si può dimostrare che la fase preserva i dati.
- **Dopo una migrazione (obbligatorio):** (1) confronto dei conteggi prima/dopo per tutte le tabelle interessate; (2) identificativi esistenti **invariati**; (3) relazioni, file e riferimenti allo storage; (4) nessun dato cancellato, duplicato o alterato; (5) **rapporto delle differenze**; (6) **se emerge una differenza non prevista, la fase si interrompe e il nuovo sistema non si attiva**.
- **Privacy:** i rapporti usano conteggi e identificativi tecnici minimizzati, mai elenchi di dati personali delle atlete.
- **Artefatto di B1:** *prova di conservazione dei dati* (script di sola lettura che produce i conteggi e le impronte prima/dopo e il rapporto delle differenze).

## 2. Situazione attuale (verificata)
- `staff`: `role` (`dev`/`admin`), `allowed_pages` (12 chiavi), `allowed_teams` (`u14u15`, `minivolley`), `hidden_from_admins`, `must_change_password`.
- **Punto unico** per le pagine: `requireStaffPage(pagina)` in `src/lib/auth/guard.ts`: (1) sessione valida; (2) la pagina esiste per la squadra attiva (`isPageAvailableForTeam`, regola Minivolley valida anche per il Developer); (3) Developer → passa; (4) altrimenti legge **dal database a ogni richiesta** (mai dal cookie) `allowed_pages` e reindirizza a `/admin` se manca. Il record è memoizzato per richiesta (`getOwnStaff`).
- **Squadra:** `resolveActiveTeam` limita la squadra attiva a `allowed_teams` (anche con cookie vecchio); `requireTeam`/`canUseTeam` si usano in più dove un'azione riceve una squadra come parametro (Allenamenti, Presenze).
- **54 file nominano** `requireStaffPage` (circa 50 lo usano: uno è la definizione in `guard.ts`, uno — `SectionTour` — lo cita solo in un commento): **11 layout di sezione** (allenamenti, partite, presenze, schede, test fisici, scout, live score, pronostici, trasferte, staff, guida), ~16 file di azioni, 7 API di esportazione, le pagine **Assenze** e **Certificati** (guardate pagina per pagina, non dal layout), `/tabellone` e i controlli di accesso di Scout e Trasferte (`lib/scout/access.ts`, `lib/scout/server.ts`, `lib/trips/access.ts`).
- Il Developer-only si ottiene con `requireDev()`: **modifica e eliminazione di account** (`updateStaffAction`, `deleteStaffAction`), Centro di controllo, Manutenzione, Modalità prova, Schede atlete. **Attenzione (verificato l'8 dicembre): la *creazione* di un account (`createStaffAction`) richiede solo la pagina «staff», NON `requireDev()`**; la pagina Staff mostra il modulo «Nuovo account admin» a chiunque abbia «staff», e un nuovo Admin riceve «staff» di default (`DEFAULT_NEW_ADMIN_PAGES`). Oggi 1 Admin su 10 ha «staff». Vedi `RAPPORTO-CONSOLIDAMENTO-HANDOVER.md` §4 (C1) e §3.3 (N-1).
- **Categoria (U14/U15) non è un permesso oggi**: non esiste limite per categoria.
- **Le notifiche push allo staff** scelgono i destinatari con `allowedPages` (`lib/push.ts`).
- **Punto a favore:** i permessi si leggono già dal database a ogni richiesta, quindi una modifica vale subito. La V2 mantiene questo comportamento.

---

## 3. Verifica delle dipendenze tra permessi e funzioni
Ho cercato nel codice tutti i punti in cui una funzione dipende da un permesso **diverso** da quello della sua pagina, o dove un'azione fa più cose insieme. Sono questi (con cosa farebbe la V2):

| # | Dove (file) | Oggi | Problema | Gestione V2 |
|---|---|---|---|---|
| 1 | `admin/assenze/*` e `assenze/link` | protette da **«partite»** | Assenze e Link famiglia non hanno permesso proprio | funzioni **Assenze** e **Link famiglia** indipendenti; la migrazione le dà a chi ha «partite» (nessun cambio), poi il Developer le separa **persona per persona** |
| 2 | `assenze/link/page.tsx:133` | mostra i **numeri di telefono** se l'account ha **«trasferte»** | una pagina di «partite» dipende da «trasferte» | funzione **Rubrica genitori** (vedere): decide la visibilità dei numeri ovunque (la migrazione la dà a chi ha «trasferte») |
| 3 | `certificati/page.tsx:152` | idem: numeri visibili con «trasferte» | «Avvisa il genitore» via WhatsApp dipende da un permesso diverso | stessa regola: Rubrica genitori «vedere» (senza, il pulsante non compare) |
| 4 | `partite/[id]/page.tsx:39,44` | scorciatoie **Scout** e **Trasferta** nella partita solo con «scout»/«trasferte» | dipendenza incrociata già gestita in pagina | V2: stessa logica ma con le funzioni (Scout vedere, Trasferte vedere) |
| 5 | `trasferte/[matchId]/page.tsx:85` | apre la partita solo con «partite» | idem | Partite «vedere» |
| 6 | `api/partite/[id]/convocazioni/pdf` e `formazioni/pdf` | richiedono **«partite»** | il PDF delle formazioni segue «partite», non «scout» | Convocazioni «esportare» / Formazioni «esportare» |
| 7 | `partite/actions.ts → saveCallUpsAndLineupAction` | **un'unica azione** salva convocate **e** formazioni (e può avvisare le famiglie) | con permessi separati si rischia una scrittura parziale | **tutto o niente**: si verifica ciò che cambia **prima** di scrivere; se manca un permesso necessario l'intera operazione è rifiutata con il nome del permesso mancante (§3.2) |
| 8 | `api/certificati/[athleteId]/foto` | «certificati» | accesso alla foto per atleta (rischio di scavalcare la categoria) | Certificati «vedere» **+ controllo della categoria dell'atleta** |
| 9 | `api/livescore/route.ts` | «livescore» | — | Live score vedere/modificare |
| 10 | `lib/scout/access.ts`, `lib/trips/access.ts` | «scout» / «trasferte» | accessi dedicati per le API | stesse funzioni, con categoria della partita |
| 10b | `app/tabellone/page.tsx` (senza chiave) | `requireStaffPage("scout")` | la scorciatoia al tabellone per lo staff segue «scout»; `/tabellone/[chiave]` si raggiunge **con la chiave segreta**, senza account | Scout «vedere» per la scorciatoia; la chiave resta com'è |
| 10c | `lib/scout/server.ts` (`withScoutStore`) | `requireStaffPage("scout")` | accesso al deposito dello Scout per tutte le API Scout | Scout «vedere/modificare» secondo il verbo della richiesta |
| 11 | `lib/push.ts` | destinatari delle notifiche staff = chi ha la pagina | dipende da `allowedPages` | destinatari = chi può **vedere** quella funzione per quella squadra (calcolo con la stessa funzione `can`); non è un permesso da concedere |
| 12 | `admin/page.tsx` (dashboard) | blocchi e scorciatoie filtrati con `allowedPages` + regole di squadra | la dashboard ricalcola i permessi da sola | la dashboard riceve dal server l'elenco delle capacità (stessa funzione) |
| 13 | `components/layout/AdminHeader.tsx` | voci del menu filtrate con `allowedPages` | duplica la regola | stesso elenco di capacità |
| 14 | `components/tour/steps.ts`, `admin/guida/page.tsx` | tour e Guida filtrati con `allowedPages` | idem | stesso elenco di capacità (Guida sempre visibile) |
| 15 | `admin/atlete` (Schede atlete) | `requireDev` | un hub che aggrega funzioni di permessi diversi | resta **solo Developer** finché non si decide; le sezioni, se aperte ad altri, usano le funzioni (Presenze, Test, Certificati, Link famiglia) |
| 16 | **Anagrafica atlete** | dentro «presenze» | chi gestisce le presenze gestisce anche l'anagrafica | funzione **Atlete (anagrafica)** a parte; la migrazione la dà a chi ha «presenze» |
| 17 | Test fisici / Presenze / Certificati leggono i **nomi delle atlete** | nessun controllo ulteriore | vedere un test mostra il nome | il nome dell'atleta resta visibile dove serve a quella funzione (non è un permesso Atlete): decisione presa e documentata |
| 18 | Notifiche push (famiglie, staff, invii manuali) | partono dalle azioni con interruttore (tranne `deleteTraining`, che avvisa sempre) | oggi chi può salvare può anche notificare | tre operazioni distinte, controllo **sul server prima dell'invio** (§3.1); la migrazione dà «notificare» a chi ha la pagina: nessun invio in più |
| 19 | `centro-controllo/actions.ts → updateStaffPermissionsAction` | `requireDev` | — | resta Developer; sostituita da «Gestione accessi» a sistema attivo (**non toccata ora**) |
| 20 | Regola **Minivolley** (`PAGES_UNAVAILABLE_FOR_MINIVOLLEY`) | codice, vale anche per il Developer | non è un permesso | **resta nel codice** e viene applicata **dopo** il calcolo dei permessi |
| 21 | `admin/staff/actions.ts → createStaffAction` | pagina «staff» (non `requireDev`) | chi ha «staff» può creare account Admin con tutte le squadre e le pagine predefinite, anche se egli stesso ne ha meno (**escalation**, preesistente) | **decisione consolidata (N-1 risolto): la creazione è del Developer.** La migrazione **non** concede mai la creazione; **correzione del codice prevista in B4 (`requireDev()` in `createStaffAction`) e inclusa nei test di autorizzazione; NON applicata ora**. Vedi «Account che perdono la capacità di creare account» in §7 |
| 22 | `api/trasferte/[matchId]/pdf` | pagina «trasferte» (`requireTripAccess`: pagina + partita U14·U15 + squadra consentita) | il catalogo non rappresentava l'esportazione | **Trasferte · esportare** (approvato): oltre ai vincoli di oggi (account valido, squadra in `allowed_teams`, funzione esistente per la squadra, partita U14·U15) serve l'ambito della **categoria della partita**; vedi §3.3 |
| 23 | `api/presenze/atlete/csv` | pagina «presenze» + **squadra attiva del cookie** | export dell'anagrafica atlete senza filtro di categoria; con permessi individuali basterebbe «Presenze · esportare» | **Atlete · esportare** (approvato) con **filtro di categoria obbligatorio per record**; vedi §3.3 |
| 24 | `allenamenti/actions.ts → setOccurrencePlan` e pagina `allenamenti/scheda/[ruleId]/[date]` | pagina «allenamenti» | la pagina legge l'elenco e il contenuto delle schede collegabili senza la pagina «schede» | **dipendenza incrociata documentata**: resta dentro *Allenamenti* (nessun «Schede · vedere» richiesto), così la migrazione non toglie né aggiunge nulla |

**Conclusione della verifica:** le dipendenze sono poche e tutte conosciute (e i punti da convertire sono più di quelli che nominano `requireStaffPage`: vedi `INVENTARIO-ACCESSI.md`). Gli unici punti che richiedono una decisione di comportamento sono #7 (salvataggio combinato), #8 (categoria e foto), #17 (nomi) e #18 (notifiche): sono nelle «Decisioni aperte» (§14). Nessuna richiede di cambiare la logica dei motori Scout/Live score.

---

### 3.3 Le due esportazioni aggiunte al catalogo (decisione del proprietario, 8 dicembre)
**Trasferte · esportare — PDF della trasferta** (`/api/trasferte/[matchId]/pdf`)
- Richiede il permesso **Trasferte · esportare** (non basta «vedere»).
- Restano **tutti i vincoli superiori** di oggi: sessione valida e account esistente; funzione disponibile per la squadra (le trasferte sono **solo U14·U15, anche per il Developer**); squadra della partita compresa in `allowed_teams`; partita esistente.
- **Nuovo:** l'ambito deve coprire la **categoria della partita** (una persona limitata a U14 non esporta la trasferta di una partita U15; partita senza categoria → solo con «tutta U14·U15»). La squadra e la categoria si ricavano **dal record**, mai dal client o dal cookie.
- **Nessun ampliamento di accesso ai dati:** il contenuto è già circoscritto alla singola partita (verificato in `tripPdf.ts`): mezzi di *quella* trasferta, nomi delle sole atlete assegnate ai mezzi o convocate non collocate, ritrovo; i numeri degli autisti compaiono solo con l'opzione `?numeri=autisti` (comportamento di oggi: nessun nuovo permesso richiesto per quell'opzione, da confermare in B0). Nessun dato di altre squadre o ambiti.
- **Prova di progettazione:** `authorizeTripPdf` (prototipo): altra categoria → no; solo «vedere» → no; squadra fuori da `allowed_teams` → no; senza categoria → solo squadra intera; Minivolley → no anche per il Developer.
**Atlete · esportare — CSV dell'anagrafica** (`/api/presenze/atlete/csv`)
- Richiede **Atlete · esportare** (oggi basta la pagina «presenze»). La migrazione lo concede a chi ha «presenze» (nessun cambio).
- **Filtro di categoria obbligatorio, per record:** squadra e categoria si leggono **dal record dell'atleta**; non basta la squadra attiva del cookie (oggi il file esporta **tutte** le atlete della squadra attiva senza filtro). Limitato a U14 → nessuna U15 e viceversa; **atlete senza categoria verificabile escluse** per chi è limitato; ambito `u14u15` → intera squadra U14·U15; U14 e U15 separati ≠ squadra intera; Minivolley → solo con ambito `minivolley` (le atlete del Minivolley non hanno categoria, normale). Nessun permesso di esportazione → rifiuto, non un file vuoto.
- **Campi e formato invariati:** colonne `Nome e cognome, Numero di maglia, Categoria, Gruppo, Attiva, Note`; si filtrano solo i **record**, non si aggiungono né si tolgono colonne (senza approvazione).
- **Prove di progettazione** (già nel prototipo, `filterAthletesForExport` + prova che l'intestazione coincide con quella del codice di oggi): U14 / U15 / squadra intera / due categorie separate / Minivolley / senza permesso / «vedere» o «Presenze · esportare» non bastano / Developer.

### 3.1 Notifiche: tre operazioni diverse (verificato nel codice)
Le notifiche **non sono un'unica operazione**. Oggi (`lib/push.ts` e le azioni che la usano):

| # | Operazione | Dove parte oggi | Controllo di oggi | Regola nel nuovo sistema |
|---|---|---|---|---|
| N1 | **Avvisi alle famiglie / iscritti** (`notifyCalendarChange`, per squadra) | `saveMatch`, `saveMatchResult`, `deleteMatch` (interruttore «Invia notifica»); azioni ufficiali della federazione (`apply`, `refresh`: interruttore); `saveCallUpsAndLineup` (interruttore, solo se cambiano le convocate); `saveTraining`, salta/ripristina data, variazione data (interruttore); **`deleteTraining`: avvisa SEMPRE, senza interruttore** | solo la pagina («partite» / «allenamenti») | l'invio richiede **«Notificare» sulla funzione** (Partite, Convocazioni, Allenamenti) **per la squadra e la categoria del dato**, **controllato sul server prima dell'invio**. Senza il permesso l'interruttore non compare e, se forzato, l'operazione è rifiutata (non si salva senza dirlo) |
| N2 | **Avvisi automatici allo staff** (`notifyStaffChange`: «scheda assegnata», «nuova scheda creata») | `setOccurrencePlan`, `createPlan` | chi **scatena** l'avviso ha la pagina «allenamenti»/«schede»; i **destinatari** sono chi ha quella pagina per la squadra (o è Developer) | lo scatena chi ha il permesso sull'azione (non serve «Notificare»: è una conseguenza, non un invio scelto); i **destinatari** = chi può **vedere** quella funzione per quella squadra (e categoria, dove c'è). Nessun destinatario non autorizzato |
| N3 | **Invio manuale** (`sendManualNotificationAction`: «tutti gli iscritti U14·U15», «tutto il Minivolley», «tutti gli Admin») | Centro di controllo | `requireDev` (solo Developer) | **resta solo Developer**, non delegabile (decisione da confermare, §14); il Developer sceglie ogni volta il pubblico |

**Regole comuni.** (1) Il controllo del permesso avviene **sul server, prima** di costruire l'avviso. (2) La **migrazione conserva il comportamento di oggi**: chi ha la pagina riceve «Notificare» sulle funzioni collegate, quindi **nessun invio in più e nessun destinatario in più o in meno**. (3) La modalità prova e le chiavi mancanti continuano a bloccare l'invio come oggi. (4) **Punto da decidere:** `deleteTraining` oggi avvisa **sempre**. Con i permessi individuali chi può eliminare ma non notificare: o **elimina senza avviso** (l'interfaccia lo dice) oppure **non può eliminare**. Consiglio: elimina senza avviso (il permesso «Eliminare» non deve dipendere da «Notificare»); resta identico per chi ha entrambi.
**Prove:** per ogni operazione N1/N2/N3, con e senza permesso, per squadra e categoria giusta e sbagliata: **nessun invio** senza permesso, **destinatari** esattamente quelli attesi (confronto con il sistema attuale in ombra), nessun invio in modalità prova.

### 3.2 Salvataggio combinato Convocazioni + Formazioni: tutto o niente
Oggi `saveCallUpsAndLineupAction` salva **insieme** le convocate (`updateMatch`) e le formazioni (`saveMatchLineup`) e, se richiesto, avvisa le famiglie. Con permessi separati si evitano le scritture parziali così:
1. Il server **calcola che cosa è cambiato davvero** (convocate: confronto con quelle salvate; formazioni: confronto con quelle salvate, a parità di normalizzazione).
2. Serve il permesso **solo per le parti che cambiano**: Convocazioni · modificare per le convocate; Formazioni · modificare per le formazioni; Convocazioni · notificare se si chiede l'avviso.
3. **Si verifica tutto prima di scrivere.** Se manca anche un solo permesso necessario, l'**intera operazione è rifiutata**, con il messaggio che dice **quale autorizzazione manca** («Per modificare anche le formazioni serve Formazioni: modificare»). **Nessuna parte viene scritta.**
4. Se cambia una sola parte e c'è il suo permesso, si scrive **solo quella parte** (l'altra non viene riscritta, neppure con lo stesso contenuto).
5. Se non cambia nulla: nessuna scrittura.
**Nota (pre-esistente):** le due scritture di oggi sono consecutive, non atomiche: se la seconda fallisce, la prima resta. È un aspetto di robustezza **già presente**, non introdotto dai permessi; si valuta in B4 se il repository permette di renderle atomiche.
**Prove (16 combinazioni di permessi × modifiche, più i casi del consulente):** (convocate cambiate? formazioni cambiate? permesso convocazioni? permesso formazioni?) → esito atteso; per ogni rifiuto si verifica **zero scritture** sul database di prova. Sono già verificate sul prototipo (`authorizeCombinedSave`: tutte le 64 combinazioni con l'avviso), e saranno ripetute sull'azione vera in B6.


## 4. Modello (concetti)
**Persona × Funzione × Azione × Ambito**, sei azioni. **Togliere un permesso significa non concederlo.** Non esiste, in questa versione, un divieto esplicito né una tabella di eccezioni: se in futuro servissero eccezioni esplicite, andrebbero valutate e approvate a parte, con una necessità concreta.
- **Funzione (resource):** `allenamenti, partite, convocazioni, formazioni, assenze, link_famiglia, presenze, atlete, schede, test_fisici, certificati, scout, live_score, pronostici, trasferte, rubrica, staff, guida` (18). *«Gestione accessi» e «Sistema» non sono funzioni assegnabili: sono sempre e solo del Developer.*
- **Azione:** `view, create, update, delete, export, notify`. **Non tutte le coppie esistono:** il **catalogo** (documento «Gestione accessi», §3; **63 coppie**: le 61 iniziali più *Trasferte · esportare* e *Atlete · esportare*, approvate dal proprietario l'8 dicembre) elenca le azioni sensate di ogni funzione; le altre sono *non applicabili* e non si possono concedere. Il catalogo è **verificato contro le azioni reali del sito** (§9).
- **Ambito (per permesso):** `u14u15` = **tutta la squadra, compresi i dati senza categoria** (esplicito) · `U14` · `U15` (solo quella categoria) · `minivolley`. L'ambito sta **sulla riga di permesso**. **Due righe U14 e U15 non equivalgono a `u14u15`.**
- **Persona:** `staff` come oggi. `allowed_teams` **resta** (squadre accessibili: ogni ambito concesso deve essere compreso). `hidden_from_admins` **resta** (attributo, non permesso). La qualifica («Allenatore», «Segreteria»…) è una **descrizione libera e facoltativa**, senza alcun effetto.
- **Calcolo** `can(persona, funzione, azione, squadra, categoria)`:
  1. Sessione valida e persona esistente (come oggi, `requireStaff`).
  2. **La funzione non esiste per quella squadra** (regola Minivolley, in codice) → no, **anche per il Developer**. Vale per Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati **e per quelle che ne dipendono oggi** (Convocazioni, Formazioni, Assenze, Link famiglia, Rubrica), che **oggi non esistono per il Minivolley e restano così**: l'indipendenza dei permessi di Assenze e Link famiglia (dopo la verifica) vale **solo per U14·U15**, non le rende disponibili al Minivolley.
  3. **Developer → sì.**
  4. Altrimenti: esiste una riga della persona per (funzione, azione) il cui ambito copre il dato: `u14u15` copre ogni dato della squadra (anche senza categoria); `U14`/`U15` coprono **solo** i dati con quella categoria; `minivolley` copre il Minivolley.
  5. **Dato senza categoria, o con categoria non verificabile → solo un permesso `u14u15` lo copre.** Mai accessibile a una persona limitata a una categoria.
- **Dove la categoria è verificabile:** partite e funzioni legate alla partita (Convocazioni, Formazioni, Scout, Pronostici, Trasferte: `matches.category`); atlete e funzioni legate all'atleta (Atlete, Test fisici, Certificati, Link famiglia, Rubrica: `athletes.category`). **Non verificabile:** Allenamenti, Schede, Presenze (sedute), Live Score, Assenze, Staff, Guida → **solo squadra intera** (non si inventano filtri). La regola vale **ovunque**: pagine, API, **PDF, foto dei certificati, identificativi diretti** (la categoria si ricava **dal dato richiesto**, mai dal client) e azioni del server.

## 5. Tabelle proposte (da approvare — NON eseguite)
**Due tabelle**, **senza ruoli e senza gruppi**. RLS attiva senza policy (come le altre 22: accesso solo dal server con la chiave di servizio), nessun dato personale aggiunto, nessuna colonna esistente toccata. Da riportare anche in `supabase/schema.sql`.

```sql
-- NON ESEGUIRE: proposta. Il tipo di staff.id va confermato con lo schema reale (uuid).

-- Un permesso = una riga: (persona, funzione, azione, ambito).
create table if not exists staff_permissions (
  staff_id uuid not null references staff(id) on delete cascade,
  resource text not null check (resource in (
    'allenamenti','partite','convocazioni','formazioni','assenze','link_famiglia','presenze','atlete','schede',
    'test_fisici','certificati','scout','live_score','pronostici','trasferte','rubrica','staff','guida')),
  action text not null check (action in ('view','create','update','delete','export','notify')),
  scope text not null check (scope in ('u14u15','U14','U15','minivolley')),
  created_by uuid,                                   -- chi l'ha concesso (nessuna chiave esterna: vedi sotto)
  created_at timestamptz not null default now(),
  primary key (staff_id, resource, action, scope),
  constraint staff_permissions_category_ok check (   -- la categoria si limita solo dove il dato la contiene
    scope not in ('U14','U15') or resource in (
      'partite','convocazioni','formazioni','scout','pronostici','trasferte',
      'atlete','test_fisici','certificati','link_famiglia','rubrica'))
);
-- «Funzione inesistente per il Minivolley» e «coppia non applicabile» restano nel codice (cambiano più spesso) e si controllano nel salvataggio.

-- Cronologia: SOLO AGGIUNTA e SENZA chiavi esterne verso `staff` (vedi la verifica qui sotto).
create table if not exists permission_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,                 -- chi ha fatto la modifica (identificativo conservato anche se l'account sparisce)
  actor_label text,              -- nome mostrato al momento dell'evento
  subject_staff_id uuid,         -- a chi si riferisce
  subject_label text,
  kind text not null check (kind in (
    'permissions.saved','permissions.copied','permissions.restored','migration.generated',
    'account.created','account.deleted','mode.changed','rollback.prepared','rollback.executed')),
  copied_from uuid,              -- solo per 'permissions.copied'
  before_snapshot jsonb,         -- istantanea COMPLETA prima: {"grants":["partite:view:u14u15", ...], "legacy":{"pages":[...],"teams":[...]}}
  after_snapshot  jsonb          -- istantanea COMPLETA dopo
);
create or replace function permission_audit_log_immutable() returns trigger language plpgsql as $$
begin raise exception 'permission_audit_log è in sola aggiunta'; end $$;
create trigger permission_audit_log_no_change before update or delete on permission_audit_log
  for each row execute function permission_audit_log_immutable();
create trigger permission_audit_log_no_truncate before truncate on permission_audit_log
  for each statement execute function permission_audit_log_immutable();

-- Alla cancellazione di un account si scrive l'ULTIMA istantanea, PRIMA che le righe di permesso spariscano (cascade).
create or replace function staff_delete_audit() returns trigger language plpgsql as $$
begin
  insert into permission_audit_log(subject_staff_id, subject_label, kind, before_snapshot)
  values (old.id, old.full_name, 'account.deleted', jsonb_build_object(
    'role', old.role,
    'grants', coalesce((select jsonb_agg(resource||':'||action||':'||scope order by resource, action, scope) from staff_permissions where staff_id = old.id), '[]'::jsonb),
    'legacy', jsonb_build_object('pages', to_jsonb(old.allowed_pages), 'teams', to_jsonb(old.allowed_teams))));
  return old;
end $$;
create trigger staff_delete_audit_trg before delete on staff for each row execute function staff_delete_audit();

create index if not exists permission_audit_log_subject_idx on permission_audit_log(subject_staff_id, at desc);
alter table staff_permissions enable row level security;
alter table permission_audit_log enable row level security;
```
*(I nomi delle colonne di `staff` — `full_name`, `role`, `allowed_pages`, `allowed_teams` — sono stati **controllati su `supabase/schema.sql`** (un nome sbagliato in questo trigger farebbe fallire ogni eliminazione di account); in B1 si ricontrolla con lo schema reale del database.)*

### 5.1 Verifica concreta: chiavi esterne `ON DELETE SET NULL` e registro immutabile
**Il problema esiste.** La versione del 8 dicembre mattina aveva `actor_id`/`subject_staff_id` con `references staff(id) on delete set null` **e** un trigger che vieta ogni `UPDATE`/`DELETE` sul registro. Quando si elimina un account, PostgreSQL esegue la **azione referenziale** `SET NULL`, cioè un **UPDATE** sulle righe del registro: il trigger scatta e **l'eliminazione dell'account fallisce**.
**Provato** (non sul database vero) su un Postgres in memoria (PGlite), script `scripts/permissions-v2/prova-registro-pglite.mjs`:
| Schema | Eliminare un account con righe nel registro | UPDATE / DELETE / TRUNCATE sul registro |
|---|---|---|
| FK `ON DELETE SET NULL` + trigger (versione precedente) | **ERRORE** «permission_audit_log è in sola aggiunta»; l'account resta | bloccati |
| **Senza FK** + trigger + istantanea alla cancellazione (questa versione) | **riuscita**; il registro conserva le righe e aggiunge `account.deleted` con le ultime istantanee | **bloccati** (anche `TRUNCATE`) |
**Soluzione adottata:** nessuna FK dal registro verso `staff` (gli identificativi restano come valori, più il nome al momento dell'evento, quindi la storia è leggibile anche dopo l'eliminazione); trigger `BEFORE DELETE` su `staff` che scrive l'ultima istantanea **prima** della cascata; blocco anche di `TRUNCATE`. Anche `staff_permissions.created_by` è senza FK (stesso motivo, e la tabella non deve dipendere dalla vita dell'autore). **Garantisce:** cronologia immutabile · eliminazione degli account senza errori · storia conservata · nessuna informazione persa per ricostruire una configurazione. *Limite:* un superutente del database può sempre eliminare i trigger: la protezione è contro il codice dell'applicazione e gli errori, non contro chi ha il controllo totale del database (per quello c'è il backup).

### 5.2 Il trigger su `staff` agisce da M1, qualunque sia l'interruttore — e l'annullamento ha un ordine
- **Conseguenza da dire chiaramente:** il trigger `staff_delete_audit_trg` è un oggetto del database **attivo appena creato (M1)**, non dipende da `permissions_v2_mode`. Quindi, già in M1, **eliminare un account scrive una riga nel registro**. Il sito, per il resto, si comporta come oggi, ma **«con `off` tutto è identico a oggi» non è vero per l'eliminazione degli account**: da M1 cambia (in modo solo aggiuntivo) e **portare l'interruttore a `off` non lo annulla**. Si annulla solo con lo SQL di annullamento.
- **Ordine obbligatorio dell'annullamento** (lo SQL di annullamento di B1 lo seguirà): **(1)** `drop trigger staff_delete_audit_trg on staff;` **(2)** `drop function staff_delete_audit();` **(3)** poi `drop table staff_permissions;` e `drop table permission_audit_log;`. **Provato** (scenario C della prova locale): se si eliminano le tabelle lasciando il trigger, **ogni eliminazione di account fallisce** («relation permission_audit_log does not exist»); con l'ordine corretto riesce.
- La prova locale usa i nomi reali delle colonne e un Postgres in memoria; non tocca Supabase.

**Interruttore di attivazione:** nessuna nuova colonna; tabella esistente `app_settings`: `permissions_v2_mode` = `off` · `shadow` · `canary` (solo per gli account elencati in `permissions_v2_staff`, che devono essere **account di prova**) · `on`.
**Il Developer non compare** in `staff_permissions`: i suoi privilegi derivano da `staff.role`.
**Descrizione libera** (qualifica): colonna facoltativa `staff.description` (testo ≤ 60, nessun effetto) oppure nessuna: si decide in B0.
**`staff.allowed_pages`** resta ma **non governa più** dopo l'attivazione; **`allowed_teams`** e **`hidden_from_admins`** restano in uso.

## 6. Come leggere i permessi (prestazioni)
Una sola lettura per richiesta, come oggi: `staff` + le righe di `staff_permissions` della persona (una query, memoizzata per la durata della richiesta, come `getOwnStaff`). Nessuna modifica al cookie di sessione, che **non** contiene permessi: una modifica, una revoca o l'eliminazione di un account valgono **alla richiesta successiva**.

## 7. Migrazione (a fasi, reversibile, con prova di equivalenza)
Schema «**espandi → ombra → commuta → (eventualmente) contrai**». **Il nuovo sistema non crea nulla da solo: copia ciò che esiste.**

**M0 — Prima di tutto (nessuna scrittura):** copia di sicurezza fresca `.vlbackup` e verifica che si apra; lettura e conteggio di `staff`, `allowed_pages`, `allowed_teams`, `hidden_from_admins` (solo numeri).

**M1 — Espandi (richiede la tua approvazione):** creare le 2 tabelle, la funzione e i trigger sopra. **Nessun dato esistente viene toccato.** Con `permissions_v2_mode = off` i **permessi** si comportano esattamente come oggi; **unica differenza:** il trigger su `staff` è attivo da subito e, eliminando un account, scrive una riga nel registro (§5.2); l'interruttore non lo disattiva.

**M2 — Generare le righe (idempotente):** per ogni Admin, da `allowed_pages` e `allowed_teams`: ogni pagina concessa → **le azioni del catalogo** su tutte le funzioni collegate, **ambito = squadra intera** (`u14u15`/`minivolley`); nessun limite di categoria (come oggi); nessuna riga per le funzioni inesistenti nel Minivolley. Account, password, `allowed_pages`, `allowed_teams`, `hidden_from_admins`: **non toccati**. Deterministico e rilanciabile. Per ogni persona si scrive nel registro `migration.generated` con l'istantanea **dei vecchi campi** (`legacy`) e delle nuove righe.

**M3 — Prova di equivalenza (obbligatoria prima di commutare):** script di sola lettura che confronta, per **ogni Admin × funzione × squadra × categoria × azione**, la decisione di oggi con quella del nuovo. **Richiesto: 0 differenze.** Il prototipo l'ha già dimostrato in teoria (4.423.680 controlli; catalogo verificato contro le azioni reali, §9); M3 lo ripete **sul database reale**. Non basta da solo: vedi §12.

**M4 — Ombra (`shadow`):** il sito decide ancora col sistema attuale; il nuovo è calcolato in parallelo e **ogni differenza è registrata** (solo funzione e azione). Una settimana di uso reale. **Durante l'ombra la vecchia matrice del Centro di controllo si congela** (accordo), altrimenti si creano differenze finte; la doppia scrittura richiederebbe di toccare un'azione del server ed è da approvare a parte.

**M5 — Canarino (`canary`):** decide il nuovo **solo per account di prova** (mai per persone reali). Si eseguono le prove di sicurezza (§12) e la **prova di rientro a secco** (§8) sull'anteprima.

**M6 — Attivazione (`on`):** **prima**: prova di rientro a secco su tutti gli account reali, rapporto approvato dal proprietario, istantanee esportate. **Poi** si commuta. Da quel momento il salvataggio in «Gestione accessi» aggiorna **nella stessa operazione** anche `allowed_pages` con la **proiezione prudente** (§8), così il vecchio campo non è mai più ampio dei nuovi permessi. **Si scrive solo `allowed_pages`**: `allowed_teams` **non si modifica** (resta in uso anche dal nuovo sistema, dove ogni ambito deve stare dentro le squadre della persona).

**M7 — Contrai (facoltativa, approvazione separata):** togliere dal codice l'uso della vecchia `allowed_pages`; nessuna cancellazione di dati. Non prima di una stagione.

**Corrispondenza M ↔ B (migrazione ↔ sviluppo):** B1 prepara i materiali di M0–M3 · B2 approva M0–M2 · B3 esegue M0–M3 · B4 scrive il codice per `shadow` · B5 la pagina · B6 le prove con account di prova (prima di M5) · B7 = M4 ombra → M5 canarino → M6 attivazione · B8 = M7.

**Account che perdono la capacità di creare account (da comunicare prima di M2).** Oggi la creazione è possibile a chi ha la pagina «staff»: **1 Admin su 10** (la configurazione F, anonima) e ogni nuovo Admin la riceve di default. La migrazione **non** concede mai la creazione (riservata al Developer). Prima di M2 si documenta **quali account** la perderebbero (oggi: uno) e **come il Developer gestirà le esigenze operative** (il Developer crea gli account su richiesta; nessuna richiesta automatica nel sistema). Nessun account viene modificato, ricreato o eliminato; la persona conserva la visualizzazione dell'elenco Staff.
**N-6 (da approvare esplicitamente): scrittura di `allowed_pages`.** L'unica operazione che tocca righe esistenti di `staff` è la **proiezione prudente** di `allowed_pages` (M6 e rientro). È un campo di permesso, non un'identità; non cambia identificativi, credenziali o `allowed_teams`. Va approvata come **modifica ai permessi reali**, separatamente da M1–M3.

**Compatibilità durante M4–M6:** `requireStaffPage(pagina)` **continua a esistere**: internamente chiama la nuova funzione con (funzione, `view`) corrispondente; le 54 chiamate non cambiano tutte insieme. **Ma i punti da convertire sono più di 54:** vedi `INVENTARIO-ACCESSI.md` (27 file leggono `allowedPages`, quattro API hanno un controllo proprio).

## 8. Rollback senza ampliare gli accessi
**Il rischio (criticità principale).** Dopo l'attivazione, riportare solo `permissions_v2_mode` a `off` farebbe decidere di nuovo `allowed_pages`, che contiene i permessi **di prima**. Chi oggi ha «vedere le partite U15» riotterrebbe **tutte** le partite (anche U14). **Non è accettabile.**

**Principio.** Il rientro **non ripristina mai una copia vecchia** dei vecchi campi: li **ricalcola dai permessi attuali** con una **proiezione prudente**, che **non può essere più ampia** dei permessi di oggi della persona. Le istantanee nel registro **servono a ricostruire e a confrontare**, non a decidere il rientro.

**Proiezione prudente** (implementata e provata nel prototipo, `projectToLegacy`): una pagina del vecchio sistema si concede solo se la persona ha **tutte le azioni del catalogo di tutte le funzioni di quella pagina, su tutta la squadra, per ogni squadra del suo `allowed_teams` su cui la pagina esiste** (il vecchio sistema è «tutto o niente» su tutte le squadre concesse e su tutte le categorie). Nel dubbio la pagina **non** si concede. **Si scrive solo `allowed_pages`; `allowed_teams` resta quello della persona**. Esempio: chi ha entrambe le squadre ma «Presenze» completo solo per U14·U15 **non** riceve la pagina Presenze nel vecchio sistema (la riceverebbe anche per il Minivolley).

**Procedura di rientro (mai automatica, mai «off» da solo):**
1. **Preparazione (sola lettura):** per ogni persona si calcola la proiezione e si **verifica** che nessuna decisione del vecchio sistema (pagina × squadra) sia più ampia di quella del nuovo (stessa prova di proprietà dello script di equivalenza, invertita). **Se anche un solo controllo fallisce, il rientro non parte.**
2. **Rapporto per persona:** «con il rientro perderebbe accesso a: …» (limiti per categoria, azioni parziali, Assenze/Link famiglia separate…). Mostrato al proprietario; nulla si applica finché non lo conferma.
3. **Istantanee:** si scrive nel registro `rollback.prepared` con (a) i permessi nuovi di ogni persona e (b) `allowed_pages` **prima** della sovrascrittura.
4. **Esecuzione, in questo ordine e solo con conferma:** (a) si scrive `allowed_pages` con la proiezione (`allowed_teams` non si tocca); (b) **poi** si porta `permissions_v2_mode` a `off`. Così non esiste mai un momento con «off» e vecchi campi più ampi.
5. **Dopo il rientro** le tabelle nuove restano intatte (nessuna cancellazione): si può riattivare. Chi ha perso accesso per limiti non rappresentabili nel vecchio sistema viene **riabilitato a mano dal Developer** nella vecchia matrice, a scelta consapevole.
6. **Preferenza:** se qualcosa non va, si **corregge in avanti** (modificando i permessi nel nuovo sistema, effetto immediato). Il rientro è l'ultima risorsa.

**Fasi precedenti.** Prima di M6 i vecchi campi **non sono mai stati modificati**: in `shadow` e `canary` (solo account di prova) basta portare a `off` e tutto torna **identico** a oggi, senza ampliare nulla.

| Quando | Come si torna indietro | Effetto |
|---|---|---|
| Prima di M1 | nulla da fare | nessuna modifica |
| M1–M5 | `permissions_v2_mode = off` (immediato); le tabelle restano (si eliminano **solo su tua richiesta**, con lo SQL di annullamento **nell'ordine del §5.2: prima trigger e funzione su `staff`, poi le tabelle**) | sito identico a oggi; nessun ampliamento (i vecchi campi non sono mai stati toccati; i canarini sono account di prova) |
| M6 `on`, rientro | procedura sopra (proiezione + verifica + rapporto + conferma) | accessi **uguali o più stretti**, mai più ampi; rapporto di chi perde che cosa |
| Righe di permesso sbagliate | «Ripristina configurazione precedente» per la persona (dalle istantanee) o correzione in avanti | ripristino della persona |

**Come si verifica (prove automatiche, già in parte nel prototipo):** (1) andata e ritorno: dal sistema tradotto la proiezione dà **le stesse decisioni** di oggi su **tutte** le 4096×3 combinazioni; (2) **proprietà «mai più ampio»** su 6.000 configurazioni modificate casualmente (permessi tolti, ristretti a una categoria, aggiunti), valutata con **le squadre originali della persona**; (2b) il caso «due squadre, Presenze piene solo su U14·U15»; (3) **l'esempio del consulente**: chi aveva tutte le partite e ora vede solo le U15 **non** riottiene le partite U14; (4) a M5 e a M6 una **prova di rientro a secco** sui dati reali (sola lettura) con rapporto.
**Non basta** aver salvato le istantanee: servono la proiezione, la verifica e il rapporto.
**Capacità reali, non solo catalogo (direttive dell'8 dicembre).** La proprietà «mai più ampio» **non** si basa solo sulle coppie del catalogo: si basa sul **manifesto** (`scripts/permissions-v2/manifest.ts`, artefatto di progettazione), che censisce **tutte le 156 superfici** — 52 pagine, 26 API, 78 azioni — con la guardia di oggi (`legacy`) e la regola nuova (`rule`). Per ogni pagina vecchia la proiezione richiede **tutte le capacità reali** che oggi dipendono da quella pagina (`legacyPageCapabilities`).
- Il manifesto censisce almeno: **creazione account** (`createStaffAction`, pagina «staff» oggi → regola `developer`), **PDF trasferte** (`trasferte:export`), **CSV anagrafica atlete** (`atlete:export`), le 8 azioni solo Developer, le personali e le pubbliche, le API con controllo proprio.
- **Il rollback non riapre capacità riservate al Developer:** una pagina vecchia che dà una capacità con regola `developer` **non si proietta mai** (oggi: «staff»). Il rapporto di rientro dice «riservata al Developer».
- **Invariante `ambito concesso ⊆ allowed_teams`:** controllo di validità nel salvataggio e prova (`validatePerson(person, allowedTeams)`).
- **Rapporto di rientro per persona:** tutte le pagine/capacità che perderebbe o che il vecchio modello non può rappresentare (`rollbackLosses`); **nessuna riabilitazione automatica** (A2 resta da confermare).
- **La prova fallisce** se una pagina, API o azione del codice non è nel manifesto o se una regola nomina una coppia fuori dal catalogo (`manifestGaps`, prova di completezza che legge `src/app`).

## 9. Punti da modificare (mappa del lavoro) — nessuno è stato toccato
| Area | Cosa cambia | Quanti punti |
|---|---|---|
| `src/lib/auth/guard.ts` | nuova `can()` / `requirePermission()`; `requireStaffPage` resta, appoggiata alla nuova | 1 file |
| `src/lib/types.ts` | tipi `Resource`, `Action`; `ADMIN_PAGES` resta per compatibilità | 1 file |
| Layout di sezione | da `requireStaffPage(pagina)` a `requirePermission({funzione, view})` | 11 layout (+ pagine Assenze e Certificati) |
| Azioni del server | da pagina a (funzione, azione); vedi tabella sotto | 78 azioni esportate in 24 file (64 dietro una pagina di sezione, di cui `createStaffAction`; 8 solo Developer; 2 personali; 4 pubbliche o di accesso) |
| **Correzione `createStaffAction`** | `requireDev()` al posto di `requireStaffPage("staff")`, con prove di autorizzazione (un Admin con «staff» riceve il rifiuto e **nessuna scrittura**; il Developer crea) — **solo in B4, non applicata ora** | 1 azione |
| API di esportazione | `export` per funzione e categoria | 7 + **4 API con controllo proprio** (foto certificati, PDF convocazioni e formazioni, live score) + accessi Scout/Trasferte |
| Dashboard, menu, tour, Guida, `admin/layout.tsx`, `lib/push.ts` | leggono l'elenco delle capacità dal server | ~8 punti (27 file in tutto leggono `allowedPages`: `INVENTARIO-ACCESSI.md`) |
| `lib/push.ts` | destinatari via `can` | 1 punto |
| Pagina «Gestione accessi» | nuova (assorbe Staff + matrice attuale) | nuova |
| Database | 2 tabelle + trigger + `schema.sql` | 1 migrazione |

**Corrispondenza delle azioni attuali (ognuna richiederebbe questa coppia funzione/azione):**
| File di azioni | Azioni | Funzione · azione |
|---|---|---|
| `allenamenti` | saveTraining (nuovo/modifica), setOccurrencePlan, removeOccurrencePlan, skip/restore/saveOccurrenceOverride | Allenamenti · create/update (+ Schede · view per i collegamenti) · `notify` se si invia l'avviso |
| | deleteTraining | Allenamenti · delete |
| `partite` | saveMatch | Partite · create/update (+ notify) |
| | saveMatchResult | Partite · update |
| | deleteMatch | Partite · delete |
| | saveCallUpsAndLineup | Convocazioni · update (+ notify) **e** Formazioni · update: tutto o niente (§3.2) |
| `partite/official-actions` | apply/confirm/dismiss/restore/refresh/link/update/markFriendly | Partite · update |
| | importOfficialCalendar | Partite · create |
| `presenze` | saveAttendance, saveMiniAttendance | Presenze · create/update |
| | deleteAttendanceSession | Presenze · delete |
| `presenze/atlete` | saveAthlete, setAthleteJersey, bulkCreate | Atlete · create/update |
| | deleteAthlete | Atlete · delete |
| `schede` | createPlan | Schede · create |
| | updateDetails, reorder, removeBlock, resplit (IA) | Schede · update |
| | deletePlan | Schede · delete |
| `test-fisici` | savePhysicalTest, saveTestBatch | Test fisici · create |
| | updateTestSession | Test fisici · update |
| | deletePhysicalTest, deleteSquatJumpSession | Test fisici · delete |
| `certificati` | saveStaffCertificate, removePhoto | Certificati · update (la scheda esiste già: si aggiorna) |
| | clearStaffCertificate | Certificati · delete |
| `trasferte` | vehicles, seats, moveAthlete, tripNotes | Trasferte · create/update; removeVehicle → delete |
| API `trasferte/[matchId]/pdf` | PDF della trasferta | **Trasferte · esportare** (§3.3) |
| API `presenze/atlete/csv` | CSV dell'anagrafica atlete | **Atlete · esportare**, con filtro di categoria obbligatorio (§3.3) |
| `staff` | createStaffAction | **solo Developer**: correzione `requireDev()` in B4 (non applicata ora) |
| `trasferte/rubrica` | saveContacts | Rubrica · create/update |
| `pronostici` | savePrediction | Pronostici · create/update |
| `assenze` | setStaffAbsence, updateMatchReporting, saveReportingRules | Assenze · update |
| `assenze/link` | createFamilyLink, createMissing, rotate | Link famiglia · create/update |
| `scout/pulsantiera`, `scout/diretta` | cue, suoni, silenzio, diretta | Scout · update |
| API Scout/Live | lettura, scrittura, PDF, manuale | Scout · view/update/export; Live score · view/update |
| `staff`, `centro-controllo`, `test-mode` | account, permessi, fonti, modalità prova | **solo Developer** (non cambia) |



## 10. Decisione presa: solo permessi individuali, nessun gruppo
**Decisione del proprietario (8 dicembre 2026, dalla valutazione del consulente):** permessi **esclusivamente individuali**; **nessun gruppo riutilizzabile**; **«Copia permessi»** da un'altra persona, con confronto delle differenze prima del salvataggio e **nessun collegamento permanente** dopo la copia. La qualifica è una descrizione libera e facoltativa, senza effetti. Creazione ed eliminazione degli account restano del Developer.
Conseguenze sul progetto: **due tabelle** (§5), **nessuna tabella di divieti**, calcolo semplice (§4). Se in futuro servissero eccezioni esplicite o gruppi, andrebbero **valutati e approvati a parte**: le righe individuali restano valide in ogni caso.

## 11. Complessità introdotte dal modello (da conoscere prima di approvare)
| # | Complessità | Che cosa significa | Come la teniamo sotto controllo |
|---|---|---|---|
| 1 | **Categoria solo per partite e atlete** | per Allenamenti, Schede, Presenze, Live Score, Assenze si limita solo la squadra | la pagina offre solo scelte valide; il database rifiuta l'ambito categoria sulle altre funzioni (vincolo `staff_permissions_category_ok`); test dedicato |
| 2 | **Dati senza categoria** | mai accessibili a chi è limitato a U14/U15 (in pagine, API, PDF, foto, identificativi) | regola unica nel calcolo; oggi **0** casi, ma possono nascere (campo facoltativo) |
| 3 | **«Tutta la squadra» ≠ «U14 + U15»** | due categorie escludono i dati senza categoria | scelte esplicite «Tutta U14·U15 / Solo U14 / Solo U15» |
| 4 | **Presenze con categoria** | filtrare le atlete **dentro** la stessa seduta cambierebbe l'azione | non previsto: solo squadra intera |
| 5 | **Salvataggio combinato Convocazioni + Formazioni** | un'azione scrive due cose | §3.2: tutto o niente, verifica prima di scrivere, messaggio con il permesso mancante |
| 6 | **Assenze, Link famiglia e Rubrica dipendono da «partite»/«trasferte»** | oggi senza permesso proprio; per il Minivolley **non esistono** (seguono «partite») e **restano non disponibili**: l'indipendenza vale solo per U14·U15 | la migrazione conserva; indipendenti solo dopo la verifica del nuovo sistema |
| 7 | **Dati dei minorenni** (telefoni, foto dei certificati) | un errore di categoria li esporrebbe | controllo di categoria in ogni lettura, API incluse; prove IDOR (§12) |
| 8 | **Notifiche: tre operazioni diverse** | automatiche allo staff, alle famiglie, invii manuali | §3.1; controllo sul server prima dell'invio; `deleteTraining` avvisa sempre (decisione) |
| 9 | **Doppia fonte durante l'ombra** | vecchia matrice e nuove righe coesistono | si congela la vecchia matrice per l'ombra |
| 10 | **Rientro dopo l'attivazione** | i vecchi campi non possono essere ripristinati com'erano senza ampliare gli accessi | §8: proiezione prudente + verifica + rapporto + conferma; chi ha limiti non rappresentabili **perde** accesso al rientro (mai il contrario) |
| 11 | **Registro immutabile e cancellazione degli account** | le chiavi esterne con `SET NULL` farebbero fallire l'eliminazione | §5.1: nessuna FK verso `staff`, istantanea finale con trigger; provato |
| 12 | **Troppi interruttori** | 18 funzioni × fino a 6 azioni × ambito | raggruppamento, solo azioni sensate, riepilogo, differenza prima di salvare, «Copia permessi» |
| 13 | **Funzione nuova in futuro** | una funzione aggiunta dopo non è concessa a nessuno (**default sicuro**) | regola di sviluppo: nuova funzione = nuova riga di catalogo + test + voce nel manifesto |
| 14 | **Persone senza permessi** | possibile per errore | avviso e filtro «persone senza permessi» |
| 15 | **Più punti da convertire di quanti sembrino** | 27 file leggono `allowedPages`; 4 API hanno un controllo proprio; 78 azioni esportate | `INVENTARIO-ACCESSI.md` + prova che confronta il manifesto con il codice |
| 16 | **Due pagine di gestione in transizione** | Staff + matrice attuale e Gestione accessi | la vecchia resta finché la nuova non è attiva |
| 17 | **Navigazione** | le voci non dipendono dalla qualifica | ordine fisso e globale filtrato sulle funzioni disponibili (verificato sulle 7 configurazioni reali) |
| 18 | **Prova combinatoria** | non si può provare ogni caso a mano | prove automatiche su tutte le combinazioni + prove sul sito (§12) |
| 19 | **Ripristino precedente** | richiede di salvare **tutto** a ogni modifica | la cronologia contiene l'istantanea intera, non la differenza |

## 12. Verifica definitiva degli accessi (criteri di accettazione)
**Il prototipo (4.423.680 controlli, 0 differenze) è un risultato positivo ma NON basta.** Dimostra solo che le decisioni «pagina/azione» del vecchio sistema si traducono senza differenze. La verifica definitiva deve dimostrare che **nessuna operazione permette di aggirare i controlli**, sulla base dell'inventario (`INVENTARIO-ACCESSI.md`: **52 pagine, 26 API, 78 azioni**) e deve avvenire **in locale con dati di esempio** (archivio in memoria), **mai scrivendo sul database reale**.

### 12.1 Come si prova
1. **Account di prova** (almeno 11): nessun permesso · solo «vedere» · parziale · completo · limitato a U14 · limitato a U15 · solo Minivolley · squadra intera · account **eliminato** (con cookie ancora valido) · **permesso revocato** a sessione attiva · Developer.
2. **Prova guidata dal manifesto:** per ogni punto di accesso e per ogni account, l'esito **atteso** si calcola con `can()`; l'esito **reale** si ottiene chiamando davvero la pagina, l'API o l'azione. **Qualsiasi differenza fa fallire la prova.**
3. **Prova di completezza:** il manifesto è confrontato con il codice (pagine, route, azioni esportate): un punto nuovo senza riga nel manifesto **fa fallire la prova**.
4. **Sorveglianza delle scritture:** per le azioni rifiutate si verifica che **nessuna scrittura** sia avvenuta (confronto dello stato dell'archivio prima/dopo).

### 12.2 Che cosa deve essere coperto
| Superficie | Esito atteso |
|---|---|
| **Tutte le pagine riservate** (52) | senza permesso: rimando (o messaggio), **mai** il contenuto |
| **Tutte le API** (26) | anonimo → 401; senza permesso → 403; categoria sbagliata → 403/404; con permesso → 200 |
| **Tutte le azioni del server** (78) | senza permesso: **rifiutate e nessuna scrittura** |
| **Esportazioni PDF e CSV** (partite, presenze ×4, **CSV atlete**, test fisici, convocazioni, formazioni, scout, **PDF trasferte**, manuale) | senza «esportare» o categoria sbagliata: nessun file; **CSV atlete: solo i record della categoria/squadra dell'ambito (i senza categoria solo con «tutta U14·U15»), stessa intestazione di oggi**; PDF trasferte: solo con «Trasferte · esportare» sulla categoria della partita |
| **Foto dei certificati** | senza permesso o categoria sbagliata: nessuna immagine |
| **Identificativi diretti** (partita, atleta, scheda, regola, seduta, link famiglia…) | un identificativo di un'altra categoria/squadra non si legge né si scrive (IDOR) |
| **Scout e Live Score** | gli accessi dedicati (`lib/scout/access.ts`, `lib/trips/access.ts`, API live) rispettano permesso e categoria; i motori non cambiano |
| **Notifiche** | N1/N2/N3 (§3.1): nessun invio senza permesso, destinatari esatti, nessun invio in modalità prova |
| **Filtri per categoria** | persona limitata a U15: nessun dato U14, **nessun dato senza categoria** |
| **Accessi da squadra errata** | cookie con squadra non consentita: la squadra attiva viene ridotta a quelle consentite |
| **Sessioni già attive** | togliere un permesso/una squadra ha effetto alla richiesta successiva (anche con cookie vecchio) |
| **Eliminazione di account** | cookie ancora valido dopo l'eliminazione → uscita; registro con istantanea finale; nessun errore |
| **Permessi revocati** | effetto immediato su pagine, API, azioni e notifiche |
| **Pagine pubbliche** | nessuna statistica individuale di atleta; nessun telefono, assenza, certificato o trasferta; `/nuovo` risponde 404 in produzione |
| **Interfaccia** | nessuna voce o pulsante che porta a un rifiuto; **nascondere non è sicurezza**: ogni controllo è anche sul server |

### 12.3 Altri criteri
- **Proprietà del modello** (già nel prototipo): copia esatta e senza legami, diff e ripristino, categoria, Developer non declassabile e almeno uno esistente, funzioni inesistenti per il Minivolley rifiutate anche per il Developer.
- **Rollback** (§8): andata e ritorno, «mai più ampio», rapporto.
- **Cronologia:** ogni modifica una riga con istantanee; UPDATE/DELETE/TRUNCATE falliscono; l'eliminazione di un account riesce.
- **Prestazioni:** al massimo una lettura di permessi per richiesta.
- **Privacy nei log:** nessuna informazione riservata (numeri, certificati, permessi di altri) nei log.
- **Prova di rientro** a secco (M5/M6).
**Nessuna fase avanza se uno di questi controlli fallisce.**

## 13. Rischi e mitigazioni
| Rischio | Mitigazione |
|---|---|
| Un permesso concesso in più o in meno rispetto a oggi | equivalenza (0 differenze) + ombra di una settimana + prova guidata dal manifesto |
| Rientro che amplia gli accessi | §8: proiezione prudente, verifica, rapporto, conferma; mai «off» da solo |
| Dati di minorenni esposti (categoria) | categoria dal dato richiesto; dato senza categoria mai concesso a chi è limitato; IDOR |
| Salvataggio combinato a metà | §3.2: tutto o niente |
| Notifiche a destinatari sbagliati | §3.1: controllo prima dell'invio; confronto con il sistema attuale in ombra |
| Eliminazione account bloccata dal registro | §5.1 (provato) |
| Punto di accesso dimenticato | manifesto + prova di completezza |
| Confusione nell'uso della pagina | gruppi di funzioni, solo azioni sensate, differenza prima di salvare, «perché può?» |
| Piano gratuito (spazio pubblicazioni) | poche pubblicazioni, a tappe; i commit solo-documenti non producono build |

## 14. Decisioni
### 14.1 Consolidate (handover del 8 dicembre: «Decisioni del proprietario da considerare consolidate»)
Permessi individuali, **nessun gruppo**, nessun ruolo applicativo · «Copia permessi» con confronto e senza legame · descrizione libera facoltativa (`staff.description` approvata **in linea di principio**, **non** da aggiungere ora) · Developer sempre completo (da `staff.role`), non declassabile, almeno uno · Gestione accessi e creazione/eliminazione account **solo Developer** · `allowed_teams` e `hidden_from_admins` distinti dai permessi · dato senza categoria **non** accessibile a chi è limitato · U14+U15 separati **≠** squadra intera · categoria solo dove il dato la contiene e **dal record** · funzioni del Minivolley invariate (Assenze e Link famiglia **non disponibili**) · salvataggio combinato **tutto o niente** (avviso richiesto senza «Notificare» rifiutato) · **togliere = non concedere** · rollback che **non amplia** gli accessi · Assenze e Link famiglia indipendenti **solo dopo** la verifica · **nomi delle atlete visibili** nelle funzioni autorizzate · **invio manuale** di notifiche solo Developer · **«Notificare»** = azione sulle funzioni · avvisi automatici allo staff: destinatari = chi può vedere (nessun permesso a parte) · **Schede atlete** solo Developer · barra a **cinque posti, Oggi compresa** · **ombra di una settimana con vecchia matrice congelata**, doppia scrittura solo con approvazione separata · funzione **Staff** = sola visualizzazione dell'elenco · nessuna pulizia prima della fase dedicata.
### 14.2 Ancora aperte o da confermare (non presumere approvazioni)
A1 `deleteTraining` avvisa sempre (elimina senza avviso o blocco?) · A2 riabilitazione manuale dopo il rapporto di rientro · A3 accesso negato (rimando con avviso o pagina «Non hai accesso»; per record di altra categoria 403 o 404) · A4 ordine esatto delle voci (proposta: Partite · Presenze · Allenamenti · Trasferte · Live Score · Schede · Test fisici · Certificati · Pronostici · Scout · Guida · Staff) · A5 spostamento di `demoSeed.ts` (non urgente) · **N-3** approvazione dell'effetto del trigger su `staff` già da M1, anche con interruttore `off` · **N-4** progetto/ramo Supabase di prova per validare lo SQL su Postgres reale (con eventuali costi: **nessuna creazione senza richiesta e approvazione esplicita**) · **N-5** riga applicativa preventiva `account.delete_requested` per attribuire l'autore della cancellazione · **N-6** *(nuova)* scrittura di `allowed_pages` (proiezione prudente) in M6 e nel rientro: unica modifica a righe esistenti di `staff` (§7).
**Risolte (direttive dell'8 dicembre):** **N-1** creazione account solo Developer — correzione `requireDev()` in `createStaffAction` prevista in **B4**, non applicata ora · **N-2** aggiunte *Trasferte · esportare* e *Atlete · esportare* (63 coppie), con filtro categoria obbligatorio per il CSV.
### 14.3 Prima aperte, poi consolidate (cronologia conservata)
Elencate come aperte il 8 dicembre mattina e consolidate dall'handover consolidato (§4.4): invio manuale (n. 2), «Notificare» (n. 3), salvataggio combinato (n. 4), ombra e congelamento (n. 6), nomi delle atlete (n. 7), Schede atlete (n. 9), barra a cinque posti (n. 10), descrizione libera (n. 12, in linea di principio).

## 15. PROPOSTA DEFINITIVA da approvare (prima di qualsiasi modifica al database)
1. **Modello:** Persona × Funzione × Azione × Ambito; sei azioni **solo se applicabili** (catalogo di **63** coppie, verificato contro le azioni reali); ambito `u14u15` · `U14` · `U15` (solo con categoria verificabile) · `minivolley`; **togliere = non concedere**; Developer sempre completo; funzioni inesistenti per una squadra restano inesistenti.
2. **Solo permessi individuali** + «Copia permessi» con differenze; nessun gruppo.
3. **Database:** 2 tabelle (`staff_permissions`, `permission_audit_log` **senza FK verso `staff`**) + trigger di cancellazione account e blocco di `TRUNCATE`; facoltativa `staff.description`; nessuna colonna toccata; RLS senza policy; `schema.sql` aggiornato.
4. **Migrazione:** M0 backup → M1 tabelle → M2 generazione deterministica con istantanee dei vecchi campi → M3 equivalenza sul database reale → M4 ombra (una settimana, matrice congelata) → M5 canarino (account di prova) con prova di rientro a secco → M6 attivazione solo dopo rapporto approvato → M7 pulizia con approvazione separata.
5. **Rollback:** proiezione prudente dei vecchi campi dai permessi attuali, verifica «mai più ampio», rapporto per persona, conferma, ordine «campi poi interruttore»; preferenza per la correzione in avanti.
6. **Salvataggio combinato:** tutto o niente; **Notifiche:** tre operazioni distinte, permesso controllato sul server prima dell'invio.
7. **Verifica:** inventario (52 pagine, 26 API, 78 azioni), **manifesto delle capacità reali con prova automatica di completezza (progettato; `scripts/permissions-v2/manifest.ts`, artefatto definitivo di B1)**, account di prova, prova guidata dal manifesto, nessuna scrittura reale (§12).
8. **Conservazione dei dati (§1.1): criterio di blocco in ogni fase**: nessuna cancellazione, duplicazione, rigenerazione di identificativi o sovrascrittura di account e atlete; conteggi e impronte prima/dopo; fermarsi se non si può dimostrare.
9. **Che cosa NON cambia con questa proposta:** autenticazione, sessioni, motori Scout/Live Score, federazione, API pubbliche, regole di gioco, permessi di produzione.

## 16. Cosa succede dopo la tua approvazione
Nessuna scrittura parte da sola. Prima fornisco: (1) lo SQL definitivo e lo SQL di annullamento (**B1**); (2) lo script di equivalenza sul database reale in sola lettura e il manifesto degli accessi; (3) l'elenco esatto dei file da cambiare per ogni fase. Si procede **una fase alla volta** (B2 approvazione database → B3 creazione + equivalenza → B4 controlli compatibili (**incluso `requireDev()` in `createStaffAction`, con i test di autorizzazione**) → B5 pagina Gestione accessi → B6 prove con account di prova → B7 attivazione controllata → B8 pulizia facoltativa), **con la tua conferma a ogni passaggio**. Questo documento **non** autorizza fasi successive.
