# Permessi V2 — Proposta tecnica dettagliata

**Stato: SOLO PROPOSTA.** Nessuna migrazione è stata eseguita, nessuno schema è stato modificato, `requireStaffPage` e il sistema di autenticazione sono invariati, nessun permesso in produzione è cambiato. Gli SQL qui sotto sono **testo da approvare**, non sono stati lanciati.
Data: 7 dicembre 2026. Verifiche fatte sul codice del ramo di produzione (lettura) e con conteggi in sola lettura sul database (10 Admin + 1 Developer).

---

## 1. Obiettivi e limiti
**Obiettivo:** passare da «pagina concessa o negata» a ruoli personalizzabili con permessi per funzione e per azione (vedere · creare · modificare · eliminare · esportare · notificare), limitati per squadra e categoria, con eccezioni individuali, gestiti dal Developer in «Persone e ruoli». **Senza** cambiare ciò che ogni persona può fare oggi.

**Non fa parte di questa proposta (resta com'è):** autenticazione e sessioni (bcrypt + cookie firmato di 14 giorni), API pubbliche, motori Scout/Live score, schema dei dati di gioco, notifiche (comportamento), federazione, backup. Il Developer ha sempre tutti i privilegi, **derivati da `staff.role = 'dev'`** e non da tabelle modificabili.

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
| 1 | `admin/assenze/*` e `assenze/link` | protette da **«partite»** | Assenze e Link famiglia non hanno permesso proprio | funzioni **Assenze** e **Link famiglia** indipendenti; la migrazione le dà a chi ha «partite» (nessun cambio), poi il Developer le separa |
| 2 | `assenze/link/page.tsx:133` | mostra i **numeri di telefono** se l'account ha **«trasferte»** | una pagina di «partite» dipende da «trasferte» | funzione **Rubrica genitori** (vedere): decide la visibilità dei numeri ovunque |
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
| 11 | `lib/push.ts` | destinatari delle notifiche staff = chi ha la pagina | dipende da `allowedPages` | destinatari = chi può **vedere** quella funzione per quella squadra (calcolo con la stessa funzione `can`) |
| 12 | `admin/page.tsx` (dashboard) | blocchi e scorciatoie filtrati con `allowedPages` + regole di squadra | la dashboard ricalcola i permessi da sola | la dashboard riceve dal server l'elenco delle capacità (stessa funzione) |
| 13 | `components/layout/AdminHeader.tsx` | voci del menu filtrate con `allowedPages` | duplica la regola | stesso elenco di capacità |
| 14 | `components/tour/steps.ts`, `admin/guida/page.tsx` | tour e Guida filtrati con `allowedPages` | idem | stesso elenco di capacità (Guida sempre visibile) |
| 15 | `admin/atlete` (Schede atlete) | `requireDev` | un hub che aggrega funzioni di permessi diversi | resta **solo Developer** finché non si decide; le sezioni, se aperte ad altri, usano le funzioni (Presenze, Test, Certificati, Link famiglia) |
| 16 | **Anagrafica atlete** | dentro «presenze» | chi gestisce le presenze gestisce anche l'anagrafica | funzione **Atlete (anagrafica)** a parte; la migrazione la dà a chi ha «presenze» |
| 17 | Test fisici / Presenze / Certificati leggono i **nomi delle atlete** | nessun controllo ulteriore | vedere un test mostra il nome | il nome dell'atleta resta visibile dove serve a quella funzione (non è un permesso Atlete): decisione presa e documentata |
| 18 | Notifiche push automatiche alle modifiche di calendario | partono in `saveTrainingAction`/`saveMatchAction` con l'interruttore «Invia notifica push» | oggi chi può salvare può anche notificare | **Notificare**: senza questo permesso l'interruttore è spento e si salva senza avvisi (la migrazione dà «notificare» a tutti, quindi nessun cambio) |
| 19 | `centro-controllo/actions.ts → updateStaffPermissionsAction` | `requireDev` | — | resta Developer; sostituita da «Persone e ruoli» a V2 attiva |
| 20 | Regola **Minivolley** (`PAGES_UNAVAILABLE_FOR_MINIVOLLEY`) | codice, vale anche per il Developer | non è un permesso | **resta nel codice** e viene applicata **dopo** il calcolo dei permessi |

**Conclusione della verifica:** le dipendenze sono poche e tutte conosciute. Gli unici punti che richiedono una decisione di comportamento sono #7 (salvataggio combinato), #8 (categoria e foto), #17 (nomi) e #18 (notifiche). Nessuna richiede di cambiare la logica dei motori Scout/Live score.

---

## 4. Modello (concetti)
- **Funzione (resource):** `allenamenti, partite, convocazioni, formazioni, assenze, link_famiglia, presenze, atlete, schede, test_fisici, certificati, scout, live_score, pronostici, trasferte, rubrica, staff, guida` (18). *«Persone e ruoli» e «Sistema» non sono funzioni assegnabili: sono sempre e solo del Developer.*
- **Azione:** `view, create, update, delete, export, notify`.
- **Ambito:** `teams` (u14u15, minivolley) e `categories` (U14, U15; vuoto = nessun limite). L'ambito sta sull'**assegnazione** del ruolo alla persona, non sul ruolo (un solo «Allenatore» vale per U14 e per U15).
- **Ruolo:** insieme di (funzione, azione) con nome e descrizione. I modelli sono ruoli normali, non assegnati da soli.
- **Eccezione individuale:** (funzione, azione, `allow`|`deny`, ambito facoltativo, **nota obbligatoria**, scadenza facoltativa).
- **Calcolo** `can(persona, funzione, azione, squadra, categoria)`:
  1. Sessione valida e persona esistente (come oggi, `requireStaff`).
  2. **Developer → sì**, salvo la regola Minivolley del punto 6.
  3. Unione dei permessi di tutti i ruoli assegnati **il cui ambito comprende squadra e categoria richieste**.
  4. Si aggiungono le eccezioni `allow` applicabili; poi si tolgono le eccezioni `deny` (**«nega» vince sempre**).
  5. Eccezioni scadute: ignorate.
  6. **La funzione non esiste per quella squadra** (regola Minivolley) → no, anche per il Developer.
  7. Categoria: si applica a Partite, Convocazioni, Formazioni, Scout, Live score, Pronostici, Trasferte (categoria della partita) e ad Atlete, Presenze, Test, Certificati, Link famiglia, Assenze (categoria dell'atleta). **Atleta senza categoria** (campo vuoto): decisione aperta (§12).

## 5. Schema proposto (da approvare — non eseguito)
Tutte le tabelle: **RLS attiva senza policy** (come le altre 22: accesso solo dal server con la chiave di servizio), nessun dato personale aggiunto, nessuna colonna esistente toccata o rimossa. Da riportare anche in `supabase/schema.sql`.

```sql
-- NON ESEGUIRE: proposta. Il tipo di staff.id va confermato con lo schema reale (uuid).

create table if not exists permission_roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 200),
  is_template boolean not null default false,   -- modello iniziale (resta modificabile)
  is_legacy  boolean not null default false,    -- creato dalla migrazione: «Permessi attuali …»
  bar_priority text[] not null default '{}',    -- funzioni «frequenti» per la barra in basso
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists permission_role_grants (
  role_id uuid not null references permission_roles(id) on delete cascade,
  resource text not null check (resource in (
    'allenamenti','partite','convocazioni','formazioni','assenze','link_famiglia','presenze','atlete','schede',
    'test_fisici','certificati','scout','live_score','pronostici','trasferte','rubrica','staff','guida')),
  action text not null check (action in ('view','create','update','delete','export','notify')),
  primary key (role_id, resource, action)
);

create table if not exists staff_role_assignments (
  staff_id uuid not null references staff(id) on delete cascade,
  role_id  uuid not null references permission_roles(id) on delete restrict,   -- un ruolo in uso non si cancella
  teams text[] not null check (teams <@ array['u14u15','minivolley'] and cardinality(teams) >= 1),
  categories text[] not null default '{}' check (categories <@ array['U14','U15']),  -- vuoto = nessun limite
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (staff_id, role_id)
);

create table if not exists staff_permission_overrides (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references staff(id) on delete cascade,
  resource text not null,   -- stesso elenco di permission_role_grants (controllo anche nel codice)
  action text not null check (action in ('view','create','update','delete','export','notify')),
  effect text not null check (effect in ('allow','deny')),
  teams text[] check (teams is null or teams <@ array['u14u15','minivolley']),
  categories text[] check (categories is null or categories <@ array['U14','U15']),
  note text not null check (char_length(note) between 3 and 200),
  expires_at timestamptz,
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Registro delle modifiche: si può solo aggiungere (un trigger impedisce UPDATE e DELETE).
create table if not exists permission_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid references staff(id) on delete set null,
  subject_staff_id uuid references staff(id) on delete set null,
  subject_role_id uuid references permission_roles(id) on delete set null,
  kind text not null,                -- es. role.created, grants.changed, assignment.changed, override.added, mode.changed
  before jsonb, after jsonb
);
create or replace function permission_audit_log_immutable() returns trigger language plpgsql as $$
begin raise exception 'permission_audit_log è in sola aggiunta'; end $$;
create trigger permission_audit_log_no_change before update or delete on permission_audit_log
  for each row execute function permission_audit_log_immutable();

create index if not exists staff_role_assignments_staff_idx on staff_role_assignments(staff_id);
create index if not exists staff_permission_overrides_staff_idx on staff_permission_overrides(staff_id);

alter table permission_roles enable row level security;
alter table permission_role_grants enable row level security;
alter table staff_role_assignments enable row level security;
alter table staff_permission_overrides enable row level security;
alter table permission_audit_log enable row level security;
```

**Interruttore di attivazione:** nessuna nuova colonna; si usa la tabella già esistente `app_settings`:
- `permissions_v2_mode` = `off` (solo sistema attuale) · `shadow` (calcola la V2 ma **decide ancora il sistema attuale**, e registra le differenze) · `canary` (decide la V2 solo per gli account elencati in `permissions_v2_staff`) · `on` (decide la V2 per tutti).

**Il Developer non compare nelle tabelle dei ruoli**: i suoi privilegi derivano da `staff.role`.

## 6. Come leggere i permessi (prestazioni)
Una sola lettura per richiesta, come oggi: una query che porta `staff` + assegnazioni + concessioni dei ruoli + eccezioni valide (join), memoizzata per la durata della richiesta (come `getOwnStaff`). Nessuna modifica al cookie di sessione, che **non** contiene permessi.

## 7. Migrazione (a fasi, reversibile, con prova di equivalenza)
Schema «**espandi → ombra → commuta → (eventualmente) contrai**».

**M0 — Prima di tutto (nessuna scrittura):** copia di sicurezza fresca `.vlbackup` e verifica che si apra; lettura e conteggio di `staff`, `allowed_pages`, `allowed_teams` (solo numeri).

**M1 — Espandi (richiede la tua approvazione):** creare le 5 tabelle sopra. **Nessun dato esistente viene toccato.** Con `permissions_v2_mode = off` il sito si comporta esattamente come oggi.

**M2 — Generare i «permessi attuali» (idempotente):** per ogni Admin, in base a `allowed_pages` e `allowed_teams`:
1. per ogni **combinazione distinta** di pagine si crea **un ruolo** `Permessi attuali – <n>` (`is_legacy = true`) con le concessioni risultanti dalla tabella di traduzione (documento «Persone e ruoli», §5): ogni pagina concessa → **tutte e 6 le azioni** sulle funzioni collegate (p. es. `partite` → Partite, Convocazioni, Formazioni, Assenze, Link famiglia);
2. si assegna il ruolo alla persona con `teams = allowed_teams` e `categories = {}` (nessun limite, come oggi);
3. nessuna eccezione; **nessun ruolo-modello viene assegnato**.
Lo script è **deterministico** (stesso input → stesso ruolo), si può rilanciare e produce sempre lo stesso risultato.

**M3 — Prova di equivalenza (obbligatoria prima di commutare):** uno script di sola lettura confronta, per **ogni Admin × ogni pagina × ogni squadra × ogni azione**, la decisione del sistema attuale (`requireStaffPage` + `isPageAvailableForTeam`) con quella della V2. **Risultato richiesto: 0 differenze.** Le differenze eventuali si elencano e si correggono nella traduzione, mai «a occhio». Il rapporto viene mostrato al proprietario.

**M4 — Ombra (`shadow`):** il sito decide ancora col sistema attuale; la V2 viene calcolata in parallelo e **ogni differenza è registrata** (solo funzione e azione, nessun dato personale). Si lascia in ombra per almeno **una settimana di uso reale** (partite, presenze, scout). Obiettivo: 0 differenze.

**M5 — Canarino (`canary`):** la V2 decide **solo** per un account di prova (un Admin creato apposta) e, con il tuo consenso, per un secondo account; il resto resta sul sistema attuale. Si eseguono le prove di sicurezza (§10) sul sito in anteprima, poi in produzione.

**M6 — Commuta (`on`):** decide la V2 per tutti. I campi `allowed_pages` / `allowed_teams` **restano** e sono **congelati** (non si aggiornano più) per consentire il ritorno.

**M7 — Contrai (facoltativa, solo con approvazione separata):** rimozione dell'uso dei vecchi campi dal codice; i campi nel database **non** si cancellano (nessuna cancellazione di dati). Prima di qualsiasi cosa del genere deve passare almeno una stagione.

**Compatibilità durante M4–M6:** `requireStaffPage(pagina)` **continua a esistere e a funzionare**: internamente chiama la nuova funzione con la funzione/azione corrispondente. Così le 54 chiamate attuali non vanno cambiate tutte insieme e si può passare per sezioni.

## 8. Rollback
| Quando | Come si torna indietro | Effetto |
|---|---|---|
| Prima di M1 | nulla da fare | nessuna modifica |
| M1–M2 (tabelle create, nessun uso) | `permissions_v2_mode = off`; le tabelle restano inutilizzate (o si eliminano **solo su tua richiesta**, con lo SQL di annullamento che preparo) | sito identico a oggi |
| M4 `shadow` / M5 `canary` | portare `permissions_v2_mode` a `off` (cambio **immediato**, i permessi si leggono a ogni richiesta) | sito identico a oggi |
| M6 `on` | portare a `off`: tornano `allowed_pages` / `allowed_teams` **congelati al momento della commutazione** | le modifiche fatte **dopo** in «Persone e ruoli» **non** sarebbero rispecchiate: per questo, prima di commutare, la configurazione V2 si esporta nel backup e si avvisa il proprietario; in caso di rientro si ricostruiscono a mano |
| Dati V2 corrotti | si svuotano le tabelle V2 (non contengono dati di gioco) e si rilancia M2 | ripristino dei «permessi attuali» |
Ogni passo ha il suo punto di controllo; **il passaggio di fase richiede la tua conferma esplicita**.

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
| Pagina «Persone e ruoli» | nuova (sostituisce Staff + matrice) | nuova |
| Database | 5 tabelle + `schema.sql` | 1 migrazione |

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
| `certificati` | saveStaffCertificate, removePhoto | Certificati · create/update |
| | clearStaffCertificate | Certificati · delete |
| `trasferte` | vehicles, seats, moveAthlete, tripNotes | Trasferte · create/update; removeVehicle → delete |
| `trasferte/rubrica` | saveContacts | Rubrica · create/update |
| `pronostici` | savePrediction | Pronostici · create/update |
| `assenze` | setStaffAbsence, updateMatchReporting, saveReportingRules | Assenze · update |
| `assenze/link` | createFamilyLink, createMissing, rotate | Link famiglia · create/update |
| `scout/pulsantiera`, `scout/diretta` | cue, suoni, silenzio, diretta | Scout · update |
| API Scout/Live | lettura, scrittura, PDF, manuale | Scout/Live score · view/update/export |
| `staff`, `centro-controllo`, `test-mode` | account, permessi, fonti, modalità prova | **solo Developer** (non cambia) |

## 10. Test di sicurezza (criteri di accettazione)
Nessuna fase avanza se uno di questi fallisce. Si aggiungono **senza** indebolire quelli esistenti (985 unitari + e2e).

1. **Matrice generata:** per ogni ruolo modello × funzione × azione × squadra × categoria, il valore di `can()` coincide con la tabella del documento (tabella → test automatico, ~9 × 18 × 6 × 2 × 3 combinazioni).
2. **Proprietà:** (a) *nega vince*; (b) il Developer può sempre, tranne le funzioni inesistenti per il Minivolley; (c) un ruolo senza ambito per quella squadra non concede nulla; (d) un'eccezione scaduta non conta; (e) togliere un ruolo toglie solo i suoi permessi; (f) nessuna combinazione dà `persone` o `sistema` a chi non è Developer.
3. **Equivalenza di migrazione:** 0 differenze su tutti gli Admin reali (M3), ripetuta in ombra (M4).
4. **Accesso diretto agli indirizzi:** per ognuna delle 52 pagine dell'area riservata, con ≥ 3 persone di prova (nessun permesso, permesso parziale, permesso completo) e con squadra attiva errata: si ottiene il rimando alla dashboard (o il messaggio) e **mai** il contenuto.
5. **API:** per ognuna delle 26 route, con (anonimo, Admin senza permesso, Admin con permesso, Admin con permesso ma categoria sbagliata, Developer): codici attesi 401/403/200. In particolare PDF/CSV, **foto dei certificati**, backup, scout, live score, push.
6. **Azioni del server:** per ognuna (~63), invocate senza il permesso: rifiutate e **nessuna scrittura** (verifica sul database di prova).
7. **IDOR:** una persona limitata a U15 non legge né modifica atlete/partite U14 (per identificativo, PDF, foto, link famiglia, convocazioni).
8. **Salvataggio combinato (#7):** con solo «Convocazioni» la parte «Formazioni» non viene scritta.
9. **Sessioni:** togliere un ruolo, una squadra o un account ha effetto **alla richiesta successiva** (anche con cookie vecchio); cambio password obbligato invariato; persona eliminata → uscita.
10. **Ultimo Developer:** non si può rimuovere né declassare; un Admin non può modificare i propri permessi né quelli altrui; solo il Developer può scrivere nelle tabelle V2 (le azioni usano `requireDev`).
11. **Registro:** ogni modifica produce una riga; UPDATE/DELETE sul registro falliscono.
12. **Privacy:** nessun dato personale nuovo; nessuna colonna sensibile esposta alle pagine pubbliche; prova «mai le statistiche di una singola atleta» sempre verde.
13. **Interfaccia:** per ogni ruolo modello, nessuna voce/pulsante/scheda che porta a un rifiuto (prova automatica dei collegamenti); per ogni ruolo i pulsanti nascosti hanno comunque il controllo lato server.
14. **Prestazioni:** al massimo una lettura di permessi per richiesta (nessun peggioramento misurabile sulle pagine più usate).
15. **Notifiche:** i destinatari delle notifiche staff coincidono con chi può vedere la funzione (confronto con il sistema attuale in ombra).
16. **Rollback provato:** `off` → comportamento identico al sistema attuale (prova automatica a campione).

## 11. Rischi e mitigazioni
| Rischio | Mitigazione |
|---|---|
| Un permesso concesso in più o in meno rispetto a oggi | prova di equivalenza (0 differenze) + ombra di una settimana |
| Dati di minorenni esposti per errore (categoria) | controllo di categoria su atlete/partite in ogni lettura e nelle API, prove IDOR |
| Salvataggio combinato convocate+formazioni | scrittura per parti + prova #8 |
| Confusione per lo staff | modelli chiari, «Vedi come», descrizioni brevi, nessuna voce inutilizzabile |
| Troppi punti da modificare insieme | `requireStaffPage` resta come adattatore: si passa per sezioni |
| Errori umani nella nuova pagina | conferme, registro, ultimo Developer protetto, avvisi di «persona senza permessi» |
| Piano gratuito (spazio pubblicazioni) | poche pubblicazioni, a tappe |

## 12. Decisioni aperte (mi servono per la versione definitiva)
1. **Atlete senza categoria:** per una persona limitata a una categoria, un'atleta senza categoria è visibile o no? (consiglio: **no**, finché non ha una categoria)
2. **Salvataggio combinato (#7):** parte non consentita → ignorata con avviso, oppure l'intero salvataggio rifiutato? (consiglio: ignorata con avviso chiaro)
3. **Nomi delle atlete** dentro Test/Presenze/Certificati: restano visibili a chi ha quella funzione (#17)? (consiglio: sì)
4. **Notificare:** accetti che il permesso decida solo l'interruttore «Invia notifica push» nei moduli? (consiglio: sì)
5. **Accesso negato:** rimando alla dashboard con avviso (come oggi + messaggio) oppure pagina «Non hai accesso»? (consiglio: rimando con avviso per le pagine, 403 per le API)
6. **Durata dell'ombra:** una settimana va bene, o vuoi di più?
7. **Schede atlete (hub Developer):** restano solo Developer o si aprono per sezioni dopo la V2?
8. **Scadenza delle eccezioni:** la tengo (facoltativa) o la tolgo per semplicità?

## 13. Cosa succede dopo la tua approvazione
Nessuna scrittura parte da sola. Prima fornisco: (1) lo SQL definitivo e lo SQL di annullamento; (2) lo script di prova di equivalenza (sola lettura); (3) l'elenco esatto dei file da cambiare per ogni fase. Si procede **una fase alla volta**, con la tua conferma a ogni passaggio.
