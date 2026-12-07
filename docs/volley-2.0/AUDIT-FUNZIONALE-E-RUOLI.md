# Volley Lignano 2.0 — Audit funzionale, riorganizzazione e ruoli/permessi

Documento per il proprietario. **Solo analisi e proposte: nessuna funzione eliminata, nessun dato, tabella, API, azione o permesso modificato.** Ogni cambiamento tecnico elencato qui richiede la tua approvazione.
> **Aggiornamento dell'8 dicembre 2026 (handover del consulente).** Le parti di questo documento sui **ruoli** (§6.2 «Ruolo = modello», §6.3, §7 e le righe sui ruoli in §4B, §5, §8, §10) sono **SUPERATE**: non esistono più ruoli fissi né modelli di ruolo, ma **permessi individuali** (persona × funzione × azione × ambito). Le versioni valide sono:
> - `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md` — la pagina «Gestione accessi» (ex «Persone e ruoli»), catalogo delle azioni, categoria, matrice individuale, verifica di equivalenza;
> - `PERMESSI-V2-PROPOSTA-TECNICA.md` — tabelle, migrazione, rollback, test, complessità, proposta definitiva e decisione «solo individuali o anche gruppi»;
> - `NAVIGAZIONE-E-DASHBOARD.md` — barra e dashboard derivate dalle funzioni **disponibili**, non dalla qualifica.
> Il nome del file resta storico. Il resto (mappa funzioni, duplicazioni, tabella decisionale, aree, rischi) è ancora valido.

Data: 7 dicembre 2026. Fonti: codice del sito (52 pagine admin, 11 pubbliche, 26 API, 21 file di azioni), schema del database e **conteggi reali di utilizzo** letti dal database in sola lettura (solo numeri, nessun dato personale).

---

## 1. Mappa delle funzioni presenti (con uso reale)

**Persone che usano l'area riservata oggi:** 1 Developer + 10 Admin. **Squadre:** U14/U15 (22 atlete) e Minivolley (36 atlete, 4 allenamenti attivi, 3 telefoni con notifiche).

