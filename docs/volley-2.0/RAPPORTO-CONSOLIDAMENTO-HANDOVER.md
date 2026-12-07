# Volley Lignano 2.0 — Rapporto di consolidamento (risposta all'«Handover consolidato»)

> **Aggiornamento dopo le «Direttive operative aggiornate» (8 dicembre):** **N-1 e N-2 sono risolti** (creazione account solo Developer, correzione in B4 non applicata ora; catalogo a **63 coppie** con *Trasferte · esportare* e *Atlete · esportare*). Il manifesto di tutte le 156 superfici e la prova «mai più ampio» sulle capacità reali esistono ora come artefatti di progettazione (§16). Nuova decisione aperta **N-6**. Le sezioni qui sotto conservano la cronologia: dove dicono «61» o «aperta» valgono le righe di §16.

Data: 8 dicembre 2026. **Solo analisi, confronto, verifica in sola lettura e aggiornamento dei documenti.** Nessun codice applicativo, schema, database, account, permesso, API, azione, notifica, Scout, Live Score, federazione o configurazione è stato modificato; nessun SQL eseguito; nessuna pubblicazione. Ogni sezione corrisponde al punto indicato del §12 dell'handover.

> **Tre scoperte che richiedono attenzione prima di B1** (dettaglio nelle sezioni indicate):
> 1. **La creazione di account oggi NON è riservata al Developer** (§4, C1): `createStaffAction` richiede solo la pagina «staff», e un nuovo Admin riceve «staff» di default. Contraddice la decisione consolidata *e* un'affermazione dei nostri stessi documenti.
> 2. **Il catalogo di 61 coppie non copre tutte le operazioni reali** (§6): mancano almeno *Trasferte · esportare* (PDF della trasferta) e *Atlete · esportare* (CSV dell'anagrafica, oggi sotto «presenze»). Non basta: la prova «mai più ampio» del rollback vale **solo se il catalogo coincide con le capacità reali** (§8).
> 3. **Il trigger su `staff` agisce da M1** e cambia il comportamento dell'eliminazione degli account anche con l'interruttore su `off`: l'handover chiede un'**approvazione esplicita prima di M1** (§9, §12).

---

## 1. Documenti letti e stato reale del repository
**Letti per intero:** handover consolidato; `RESOCONTO-PER-CHATGPT`, `DECISIONI-E-RIEPILOGO-8-DIC`, `PERMESSI-V2-PROPOSTA-TECNICA`, `GESTIONE-ACCESSI-PAGINA-E-MATRICE`, `INVENTARIO-ACCESSI`, `FLUSSI-OPERATIVI`, `NAVIGAZIONE-E-DASHBOARD`, `PIANO-DI-SVILUPPO`, `AUDIT`, `MAPPA-SITO`, `REVISIONE-ANTEPRIMA-E-PROPOSTE`, `AUDIT-FUNZIONALE-E-RUOLI` (cartella `docs/volley-2.0/`).
**Stato verificato oggi (non presunto):** ramo `claude/volley-2-0`; working tree **pulito**; `HEAD` = `origin/claude/volley-2-0` = `c7717cc`; **nessuna modifica a `src/` e `supabase/`** dal commit dell'anteprima `7ba9d20` (verificato con `git diff`); i commit successivi toccano solo `docs/`, `scripts/permissions-v2/` e `unit/`. Il ramo di produzione non è stato toccato. Prove unitarie: 1013 verdi (ultima esecuzione completa prima di questo rapporto; in questa fase non è cambiato codice).

## 2. Differenze tra il repository e l'handover
| # | Dove | Differenza | Esito |
|---|---|---|---|
| D1 | `DECISIONI-E-RIEPILOGO-8-DIC` §2, `PERMESSI-V2` §14.2, `RESOCONTO` §00/§9, `GESTIONE-ACCESSI` §9 | elencano come **aperte** decisioni che l'handover (§4.4) dà per **consolidate**: invio manuale solo Developer, «Notificare» come azione, ombra di una settimana con vecchia matrice congelata, nomi delle atlete visibili, Schede atlete solo Developer, barra «cinque posti compresa Oggi», descrizione libera (in linea di principio), conferma del salvataggio combinato e dell'avviso rifiutato | **corretto** nei documenti (storia conservata: «prima aperta, consolidata il 8 dic.») |
| D2 | `GESTIONE-ACCESSI` §3 e §7, `PERMESSI-V2` §2 | dicono che creare account sia del Developer: **il codice dice altro** (C1) | **corretto** e segnalato come decisione/rischio |
| D3 | `PERMESSI-V2` §4 e §11, `GESTIONE-ACCESSI` | «Assenze e Link famiglia mantengono la disponibilità attuale» è ambiguo (§4.3 handover) | **corretto**: indipendenza solo dove esistono oggi (U14·U15) |
| D4 | `PIANO` / `PERMESSI-V2` | M0–M7 (migrazione) e B0–B8 (sviluppo) senza corrispondenza esplicita | **aggiunta** la tabella di corrispondenza |
| D5 | `INVENTARIO-ACCESSI` | conteggi senza definizione («54 file», «~50», «27 file») | **aggiunte** le definizioni (§5 di questo rapporto) |
| D6 | `NAVIGAZIONE` §2.2 | «da confermare» sul conteggio dei cinque posti | **chiuso** (consolidato) |
| D7 | `FLUSSI-OPERATIVI` §8 | dice che il PDF della trasferta richiede «esportare» su Trasferte, ma il catalogo non ha quella coppia | **segnalato** (§6), non corretto: è una decisione di catalogo |
Nessun documento contiene decisioni **assenti** dall'handover, tranne quelle elencate in §3 come «proposte non approvate».

## 3. Matrice delle decisioni
### 3.1 Approvate (dall'handover)
Permessi individuali, nessun gruppo, nessun ruolo applicativo · qualifica descrittiva · «Copia permessi» con confronto e senza legami · togliere = non concedere · Developer da `staff.role`, non declassabile, almeno uno · account e Gestione accessi **solo Developer** · `allowed_teams` e `hidden_from_admins` separati dai permessi · ambiti `u14u15`/`U14`/`U15`/`minivolley`, `u14u15` esplicito, U14+U15 ≠ `u14u15`, dato senza categoria non accessibile a chi è limitato, categoria dal record · Minivolley invariato (anche Assenze/Link famiglia **non disponibili**) · salvataggio combinato tutto o niente · nomi delle atlete visibili nelle funzioni autorizzate · invio manuale solo Developer · «Notificare» = azione · avvisi staff = chi può vedere · Schede atlete solo Developer · barra a cinque posti compresa Oggi · descrizione libera facoltativa (`staff.description` approvata **in linea di principio**, non da aggiungere ora) · ombra di una settimana con vecchia matrice **congelata**, niente doppia scrittura senza approvazione · rollback che non amplia · nessuna pulizia prima della fase dedicata · funzione Staff = sola visualizzazione dell'elenco (§6.7).
### 3.2 Aperte (davvero non risolte)
| # | Tema | Stato |
|---|---|---|
| A1 | `deleteTraining` (avvisa sempre): eliminare senza avviso o bloccare? | **aperta** — nessuna implementazione senza decisione |
| A2 | Riabilitazione manuale dopo il rientro | **da confermare** (la procedura prudente è un requisito) |
| A3 | Accesso negato: rimando con avviso o pagina «Non hai accesso»; e per record di altra categoria/squadra 403 o 404 | **contraddizione non risolta** (§11) |
| A4 | Ordine esatto delle voci | **proposta** (non risulta conferma esplicita): Partite · Presenze · Allenamenti · Trasferte · Live Score · Schede · Test fisici · Certificati · Pronostici · Scout · Guida · Staff |
| A5 | Spostamento di `demoSeed.ts` | **non urgente**, solo nella fase di pulizia |
### 3.3 Nuove, emerse da questa verifica (da sottoporre)
| # | Tema | Perché |
|---|---|---|
| N-1 | **Creazione account da parte di chi ha la pagina «staff»** (1 Admin su 10 oggi): la migrazione la toglie (decisione consolidata) o la conserva? | C1: oggi succede; «conserva esattamente» e «solo Developer» sono in tensione |
| N-2 | **Catalogo:** aggiungere *Trasferte · esportare* e *Atlete · esportare* (63 coppie) o far dipendere quei file da «vedere» (61)? | §6 |
| N-3 | **Approvazione esplicita dell'effetto del trigger su `staff` da M1** | handover §8.5 |
| N-4 | **Come validare lo SQL su un Postgres reale** (ramo/progetto di prova Supabase, con costo) prima di B3 | PGlite non basta (§9) |
| N-5 | **Autore dell'evento** nelle righe scritte dal trigger (il trigger non lo conosce): riga applicativa «richiesta di eliminazione» prima della cancellazione? | §9 |

## 4. Registro delle contraddizioni (documento · sezione · testo in conflitto · correzione)
| ID | Documento · sezione | Testo in conflitto | Correzione / stato |
|---|---|---|---|
| **C1** | `GESTIONE-ACCESSI` §3 (riga Staff) e §7; `PERMESSI-V2` §2 | «creare/togliere account … restano del Developer», «`requireDev()` (Staff: crea/togli …)» | **Codice:** `createStaffAction` usa `requireStaffPage("staff")`; solo `deleteStaffAction` e `updateStaffAction` usano `requireDev`. La pagina Staff mostra il modulo «Nuovo account admin» a chiunque abbia «staff». **Aggiornati i documenti** con il fatto; **correzione del codice proposta, non applicata**: `requireDev()` in `createStaffAction` |
| C2 | `DECISIONI-E-RIEPILOGO` §2 (n. 2, 3, 4, 6, 7, 9, 10, 12), `PERMESSI-V2` §14.2, `RESOCONTO` §00/§9, `GESTIONE-ACCESSI` §9 | «ancora necessarie» | Spostate tra le consolidate (D1) |
| C3 | `PERMESSI-V2` §4 punto 2 e §11 riga 6 | «mantengono la disponibilità attuale» | «Assenze, Link famiglia e Rubrica **non esistono** per il Minivolley e restano così; l'indipendenza dei permessi vale solo per U14·U15» |
| C4 | `FLUSSI-OPERATIVI` §8 vs `PERMESSI-V2` §9 / catalogo | «PDF: esportare» su Trasferte, ma Trasferte non ha «esportare» | Aperto (N-2); aggiunta una nota nei Flussi |
| C5 | `PERMESSI-V2` §12.2 «tutte le azioni» | «prova guidata» ma l'inventario è una tabella generata, non un manifesto con prova automatica | Chiarito: il **manifesto automatico con prova di completezza è un artefatto di B1** (§8.2 handover), oggi esiste solo l'inventario generato |
| C6 | `PERMESSI-V2` §8 «mai più ampio» | la proprietà è dimostrata **sul catalogo**, ma vale solo se il catalogo coincide con le capacità reali (C1, C4, atlete CSV) | §8 di questo rapporto; aggiunta avvertenza |
| C7 | `AUDIT-FUNZIONALE` §6.3 («Non hai accesso» o 404), `NAVIGAZIONE` §2.5, `PERMESSI-V2` §14.2, `DECISIONI` n. 8 | consigli diversi sull'accesso negato | **Non risolta** (A3): conservata la cronologia, nessun consiglio trasformato in approvazione |
| C8 | `INVENTARIO` / `PERMESSI-V2` §7 «54 file» vs «~50» vs «27» | conteggi senza definizione | Definizioni in §5; i numeri sono **superfici diverse**, non sommabili |
| C9 | `PIANO` / `PERMESSI-V2` | M0–M7 e B0–B8 mischiati | Tabella di corrispondenza (§12 di questo rapporto e `PIANO`) |
| C10 | `PERMESSI-V2` §7 M1 / `DECISIONI` | «Con `off` … identico a oggi» corretto in §5.2, ma non c'era un punto di **approvazione** prima di M1 | Aggiunto N-3 |

## 5. Verifica dei conteggi (fatta oggi sul ramo)
| Numero | Che cosa misura | Verificato | Note |
|---|---|---|---|
| **61** | coppie funzione/azione del **catalogo** (mostrate in Gestione accessi) | **61** (somma di `CATALOG`, asserita da una prova) | non è il numero delle azioni del codice; potrebbe diventare 62–63 (N-2) |
| **78** | funzioni **esportate** nei 24 file di azioni | **78** | **64** dietro una pagina di sezione (63 delle sezioni + `createStaffAction`, che richiede solo la pagina «staff»), **8** solo Developer (Centro di controllo 4, `updateStaffAction`, `deleteStaffAction`, modalità prova 2), **2** personali (cambio squadra, cambio password), **4** pubbliche o di accesso (pagina della famiglia 3, login). *(In precedenza «63 delegabili»: il conto non includeva `createStaffAction`.)* |
| **52** | pagine sotto `/admin` | **52** | le altre 11 pagine dell'app sono pubbliche o speciali (`/tabellone` ha una guardia «scout») |
| **26** | route API | **26** | **16** con guardia di account (4 con controllo proprio), **1** iscrizione push con sessione facoltativa, **1** con segreto di servizio, **8** pubbliche per costruzione (diretta ×3, logo federazione, live score pubblico, push prompt/status, tabellone con chiave) |
| **54** | file che **nominano** `requireStaffPage` | **54** | **53** contengono la forma `requireStaffPage(`; **49** hanno la forma in codice non commentato (compresa la definizione in `guard.ts`); gli altri la citano in commenti o importazioni |
| **27** | file che **leggono** `allowedPages` | **27** | classificazione indicativa: ~18 sono controlli di accesso/visibilità (layout, dashboard, pagine, 4 API, header, tour, `guard.ts`, `push.ts`, accessi Scout/Trasferte), 4 sono dati/tipi (`types.ts`, `repo`, `memory`, `supabase`), 5 gestiscono i permessi (Centro di controllo ×3, Staff ×2) |
| **4** | API con controllo **proprio** (senza `requireStaffPage`) | **4** | foto certificati, PDF convocazioni, PDF formazioni, stato Live Score. **Le API Scout e Trasferte** hanno accessi dedicati (`lib/scout/access.ts`, `lib/trips/access.ts`), anch'essi da convertire |
| **11** | layout di sezione con `requireStaffPage` | **11** | invariato |
L'inventario rigenerato oggi coincide con `INVENTARIO-ACCESSI.md` (le uniche 6 righe in più del documento sono la tabella di classificazione delle API pubbliche).
**Non sommare** questi numeri: sono misure di superfici diverse.

## 6. Revisione del catalogo (ogni coppia ↔ un'operazione; ogni operazione ↔ una regola)
**Verso 1 — ogni coppia ha un'operazione reale:** confermato dalla prova (`ACTION_REQUIREMENTS`, nessuna coppia «fantasma»).
**Verso 2 — ogni operazione reale ha una regola:** **NON ancora**. Operazioni senza regola o con regola incoerente:
| # | Operazione | Oggi | Problema | Proposta (da decidere, N-2/N-1) |
|---|---|---|---|---|
| G1 | **PDF della trasferta** (`/api/trasferte/[matchId]/pdf`) | pagina «trasferte» | Trasferte non ha «esportare» nel catalogo; nei Flussi si scriveva il contrario | aggiungere *Trasferte · esportare* (62) **oppure** dichiarare che il PDF richiede «vedere» |
| G2 | **CSV anagrafica atlete** (`/api/presenze/atlete/csv`: nome, maglia, categoria, gruppo, note) | pagina «presenze» | è un export di **Atlete**, ma Atlete non ha «esportare»; con permessi individuali chi ha *Presenze · esportare* ma non *Atlete · vedere* otterrebbe l'anagrafica. **Inoltre esporta tutte le atlete della squadra attiva senza filtro di categoria** (una persona limitata a U15 riceverebbe anche le U14) | aggiungere *Atlete · esportare* (63) con filtro di categoria obbligatorio; oppure richiedere entrambi i permessi |
| G3 | **Creazione account** (`createStaffAction`) | pagina «staff» | non è nel catalogo (Staff = solo «vedere») e contraddice «solo Developer» | N-1: la migrazione **non** concede mai la creazione; correzione di codice proposta a parte |
| G4 | Esportazioni basate su elenchi (`presenze/*`, `partite/*`, `test-fisici`) | pagina | **nessun filtro di categoria** nei dati restituiti | B4: ogni esportazione filtra per ambito della persona (o è rifiutata) |
| G5 | Azioni personali o pubbliche (cambio squadra, password, login, pagina della famiglia) | account/codice | non sono «funzioni» | restano **fuori dal catalogo** per progetto: documentarlo nel manifesto come «personali/pubbliche» |
| G6 | `checkPlanSplitsAction`/`applyPlanSplitAction` (IA sulle schede) | pagina «schede» | mappate su *Schede · modificare*; l'azione `check` può chiamare un servizio a costo | nessun cambio al catalogo; da ricordare nelle prove (nessuna chiamata reale) |
**Conclusione:** il catalogo è *quasi* completo; i punti G1–G3 vanno chiusi **prima** di B1, perché la migrazione e il rollback si basano su di esso.

## 7. Revisione Minivolley
| Livello | Esito | Rischio |
|---|---|---|
| **Matrice** | Partite, Convocazioni, Formazioni, Assenze, Link famiglia, Pronostici, Test fisici, Scout, Trasferte, Rubrica, Certificati: **non disponibili** (derivano dalle pagine escluse); disponibili: Allenamenti, Presenze, Atlete, Schede, Live Score, Staff, Guida | coerente con `PAGES_UNAVAILABLE_FOR_MINIVOLLEY` e con l'handover §4.3 |
| **Migrazione** | nessuna riga `minivolley` per le funzioni escluse; configurazioni reali C, A, E, F verificate | — |
| **UI/navigazione** | voci escluse per il Minivolley anche per il Developer (prova su 7 configurazioni) | — |
| **API** | le API con accessi dedicati controllano la squadra **del record** (`match.team`, `athlete.team`); le altre dipendono dalla squadra attiva del cookie | in B4 la squadra deve venire **sempre dal record** (handover §7.3); da verificare Live Score |
| **Test** | regola Minivolley provata per il Developer e per i 7 profili | — |
| **Rischio strutturale** | oggi la disponibilità di una funzione **si deduce dalla pagina «proprietaria»** (`OWNER_PAGE`). Quando Assenze e Link famiglia diventeranno indipendenti, quella deduzione smette di valere e potrebbero *comparire* nel Minivolley | in B1: una **tabella esplicita «funzione → squadre disponibili»** (fonte unica, usata da UI, API, SQL e test) e una prova che coincide con quella di oggi |

## 8. Revisione del rollback («mai più ampio»)
**Confermato dalle prove** (prototipo): andata e ritorno su 12.288 combinazioni; nessun ampliamento su 6.000 configurazioni modificate; «due squadre, Presenze piene solo su U14·U15» non apre il Minivolley; l'esempio del consulente non riapre le U14; si scrive solo `allowed_pages`; `allowed_teams` invariato.
**Account con più squadre:** coperti (la pagina vecchia richiede copertura piena su **ogni** squadra concessa dove esiste).
**Dati senza categoria:** il vecchio sistema non conosce la categoria; la proiezione richiede ambito `u14u15`, quindi un permesso limitato a U14/U15 non produce mai una pagina vecchia; i dati senza categoria non diventano accessibili.
**Limite importante (nuovo):** la proprietà è dimostrata **sulle coppie del catalogo**. Se una pagina vecchia dà una capacità che il catalogo **non rappresenta**, il rollback può ampliare **senza che la prova se ne accorga**. Oggi accade per:
- **`staff`**: la pagina vecchia include la **creazione di account**; nel nuovo modello Staff = solo «vedere». Rientrando, chi ha *Staff · vedere* ricaverebbe di nuovo la pagina e quindi la creazione. **Regola proposta:** il rollback **non proietta mai la pagina «staff»** (chi la perde viene riportato nel rapporto).
- **`trasferte`** (PDF) e **`presenze`** (CSV anagrafica): finché il catalogo non le rappresenta (G1, G2), la prova non le vede.
**Requisiti aggiuntivi per B1:** (1) la prova «mai più ampio» deve basarsi su un **elenco delle capacità reali di ogni pagina vecchia** (il manifesto), non solo sul catalogo; (2) invariante «ogni ambito concesso ⊆ `allowed_teams`» come controllo di validità e come prova; (3) il rapporto di rientro elenca per persona ciò che si perde, incluse le capacità non rappresentate.

## 9. Revisione statica dell'SQL di audit (solo testo; nulla eseguito)
Da validare in **B1/B3** (handover §8.5):
1. **Privilegi di chi cancella:** l'eliminazione avviene con la chiave di servizio. Verificare proprietà e privilegi di `staff`, delle due tabelle e della funzione, e che `service_role` possa `INSERT` nel registro (la prassi di `schema.sql` revoca solo `anon`/`authenticated` e imposta i default per il ruolo `postgres`).
2. **`SECURITY INVOKER` oggi:** la funzione trigger gira con i privilegi di chi esegue il `DELETE`. Un ruolo **senza** `BYPASSRLS` non potrebbe inserire nel registro (RLS senza policy) e l'eliminazione fallirebbe (comportamento «chiuso in caso di errore»). Alternativa: `SECURITY DEFINER` con proprietario controllato. **Decisione di B1.**
3. **`search_path`:** il testo usa nomi non qualificati. Qualificare con `public.` e fissare `search_path` nella funzione.
4. **Immutabilità:** i trigger bloccano `UPDATE`/`DELETE`/`TRUNCATE` per tutti i ruoli; verificare che `service_role` **non sia proprietario** né possa `ALTER TABLE … DISABLE TRIGGER`; un superutente può sempre rimuoverli (limite dichiarato: la difesa è il backup).
5. **Errore del trigger:** se l'inserimento nel registro fallisce, **l'eliminazione dell'account fallisce**. Da decidere se è il comportamento voluto (consiglio: sì, chiuso in caso di errore) e da provare.
6. **Autore:** il trigger non conosce chi sta eliminando; la riga `account.deleted` avrà `actor` nullo. Proposta: l'azione applicativa scrive prima una riga `account.delete_requested` con l'autore (N-5).
7. **Snapshot del nome:** `subject_label` è il nome **al momento dell'evento** (`old.full_name`), mai ricostruito dopo: confermato nel testo.
8. **Nomi delle colonne:** `full_name`, `role`, `allowed_pages`, `allowed_teams` controllati su `supabase/schema.sql`; ricontrollare sullo schema reale.
9. **CHECK duplicati del catalogo** (elenco funzioni, azioni, ambiti, `kind`): rischio di deriva col codice; generarli dalla fonte unica del catalogo.
10. **Chiavi esterne:** nessuna dal registro; `staff_permissions` ha `ON DELETE CASCADE` verso `staff`; l'ordine «trigger prima della cascata» è provato su PGlite, **non su Supabase**.
11. **RLS e privilegi dei nuovi oggetti:** `enable row level security` senza policy **più** la prassi di `schema.sql` (revoca ad `anon`/`authenticated`, default privileges); verificare che valga anche per le due tabelle e la funzione.
12. **Crescita del registro** (mai cancellabile): stimare lo spazio; controllo con `table_sizes()` già presente.
13. **Ordine esatto dell'annullamento:** (1) `drop trigger staff_delete_audit_trg`, (2) `drop function staff_delete_audit()`, (3) tabelle; provato su PGlite.
14. **PGlite non è Supabase** (versione, estensioni, ruoli): la prova va ripetuta su un **ramo/progetto di prova Supabase** (N-4, con costo: va chiesto).
15. **Effetto dal momento di M1** (N-3): il trigger agisce con l'interruttore su `off`; portare `off` non lo rimuove.
16. **Aggiornare `schema.sql`** solo dopo l'approvazione: oggi **non è stato modificato**.

## 10. Revisione delle notifiche (N1/N2/N3)
| Flusso | Chiamata (file) | Guardia di oggi | Regola nuova | Esito |
|---|---|---|---|---|
| **N1** famiglie | `partite/actions`: `saveMatch` (nuova/modifica), `saveMatchResult`, `deleteMatch`, `saveCallUpsAndLineup` | pagina «partite» + interruttore | Partite·notify; Convocazioni·notify (avviso sulle convocate) | ok: invio solo con interruttore |
| N1 | `partite/official-actions`: applicazione/aggiornamento dei risultati ufficiali (2 punti) | pagina «partite» + interruttore | Partite·notify | ok |
| N1 | `allenamenti/actions`: `saveTraining` (2), `skip`, `restore` (solo date future), `saveOccurrenceOverride` | pagina «allenamenti» + interruttore | Allenamenti·notify | ok |
| **N1 ⚠** | `allenamenti/actions`: **`deleteTraining`** | pagina «allenamenti», **nessun interruttore: avvisa sempre** | A1 | **invio senza scelta: decisione aperta** |
| **N2** staff | `allenamenti/actions`: `setOccurrencePlan`; `schede/actions`: `createPlan` (2 punti) | pagina dell'azione; destinatari = chi ha la pagina «allenamenti»/«schede» per la squadra (o è Developer) | destinatari = chi può **vedere** la funzione per squadra (e categoria, dove c'è); nessun permesso a parte | ok; da provare l'esattezza dei destinatari |
| **N3** manuale | `centro-controllo/actions`: `sendManualNotificationAction` | `requireDev` | resta Developer | ok |
**Segnalazioni:** (1) nessuna azione invia **senza** un controllo di pagina; l'unica scelta non controllata è `deleteTraining` (A1). (2) **Le funzioni `notifyCalendarChange`, `notifyStaffChange` e `notifyAdmins` non ricevono l'autore né il permesso**: un futuro chiamante potrebbe inviare senza controllo. Proposta B4: farle accettare l'esito di `can(…, "notify", …)` come parametro obbligatorio. (3) I testi delle notifiche alle famiglie contengono **solo conteggi**, mai nomi di atlete (verificato in `callUpsNotice`). (4) Modalità prova e chiavi mancanti bloccano l'invio come oggi. (5) Nessuna notifica reale nei test.

