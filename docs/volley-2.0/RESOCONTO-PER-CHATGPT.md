# Volley Lignano 2.0 — Resoconto completo per il consulente (ChatGPT)

Aggiornato all'**8 dicembre 2026** (dopo il lavoro notturno autonomo). Non contiene segreti, password, indirizzi e-mail, identificativi dei servizi né dati di atlete: gli esempi sono inventati.
Il proprietario parla **italiano**: rispondi in italiano, in modo semplice e concreto. Non hai accesso al codice: ragioni solo su questo resoconto (e, se te li passano, sui documenti in `docs/volley-2.0/`).

## 0. Il tuo ruolo e come consigliare
Consulente di prodotto, grafica, architettura e sicurezza. Per ogni consiglio: (1) indica la sezione di questo resoconto a cui si riferisce; (2) cosa si guadagna e cosa si rischia (funzioni perse, dati di minorenni, complessità d'uso); (3) distingui **problema** da **suggerimento**; (4) non proporre di cancellare dati, cambiare credenziali, cambiare database o riscrivere funzioni che già vanno; (5) se manca un'informazione, chiedila al proprietario; (6) ricorda i vincoli: **telefono prima di tutto**, **semplice**, **stile iOS**, **niente news/foto/galleria**.

---

## 1. Il prodotto e il mandato
**Volley Lignano** è il sito + area riservata di una società di pallavolo giovanile femminile (Under 14, Under 15 e il Minivolley dei più piccoli). Lo usano famiglie e atlete (pubblico, quasi sempre da telefono), 10 amministratori dello staff e 1 Developer. Stack: Next.js 16, React 19, TypeScript, Tailwind 4, Supabase (Postgres/Storage/Realtime), Vercel piano gratuito, notifiche push, PDF, IA solo per dividere i testi delle schede di allenamento. Il sito ha già ~52 pagine riservate, 11 pubbliche, 26 API, 22 tabelle.

**Mandato del 2.0 (dal proprietario):** cambiare **totalmente l'aspetto** (stile iOS, «Liquid Glass» usato con giudizio, mobile first) **senza cambiare le funzioni**: non eliminare funzioni, non cambiare dati, regole di business, calcoli, permessi attuali, API, azioni del server, schema, autenticazione, notifiche, motori Scout e Live score, collegamenti con la federazione. Si può invece riorganizzare, riordinare, raggruppare e collegare le funzioni esistenti, e progettare un sistema di ruoli più flessibile (solo progetto, per ora). **Escluse:** news, blog, foto, galleria. **Incluso:** Minivolley.

### Regole non negoziabili
1. **Mai le statistiche di una singola atleta** nel pubblico (diretta, grafica, punteggio live, calendario): solo statistiche di squadra; delle nostre atlete solo il numero di maglia (e il nome se lo staff lo accende). Esiste una prova automatica.
2. Nessun dato personale di minorenni (telefoni, assenze, certificati medici, trasferte) fuori dall'area riservata.
3. Nessun dato inventato in produzione; nessuna cancellazione di dati; ogni modifica allo schema = migrazione controllata e approvata.
4. Cambio campo nelle giovanili a **ogni set**; 5° set a 8 punti (la regola «ogni 2 set» vale solo in Serie A). Certificato medico valido 364 giorni.
5. `/diretta/grafica` (sfondo trasparente per OBS), `/tabellone` e `/tabellone/[chiave]` sono pagine speciali: **non** vanno inserite nel guscio grafico del sito.
6. **Nessuna pubblicazione in produzione** senza approvazione esplicita; nessuna scrittura sul database reale durante i test grafici (l'anteprima privata usa il database vero: si prova in locale con dati di esempio).

---

## 2. Cronologia del lavoro 2.0
| Fase | Esito |
|---|---|
| **Audit tecnico** (`AUDIT.md`) | architettura, 22 tabelle con RLS attiva senza policy (accesso solo da server), 26 API, auth proprio (bcrypt + cookie firmato 14 giorni), criticità, piano |
| **Primo disegno «sportivo»** (titoli inclinati, accento acido) | **scartato** dal proprietario: non convinceva, lontano dall'iOS |
| **Riprogettazione in stile iOS**, telefono per primo | titoli grandi, elenchi raggruppati, barra in basso di vetro, widget, interruttori, sheet |
| **Mappa completa del sito** (`MAPPA-SITO.md`) | documento per il consulente |
| **Revisione dell'anteprima** + **audit funzionale e ruoli** | valutazione 6,5/10, 16 problemi (P1–P16), 12 duplicazioni, tabella mantenere/accorpare/dismettere, proposta ruoli |
| **Decisioni del proprietario** | direzione approvata; correzioni P1–P16 autorizzate; progettazione ruoli approvata ma **nessuna** migrazione/schema/permesso/auth/API/Scout/Live score modificabili senza proposta e approvazione |
| **Correzioni dell'anteprima + 6 documenti di progettazione** | consegnati (vedi §5–§9) |
| **Lavoro notturno autonomo** (questo resoconto) | schermate mancanti, collegamenti, prove automatiche, prototipo di equivalenza dei permessi, resoconto |

---

## 3. Stato attuale
- **Ramo dedicato** `claude/volley-2-0` → ogni push crea un'**anteprima privata** su Vercel (richiede il login del proprietario); la **produzione è invariata** (ramo di produzione mai toccato; `/nuovo` in produzione risponde 404 per costruzione).
- Le schermate nuove vivono sotto `/nuovo` (+ `/nuovo/admin`), **separate** dal sito vero: nessuna pagina vera è stata riscritta («porting» non iniziato, in attesa di approvazione).
- Tutto il resto del repository è invariato, tranne: file di prova locale per i dati di esempio (`src/lib/db/demoSeed.ts`, richiamato da `memory.ts`, parte solo con `VL_DEMO_SEED=1` e archivio in memoria → non può girare in produzione) — **segnalato al proprietario** che può chiedere di spostarlo fuori da `src/lib`.
- **Verifiche automatiche attuali:** 996 prove unitarie verdi (985 preesistenti + 11 nuove), 16 prove nel browser nuove per l'anteprima verdi, controllo dei tipi e analisi del codice puliti, build di produzione riuscita.

---

## 4. Decisioni del proprietario
**Approvate:** direzione iOS/mobile; dashboard amministrativa **solo con blocchi e dati esistenti** (niente statistiche nuove); calendario completo (mese, agenda, PDF, ICS); **Classifica e Bilancio** nella stessa scheda con selettore; pagina Diretta progettata; colori U14 (verde acqua) / U15 (viola) e identità Minivolley (corallo + turchese, titoli rotondi) ripristinati; navigazione basata sui **permessi effettivi**; **partita come centro** delle operazioni collegate; **scheda atleta unica** a sezioni per permesso; federazione dentro Partite; guida unificata; esportazioni contestuali; **Rubrica genitori mantenuta**; **Assenze e Link famiglia con permessi indipendenti**; **ruoli personalizzabili** (creare/modificare, più ruoli per persona, permessi per funzione e per azione — vedere, creare, modificare, eliminare, esportare — limiti per squadra e categoria, eccezioni individuali, tutto da una pagina Developer «Persone e ruoli»; ruoli proposti = modelli iniziali **mai assegnati da soli**; la migrazione deve conservare **esattamente** i permessi di oggi; il Developer ha sempre tutto).
**Non autorizzato (per ora):** modifiche allo schema Supabase, migrazioni, auth, sostituzione di `requireStaffPage`, cambi ai permessi in produzione, modifiche alle API o ai motori Scout/Live score, eliminazione di funzioni o pagine. Vecchi indirizzi da mantenere compatibili.
**In attesa di risposta:** approvazione delle correzioni dell'anteprima e dell'ordine del piano; le 8 decisioni aperte dei permessi (§9); se preparare il materiale B1 (SQL definitivo/annullamento/script di equivalenza).

---

## 5. Che cosa contiene l'anteprima (solo disegno)
### Design system «iOS»
Tinta navy `#0A1F44` e blu `#1F5FD9`, sfondo grigio iOS `#F2F2F7`, carte bianche, scuro blu molto scuro; U14 verde acqua, U15 viola, Minivolley corallo/turchese con carattere rotondo; vittoria/sconfitta verde/rosso **sempre con parola**. Caratteri: SF su Apple, Inter altrove, numeri «rounded». **Materiali:** livello 0 nessun vetro (carte), 1 barre (blur 22–26 px + saturazione + bordo di luce 0,5 px), 2 fogli e menu (più opachi), 3 pulsanti sopra fondi colorati; alternativa senza `backdrop-filter` e movimento ridotto rispettati. **Componenti:** barra in alto con titolo che si riduce allo scorrere, barra in basso di vetro adattiva, widget, elenchi raggruppati, pillole, segmentati (44 px), interruttori iOS, fogli, menu «⋯», avvisi, scheletri, campi con errore, pulsanti (normale/in corso/disabilitato/distruttivo), barra «Salva» fissa, stati vuoto/errore.

### Schermate pubbliche
**Oggi** (widget prossimo appuntamento con conto alla rovescia, risultati, impegni, squadre), **Calendario** (griglia mensile a pallini colorati per categoria, agenda, giorno selezionato, dettaglio come foglio con convocate/scheda/presenze, menu «⋯» con ICS e PDF), **Classifica | Bilancio**, **Diretta** (stesso video/punteggio/logica, nuova presentazione), **Minivolley** (Oggi, Calendario, Presenze), **pagina della famiglia** (assenze + certificato), **Login**. Su computer: due colonne e barra in alto.

### Area riservata (con selettore «vedi come» per 9 ruoli, dati di esempio)
**Oggi** (blocchi esistenti, filtrati per ruolo), **hub Partita** (schede che aprono gli strumenti esistenti solo se consentite), **Registra presenze** (registro rapido), **Atlete + scheda atleta unica** (sezioni per permesso), **Nuovo allenamento** (modulo con scelte rapide), **Altro** (elenco tipo Impostazioni con descrizioni e lucchetti), **Persone e ruoli** (persone, ruoli, matrice, scheda persona, editor di ruolo), **Stati** (libreria dei componenti). Le schermate non ancora disegnate mostrano «Schermata non ancora ridisegnata» con il pulsante verso la pagina attuale e l'ondata del piano in cui arriveranno. Su computer: barra laterale con gli stessi gruppi.

### Navigazione (regola identica a quella già in uso)
Voci disponibili per l'account (permesso + squadra attiva + regole Minivolley) → **≤ 5 voci: tutte in barra; più di 5: Oggi + 3 «frequenti» del ruolo + Altro**. Nessuna voce o pulsante inutilizzabile. Per il Minivolley spariscono Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati (anche per il Developer).

### Dashboard amministrativa: blocchi (tutti già esistenti)
Prossima partita con scorciatoie (Convocazioni, Assenze con numero, Trasferta se fuori casa, Scout) · Crea (Nuovo allenamento / Nuova partita / Nuova scheda) · avviso certificati · Oggi (+ «Registra») · Prossimi impegni · Da registrare (ultimi 21 giorni) · quattro conteggi (Allenamenti attivi, Partite in calendario, Atlete attive, Presenze da registrare). Tabella per ruolo **ricavata dall'anteprima con un controllo automatico**: allenatore (barra Partite·Presenze·Allenam.; pulsanti Convocazioni/Assenze/Trasferta/Scout; Crea: Nuovo allenamento, Nuova scheda), viceallenatore (senza Trasferta), preparatore (niente partite; barra Test·Presenze·Schede), responsabile Minivolley (widget «Prossimo torneo»), segreteria (avviso certificati, nessun «Crea»), dirigente (Crea: allenamento e partita), presidente (sola lettura), collaboratore, Developer (tutto).

---

## 6. Verifiche eseguite (con esiti)
- **Responsive misurato** su 30 schermate a 320, 375, 390, 430 px: nessuno sbordo, nessun contenuto tagliato, nessun tocco < 44 px, nessun testo < 12 px. **Eccezione dichiarata:** a 320 px le celle del mese del calendario sono larghe 42 px (alte 48).
- **Area sicura iPhone** (`viewport-fit=cover`, margini in alto e in basso), vetro applicato anche nel CSS di produzione, alternativa `@supports not (backdrop-filter)`.
- **Prove automatiche nuove** (16 nel browser): sbordi/tocchi/testi/tagliato su 21 schermate × 4 larghezze, barra per ruolo, blocchi della dashboard per ruolo, accesso diretto negato, sezioni della scheda atleta per ruolo, calendario (navigazione e menu), Classifica/Bilancio.
- **Prove unitarie nuove** (11): regole del modello ruoli dell'anteprima (Developer, Minivolley, assenze/link indipendenti, regola dei 5) e **prova di equivalenza della migrazione dei permessi** (§9).
- **Non fatto:** nessuna prova su un iPhone/Android vero; nessuna prova delle ~52 pagine vere (non ancora portate).

---

## 7. Audit funzionale (sintesi)
- **Dati d'uso reali (conteggi):** 58 atlete attive (36 Minivolley), 20 partite (16 con risultato), 16 scout, 43 schede (30 pubbliche), 171 test fisici, 72 pronostici (aggiornati di recente), 53 registri presenze, 34 telefoni con notifiche. **Nessuna funzione risulta morta.** Basso uso: **Rubrica genitori (0 contatti)** — il proprietario ha deciso di **mantenerla** — e Trasferte (3, stagionali).
- **12 sovrapposizioni:** scheda atleta sparsa in 5 posti; formazione scritta in 3 punti (partita, Scout, Live score — collegati); due contatori di punti (Live score e Scout, da tenere entrambi); federazione in 3 posti; link dei genitori usato per assenze **e** certificato ma protetto da «Partite»; gestione account in 2 posti; nomi di pagina fuorvianti; esportazioni sparse; aiuto in 3 canali; notifiche in 2 pagine; «Assenze» senza permesso proprio.
- **Riorganizzazione proposta:** Partita come centro (schede: Panoramica, Convocate, Formazioni, Assenze, Trasferta, Scout, Live score, Documenti, Pronostico — **collegamenti, non copie**); Scheda atleta unica; Federazione dentro Partite; esportazioni contestuali; Guida unica; **nessun indirizzo attuale smette di funzionare** (le pagine assorbite restano come rimandi).

---

## 8. Permessi oggi (verificato nel codice)
- 2 ruoli fissi (`dev`/`admin`); per ogni Admin: 12 pagine consentite + squadre consentite; **permessi letti dal database a ogni richiesta** (non dal cookie), quindi le modifiche valgono subito.
- `requireStaffPage(pagina)`: sessione valida → la pagina esiste per la squadra attiva (regola Minivolley, vale anche per il Developer) → Developer passa → altrimenti `allowed_pages` o rimando alla dashboard. **54 file lo nominano** (circa 50 lo usano): 11 layout di sezione, ~16 file di azioni, 7 API di esportazione, pagine Assenze/Certificati, `/tabellone` (permesso Scout), accessi di Scout e Trasferte.
- **La categoria U14/U15 oggi non è un permesso.** Un permesso di pagina dà **tutte** le azioni.
- **20 dipendenze nascoste tra permessi** (esempi): Assenze e Link famiglia protetti da «Partite»; numeri di telefono nelle pagine Certificati e Link visibili con «Trasferte»; un'unica azione salva insieme convocate **e** formazioni; la foto del certificato segue «Certificati» senza controllo di categoria; i destinatari delle notifiche allo staff si scelgono con le pagine consentite.

---

## 9. Permessi V2 — proposta tecnica (solo progetto)
- **Modello:** funzioni (18: allenamenti, partite, convocazioni, formazioni, assenze, link famiglia, presenze, atlete, schede, test fisici, certificati, scout, live score, pronostici, trasferte, rubrica, staff, guida) × azioni (vedere, creare, modificare, eliminare, esportare, notificare) × ambito (squadra, categoria). Ruoli = insiemi di permessi con nome (modelli modificabili); più ruoli per persona; eccezioni individuali con nota obbligatoria, **«nega» vince**; Developer sempre tutto (derivato da `staff.role`, non da tabelle); regola Minivolley applicata **dopo** il calcolo.
- **Schema (5 tabelle nuove, additive, RLS attiva senza policy, nessuna colonna toccata):** ruoli, concessioni dei ruoli, assegnazioni persona↔ruolo (con squadre e categorie), eccezioni, registro delle modifiche in sola aggiunta (trigger). Interruttore con la tabella già esistente delle impostazioni: `off` / `shadow` / `canary` / `on`.
- **Migrazione:** M0 backup → M1 tabelle (con approvazione) → M2 generare i «Permessi attuali» (ruolo per combinazione di pagine, tutte le azioni, deterministico) → **M3 prova di equivalenza: 0 differenze** → M4 ombra di una settimana (decide ancora il sistema attuale, registra le differenze) → M5 canarino (un account di prova) → M6 commutazione (campi vecchi congelati) → M7 facoltativa pulizia (con approvazione separata, mai cancellando dati).
- **Prova di equivalenza già eseguita sul prototipo** (funzioni pure in `scripts/permissions-v2`, non usate dal sito): **tutte le 4096 combinazioni di pagine × 3 scelte di squadre × 18 funzioni × 2 squadre × 6 azioni (oltre 2,6 milioni di controlli) danno 0 differenze** rispetto alla decisione di oggi; nessuna funzione V2 è concessa senza la pagina corrispondente; la regola Minivolley coincide; limite per categoria verificato (atleta senza categoria non visibile a chi è limitato).
- **Compatibilità:** `requireStaffPage` resta come adattatore che chiama la nuova funzione, così si passa sezione per sezione. **Rollback:** portare l'interruttore a `off` (immediato); dopo la commutazione si torna ai campi vecchi congelati (le modifiche fatte dopo in «Persone e ruoli» non si rispecchierebbero: configurazione esportata nel backup prima di commutare).
- **16 test di sicurezza come criteri di accettazione:** matrice generata, proprietà (nega vince, Developer, ambito, scadenza), equivalenza, accesso diretto a 52 pagine con persone di prova, 26 API (anonimo/senza permesso/con permesso/categoria sbagliata/Developer), ~63 azioni senza permesso (nessuna scrittura), IDOR per categoria, salvataggio combinato, sessioni (effetto immediato), ultimo Developer protetto, registro immutabile, privacy, interfaccia senza voci morte, prestazioni (una lettura per richiesta), notifiche, rollback.
- **Pagina «Persone e ruoli» (Developer):** Persone · Ruoli · Matrice; scheda persona (ruoli che si sommano, squadre/categorie, eccezioni, «Vedi l'area come…»); editor ruolo con sei pulsanti per funzione; registro; protezioni (ultimo Developer, nessun auto-declassamento, avvisi).
- **8 decisioni aperte (con consiglio):** atleta senza categoria **non** visibile a chi è limitato; salvataggio combinato: parte non consentita **ignorata con avviso**; nomi delle atlete restano visibili dentro Test/Presenze/Certificati; «Notificare» decide solo l'interruttore «Invia notifica push»; accesso negato = rimando alla dashboard con avviso (API 403); ombra di una settimana; Schede atlete solo Developer; scadenza facoltativa delle eccezioni.

---

## 10. Piano di sviluppo
Tre filoni, **un passo alla volta, ognuno con l'approvazione del proprietario**:
- **A — Aspetto (ondate):** A0 componenti condivisi · A1 sito pubblico (11 pagine, compresa la pagina della famiglia) · A2 area riservata base (Oggi, Partite, Allenamenti, Presenze) · A3 area riservata secondaria · A4 strumenti di gara (Scout, Live score, Pulsantiera: **solo aspetto**) · A5 sistema · A6 pagine speciali e PDF (devono restare identici) · A7 chiusura (pulizia del vecchio CSS, prova su telefoni veri, **pubblicazione solo con approvazione**).
- **B — Permessi V2:** B0 decisioni → B1 materiali (SQL, annullamento, script di equivalenza) → B2 tabelle → B3 «permessi attuali» + equivalenza + ombra → B4 codice (`can/requirePermission`) → B5 pagina Persone e ruoli → B6 canarino → B7 commutazione → B8 facoltativa pulizia.
- **C — Riordino funzionale:** partita come centro, federazione, scheda atleta unica, esportazioni contestuali, guida unica; **Assenze/Link famiglia indipendenti solo dopo la V2**.
Ordine consigliato: A0→A1 (pubblico: il meno rischioso), in parallelo B0–B1; poi A2/C; B2–B3 con A3; B4–B7; strumenti di gara per ultimi; pubblicazione per ultima.

---

## 11. Lacune note e rischi
**Lacune:** tutte le schermate riservate sono **dati di esempio** con un selettore di ruolo solo per l'anteprima (permessi non collegati); `NuovaDiretta` è una **copia** della logica di `/diretta` con un'altra presentazione (a porting avvenuto resta un solo file); la scheda Scout/Live score non è ancora disegnata (ondata A4); nessuna prova su dispositivi reali; il 320 px ha l'eccezione del calendario; test grafici solo in locale.
**Rischi:** permesso in più/in meno rispetto a oggi (mitigato da equivalenza + ombra + canarino + rollback); dati di minorenni esposti per categoria (controlli di categoria + prove IDOR); salvataggio combinato convocate+formazioni; spazio di pubblicazione gratuito limitato (pochi push); staff disorientato (navigazione che mostra solo ciò che si può usare, «vedi come», guida unica).

---

## 12. Dove vorremmo il tuo parere
1. **Navigazione dell'area riservata:** per ruolo, quali 3 voci «frequenti» in barra? La regola «≤5 tutte, altrimenti 3 + Altro» è giusta per un telefono?
2. **Flussi a bordo campo** (presenze, convocazioni, risultato, Scout, modifica allenamento): quanti tocchi servono oggi e come ridurli senza cambiare le operazioni.
3. **Pagina «Oggi» pubblica:** cosa devono vedere per prime famiglie e atlete?
4. **Accessibilità e prestazioni** su telefoni modesti e rete di palestra; Liquid Glass senza pesare.
5. **Permessi V2:** il modello (funzioni × azioni × squadra/categoria, nega vince, ombra e canarino) è proporzionato per una società di queste dimensioni? Cosa semplificheresti? I 6 verbi sono troppi?
6. **Ordine del porting** e rischi che non abbiamo visto.
7. **Privacy dei minorenni** nei nuovi disegni.

---

## 13. Indice dei documenti (nel repository, cartella `docs/volley-2.0/`)
`AUDIT.md` · `MAPPA-SITO.md` · `REVISIONE-ANTEPRIMA-E-PROPOSTE.md` · `AUDIT-FUNZIONALE-E-RUOLI.md` · `NAVIGAZIONE-E-DASHBOARD-PER-RUOLO.md` · `PERSONE-E-RUOLI-PAGINA-E-MATRICE.md` · `PERMESSI-V2-PROPOSTA-TECNICA.md` · `PIANO-DI-SVILUPPO.md` · questo resoconto. Codice dell'anteprima: `src/app/nuovo/**` · prove: `e2e/anteprima-2-0.spec.ts`, `unit/anteprima-ruoli.spec.ts`, `unit/permessi-v2-equivalenza.spec.ts` · prototipo: `scripts/permissions-v2/model.ts`.