| # | Funzione | Dove si trova oggi | A cosa serve | Permesso | Uso reale (dati) |
|---|---|---|---|---|---|
| 1 | Calendario pubblico + ICS + PDF | home `/` | famiglie vedono impegni | pubblico | 31 telefoni U14/U15 con notifiche |
| 2 | Allenamenti (regole, singole date, tornei) | `/admin/allenamenti` (+ `elenco`, `nuovo`, `[id]`, `scheda/…`) | creare il calendario | allenamenti | 18 attivi U14/U15, 4 Minivolley |
| 3 | Partite | `/admin/partite` (+ nuovo/modifica/dettaglio) | calendario gare e risultati | partite | 20 partite, 16 con risultato |
| 4 | Convocazioni | dentro dettaglio partita | chi è convocata, PDF | partite | in uso (campo nella partita) |
| 5 | Formazioni a 5 set | dentro dettaglio partita | schieramenti, PDF | partite | 16 formazioni |
| 6 | Portale FIPAV (riconciliazione) | `/admin/partite/portale` + riquadro in Partite | allineare il sito alla federazione | partite | cron giornaliero attivo |
| 7 | Assenze (partite) | `/admin/assenze` (+ `partita/[id]`, `link`, `regole`) | chi non c'è | partite | 27 risposte |
| 8 | Link per i genitori | `/admin/assenze/link` | link segreto per atleta (assenze **e** certificato) | partite | 21 link su 58 atlete |
| 9 | Presenze (registro) | `/admin/presenze` (+ `registra`, `storico`) | presenze agli allenamenti | presenze | 53 registri, ultimo 6 dic |
| 10 | Anagrafica atlete | `/admin/presenze/atlete` (+ nuova, elenco, `[id]`) | atlete, numero maglia, gruppo | presenze | 58 attive |
| 11 | Storico presenze per atleta | `/admin/presenze/atleta/[id]` | % presenza e cronologia | presenze | — |
| 12 | Schede allenamento (IA) | `/admin/schede` | piani divisi in blocchi, collegati a un allenamento | schede | 43 schede, 30 rese pubbliche |
| 13 | Test fisici | `/admin/test-fisici` (+ atleta, sessione, riepilogo) | squat jump e misure nel tempo | test fisici | 171 test, ultimo 27 nov |
| 14 | Certificati medici | `/admin/certificati` | validità e foto | certificati | in uso (foto nello Storage) |
| 15 | Scout | `/admin/scout` (+ partita, tabellino, pulsantiera) | scambio per scambio, tabellino, live | scout | 16 scout, ultimo oggi |
| 16 | Live score | `/admin/livescore` | tabellone punteggio (allenamento/partita) | live score | stato temporaneo (3 ore) |
| 17 | Diretta: grafica / tabellone / pulsantiera | `/diretta/grafica`, `/tabellone`, `/admin/scout/pulsantiera` | video + punteggio sopra | scout | in uso |
| 18 | Pronostici | `/admin/pronostici` | gioco interno staff | pronostici | **72 pronostici, aggiornati oggi** |
| 19 | Trasferte | `/admin/trasferte` (+ partita) | mezzi, posti, chi va con chi, PDF | trasferte | **3 trasferte**, ultima 20 nov |
| 20 | Rubrica genitori | `/admin/trasferte/rubrica` | telefoni dei genitori (fino a 4 per atleta) | trasferte | **0 contatti inseriti** |
| 21 | Staff e permessi | `/admin/staff` (+ `[id]`) + matrice in `/admin/centro-controllo` | account, password, pagine, squadre | staff / Developer | 10 Admin |
| 22 | Schede atlete (hub) | `/admin/atlete` | statistiche + test + presenze + certificato + convocazioni per atleta | solo Developer | — |
| 23 | Centro di controllo | `/admin/centro-controllo` | stato, fonti federali, matrice permessi | Developer | — |
| 24 | Manutenzione / backup | `/admin/manutenzione` | backup cifrato e ripristino | Developer | — |
| 25 | Modalità prova | menu account (Developer) | copia temporanea dei dati | Developer | — |
| 26 | Guida in app + tour | `/admin/guida`, tour guidati, guida Scout | aiuto | tutti | — |
| 27 | Notifiche push | pagine `/notifiche` e `/minivolley/notifiche`, avvisi automatici | avvisi di modifica calendario | pubblico | 34 dispositivi |
| 28 | Minivolley (sito e presenze) | `/minivolley/*`, presenze «solo chi c'era» | sito dei piccoli | pubblico/presenze | 36 atlete |
| 29 | Cambio password | `/admin/cambia-password` | primo accesso | tutti | — |

---

## 2. Duplicazioni e sovrapposizioni