## 11. Accesso negato — confronto breve (decisione A3, non risolta)
| | **A. Rimando alla dashboard con avviso** (pagine) | **B. Pagina dedicata «Non hai accesso»** | **C. 404** |
|---|---|---|---|
| Compatibilità | **la più alta**: è il comportamento di oggi + un messaggio | cambia il comportamento; nuova pagina per ogni sezione | cambia il comportamento |
| Chiarezza per lo staff | media (l'avviso spiega) | **alta** | bassa (sembra un errore) |
| Vecchi segnalibri e link nelle notifiche | atterrano sulla dashboard | atterrano sulla pagina | pagina non trovata |
| Informazione data a chi non ha diritto | nessuna sul dato | conferma che la pagina esiste | **nessuna** |
| Costo | minimo | medio | basso |
**Per le API** (già concordato): 401 anonimo, 403 senza permesso. **Per record di altra categoria o squadra:** 403 (conferma l'esistenza) o **404** (non la conferma; riduce l'enumerazione degli identificativi): da decidere. **Nulla cambia finché il proprietario non sceglie.**

## 12. Piano B1 (elenco degli artefatti — nessuno creato in questa fase)
Corrispondenza **M ↔ B** (migrazione ↔ sviluppo): B1 prepara i materiali di M0–M3 · B2 approva M0–M2 · B3 esegue M0–M3 (backup, tabelle, generazione, equivalenza) · B4 codice per `shadow` (controlli compatibili) · B5 pagina · B6 prove con account di prova (prima di M5) · B7 = M4 ombra → M5 canarino → M6 attivazione · B8 = M7.
| # | Artefatto di B1 | Contenuto |
|---|---|---|
| 1 | **Catalogo definitivo** (fonte unica) | funzioni, azioni (61/62/63), ambiti, **disponibilità per squadra esplicita**, categoria verificabile; da cui si generano CHECK, UI e test |
| 2 | **Manifesto degli accessi** | ogni pagina, API e azione con funzione/azione/ambito/regola categoria; **prova automatica di completezza** che fallisce se il codice ha un punto non censito |
| 3 | **Elenco delle capacità reali di ogni pagina vecchia** | base della prova «mai più ampio» (incl. creazione account, PDF trasferte, CSV atlete) |
| 4 | **SQL definitivo di M1** | tabelle, vincoli, funzione e trigger con scelte su `SECURITY`, `search_path`, privilegi, revoche |
| 5 | **SQL di annullamento** | nell'ordine corretto, con prova |
| 6 | **Script di generazione M2** | deterministico; istantanee dei vecchi campi |
| 7 | **Script di equivalenza M3** | sola lettura sul database reale, solo conteggi/differenze; rapporto |
| 8 | **Procedura di rientro** | proiezione, verifica, rapporto, conferma; prova a secco |
| 9 | **Piano di prova** | 11 account, dati di prova locali, prova guidata dal manifesto, nessuna scrittura reale, nessuna notifica reale |
| 10 | **Prova del registro su Postgres reale** | ramo/progetto di prova Supabase (N-4) |
| 11 | **Elenco dei file di B4** | i 27 file + 4 API + accessi Scout/Trasferte, nell'ordine di conversione |
| 12 | **Bozza `schema.sql`** | **non applicata** fino all'approvazione |
| 13 | **Documento di chiusura delle decisioni (B0)** | A1–A5 e N-1…N-5 |
*(Nulla di questo è stato creato in questa fase, salvo l'inventario generato e il prototipo già esistenti.)*

## 13. Rischi tecnici non risolti
1. Catalogo non ancora coincidente con le capacità reali (G1–G3): **blocca B1**.
2. Creazione account da parte di chi ha «staff» (C1): rischio di **escalation** (un Admin con «staff» crea un account con tutte le squadre e le pagine predefinite, anche se egli stesso ne ha meno).
3. Esportazioni senza filtro di categoria (G2, G4): **perdita di confidenzialità** per chi sarà limitato a una categoria.
4. Squadra attiva dal cookie nelle API senza accesso dedicato: da portare sempre al record.
5. Le due scritture del salvataggio combinato non sono atomiche (preesistente).
6. Funzioni di notifica senza autore né permesso (§10).
7. SQL non provato su Postgres reale; effetto del trigger da M1 non ancora approvato.
8. Disponibilità per squadra dedotta dalla pagina proprietaria: va resa esplicita prima di separare Assenze/Link famiglia.
9. L'anteprima grafica dei permessi è ancora a ruoli; nessuna prova su dispositivi reali.
10. «Tocchi» dei flussi: stime dal codice.

## 14. Documenti aggiornati in questa fase (file e sezione)
| File | Sezioni | Motivo |
|---|---|---|
| `RAPPORTO-CONSOLIDAMENTO-HANDOVER.md` (nuovo) | tutto | risposta al §12 dell'handover |
| `DECISIONI-E-RIEPILOGO-8-DIC.md` | §1, §2 (riscritte), §3 | consolidate / aperte / nuove; cronologia conservata |
| `PERMESSI-V2-PROPOSTA-TECNICA.md` | §2 (Staff), §4 (Minivolley), §7 (M↔B), §8 (avvertenza catalogo), §11 riga 6, §14 | C1, C2, C3, C6, C9 |
| `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md` | §3 (Staff), §7, §9 | C1, C2 |
| `NAVIGAZIONE-E-DASHBOARD.md` | §2.2 | D6 |
| `PIANO-DI-SVILUPPO.md` | §10 (corrispondenza M↔B, aggiornamento) | C9 |
| `INVENTARIO-ACCESSI.md` | definizioni dei conteggi | C8 |
| `FLUSSI-OPERATIVI.md` | flusso 8 | C4 |
| `RESOCONTO-PER-CHATGPT.md` | §00, §9 | coerenza |

## 15. Conferma esplicita
**Non ho eseguito nessuna operazione vietata:** nessun SQL (né sul database reale né su Supabase), nessuna migrazione, nessuna tabella o trigger creati, nessuna modifica a `supabase/schema.sql`, `permissions_v2_mode`, `allowed_pages`, `allowed_teams`, `hidden_from_admins`, account, `requireStaffPage`, autenticazione, API, azioni del server, notifiche, Scout, Live Score, federazione, nessun codice applicativo modificato, nessuna pubblicazione, nessun deploy. Le uniche letture sono state sul codice e sul repository. (Le prove locali del turno precedente usarono un Postgres in memoria nella cartella temporanea, senza collegamento a Supabase.)

## 16. Aggiornamento dopo le direttive aggiornate (8 dicembre)
| Tema | Stato |
|---|---|
| N-1 creazione account | **risolto**: solo Developer; `requireDev()` in `createStaffAction` pianificato in **B4** con test di autorizzazione, **non applicato**; documentare prima di M2 gli account che perdono la capacità (oggi 1) |
| N-2 catalogo | **risolto**: **63 coppie** (61 + *Trasferte · esportare* + *Atlete · esportare*); verificato da una prova (somma delle coppie = 63, nessuna coppia senza operazione reale) |
| CSV atlete | filtro di categoria **per record** obbligatorio (descritto in `PERMESSI-V2` §3.3; coperto da 5 prove di progettazione); intestazione invariata (prova che la confronta con il codice) |
| PDF trasferta | richiede *Trasferte · esportare* + categoria della partita + vincoli di oggi; contenuto limitato alla partita (verificato in `tripPdf.ts`) |
| Rollback (G1–G3, §8) | **chiuso a livello di progetto**: calcolato sul manifesto delle capacità reali; la pagina «staff» non si proietta mai; invariante ambito ⊆ `allowed_teams` |
| Conservazione dei dati | **criterio di blocco trasversale** (`PERMESSI-V2` §1.1) |
| N-6 *(nuova)* | scrittura di `allowed_pages` in M6/rientro: da approvare |
| Ancora aperte | A1–A5 (comportamento `deleteTraining`, riabilitazione manuale, accesso negato e 403/404, ordine delle voci, `demoSeed.ts`), N-3, N-4, N-5, N-6 |

