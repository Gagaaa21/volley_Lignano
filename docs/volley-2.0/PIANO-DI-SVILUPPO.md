# Volley Lignano 2.0 — Piano di sviluppo con fasi e criteri di verifica

Documento per il proprietario (punto 6 del «prossimo risultato richiesto»). Tre filoni che procedono **uno alla volta** e **solo con la tua approvazione di ogni passaggio**:

- **A — Aspetto** (design iOS e riorganizzazione delle pagine): solo `src/components`, layout, CSS e JSX delle pagine.
- **B — Permessi individuali / Gestione accessi** (nessun ruolo fisso: permessi per persona, funzione, azione e ambito; pagina «Gestione accessi»): **fermo alla progettazione** finché non approvi la proposta definitiva.
- **C — Riordino funzionale** (partita come centro, scheda atleta unica, ecc.): ingressi e collegamenti verso funzioni che già esistono.

**Sempre valido:** nessuna scrittura sul database reale durante i test grafici (modalità demo locale) · nessuna pubblicazione in produzione · nessuna modifica a `src/lib/**`, API, azioni, schema, autenticazione, motori Scout/Live score senza approvazione · nessuna funzione o pagina eliminata · vecchi indirizzi compatibili · prove esistenti sempre verdi e mai indebolite.

---