| # | Cosa si sovrappone | Evidenza | Rischio se si tocca |
|---|---|---|---|
| **D1** | **La scheda dell'atleta è sparsa in 5 posti:** anagrafica (`presenze/atlete`), modifica (`presenze/atlete/[id]`), storico presenze (`presenze/atleta/[id]`), fascicolo test (`test-fisici/atleta/[id]`), certificato (`certificati`), più l'hub `atlete` (solo Developer) che le riunisce | percorsi diversi, permessi diversi | media: l'hub oggi è Developer-only; riunire = scegliere cosa vede ciascun ruolo |
| **D2** | **Tre punti dove si scrive la formazione:** partita (5 set), Scout (chi gioca/formazione), Live score (posizioni 1–6). Oggi sono **collegati** (Live score e Scout ripartono dalle formazioni preparate) ma si entra da tre parti diverse | guida in app, codice Scout/Live | alta: logica dei motori, **non si tocca**; si cambia solo da dove si arriva |
| **D3** | **Due modi di contare i punti:** Live score (anche allenamenti, senza statistiche) e Scout (partite con statistiche, tabellino) — entrambi alimentano il punteggio pubblico | guida, `liveScore.ts` vs `scout/` | alta: **mantenere entrambi**; unificare solo l'ingresso («Segna la partita») |
| **D4** | **La federazione vive in 3 posti:** riquadro in `Partite`, pagina `partite/portale`, fonti nel `Centro di controllo` | pagine | bassa |
| **D5** | **Link dei genitori:** si creano in `Assenze > Link` (permesso *partite*) ma servono anche al **certificato** (permesso *certificati*): chi ha solo «certificati» non può crearli | `assenze/link` usa `partite` | **media: dipendenza nascosta tra permessi** |
| **D6** | **Gestione account in due posti:** `Staff` (crea/rimuove, solo Developer) e `Centro di controllo` (matrice pagine/squadre) | `PermissionsMatrix` in Centro controllo | bassa; da unire con i nuovi ruoli |
| **D7** | **Nomi fuorvianti:** `allenamenti/elenco` è un «elenco regole» (non l'elenco principale); `presenze/atlete/elenco` è in realtà un **modulo di inserimento multiplo** | titoli delle pagine | bassa |
| **D8** | **Esportazioni sparse:** PDF/CSV di partite, presenze, test, trasferte, scout, convocazioni, formazioni in sezioni diverse | 10 percorsi API | bassa: tenere i percorsi, cambiare dove si trovano i pulsanti |
| **D9** | **Aiuto in tre canali:** Guida, tour guidati, guida Scout | `components/tour`, `guida` | bassa |
| **D10** | **Menu diverso per ruolo:** i «Pronostici» sono in barra per gli Admin e nel menu account per il Developer *(voluto, non un doppione)* | `AdminHeader` | bassa; da uniformare con la nuova navigazione |
| **D11** | **Notifiche in due pagine** (`/notifiche`, `/minivolley/notifiche`) con lo stesso scopo per squadre diverse | pagine | bassa |
| **D12** | **«Assenze» non ha un permesso suo:** usa quello di «Partite» (e la guida lo descrive come sezione a sé) | `requireStaffPage("partite")` | media: impedisce di dare solo le assenze a una segretaria |

---

## 3. Funzioni potenzialmente obsolete (nessuna si elimina)

L'analisi dei dati **non trova funzioni morte**: ognuna ha dati veri e recenti, tranne due a uso molto basso.

| Funzione | Indizio | Valutazione |
|---|---|---|
| **Rubrica genitori** | **0 contatti inseriti**; il campo c'è, l'uso no | Candidata: chiedere al proprietario se serve ancora (può servire a stagione nuova) |
| **Trasferte** (mezzi/posti) | solo **3 trasferte** salvate, ultima 20 novembre | **Non obsoleta**: è stagionale; tenere |
| **Test fisici** | commenti nel codice la dicono «in costruzione», ma ha **171 test** | Mantenere (il commento è vecchio) |
| **Pronostici** | 72, aggiornati **oggi** | Mantenere: è molto usata |
| Pagine con nome ambiguo (D7) | — | Rinominare/accorpare, non eliminare |

---

## 4. Tabella decisionale

### A) Mantenere (così com'è, solo nuovo aspetto)
Calendario pubblico/ICS/PDF · Allenamenti (regole, tornei, «modifica solo questo») · Partite, convocazioni, formazioni, risultati · Portale FIPAV · Presenze (registro, storico, % per atleta) · Schede con IA · Test fisici · Certificati medici · Scout (motore, tabellino) · Live score · Grafica/Tabellone/Pulsantiera · Pronostici · Trasferte · Staff · Centro di controllo · Backup · Modalità prova · Notifiche · Minivolley.

### B) Accorpare o riorganizzare (stessa funzione, collocazione nuova)
| Funzione | Proposta | Perché | Rischio |
|---|---|---|---|
| Scheda atleta (D1) | **Una sola «Scheda atleta»** con sezioni (Presenze · Test · Certificato · Link famiglia · Contatti; Convocazioni; per il Developer anche Statistiche). Ogni sezione compare solo con il permesso giusto | un'atleta, un posto | dati e percorsi restano; si aggiunge un ingresso comune |
| Partita come centro (D2, D3, D5, D12) | **Pagina partita con schede:** Panoramica · Convocate · Formazioni · Assenze · Trasferta · Scout/Live · Documenti · Pronostico | tutto ciò che riguarda una partita da una pagina | collegamenti ai moduli esistenti, nessuna duplicazione |
| Assenze, Trasferte, Pronostici, Scout (elenchi) | non più voci in barra: restano come **viste «per tutte le partite»** in «Altro» e come schede nella partita | barra meno affollata | nessuno sui dati |
| Link per i genitori (D5) | spostato nella **Scheda atleta** («Link famiglia») e nella pagina Assenze come scorciatoia; permesso a parte | rompe la dipendenza | decisione sul permesso |
| Federazione (D4) | riquadro in Partite + pagina portale come **un'unica sezione «Federazione»** dentro Partite; le fonti restano nel Centro di controllo | un posto per la federazione | nessuno |
| Account e permessi (D6) | **«Gestione accessi»** (Developer) unisce Staff + matrice dei permessi individuali | una sola pagina | richiede la proposta tecnica (non più «ruoli») |
| Esportazioni (D8) | pulsante «Condividi/Esporta» **contestuale** in ogni pagina (foglio di condivisione) | meno ricerca | solo spostamento di pulsanti |
| Aiuto (D9) | **Guida** unica in Altro con i tour richiamabili | un ingresso | nessuno |
| Notifiche (D11) | un'unica pagina per squadra, stesso componente | coerenza | nessuno |
| Pagine D7 | `allenamenti/elenco` diventa vista «Regole» dentro Allenamenti; `atlete/elenco` diventa «Aggiungi più atlete» (foglio) | nomi chiari | solo navigazione |
| Navigazione adattiva (D10) | stessa logica per tutti: voci frequenti dalle funzioni **disponibili** (ordine fisso) + Altro | coerenza | nessuno |

### C) Candidata alla dismissione, **solo previa approvazione**
| Elemento | Motivo | Cosa serve prima |
|---|---|---|
| **Rubrica genitori** | 0 contatti inseriti | tua decisione sull'uso futuro; i dati (vuoti) non si cancellano comunque |
| Pagina separata `allenamenti/elenco` e `presenze/atlete/elenco` come *pagine* | diventano viste/fogli (D7); i percorsi vecchi restano come rimando | nessuna perdita di funzione |

> Nessun'altra funzione è proposta per la dismissione.

---

## 5. Nuova organizzazione per aree e flussi

### Area pubblica (famiglie)
**Oggi · Calendario · Classifica(+Bilancio) · Diretta**; icona Area tecnici; Minivolley: **Oggi · Calendario · Presenze**.

### Area riservata (per lavoro, non per storia)
| Gruppo (in «Altro» e barra laterale) | Contiene |
|---|---|
| **Oggi** | Dashboard (prossima partita, azioni, «Oggi», impegni, «Da registrare», numeri) |
| **Gare** | **Partite** (+ hub partita con tutte le schede; Federazione), **Allenamenti** (calendario, regole, schede collegate), **Scout / Live score / Pulsantiera** (strumenti di gara) |
| **Squadra** | **Atlete** (scheda unica), **Presenze** (registra, storico), **Certificati**, **Test fisici**, **Schede** |
| **Famiglie** | **Assenze**, **Link famiglia**, **Trasferte** (+ rubrica) |
| **Società** | **Gestione accessi**, Notifiche, Guida |
| **Sistema** (Developer) | Centro di controllo, Manutenzione, Modalità prova |

**Una sola posizione principale per funzione**, con **collegamenti** (non copie) dalle pagine correlate. Esempio: dalla partita → «Convocate» apre lo strumento esistente delle convocazioni, già filtrato su quella partita.

**Flussi a bordo campo da accorciare** (solo disposizione):
- **Presenze:** da «Oggi → Da registrare» a un solo tocco sull'allenamento; lista con interruttori; contatore; «Salva» fisso.
- **Convocazioni:** dalla partita, lista con interruttore e avvisi di assenza accanto al nome.
- **Risultato:** dalla partita, un foglio con i set (scelte rapide) invece di un modulo.
- **Scout / Live score:** un unico ingresso «Segna la partita» dalla partita; la scelta del livello resta.
- **Modifica allenamento:** da calendario → tocco → «solo questo / tutti».

---

## 6. Ruoli e permessi — situazione attuale e proposta

### 6.1 Come funziona oggi (verificato nel codice)
- Due **ruoli fissi:** `dev` e `admin`.
- Per ogni Admin: un elenco di **pagine consentite** (12: allenamenti, partite, schede, presenze, test fisici, live score, scout, pronostici, trasferte, certificati, staff, guida) e un elenco di **squadre** (U14/U15, Minivolley). Un Admin può essere nascosto agli altri.
- Controllo **lato server** con `requireStaffPage(pagina)`: **54 file lo nominano** (circa 50 lo usano davvero: uno è la sua definizione, uno lo cita solo in un commento) — **11 layout di sezione** (allenamenti, partite, presenze, schede, test fisici, scout, live score, pronostici, trasferte, staff, guida; **Assenze e Certificati** sono controllate nelle singole pagine), le azioni (~16 file), le API di esportazione (7), la scorciatoia `/tabellone` (permesso Scout) e alcune pagine. Il Developer passa sempre. *Buona notizia per il porting: la protezione di pagina sta soprattutto nei layout di sezione, quindi si può cambiare in pochi punti.*
- **La squadra è controllata esplicitamente solo** nelle azioni di Allenamenti e Presenze (`requireTeam`). Per le altre sezioni la squadra è implicita (Partite, Test, Certificati, Trasferte sono solo U14/U15). **Da verificare** una per una prima di introdurre permessi per squadra (Schede, Pulsantiera, Live score).
- **Limiti:** si dà «tutta la sezione» o niente (non c'è vedere / creare / modificare / eliminare / esportare); nessun ruolo con nome; «Assenze» non ha un permesso suo e dipende da «Partite»; i link dei genitori dipendono da «Partite» ma servono ai «Certificati».

### 6.2 Modello proposto — SUPERATO (vedi l'avviso in cima: ora permessi individuali, senza ruoli)
**Concetti**
- **Risorsa:** allenamenti, partite, convocazioni, formazioni, assenze, presenze, schede, test fisici, certificati, scout, live score, pronostici, trasferte, rubrica, persone/ruoli, sistema.
- **Azione:** `vedere · creare · modificare · eliminare · esportare · notificare` (+ `gestire` per Persone e ruoli).
- **Ambito:** squadra (U14/U15, Minivolley), facoltativamente categoria.
- ~~**Ruolo = modello modificabile**~~ **superato:** ogni persona ha i **propri permessi**; togliere un permesso = non concederlo (nessun «nega vince», nessun gruppo); nessun ruolo e nessun modello assegnato.
- Il **Developer** ha sempre tutto e non può essere declassato.

**Esempi di qualifiche (prima bozza, SUPERATA: ora sono solo descrizioni libere, senza effetto)**

| Ruolo | Tipicamente può | Non può |
|---|---|---|
| **Presidente** | vedere (quasi) tutto; esportare. **Non** gestisce persone e ruoli: è solo del Developer | modificare formazioni/scout |
| **Dirigente** | partite e allenamenti (vedere/creare/modificare), assenze, trasferte, notifiche, persone (vedere) | formazioni, scout, test fisici |
| **Allenatore** (di una squadra) | convocazioni, formazioni, risultati, presenze, assenze, scout, live score, schede **della propria squadra** | test fisici e certificati di altre categorie |
| **Viceallenatore** | come l'allenatore, senza eliminare | eliminare, notificare |
| **Preparatore atletico** | test fisici (tutte le azioni), presenze (vedere), schede | partite, scout |
| **Responsabile Minivolley** | tutto del Minivolley | U14/U15 |
| **Segreteria** | anagrafica, link famiglia, assenze, certificati (vedere/inserire), trasferte, esportazioni | scout, formazioni, staff |
| **Collaboratore** | vedere calendario e convocazioni; registrare presenze | tutto il resto |

### 6.3 Come si costruisce senza rompere nulla (proposta tecnica — **da approvare**)
**Dati (migrazione additiva, nessuna colonna rimossa):**
- **Versione aggiornata:** `staff_permissions` (persona, funzione, azione, ambito) e `permission_audit_log` (cronologia con istantanee). Vedi `PERMESSI-V2-PROPOSTA-TECNICA.md` §5. Le tabelle `roles`/`role_permissions`/`staff_roles` di questa bozza **non sono più previste**.
- **Compatibilità:** una migrazione crea per ogni account esistente un ruolo equivalente a oggi (pagine consentite → tutte le azioni su quelle risorse, per le squadre consentite). **Nessuno vede o può fare più o meno di adesso** finché il Developer non lo cambia. `allowed_pages` e `allowed_teams` restano e si leggono finché non si spegne il vecchio sistema.
- Interruttore di attivazione (`permessi v2`) per tornare indietro in un attimo.

**Codice (cartelle protette → serve la tua approvazione):**
- Un'unica funzione `can(utente, risorsa, azione, squadra)` in `src/lib/auth`, e `requirePermission(...)` al posto di `requireStaffPage(...)`: sostituzione meccanica nei circa 50 file che oggi usano `requireStaffPage` (11 layout di sezione, ~16 file di azioni, 7 API di esportazione, le pagine Assenze e Certificati, `/tabellone`, gli accessi di Scout e Trasferte).
- La sessione (cookie da 14 giorni) **non** deve portarsi dietro i permessi: si leggono dal database a ogni richiesta (con cache breve), così una modifica vale subito.
- Prove automatiche: una **matrice di test** (ruolo × risorsa × azione × squadra) e prove di accesso diretto via indirizzo.

**Interfaccia (non protetta):**
- La barra, «Altro», le scorciatoie, la dashboard e i pulsanti ricevono dal **server** l'elenco di ciò che l'utente può fare. Nessuna voce vuota o pulsante inutilizzabile.
- Accesso diretto a un indirizzo non consentito → «Non hai accesso» (o 404: da decidere). **Nascondere non protegge:** il controllo resta sempre sul server, anche per esportazioni, PDF, foto dei certificati, azioni e API.
- Nuova pagina **«Gestione accessi»** (Developer): permessi per persona, funzione, azione e ambito, «Copia permessi», cronologia (vedi `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md`).

---

## 7. Dashboard di esempio per ruolo — SUPERATA
> **Superata:** non esistono più ruoli; la navigazione e la dashboard dipendono dalle funzioni disponibili: vedi `NAVIGAZIONE-E-DASHBOARD.md`. Le righe qui sotto sono la prima bozza e contengono scorciatoie che oggi non esistono (ad es. «Nuovo test»).

| Ruolo | Barra in basso | Cosa vede in «Oggi» |
|---|---|---|
| **Allenatore U15** | Oggi · Partite · Presenze · Allenamenti · Altro | prossima partita con **Convocazioni / Assenze / Scout**; «Oggi»; «Da registrare» della propria squadra; azioni: Registra presenze, Convoca, Segna la partita; niente Certificati/Test |
| **Dirigente** | Oggi · Calendario · Partite · Trasferte · Altro | prossima partita con **Trasferta** e **Assenze**; certificati in scadenza (solo conteggio, se ha il permesso); numeri; niente Scout/Formazioni |
| **Preparatore atletico** | Oggi · Test fisici · Presenze · Schede | «Oggi» (allenamento), «Da registrare», azione **Nuovo test**; niente Partite |
| **Responsabile Minivolley** | Oggi · Allenamenti · Presenze · Altro | impegni e tornei Minivolley, «Da registrare» (solo chi c'era), notifiche; niente Partite/Scout/Test/Trasferte/Certificati (non esistono per il Minivolley) |
| **Segreteria** | Oggi · Atlete · Assenze · Certificati · Altro | certificati in scadenza, link famiglia mancanti, assenze della prossima partita; esportazioni |
| **Presidente** | Oggi · Calendario · Partite · Altro | panoramica sola lettura: prossima partita, risultati, numeri |
| **Developer** | Oggi · Partite · Presenze · Altro | come oggi + Centro di controllo, Manutenzione, Modalità prova, Persone e ruoli |

---

## 8. Modifiche tecniche necessarie

| Tipo | Cosa | Protetto? |
|---|---|---|
| Grafica | componenti, layout, CSS, pagine (JSX), area sicura iPhone | no (solo `viewport-fit` tocca il layout radice) |
| Navigazione | costruttore dell'elenco voci dal server, barra adattiva vera | no (presentazione) |
| Hub partita/atleta | collegamenti tra pagine esistenti | no |
| Permessi individuali | tabelle, `can/requirePermission`, matrice, pagina «Gestione accessi» | **sì**: `src/lib/auth`, `types.ts`, azioni, `schema.sql`, migrazione |
| Prove | matrice permessi, accessi diretti, aggiornamento selettori e2e | no |
**Tutto ciò che è «protetto» non parte senza il tuo via libera.**

## 9. Rischi e dipendenze

1. **Permessi e squadra non uniformi oggi** (D5, D12 e il fatto che la squadra è controllata solo in due sezioni): prima di scoprire nuovi permessi per squadra, controllo sezione per sezione.
2. **Dati sensibili di minorenni** (contatti, certificati, trasferte, assenze): ogni nuova combinazione di permessi va provata con test di accesso diretto, esportazioni e PDF compresi.
3. **Rotture silenziose:** spostare pulsanti senza spostare i controlli lato server è sicuro; il contrario no. Si mantiene il controllo server **identico** durante il porting e lo si cambia solo nella fase permessi.
4. **Le prove nel browser** dipendono da testi e `data-*`: si mantengono i secondi e si aggiornano i primi con attenzione.
5. **Minivolley:** sezioni assenti per scelta (Partite, Pronostici, Test, Scout, Trasferte, Certificati): le nuove regole devono rispettarle sempre, anche per il Developer.
6. **Motori Scout e Live score** non si toccano: l'«ingresso unico» è solo un collegamento.
7. **Database condiviso con l'anteprima:** nessuna prova scrive sui dati veri (modalità demo locale).
8. **Fusioni di pagine** (D1, D4): mantenere i vecchi indirizzi come rimandi per i segnalibri e per le notifiche già inviate.

## 10. Decisioni che mi servono
1. Rubrica genitori: tenere (consigliato) o candidata alla dismissione?
2. Va bene la **partita come centro** e la **scheda atleta unica** (sezione 4B)?
3. Permesso proprio per **Assenze** e **Link famiglia** (separati da Partite/Certificati)?
4. ~~Ruoli: partire dagli 8 esempi come modelli?~~ **Superata** dall'handover dell'8 dicembre: nessun ruolo; si decide invece **solo individuali o anche gruppi** e il **limite per categoria** (possibile solo per partite e atlete): vedi la proposta tecnica §10 e §14.
5. «Gestione accessi»: ok a una **proposta tecnica dettagliata** (schema, migrazione, test) prima di toccare qualsiasi cosa? *(Consegnata l'8 dicembre.)*
6. Accesso non consentito: «Non hai accesso» o 404?
