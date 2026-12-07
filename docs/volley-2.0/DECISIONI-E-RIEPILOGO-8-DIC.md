# Volley Lignano 2.0 — Decisioni necessarie e riepilogo delle modifiche documentali (8 dicembre 2026)

Documento per il proprietario. **Fase attuale: solo analisi, progettazione e documentazione.** Non autorizza fasi successive: ogni fase tecnica va presentata e approvata separatamente.

## 1. Decisioni già prese (dalla valutazione del consulente)
Permessi **individuali**, **nessun gruppo** · «Copia permessi» con differenze, senza legame dopo la copia · descrizione libera e facoltativa, senza effetti · Developer sempre completo, non declassabile, almeno uno · Gestione accessi e creazione/eliminazione account **solo Developer** · dato senza categoria **non accessibile** a chi è limitato · U14 e U15 separati **≠** tutta la squadra (ambito di squadra intera esplicito) · limite per categoria **solo** dove il dato la contiene (partite e atlete) · funzioni del Minivolley **invariate** (anche Assenze e Link famiglia) · salvataggio combinato **tutto o niente** · **togliere = non concedere** (niente «nega vince») · rollback che **non amplia** gli accessi · Assenze e Link famiglia indipendenti **solo dopo** la verifica del nuovo sistema.

## 1bis. Consolidate dall'«Handover consolidato» (8 dicembre, §4.4)
Prima elencate come aperte in questo documento, ora **decise dal proprietario**: invio manuale solo Developer · «Notificare» come azione sulle funzioni · avvisi staff = chi può vedere · ombra di una settimana con vecchia matrice **congelata** (doppia scrittura solo con approvazione separata) · nomi delle atlete visibili nelle funzioni autorizzate · Schede atlete solo Developer · barra a cinque posti compresa Oggi · descrizione libera (`staff.description` in linea di principio, da non aggiungere ora) · rifiuto dell'avviso richiesto senza «Notificare» e salvataggio combinato tutto o niente · funzione Staff = sola visualizzazione dell'elenco. *(Cronologia: erano le righe 2, 3, 4, 6, 7, 9, 10 e 12 della tabella dell'8 dicembre mattina.)*

## 2. Decisioni ancora necessarie al proprietario (aggiornate)
| # | Domanda | Consiglio |
|---|---|---|
| **A1** | **`deleteTraining` avvisa sempre le famiglie** (senza interruttore). Chi può eliminare ma non notificare: elimina **senza avviso** (l'interfaccia lo dice) o non può eliminare? | elimina senza avviso; **nessuna implementazione senza decisione** |
| **A2** | **Rientro:** chi perde accesso perché il vecchio sistema non rappresenta i suoi limiti viene riabilitato **a mano** dal Developer dopo il rapporto? (la procedura prudente è già un requisito) | sì |
| **A3** | **Accesso negato:** rimando alla dashboard con avviso (pagine) o pagina «Non hai accesso»; per record di altra categoria/squadra: **403 o 404**. Confronto in `RAPPORTO-CONSOLIDAMENTO-HANDOVER.md` §11 | rimando con avviso; 404 per i record (nessuna enumerazione) — **solo un consiglio, non un'approvazione** |
| **A4** | **Ordine esatto delle voci** (non risulta conferma): Partite · Presenze · Allenamenti · Trasferte · Live Score · Schede · Test fisici · Certificati · Pronostici · Scout · Guida · Staff | confermare o riordinare |
| **A5** | `demoSeed.ts` fuori da `src/lib` (non urgente) | solo nella fase di pulizia |
| **N-3** | **Effetto del trigger su `staff` da M1** (eliminare un account scrive nel registro anche con `off`): lo approvi? | **non presumere**: sì, con l'ordine di annullamento già provato |
| **N-4** | **Progetto/ramo Supabase di prova** per validare lo SQL su Postgres reale, con eventuali costi | **non presumere**; nessuna creazione senza richiesta e approvazione esplicita |
| **N-5** | **Riga applicativa preventiva `account.delete_requested`** per attribuire l'autore della cancellazione | **non presumere** |
| **N-6** *(nuova)* | **Scrittura di `allowed_pages`** (proiezione prudente) in M6 e nel rientro: l'unica modifica a righe esistenti di `staff` (campo di permesso; identificativi, credenziali, `allowed_teams` non toccati). Va approvata separatamente da M1–M3 | non presumere |

**Risolte con le direttive dell'8 dicembre (non sono più domande):**
- **N-1** creazione account solo Developer: nessuna concessione in migrazione; correzione `requireDev()` in `createStaffAction` prevista in **B4**, **non applicata ora**; prima di M2 si documenta quali account perderebbero la capacità (oggi 1 su 10) e come il Developer gestirà le esigenze operative.
- **N-2** catalogo a **63 coppie**: aggiunte *Trasferte · esportare* e *Atlete · esportare* (non sostituite da «vedere»); filtro di categoria obbligatorio per il CSV.
**Vincolo trasversale (criterio di blocco):** conservazione integrale dei dati esistenti in ogni fase (`PERMESSI-V2-PROPOSTA-TECNICA.md` §1.1).

## 3. Riepilogo delle modifiche documentali (documento · che cosa · perché)
| Documento | Modifica | Ragione |
|---|---|---|
| `PERMESSI-V2-PROPOSTA-TECNICA.md` | **§8 rollback riscritto** (proiezione prudente, verifica «mai più ampio», rapporto, conferma, ordine campi→interruttore, canarini solo di prova) | criticità 5.1: l'«off» semplice amplierebbe gli accessi |
| | **§5.2 nuovo:** il trigger su `staff` agisce da M1 (non dipende dall'interruttore) e l'**annullamento ha un ordine** (trigger e funzione prima delle tabelle), provato; nomi delle colonne controllati su `schema.sql` (`full_name`, non `name`); rollback: si scrive **solo `allowed_pages`** | revisione finale: evitare un ampliamento nascosto e un blocco delle eliminazioni |
| | **§5.1 nuovo e SQL corretto**: registro **senza FK** verso `staff`, trigger di istantanea alla cancellazione, blocco `TRUNCATE`; provato su Postgres in memoria | criticità 5.2: l'eliminazione di un account falliva |
| | **§3.2 nuovo**: salvataggio combinato tutto o niente | criticità 5.3 |
| | **§3.1 nuovo**: notifiche in tre operazioni (famiglie, staff, manuale), con il caso `deleteTraining` | criticità 5.4 |
| | **«Nega vince» eliminato** dal modello, dalle tabelle e dalle prove | criticità 5.5 |
| | **§12 riscritto**: verifica definitiva (inventario 52/26/78, 11 account di prova, prova guidata dal manifesto e di completezza, nessuna scrittura reale) | criticità 5.6 |
| | §10 da «decisione aperta» a «decisione presa: nessun gruppo»; §11 complessità (19); §14 decisioni (prese / ancora necessarie); §15 proposta definitiva; §9 conteggi corretti (78 azioni, 4 API con controllo proprio) | direttive 4.1 e 11 |
| `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md` | catalogo (Convocazioni con «notificare»; ora 63 coppie); §3.1 notifiche in tre operazioni; «Perché può?» e «persone senza permessi»; tabella di verifica con rientro, salvataggio combinato, navigazione; domande aggiornate | direttive 4, 5.4, 6 |
| `NAVIGAZIONE-E-DASHBOARD.md` | barra «cinque posti compresi Oggi»; **verifica sulle 7 configurazioni reali** (A–G, due squadre, Developer) al posto degli esempi dimostrativi | direttiva 7 |
| `PIANO-DI-SVILUPPO.md` | B0–B8 precisati (rientro, manifesto, FK); **tabella delle dipendenze**; §10 aggiornamento | direttive 10 e 11 |
| `RESOCONTO-PER-CHATGPT.md` | §00 e §9 riscritti; elenco documenti; conteggi (1027 prove) | resoconto coerente con i documenti |
| `AUDIT-FUNZIONALE-E-RUOLI.md`, `MAPPA-SITO.md`, `AUDIT.md`, `REVISIONE-ANTEPRIMA-E-PROPOSTE.md` | note e righe sui ruoli segnate come superate; niente «nega vince» | eliminare le contraddizioni col vecchio modello |
| **Nuovo** `INVENTARIO-ACCESSI.md` | elenco generato in sola lettura di pagine, API, azioni e guardie; 27 file che leggono `allowedPages` | base della verifica 5.6 |
| **Nuovo** `FLUSSI-OPERATIVI.md` | 8 flussi con partenza, tocchi, schermate, operazioni, riduzione, permessi | direttiva 8 |
| **Nuovo** `DECISIONI-E-RIEPILOGO-8-DIC.md` | questo documento | direttiva 11, punti 7 e 8 |
| **Direttive aggiornate (8 dicembre, seconda)** | catalogo a 63 coppie, regole CSV/PDF, manifesto di tutte le capacità reali, rollback sulle capacità reali, vincolo di conservazione dei dati, correzione di `createStaffAction` pianificata in B4, N-1/N-2 risolti, N-6 nuova | direttive aggiornate |
| **Nuovo** `RAPPORTO-CONSOLIDAMENTO-HANDOVER.md` | matrice decisioni, registro contraddizioni (C1–C10), conteggi verificati, revisione catalogo/Minivolley/rollback/audit SQL/notifiche, accesso negato, piano B1 | risposta all'«Handover consolidato», §12 |
| Prototipo e prove (fuori dal sito) | `scripts/permissions-v2/model.ts` e `unit/permessi-v2-equivalenza.spec.ts` (36 prove): catalogo contro azioni reali, proiezione di rientro, salvataggio combinato, navigazione, senza «nega vince»; `inventario.py`; `prova-registro-pglite.mjs` | dimostrare, non solo descrivere |

## 4. Che cosa NON è stato fatto
Nessun SQL sul database reale, nessuna tabella creata, nessuna modifica a schema, permessi attuali, `requireStaffPage`, autenticazione, API, azioni del server, motori Scout/Live Score; nessuna scrittura sul database reale; nessuna pubblicazione in produzione; nessuna pagina o funzione eliminata; nessun porting delle pagine reali. L'unica prova «sul database» è stata fatta su un **Postgres in memoria** (PGlite), nella cartella temporanea, **senza collegamento a Supabase**.
**Limiti dichiarati:** i «tocchi» dei flussi sono stime dal codice (da misurare su telefono); la classificazione delle API pubbliche va confermata con prove in B6; l'anteprima grafica dei permessi è ancora a ruoli (superata) e il lavoro grafico richiede ancora prove su dispositivi reali.