## 0. Dove siamo (8 dicembre 2026)
| Cosa | Stato |
|---|---|
| Audit tecnico, mappa del sito, revisione dell'anteprima, audit funzionale | ✅ consegnati |
| Anteprima corretta (P1–P16): calendario completo, Classifica+Bilancio, Diretta, colori U14/U15, identità Minivolley, tocchi/testi/area sicura/stati, navigazione per permessi, dashboard con soli blocchi esistenti | ✅ nell'anteprima privata, **da approvare** |
| **Handover dell'8 dicembre:** modello a ruoli sostituito dai **permessi individuali**; progettazione «Gestione accessi», catalogo delle azioni, matrice, verifica di equivalenza, tabelle riviste (nessun SQL eseguito), complessità, proposta definitiva | ✅ documenti aggiornati, **da approvare** |
| Anteprima grafica dei permessi (`/nuovo/admin/persone…`, «vedi come» per ruolo) | ⚠ **ancora a ruoli: superata**, non va valutata; si rifà dopo l'approvazione (A5/B5) |
| Porting delle pagine | ⏸ **non iniziato** (aspetta l'approvazione) |
| Qualsiasi migrazione / schema / permessi in produzione | ⏸ **non autorizzato** |

---

## 1. Filone A — Aspetto (ondate)
Ogni ondata termina con **anteprima privata + immagini a misura di telefono + elenco dei controlli**, e **aspetta il tuo via libera**.

| Ondata | Contenuto | Pagine | Criteri di uscita (tutti da soddisfare) |
|---|---|---|---|
| **A0 — Fondamenta** | componenti condivisi definitivi (barra, tab bar, elenchi, widget, fogli, stati, campi, interruttori), area sicura, chiusura del doppio sistema grafico *non ancora* | — | prove sui componenti; 320/375/390/430 px, tablet, computer; chiaro/scuro; movimento ridotto; nessun tocco < 44 px, nessun testo < 12 px (misurati con il controllo automatico già usato); nessuno sbordo orizzontale |
| **A1 — Sito pubblico** | Oggi, Calendario (mese, agenda, dettaglio), Classifica+Bilancio, Diretta; Minivolley (Oggi, Calendario, Presenze, Notifiche); Notifiche; Login; **pagina della famiglia** `/disponibilita/[codice]` | 11 | tutte le prove e2e pubbliche verdi; PDF e ICS identici; notifiche e PWA verificate; la prova «mai le statistiche di una singola atleta» verde; nessuna richiesta nuova al database; `/diretta/grafica` e tabellone **non toccati** |
| **A2 — Area riservata base** | navigazione adattiva vera, Oggi, Partite (hub), Allenamenti, Presenze | ~20 | e2e di creazione/modifica/cancellazione di allenamenti e partite; registrazione presenze; **permessi invariati** (stesse guardie di oggi); Minivolley; ogni pulsante nascosto ha ancora il controllo lato server |
| **A3 — Area riservata secondaria** | Assenze, Schede (IA), Test fisici, Certificati, Pronostici, Trasferte, Staff, Schede atlete, Guida, Cambio password | ~25 | e2e per sezione; **protezioni sensibili** (certificati, trasferte, contatti) verificate; PDF/CSV invariati nel contenuto |
| **A4 — Strumenti di gara** | Scout (4 pagine), Live score, Pulsantiera: **solo aspetto dei comandi** | 6 | **tutte** le prove Scout/Live score/diretta/tabellone verdi; nessuna differenza nei calcoli (confronto automatico dei risultati su partite di prova); a bordo campo: tocchi grandi, nessuno scorrimento accidentale |
| **A5 — Sistema e Gestione accessi** | Centro di controllo, Manutenzione, Modalità prova; **pagina «Gestione accessi»** (solo aspetto finché B5 non è approvato) | 3 + 1 | backup e ripristino identici; modalità prova identica; la nuova pagina non salva nulla finché non è attiva la fase B |
| **A6 — Pagine speciali e PDF** | verifica che `/diretta/grafica`, `/tabellone`, `/tabellone/[chiave]` restino **identici** (sfondo trasparente, schermo intero); PDF invariati nei contenuti | 3 | confronto visivo prima/dopo; prove diretta e tabellone verdi |
| **A7 — Chiusura** | eliminare il vecchio CSS non più usato, pulizia, prove complete, **prova su telefoni veri** (iPhone, Android), preparazione alla pubblicazione | — | **tutte** le prove verdi (unitarie 1000+ ed e2e), build riuscita, nessun avviso nuovo, prova su dispositivo; **la pubblicazione richiede la tua approvazione esplicita** |

Regole delle ondate: si riscrive solo la presentazione; si mantengono gli attributi `data-*` delle prove (le prove si aggiornano solo dove cambia un testo, mai si indeboliscono); il porting passa per **modelli di pagina** (Elenco, Dettaglio/Hub, Modulo, Registro rapido, Strumento a schermo pieno, Sistema, Documento) per evitare 63 disegni diversi.

## 2. Filone C — Riordino funzionale (senza cambiare le funzioni)
Procede dentro le ondate A2–A3, perché sono collegamenti:

| Passo | Cosa | Dipende da | Criteri |
|---|---|---|---|
| C1 | **Partita come centro:** schede (Panoramica, Convocate, Formazioni, Assenze, Trasferta, Scout, Live score, Documenti, Pronostico) che aprono gli strumenti esistenti già filtrati sulla partita | A2 | ogni scheda compare solo col permesso attuale; nessun duplicato di logica; vecchi indirizzi funzionanti |
| C2 | **Federazione dentro Partite** (riquadro + riconciliazione in un'unica sezione) | A2 | stesse azioni e stessi dati; fonti nel Centro di controllo invariate |
| C3 | **Scheda atleta unica** (Presenze, Test, Certificato, Link famiglia, Contatti, Convocazioni; Statistiche solo Developer) | A3 | ogni sezione visibile come oggi (stessi permessi); vecchi indirizzi funzionanti; i dati delicati restano protetti |
| C4 | **Esportazioni contestuali** (menu «⋯») | A2–A3 | stessi percorsi PDF/CSV/ICS, un solo pulsante per documento |
| C5 | **Guida unificata** con tour richiamabili | A3 | contenuto invariato, filtrata per permessi |
| C6 | **Assenze e Link famiglia con permessi indipendenti** | **B3–B4 verificati** | solo dopo l'approvazione e la verifica del nuovo sistema; fino ad allora seguono «Partite» come oggi |
| C7 | Rubrica genitori **mantenuta** (decisione tua) | — | nessuna modifica |

## 3. Filone B — Permessi individuali / Gestione accessi (fermo alla progettazione)
Ogni fase aspetta **la tua approvazione**; nessuna tocca la produzione senza la tua conferma esplicita.

| Fase | Cosa | Autorizzazione richiesta | Criteri di uscita |
|---|---|---|---|
| **B0** | **Modello individuale definitivo**: risposta alle decisioni ancora aperte (§14.2 della proposta tecnica; i gruppi sono **esclusi**, deciso l'8 dicembre) | **tua** | decisioni scritte nel documento |
| **B1** | **SQL definitivo + SQL di annullamento + piano di rientro (proiezione prudente, §8) + script di equivalenza** (sola lettura) + **manifesto degli accessi** (`INVENTARIO-ACCESSI.md`) + elenco esatto dei file; nulla eseguito | **tua** (su ciò che ho preparato) | nessuna esecuzione; materiali revisionati |
| **B2** | **Presentare e far approvare** le modifiche al database (2 tabelle: `staff_permissions`, `permission_audit_log` **senza chiavi esterne verso lo staff**, più i trigger di registro e di cancellazione account; interruttore `permissions_v2_mode` in `app_settings`) | **tua, esplicita** | approvazione scritta |
| **B3** | **Creare le strutture** (`espandi`, nessun dato esistente toccato) + generare le righe dai permessi di oggi (deterministico) + **prova di equivalenza sul database reale: 0 differenze**; poi **ombra** (una settimana di uso reale: 0 differenze registrate) | **tua, esplicita** | rapporto di equivalenza mostrato; registro delle differenze vuoto; `schema.sql` aggiornato; sito identico a oggi |
| **B4** | **Controlli compatibili**: `can()` / `requirePermission()`; `requireStaffPage` come adattatore; sostituzione sezione per sezione; pagine, API e azioni; **correzione `createStaffAction` → `requireDev()` con test di autorizzazione** (N-1); **filtro di categoria per record** su CSV atlete e controllo categoria sul PDF trasferte (63 coppie); funzioni di notifica con permesso e autore obbligatori | **tua** (modifica di cartelle protette) | prove di sicurezza (§12 della proposta) tutte verdi |
| **B5** | **Pagina «Gestione accessi»** (dall'anteprima grafica a pagina vera): elenco persone, scheda per gruppi, Seleziona/Deseleziona tutto, Copia permessi con differenza, Ripristina, cronologia | tua | ultimo Developer protetto; cronologia; «Vedi come» in sola lettura |
| **B6** | **Prove con account di prova** (nessun permesso, parziale, completo; categoria sbagliata; Minivolley) su anteprima e poi in produzione | **tua** | tutte le prove verdi; dashboard, notifiche e dipendenze incrociate verificate |
| **B7** | **Attivazione controllata**: ombra → canarino (**solo account di prova**) → rapporto di rientro a secco approvato → tutti; **proiezione prudente** dei vecchi campi a ogni salvataggio; rollback provato («mai più ampio»); istantanee esportate | **tua, esplicita a ogni passaggio** | rientro provato; istantanee di tutte le persone nel backup |
| **B8** | (facoltativa) pulizia del vecchio sistema dal codice | **separata, dopo almeno una stagione** | nessuna cancellazione di dati |

### Dipendenze tra i passi (aggiornate l'8 dicembre)
| Passo | Dipende da | Perché |
|---|---|---|
| A5 (Gestione accessi, aspetto) | **B0** approvato | il disegno vale solo dopo l'approvazione del modello definitivo; l'anteprima attuale dei permessi (a ruoli) è superata |
| B1 | B0 | SQL e rientro si scrivono sul modello approvato |
| B2 | B1 | si approvano materiali già visti |
| B3 | B2 + backup fresco (M0) | creazione solo dopo approvazione e copia di sicurezza |
| B4 | B3 (equivalenza 0) + manifesto | si converte ogni punto dell'inventario, non solo `requireStaffPage` |
| B5 | B4 | la pagina scrive solo quando i controlli nuovi esistono |
| B6 | B4 + B5 | prove con account di prova su tutto l'inventario |
| B7 | B6 verde + rapporto di rientro approvato | attivazione solo con il rientro sicuro già provato |
| C6 (Assenze/Link indipendenti) | B6–B7 | solo dopo la verifica del nuovo sistema |
| Flussi operativi (`FLUSSI-OPERATIVI.md`) | A2 + permessi invariati | sono collegamenti: non cambiano le regole |

## 4. Ordine consigliato
1. **Tu approvi** anteprima e proposte (questo pacchetto).
2. **A0 → A1** (sito pubblico): il più visibile, il meno rischioso (nessun permesso coinvolto).
3. In parallelo, **B0–B1** (decisioni e materiali: modello definitivo, SQL, annullamento, equivalenza), senza toccare nulla.
4. **A2 → C1/C2/C4** (area riservata base, con gli stessi permessi di oggi).
5. **B2 → B3** (approvazione e creazione delle tabelle, equivalenza, ombra) mentre si fa **A3 → C3/C5**.
6. **B4 → B5 → B6 → B7** (controlli compatibili, pagina Gestione accessi, prove con account di prova, attivazione), poi **C6**.
7. **A4 → A5 → A6 → A7**, ultima la pubblicazione, con la tua approvazione.
Gli **strumenti di gara (A4)** sono volutamente tra gli ultimi: sono i più delicati e si usano durante le partite.

## 5. Controlli che accompagnano ogni passo
- **Sempre:** controllo dei tipi, analisi del codice, prove unitarie (1000+), build, controllo automatico di tocchi ≥ 44 px / testi ≥ 12 px / sbordi, prova «mai le statistiche di una singola atleta».
- **Responsive:** 320, 375, 390, 430, tablet, computer; chiaro e scuro; movimento ridotto; area sicura iPhone.
- **Funzionale:** prove e2e della sezione toccata (creazione, modifica, cancellazione, esportazioni, notifiche, PWA); Scout, Live score, diretta e tabellone sempre verdi.
- **Sicurezza:** accesso diretto agli indirizzi con persone di prova, API senza permesso, IDOR per categoria, nessun dato sensibile in pubblico.
- **Dati:** test grafici **solo** in locale con dati di esempio; l'anteprima usa il database vero → **nessuna scrittura** da lì.
- **Pubblicazione:** ramo dedicato → anteprima privata → tua approvazione → solo allora il passaggio in produzione (e con possibilità di tornare indietro in un clic).

## 6. Rischi principali e come li gestiamo
| Rischio | Gestione |
|---|---|
| Rompere una funzione mentre si cambia l'aspetto | si cambia solo la presentazione; prove e2e per ondata; confronto dei risultati sugli strumenti di gara |
| Perdere un permesso o concederne uno in più | equivalenza a 0 differenze (già dimostrata sul prototipo) + ombra + canarino + rollback immediato |
| Complessità del modello individuale (categoria solo dove verificabile, dati senza categoria, salvataggio combinato) | elencate e trattate nella proposta tecnica (§11); decisioni esplicite |
| Esporre dati di minorenni | controlli di categoria e prove IDOR; nessun dato nuovo nel pubblico |
| Spazio di pubblicazione gratuito | poche pubblicazioni, a tappe; solo documentazione non compila |
| Ritardi dalle decisioni aperte | le decisioni sono elencate e hanno un mio consiglio predefinito |
| Staff confuso dal cambio | navigazione che mostra solo ciò che si può usare; «Vedi come»; guida unificata |

## 7. Che cosa decidi adesso
1. Approvi le correzioni dell'anteprima (sezione 0)? → parto con **A0 e A1** (sito pubblico).
2. Approvi l'**ordine** della sezione 4?
3. Le **decisioni aperte** della proposta tecnica (§14), prima fra tutte: **solo permessi individuali o anche gruppi riutilizzabili?** (consiglio: solo individuali + «Copia permessi»), anche solo con «va bene i tuoi consigli».
4. Vuoi che prepari il **materiale della fase B1** (SQL definitivo, SQL di annullamento, script di equivalenza)? È solo testo e sola lettura: nulla viene eseguito.

---

## 8. Aggiornamento notturno (8 dicembre 2026)
Fatto in autonomia **solo** dentro l'anteprima privata e la documentazione (nessun porting delle pagine vere, nessuna modifica a permessi, schema, API, azioni, autenticazione, Scout/Live score, nessuna scrittura sul database, nessun push in produzione):
- schermate di anteprima aggiunte: Registra presenze, Atlete e scheda atleta unica, Nuovo allenamento, pagina della famiglia, Login, Presenze del Minivolley, e un rimando chiaro per le schermate non ancora ridisegnate (nessun collegamento morto);
- **prove automatiche** che incorporano i criteri di questo piano: `e2e/anteprima-2-0.spec.ts` (16 prove: sbordi, contenuto tagliato, tocchi ≥ 44 px, testi ≥ 12 px a 320/375/390/430 px; area sicura; vetro e alternativa; barra e dashboard per ruolo; accesso diretto negato; calendario; Classifica/Bilancio) e `unit/anteprima-ruoli.spec.ts` (6 prove sulle regole di navigazione e ruoli);
- **prova di equivalenza della migrazione dei permessi** su un prototipo (`scripts/permissions-v2`, non usato dal sito) con `unit/permessi-v2-equivalenza.spec.ts`: tutte le 4096 combinazioni di pagine × squadre × funzioni × azioni → **0 differenze** rispetto a oggi (criterio di B3, già soddisfatto in teoria; resta da ripetere sugli account reali con script di sola lettura);
- risultato: 996 prove unitarie verdi (985 + 11), 16 prove nel browser nuove verdi, build riuscita.

---

## 9. Aggiornamento dell'8 dicembre 2026 (handover del consulente)
**Fase attuale: solo analisi, progettazione e aggiornamento dei documenti.** Non sono stati eseguiti SQL né migrazioni, non è stato toccato lo schema, l'autenticazione, `requireStaffPage`, le API, le azioni del server, i permessi di produzione; nessuna pagina o funzione eliminata; nessuna pubblicazione in produzione; nessuna scrittura sul database reale (solo letture e conteggi).
- **Documenti aggiornati al modello individuale:** `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md` (ex «Persone e ruoli»), `PERMESSI-V2-PROPOSTA-TECNICA.md`, `NAVIGAZIONE-E-DASHBOARD.md` (ex «…per ruolo»), questo piano, `AUDIT-FUNZIONALE-E-RUOLI.md` (sezioni sui ruoli segnate come superate), `MAPPA-SITO.md`, `RESOCONTO-PER-CHATGPT.md`.
- **Prototipo (fuori dal sito) aggiornato:** `scripts/permissions-v2/model.ts` ora modella persone senza ruoli: righe (funzione, azione, ambito), catalogo delle azioni sensate, categoria solo dove verificabile, «Copia permessi» (immutabile), confronto, istantanee e ripristino, invarianti del Developer.
- **Prove:** `unit/permessi-v2-equivalenza.spec.ts` (36 prove): 0 differenze su 4.423.680 combinazioni, sulle **7 configurazioni reali dei 10 Admin** (anonime), più le prove su categoria, copia, confronto/ripristino, Developer e **catalogo = azioni reali del sito**.
- **Anteprima grafica dei permessi:** ancora a ruoli → **superata**, non da valutare.

---

## 10. Aggiornamento dell'8 dicembre 2026 — valutazione complessiva del consulente
Recepita **solo come analisi e documentazione** (nessun SQL sul database reale, nessuna modifica a schema, autenticazione, `requireStaffPage`, API, azioni, motori Scout/Live Score, permessi di produzione; nessuna pubblicazione). Novità:
- **Rollback dopo l'attivazione** riprogettato: proiezione prudente dei vecchi campi dai permessi attuali + verifica «mai più ampio» + rapporto + conferma (proposta tecnica §8).
- **Registro e chiavi esterne:** incompatibilità **provata** su un Postgres in memoria; soluzione senza FK verso lo staff (§5.1).
- **Salvataggio combinato** tutto-o-niente (§3.2); **notifiche** in tre operazioni distinte (§3.1); **«nega vince» eliminato** dal modello e dalla documentazione.
- **Verifica degli accessi** ampliata e basata sull'inventario (54 pagine, 26 API, 79 azioni; 27 file leggono `allowedPages`; 4 API con controllo proprio).
- **Flussi operativi** documentati (8 flussi) in `FLUSSI-OPERATIVI.md`; **decisioni** raccolte in `DECISIONI-E-RIEPILOGO-8-DIC.md`.
- Prototipo e prove: 22 prove sul modello individuale (proiezione di rientro, salvataggio combinato, navigazione dalle 7 configurazioni reali, catalogo = azioni reali).

---

## 11. Corrispondenza tra migrazione (M0–M7) e sviluppo (B0–B8) — handover consolidato
| Sviluppo | Migrazione | Note |
|---|---|---|
| B0 | — | modello definitivo e decisioni chiuse |
| B1 | prepara M0–M3 | SQL, annullamento, script di equivalenza, **manifesto di tutte le capacità reali con prova di completezza**, **prova di conservazione dei dati** (conteggi e impronte prima/dopo): **nulla eseguito** |
| B2 | approva M0–M2 | include l'**approvazione esplicita dell'effetto del trigger su `staff` da M1** |
| B3 | esegue M0 (backup), M1 (tabelle), M2 (generazione), M3 (equivalenza) | solo dopo B2 |
| B4 | prepara `shadow` | controlli compatibili; `requireStaffPage` come adattatore |
| B5 | — | pagina Gestione accessi |
| B6 | prima di M5 | prove complete con account di prova e archivio locale |
| B7 | M4 ombra → M5 canarino → M6 attivazione | solo dopo il rapporto e l'approvazione |
| B8 | M7 | facoltativa, approvazione separata |
**Fase attualmente consentita:** consolidamento documentale e verifica in sola lettura (`RAPPORTO-CONSOLIDAMENTO-HANDOVER.md`). **B1 non è iniziata:** prima si chiudono le decisioni A1–A5 e N-1…N-5.

---

## 12. Direttive aggiornate dell'8 dicembre — vincoli trasversali e stato
**Criterio di BLOCCO trasversale (ogni fase, B1–B8 e M0–M7): conservazione integrale dei dati esistenti** — account, atlete, partite, convocazioni, formazioni, presenze, assenze, certificati e file, schede, test, pronostici, Scout, Live Score, trasferte, rubriche, link famiglia, storici, impostazioni. Nessuna cancellazione, duplicazione, rigenerazione di identificativi, azzeramento o adattamento retroattivo; un backup non autorizza operazioni distruttive. Prima di una migrazione: backup verificabile + procedura di ripristino, conteggi e impronte degli identificativi, integrità referenziale e storage, prova a secco, **fermarsi se non si dimostra la conservazione**. Dopo: confronto dei conteggi, identificativi invariati, relazioni e file, rapporto delle differenze, **nessuna attivazione se c'è una differenza imprevista** (dettaglio: `PERMESSI-V2-PROPOSTA-TECNICA.md` §1.1).
**Recepito:** catalogo a **63 coppie** (*Trasferte · esportare*, *Atlete · esportare*); N-1 risolto (creazione account solo Developer, correzione in **B4**, non ora); manifesto B1 su tutte le capacità reali; rollback che non riapre capacità riservate al Developer; invariante ambito ⊆ `allowed_teams`.
**Non iniziare B2, B3, B4** fino a nuova approvazione. **Ancora aperte:** A1–A5, N-3, N-4, N-5 e **N-6** (scrittura di `allowed_pages`, nuova).

