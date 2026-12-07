# Permessi individuali (Gestione accessi) — Proposta tecnica dettagliata

**Stato: SOLO PROPOSTA.** Nessuna migrazione è stata eseguita, nessuno schema è stato modificato, `requireStaffPage` e il sistema di autenticazione sono invariati, nessun permesso in produzione è cambiato, nessuna API o azione del server è stata toccata. Gli SQL qui sotto sono **testo da approvare**, non sono stati lanciati.
Data: 8 dicembre 2026 (revisione dell'handover aggiornato: **al posto dei ruoli fissi, permessi individuali**). Verifiche fatte sul codice del ramo di produzione e con conteggi in sola lettura sul database (10 Admin + 1 Developer).
*(Il file mantiene il nome storico «PERMESSI-V2»; «V2» = secondo sistema di permessi. Documento gemello per la pagina e la matrice: `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md`.)*

---

## 1. Obiettivi e limiti
**Obiettivo:** passare da «pagina concessa o negata» a **permessi individuali**: per ogni amministratore, per funzione e per azione (vedere · creare · modificare · eliminare · esportare · notificare), per squadra (U14, U15, Minivolley) e per categoria **solo dove il dato la contiene davvero**; gestiti **solo dal Developer** nella pagina «Gestione accessi». **Senza** cambiare ciò che ogni persona può fare oggi.

**Nessun ruolo obbligatorio.** Qualifiche come Presidente, Allenatore, Aiuto allenatore, Segreteria, Collaboratore, Preparatore atletico possono comparire solo come **descrizione libera** (nessun effetto). Due persone con la stessa qualifica possono avere permessi diversi.

**Non fa parte di questa proposta (resta com'è):** autenticazione e sessioni (bcrypt + cookie firmato di 14 giorni), API pubbliche, motori Scout/Live score, schema dei dati di gioco, notifiche (comportamento), federazione, backup. Il Developer ha sempre tutti i privilegi, **derivati da `staff.role = 'dev'`** e non da righe modificabili.

## 2. Situazione attuale (verificata)
- `staff`: `role` (`dev`/`admin`), `allowed_pages` (12 chiavi), `allowed_teams` (`u14u15`, `minivolley`), `hidden_from_admins`, `must_change_password`.
- **Punto unico** per le pagine: `requireStaffPage(pagina)` in `src/lib/auth/guard.ts`: (1) sessione valida; (2) la pagina esiste per la squadra attiva (`isPageAvailableForTeam`, regola Minivolley valida anche per il Developer); (3) Developer → passa; (4) altrimenti legge **dal database a ogni richiesta** (mai dal cookie) `allowed_pages` e reindirizza a `/admin` se manca. Il record è memoizzato per richiesta (`getOwnStaff`).
- **Squadra:** `resolveActiveTeam` limita la squadra attiva a `allowed_teams` (anche con cookie vecchio); `requireTeam`/`canUseTeam` si usano in più dove un'azione riceve una squadra come parametro (Allenamenti, Presenze).
- **54 file nominano** `requireStaffPage` (circa 50 lo usano: uno è la definizione in `guard.ts`, uno — `SectionTour` — lo cita solo in un commento): **11 layout di sezione** (allenamenti, partite, presenze, schede, test fisici, scout, live score, pronostici, trasferte, staff, guida), ~16 file di azioni, 7 API di esportazione, le pagine **Assenze** e **Certificati** (guardate pagina per pagina, non dal layout), `/tabellone` e i controlli di accesso di Scout e Trasferte (`lib/scout/access.ts`, `lib/scout/server.ts`, `lib/trips/access.ts`).
- Il Developer-only si ottiene con `requireDev()` (Staff: crea/togli; Centro di controllo; Manutenzione; Modalità prova; Schede atlete).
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
| 7 | `partite/actions.ts → saveCallUpsAndLineupAction` | **un'unica azione** salva convocate **e** formazioni | con permessi separati, una persona potrebbe avere uno ma non l'altro | richiede Convocazioni «modificare» per le convocate e Formazioni «modificare» per le formazioni; se manca uno dei due, quella parte **non viene scritta** (e l'interfaccia la mostra in sola lettura) |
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
| 18 | Notifiche push automatiche alle modifiche di calendario | partono in `saveTrainingAction`/`saveMatchAction` con l'interruttore «Invia notifica push» | oggi chi può salvare può anche notificare | **Notificare**: senza questo permesso l'interruttore è spento e si salva senza avvisi (la migrazione dà «notificare» a chi ha la pagina, quindi nessun cambio) |
| 19 | `centro-controllo/actions.ts → updateStaffPermissionsAction` | `requireDev` | — | resta Developer; sostituita da «Gestione accessi» a sistema attivo (**non toccata ora**) |
| 20 | Regola **Minivolley** (`PAGES_UNAVAILABLE_FOR_MINIVOLLEY`) | codice, vale anche per il Developer | non è un permesso | **resta nel codice** e viene applicata **dopo** il calcolo dei permessi |

**Conclusione della verifica:** le dipendenze sono poche e tutte conosciute. Gli unici punti che richiedono una decisione di comportamento sono #7 (salvataggio combinato), #8 (categoria e foto), #17 (nomi) e #18 (notifiche): sono nelle «Decisioni aperte» (§14). Nessuna richiede di cambiare la logica dei motori Scout/Live score.

---

## 4. Modello (concetti)
**Persona × Funzione × Azione × Ambito**, sei azioni, «nega vince».
- **Funzione (resource):** `allenamenti, partite, convocazioni, formazioni, assenze, link_famiglia, presenze, atlete, schede, test_fisici, certificati, scout, live_score, pronostici, trasferte, rubrica, staff, guida` (18). *«Gestione accessi» e «Sistema» non sono funzioni assegnabili: sono sempre e solo del Developer.*
- **Azione:** `view, create, update, delete, export, notify`. **Non tutte le coppie esistono:** il **catalogo** (documento «Gestione accessi», §3) elenca le azioni sensate di ogni funzione (Guida e Staff hanno solo «vedere»); le altre sono *non applicabili* e non si possono concedere. La migrazione concede solo le coppie del catalogo; le coppie non applicabili sono comunque senza effetto.
- **Ambito (per permesso):** `u14u15` = **tutta la squadra, compresi i dati senza categoria** · `U14` · `U15` (solo quella categoria) · `minivolley`. L'ambito sta **sulla riga di permesso**, non sulla persona.
- **Persona:** `staff` come oggi. `allowed_teams` **resta** (squadre accessibili della persona, vincolo: ogni ambito concesso deve essere compreso nelle sue squadre). `hidden_from_admins` **resta** (attributo, non permesso).
- **Calcolo** `can(persona, funzione, azione, squadra, categoria)`:
  1. Sessione valida e persona esistente (come oggi, `requireStaff`).
  2. **La funzione non esiste per quella squadra** (regola Minivolley, in codice) → no, **anche per il Developer**.
  3. **Developer → sì.**
  4. Altrimenti: esiste una riga della persona per (funzione, azione) con ambito che copre il dato: `u14u15` copre ogni dato della squadra (anche senza categoria); `U14`/`U15` coprono **solo** i dati con quella categoria; `minivolley` copre il Minivolley.
  5. **«Nega vince»:** se esiste un divieto per quella coppia e ambito, il risultato è no (vedi §10: il divieto separato serve solo se si approvano i gruppi; senza gruppi equivale a «togli il permesso»).
  6. **Dato senza categoria o con categoria non verificabile** → solo un permesso di squadra intera (`u14u15`) lo copre. **Mai** accessibile a una persona limitata.
- **Dove la categoria è verificabile:** partite e funzioni legate alla partita (Convocazioni, Formazioni, Scout, Pronostici, Trasferte: `matches.category`); atlete e funzioni legate all'atleta (Atlete, Test fisici, Certificati, Link famiglia, Rubrica: `athletes.category`). **Non verificabile:** Allenamenti, Schede, Presenze (sedute), Live Score, Assenze, Staff, Guida → **solo squadra intera** (controllo anche nel salvataggio; la pagina non offre altro).

## 5. Tabelle proposte (da approvare — NON eseguite)
Versione rivista: **senza tabelle di ruoli**. Due tabelle nuove, **RLS attiva senza policy** (come le altre 22: accesso solo dal server con la chiave di servizio), nessun dato personale aggiunto, nessuna colonna esistente toccata. Da riportare anche in `supabase/schema.sql`.

```sql
-- NON ESEGUIRE: proposta. Il tipo di staff.id va confermato con lo schema reale (uuid).

-- Un permesso = una riga: (persona, funzione, azione, ambito). Nessun ruolo.
create table if not exists staff_permissions (
  staff_id uuid not null references staff(id) on delete cascade,
  resource text not null check (resource in (
    'allenamenti','partite','convocazioni','formazioni','assenze','link_famiglia','presenze','atlete','schede',
    'test_fisici','certificati','scout','live_score','pronostici','trasferte','rubrica','staff','guida')),
  action text not null check (action in ('view','create','update','delete','export','notify')),
  scope text not null check (scope in ('u14u15','U14','U15','minivolley')),
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (staff_id, resource, action, scope),
  -- la categoria si limita solo dove il dato la contiene davvero (partite e atlete)
  constraint staff_permissions_category_ok check (
    scope not in ('U14','U15') or resource in (
      'partite','convocazioni','formazioni','scout','pronostici','trasferte',
      'atlete','test_fisici','certificati','link_famiglia','rubrica'))
);
-- Le regole «funzione inesistente per il Minivolley» e «coppia non applicabile» restano nel codice (cambiano più spesso):
-- si controllano nel salvataggio (validatePerson) e nella lettura.

-- Cronologia: solo aggiunta. Ogni salvataggio scrive l'ISTANTANEA COMPLETA dei permessi della persona prima e dopo
-- (serve anche a «Ripristina configurazione precedente»).
create table if not exists permission_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references staff(id) on delete set null,
  subject_staff_id uuid references staff(id) on delete set null,
  kind text not null check (kind in ('permissions.saved','permissions.copied','permissions.restored','migration.generated','mode.changed')),
  copied_from uuid references staff(id) on delete set null,   -- solo per 'permissions.copied'
  before_snapshot jsonb,   -- {"grants": ["partite:view:u14u15", ...]}
  after_snapshot  jsonb
);
create or replace function permission_audit_log_immutable() returns trigger language plpgsql as $$
begin raise exception 'permission_audit_log è in sola aggiunta'; end $$;
create trigger permission_audit_log_no_change before update or delete on permission_audit_log
  for each row execute function permission_audit_log_immutable();

create index if not exists staff_permissions_staff_idx on staff_permissions(staff_id);
create index if not exists permission_audit_log_subject_idx on permission_audit_log(subject_staff_id, at desc);

alter table staff_permissions enable row level security;
alter table permission_audit_log enable row level security;
```

**Scelte da confermare nella versione definitiva (B0):**
- **Nessuna tabella dei ruoli e nessuna tabella delle assegnazioni:** una riga per permesso è sufficiente (10 persone × al massimo ~60 coppie × pochi ambiti = al massimo qualche centinaio di righe).
- **Divieti («nega vince»):** **non** c'è una tabella separata in questa versione. Senza gruppi un divieto equivale a non avere il permesso. Se si approvano i gruppi (§10), si aggiunge `staff_permission_denies` con la stessa forma.
- **Descrizione libera** («Presidente», «Segreteria»…): una colonna facoltativa `staff.description` (testo ≤ 60, **nessun effetto**) oppure nessuna descrizione. Si decide con il proprietario.
- **`staff.allowed_pages`** resta e viene **congelata** dopo l'attivazione; **`allowed_teams`** e **`hidden_from_admins`** restano **in uso** (non si congelano).
- **Interruttore di attivazione:** nessuna nuova colonna; si usa la tabella esistente `app_settings`: `permissions_v2_mode` = `off` (solo sistema attuale) · `shadow` (calcola il nuovo, **decide ancora il sistema attuale**, registra le differenze) · `canary` (decide il nuovo solo per gli account elencati in `permissions_v2_staff`) · `on` (decide il nuovo per tutti).
- **Il Developer non compare** in `staff_permissions`: i suoi privilegi derivano da `staff.role`.

## 6. Come leggere i permessi (prestazioni)
Una sola lettura per richiesta, come oggi: `staff` + le righe di `staff_permissions` della persona (una query, memoizzata per la durata della richiesta, come `getOwnStaff`). Nessuna modifica al cookie di sessione, che **non** contiene permessi: una modifica vale **alla richiesta successiva**.

## 7. Migrazione (a fasi, reversibile, con prova di equivalenza)
Schema «**espandi → ombra → commuta → (eventualmente) contrai**». **Il modello non crea nulla di nuovo da solo: copia ciò che esiste.**

**M0 — Prima di tutto (nessuna scrittura):** copia di sicurezza fresca `.vlbackup` e verifica che si apra; lettura e conteggio di `staff`, `allowed_pages`, `allowed_teams`, `hidden_from_admins` (solo numeri).

**M1 — Espandi (richiede la tua approvazione):** creare le 2 tabelle sopra. **Nessun dato esistente viene toccato.** Con `permissions_v2_mode = off` il sito si comporta esattamente come oggi.

**M2 — Generare le righe di permesso (idempotente):** per ogni Admin, in base a `allowed_pages` e `allowed_teams`, si scrivono le righe `(funzione, azione, ambito)` secondo la tabella di traduzione (documento «Gestione accessi», §7): ogni pagina concessa → **le azioni del catalogo** su tutte le funzioni collegate, con **ambito = squadra intera** (`u14u15` e/o `minivolley`); **nessun limite di categoria** (come oggi); **nessuna riga** per le funzioni che per il Minivolley non esistono. Account, password, `allowed_pages`, `allowed_teams`, `hidden_from_admins`: **non toccati**. Lo script è **deterministico** (stesso input → stesse righe) e si può rilanciare. La generazione scrive una riga di cronologia `migration.generated` per persona.

**M3 — Prova di equivalenza (obbligatoria prima di commutare):** uno script di sola lettura confronta, per **ogni Admin × ogni funzione × squadra × categoria × azione**, la decisione del sistema attuale (`requireStaffPage` + `isPageAvailableForTeam`) con quella del nuovo. **Risultato richiesto: 0 differenze.** Il prototipo (`scripts/permissions-v2/model.ts` + `unit/permessi-v2-equivalenza.spec.ts`) lo ha già dimostrato **in teoria** su tutte le combinazioni possibili (esattamente 4.423.680 controlli) e sulle 7 configurazioni reali; **l'equivalenza vale sul catalogo delle azioni, e il catalogo è a sua volta verificato contro la mappa delle azioni reali del §9** (una prova controlla che ogni azione del sito sia nel catalogo, così la migrazione non toglie nulla, e che ogni voce del catalogo serva a qualcosa). M3 lo ripete **sul database reale** dopo M2.

**M4 — Ombra (`shadow`):** il sito decide ancora col sistema attuale; il nuovo viene calcolato in parallelo e **ogni differenza è registrata** (solo funzione e azione, nessun dato personale). Almeno **una settimana di uso reale**. **Attenzione:** durante l'ombra i permessi si **modificano ancora con la vecchia matrice del Centro di controllo**; per non generare differenze finte si **congela** la vecchia matrice per tutta l'ombra (accordo) oppure si fa scrivere alle vecchie azioni anche le nuove righe (richiede di toccare `updateStaffPermissionsAction`: **da approvare a parte**).

**M5 — Canarino (`canary`):** decide il nuovo **solo** per un account di prova (e, con il tuo consenso, per un secondo account); si eseguono le prove di sicurezza (§12) sul sito in anteprima, poi in produzione.

**M6 — Commuta (`on`):** decide il nuovo per tutti. `allowed_pages` resta **congelata** per consentire il ritorno.

**M7 — Contrai (facoltativa, solo con approvazione separata):** togliere dal codice l'uso della vecchia `allowed_pages`; **nessuna cancellazione di dati** nel database. Non prima di una stagione.

**Compatibilità durante M4–M6:** `requireStaffPage(pagina)` **continua a esistere**: internamente chiama la nuova funzione con (funzione, `view`) corrispondente. Le 54 chiamate attuali non cambiano tutte insieme: si passa per sezioni.

## 8. Rollback
| Quando | Come si torna indietro | Effetto |
|---|---|---|
| Prima di M1 | nulla da fare | nessuna modifica |
| M1–M2 (tabelle create, nessun uso) | `permissions_v2_mode = off`; le tabelle restano inutilizzate (o si eliminano **solo su tua richiesta**, con lo SQL di annullamento che preparo) | sito identico a oggi |
| M4 `shadow` / M5 `canary` | portare `permissions_v2_mode` a `off` (cambio **immediato**) | sito identico a oggi |
| M6 `on` | portare a `off`: tornano `allowed_pages`/`allowed_teams` **congelate alla commutazione** | le modifiche fatte **dopo** in «Gestione accessi» **non** sono rispecchiate; per questo, prima di commutare, la configurazione si **esporta** (istantanea completa di ogni persona, dal registro) e si avvisa il proprietario; al rientro si ricostruiscono a mano |
| Righe di permesso sbagliate | si svuota `staff_permissions` (non contiene dati di gioco) e si rilancia M2; oppure si usa «Ripristina configurazione precedente» per una persona | ripristino |
Il passaggio di fase richiede la **tua conferma esplicita**.

## 9. Punti da modificare (mappa del lavoro) — nessuno è stato toccato
| Area | Cosa cambia | Quanti punti |
|---|---|---|
| `src/lib/auth/guard.ts` | nuova `can()` / `requirePermission()`; `requireStaffPage` resta, appoggiata alla nuova | 1 file |
| `src/lib/types.ts` | tipi `Resource`, `Action`; `ADMIN_PAGES` resta per compatibilità | 1 file |
| Layout di sezione | da `requireStaffPage(pagina)` a `requirePermission({funzione, view})` | 11 layout (+ pagine Assenze e Certificati) |
| Azioni del server | da pagina a (funzione, azione); vedi tabella sotto | ~16 file / ~63 azioni (più 9 solo Developer) |
| API di esportazione | `export` per funzione e categoria | 7 + accessi Scout/Trasferte |
| Dashboard, menu, tour, Guida | leggono l'elenco delle capacità dal server | 4 punti |
| `lib/push.ts` | destinatari via `can` | 1 punto |
| Pagina «Gestione accessi» | nuova (assorbe Staff + matrice attuale) | nuova |
| Database | 2 tabelle + `schema.sql` | 1 migrazione |

**Corrispondenza delle azioni attuali (ognuna richiederebbe questa coppia funzione/azione):**
| File di azioni | Azioni | Funzione · azione |
|---|---|---|
| `allenamenti` | saveTraining (nuovo/modifica), setOccurrencePlan, removeOccurrencePlan, skip/restore/saveOccurrenceOverride | Allenamenti · create/update (+ Schede · view per i collegamenti) · `notify` se si invia l'avviso |
| | deleteTraining | Allenamenti · delete |
| `partite` | saveMatch | Partite · create/update (+ notify) |
| | saveMatchResult | Partite · update |
| | deleteMatch | Partite · delete |
| | saveCallUpsAndLineup | Convocazioni · update **e** Formazioni · update (vedi #7) |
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
| `trasferte/rubrica` | saveContacts | Rubrica · create/update |
| `pronostici` | savePrediction | Pronostici · create/update |
| `assenze` | setStaffAbsence, updateMatchReporting, saveReportingRules | Assenze · update |
| `assenze/link` | createFamilyLink, createMissing, rotate | Link famiglia · create/update |
| `scout/pulsantiera`, `scout/diretta` | cue, suoni, silenzio, diretta | Scout · update |
| API Scout/Live | lettura, scrittura, PDF, manuale | Scout · view/update/export; Live score · view/update |
| `staff`, `centro-controllo`, `test-mode` | account, permessi, fonti, modalità prova | **solo Developer** (non cambia) |


## 10. DECISIONE APERTA — solo permessi individuali oppure anche gruppi riutilizzabili?
**Non si introduce niente finché il proprietario non decide.** Entrambe le strade rispettano «nessun ruolo obbligatorio».

| | **A. Solo permessi individuali + «Copia permessi»** | **B. Individuali + gruppi personalizzati opzionali** (modelli riutilizzabili, mai assegnati da soli) |
|---|---|---|
| Come si lavora | si imposta ogni persona; per ripartire da un'altra persona si usa «Copia permessi» | si crea un gruppo («Staff partite U15»), lo si assegna a più persone; si possono aggiungere eccezioni |
| Legame dopo la copia | **nessuno**: copiare = fotografare; modificare la sorgente non cambia la destinazione | **c'è un legame**: cambiando il gruppo cambiano tutte le persone |
| Rischio principale | ripetere a mano modifiche uguali per più persone | una modifica a un gruppo cambia in un colpo i permessi di molti (anche per errore); più difficile capire «perché questa persona può farlo?» |
| Tabelle | 2 (`staff_permissions`, cronologia) | 5–7 (gruppi, concessioni del gruppo, assegnazioni, divieti individuali, cronologia) |
| «Nega vince» | equivale a togliere il permesso | serve davvero (un gruppo concede, un'eccezione nega) |
| Migrazione | una riga per permesso | in più va creato un gruppo per ogni combinazione di partenza, o niente gruppi (equivalente ad A) |
| Complessità di prova | minore | molto maggiore (calcolo dell'unione, priorità, scadenze) |
| Dati reali | **10 persone, 7 configurazioni** (3 sono identiche) | stesso |

**Parere (non decisione):** per 10 amministratori con 7 configurazioni, **la strada A è sufficiente** e più sicura. Si può **passare ad A→B più avanti** senza rifare nulla (le righe individuali restano valide). Se il proprietario sceglie B: i gruppi non si assegnano mai da soli, hanno un nome libero, e il Developer vede sempre da quali gruppi e da quali righe individuali deriva ogni permesso.

## 11. Complessità introdotte dal modello (da conoscere prima di approvare)
| # | Complessità | Che cosa significa | Come la teniamo sotto controllo |
|---|---|---|---|
| 1 | **Categoria solo per partite e atlete** | per Allenamenti, Schede, Presenze, Live Score, Assenze si può limitare solo la squadra | la pagina offre solo scelte valide; il database rifiuta l'ambito categoria su funzioni senza categoria (vincolo `staff_permissions_category_ok`); test dedicato |
| 2 | **Dati senza categoria** | mai accessibili a chi è limitato a U14/U15 | regola unica nel calcolo; oggi **0** casi (atlete U14·U15 e partite hanno tutte la categoria), ma possono nascere (campo facoltativo) |
| 3 | **«Tutta la squadra» ≠ «U14 + U15»** | due categorie spuntate escludono i dati senza categoria | scelte esplicite «Tutta U14·U15 / Solo U14 / Solo U15» e avviso |
| 4 | **Presenze con categoria** | richiederebbe di filtrare le atlete **dentro** la stessa seduta: cambierebbe l'azione | non previsto: solo squadra intera |
| 5 | **Salvataggio combinato Convocazioni + Formazioni** (#7 §3) | una sola azione scrive entrambe | con permessi separati si scrive solo la parte consentita; l'interfaccia mostra l'altra in sola lettura; prova dedicata |
| 6 | **Assenze, Link famiglia e Rubrica dipendono da «partite»/«trasferte»** | oggi non hanno permesso proprio (§3 #1–#3) e **per il Minivolley non esistono** perché seguono «partite» | la migrazione conserva; diventano indipendenti solo dopo l'approvazione; rendere disponibili Assenze/Link famiglia al Minivolley sarebbe un **cambio di regola da approvare a parte** |
| 7 | **Dati dei minorenni** (telefoni, foto dei certificati) | un errore di categoria espone dati sensibili | controllo di categoria in ogni lettura e nelle API, prove IDOR (§12) |
| 8 | **Destinatari delle notifiche staff** | oggi scelti con `allowedPages` | passano a «può vedere»; confrontati con il sistema attuale in ombra |
| 9 | **Doppia fonte durante l'ombra** | vecchia matrice (Centro di controllo) e nuove righe coesistono | congelare la vecchia matrice per l'ombra, oppure doppia scrittura (da approvare) |
| 10 | **Troppi interruttori** | 18 funzioni × fino a 6 azioni × ambito | raggruppamento, solo azioni sensate, riepilogo «N su 18», differenza prima di salvare, «Copia permessi» |
| 11 | **Funzione nuova in futuro** | una funzione aggiunta dopo non è concessa a nessuno (**default sicuro**) ma va aggiunta al catalogo e, se serve, a chi la deve usare | regola di sviluppo: nuova funzione = nuova riga di catalogo + test |
| 12 | **Persone senza permessi o con il solo «vedere Guida»** | possibile per errore | avviso nella scheda e nell'elenco |
| 13 | **Rientro dopo l'attivazione** | modifiche successive non rispecchiate nei vecchi campi | esportazione delle istantanee prima di commutare; piano di rientro (§8) |
| 14 | **Due pagine di gestione in transizione** | Staff + matrice attuale e Gestione accessi | la vecchia resta finché la nuova non è attiva; poi l'elenco account si assorbe qui |
| 15 | **Prova combinatoria** | non si può provare ogni caso a mano | prove automatiche su tutte le combinazioni (già 4.423.680 nel prototipo) + prove sul sito per pagine, API e azioni |
| 16 | **Ripristino precedente** | richiede di salvare **tutto** a ogni modifica | la cronologia contiene l'istantanea intera, non solo la differenza |
| 17 | **Navigazione** | le voci «frequenti» non dipendono più dalla qualifica | ordine **fisso e globale** filtrato su ciò che la persona può usare (vedi `NAVIGAZIONE-E-DASHBOARD.md` §2.2); un ordine **personale** deciso dal Developer sarebbe una funzione nuova, da proporre a parte |

## 12. Test di sicurezza (criteri di accettazione)
Nessuna fase avanza se uno di questi fallisce. Si aggiungono **senza** indebolire quelli esistenti (unitari + e2e).

1. **Equivalenza (già in prototipo):** 0 differenze su tutte le combinazioni e sulle 7 configurazioni reali; **ripetuta sul database reale (M3) e in ombra (M4).**
2. **Proprietà del modello:** (a) *nega vince*; (b) il Developer può sempre, tranne le funzioni inesistenti per il Minivolley; (c) senza una riga non si ha nulla; (d) «copia» dà esattamente i permessi della sorgente e non cambia nessun altro; (e) l'ambito categoria non esiste dove la categoria non è verificabile; (f) il dato senza categoria non è mai accessibile a chi è limitato; (g) nessuna combinazione dà «Gestione accessi» o «Sistema» a chi non è Developer; (h) togliere un permesso toglie solo quello; (i) ripristino = configurazione precedente identica.
3. **Accesso diretto agli indirizzi:** per ognuna delle 52 pagine dell'area riservata, con ≥ 3 persone di prova (nessun permesso, parziale, completo) e squadra attiva errata: rimando alla dashboard (o messaggio), **mai** il contenuto.
4. **API:** per ognuna delle 26 route, con (anonimo, Admin senza permesso, Admin con permesso, Admin con permesso ma categoria sbagliata, Developer): 401/403/200. In particolare PDF/CSV, **foto dei certificati**, backup, scout, live score, push.
5. **Azioni del server:** per ognuna (~63), invocate senza il permesso: rifiutate e **nessuna scrittura** (verifica sul database di prova).
6. **IDOR:** una persona limitata a U15 non legge né modifica atlete/partite U14 (per identificativo, PDF, foto, link famiglia, convocazioni); un dato senza categoria non le è accessibile.
7. **Salvataggio combinato (#7):** con solo «Convocazioni» la parte «Formazioni» non viene scritta.
8. **Sessioni:** togliere un permesso, una squadra o un account ha effetto **alla richiesta successiva** (anche con cookie vecchio); cambio password obbligato invariato; persona eliminata → uscita.
9. **Ultimo Developer:** non si rimuove né si declassa; un Admin non può modificare i propri permessi né quelli altrui; solo il Developer scrive in `staff_permissions` (le azioni usano `requireDev`).
10. **Cronologia:** ogni modifica produce una riga con istantanee; UPDATE/DELETE sul registro falliscono.
11. **Privacy:** nessun dato personale nuovo; nessuna informazione riservata (permessi, numeri, certificati) nei log; **nessuna statistica di singola atleta in pubblico** (prova «mai le statistiche di una singola atleta» sempre verde); `/nuovo` resta 404 in produzione.
12. **Interfaccia:** per ogni persona di prova, nessuna voce/pulsante/scheda che porta a un rifiuto; nascondere non protegge: ogni controllo è anche sul server.
13. **Prestazioni:** al massimo una lettura di permessi per richiesta.
14. **Notifiche:** i destinatari staff coincidono con chi può vedere la funzione (confronto con il sistema attuale in ombra); le notifiche alle famiglie partono solo se si ha «notificare».
15. **Rollback provato:** `off` → comportamento identico al sistema attuale (prova a campione).

## 13. Rischi e mitigazioni
| Rischio | Mitigazione |
|---|---|
| Un permesso concesso in più o in meno rispetto a oggi | prova di equivalenza (0 differenze) + ombra di una settimana |
| Dati di minorenni esposti per errore (categoria) | controllo di categoria su atlete/partite in ogni lettura e nelle API, prove IDOR; dato senza categoria mai concesso a chi è limitato |
| Salvataggio combinato convocate+formazioni | scrittura per parti + prova |
| Confusione nell'uso della pagina | gruppi di funzioni, solo azioni sensate, differenza prima di salvare, «Vedi come» |
| Troppi punti da modificare insieme | `requireStaffPage` resta come adattatore: si passa per sezioni |
| Errori umani | conferme, cronologia con ripristino, ultimo Developer protetto, avvisi «persona senza permessi» |
| Piano gratuito (spazio pubblicazioni) | poche pubblicazioni, a tappe; i commit solo-documenti non producono build |

## 14. Decisioni aperte (mi servono per la versione definitiva)
1. **Solo individuali o anche gruppi?** (§10) — consiglio: solo individuali + «Copia permessi».
2. **Atlete/partite senza categoria:** per una persona limitata a una categoria **non accessibili** (consiglio: sì).
3. **Salvataggio combinato (#7):** parte non consentita → ignorata con avviso, oppure l'intero salvataggio rifiutato? (consiglio: ignorata con avviso chiaro).
4. **Nomi delle atlete** dentro Test/Presenze/Certificati: restano visibili a chi ha quella funzione (consiglio: sì).
5. **«Notificare»:** azione sulle funzioni (consiglio) o funzione «Notifiche» a parte? Gli avvisi allo staff seguono «vedere».
6. **Accesso negato:** rimando alla dashboard con avviso (come oggi + messaggio) o pagina «Non hai accesso»? (consiglio: rimando con avviso per le pagine, 403 per le API).
7. **Durata dell'ombra:** una settimana, o più?
8. **Schede atlete (hub Developer):** restano solo Developer o si aprono per sezioni dopo l'attivazione?
9. **Staff:** creare/togliere account e assegnare permessi **solo Developer, non delegabili** (consiglio: sì).
10. **Descrizione libera accanto al nome:** colonna facoltativa `staff.description` sì/no.
11. **Assenze/Link famiglia nel Minivolley:** restano non disponibili (come oggi) o si decide di aprirli (cambio di regola, a parte).
12. **Congelare la vecchia matrice** durante l'ombra, oppure doppia scrittura (richiede di toccare un'azione del server).
13. **Spostare `src/lib/db/demoSeed.ts`** (dati di prova locali) fuori da `src/lib` (oggi è sotto `VL_DEMO_SEED=1`, mai in produzione).

## 15. PROPOSTA DEFINITIVA da approvare (prima di qualsiasi modifica al database)
1. **Modello:** Persona × Funzione × Azione × Ambito; sei azioni; ambito `u14u15` (tutta la squadra) · `U14` · `U15` (solo funzioni con categoria verificabile) · `minivolley`; «nega vince».
2. **Solo permessi individuali** (strada A, §10) + **«Copia permessi»** con differenza prima di salvare; **gruppi non introdotti** (decisione del proprietario).
3. **Database:** 2 tabelle (`staff_permissions`, `permission_audit_log`) + (facoltativa) `staff.description`; nessuna colonna toccata; RLS attiva senza policy; `schema.sql` aggiornato.
4. **Migrazione:** M0 backup → M1 tabelle → M2 generazione deterministica → M3 equivalenza sul database reale → M4 ombra (una settimana) → M5 canarino → M6 attivazione → M7 pulizia **solo** con approvazione separata.
5. **Compatibilità:** `requireStaffPage` resta come adattatore; vecchi indirizzi, API e azioni invariati; interruttore `permissions_v2_mode` per tornare indietro in qualunque momento.
6. **Sicurezza:** controlli sempre sul server; 15 criteri di accettazione (§12); nessuna fase senza il tuo via libera.
7. **Che cosa NON cambia con questa proposta:** autenticazione, sessioni, motori Scout/Live Score, federazione, API pubbliche, permessi di produzione.

## 16. Cosa succede dopo la tua approvazione
Nessuna scrittura parte da sola. Prima fornisco: (1) lo SQL definitivo e lo SQL di annullamento (**B1**); (2) lo script di equivalenza sul database reale in sola lettura; (3) l'elenco esatto dei file da cambiare per ogni fase. Si procede **una fase alla volta** (B2 approvazione database → B3 creazione + equivalenza → B4 controlli compatibili → B5 pagina Gestione accessi → B6 prove con account di prova → B7 attivazione controllata → B8 pulizia facoltativa), con la tua conferma a ogni passaggio.
