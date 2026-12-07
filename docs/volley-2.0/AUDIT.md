# Volley Lignano 2.0 — Audit tecnico, struttura proposta, criticità, piano di migrazione

> **Nota dell'8 dicembre 2026:** documento della prima fase. Le proposte sui **ruoli** sono state **superate** dall'handover aggiornato: non esistono ruoli fissi ma **permessi individuali** (vedi `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md` e `PERMESSI-V2-PROPOSTA-TECNICA.md`). Le voci su news, galleria e immagini sono escluse dal progetto.

Fase 1 (sola analisi). **Nessun codice, tabella, dato o credenziale è stato modificato.** Documento scritto il 6 dicembre 2026.
Dati verificati sul repository (ramo `claude/inspiring-pasteur-wlru7k`, 381 commit) e sul progetto Supabase (solo lettura).

---

## 1. Com'è fatto oggi

### 1.1 Tecnologie
| Parte | Stato |
|---|---|
| Framework | Next.js **16.4.6** (App Router, Turbopack, `proxy.ts` al posto del vecchio middleware), React 19.2, TypeScript 5 |
| Stile | Tailwind 4 (`@utility` e token in `src/app/globals.css`, 1.901 righe), lucide-react. **Non ci sono** shadcn/ui né Recharts |
| Dati | Supabase (Postgres 17 + Storage + Realtime), accesso solo dal server con chiave *service role* |
| Accesso | Sessioni proprie: `bcryptjs` + cookie JWT (`jose`), 14 giorni, blocco dei tentativi di login (`loginThrottle`) |
| Altro | `web-push` (notifiche), `pdf-lib` (PDF), `zod` 4, `date-fns`, `@google/genai` (solo lettura piani di allenamento, in Centro controllo) |
| Hosting | Vercel Hobby, regione `fra1`, un cron giornaliero `/api/federation/refresh` alle 05:00; `scripts/vercel-ignore.sh` salta le build per modifiche solo-docs/test |
| Prove | 67 file e2e Playwright + 69 file unit (985 prove unit all'ultimo giro) |
| Dimensione | ~486 file TS/TSX, ~76.000 righe in `src`, 381 commit. Livello `db`: `supabase.ts` 1.610 righe, `memory.ts` 892 (versione in memoria per le prove) |

### 1.2 Pagine pubbliche (senza accesso)
`/` (home: prossimo appuntamento, risultati recenti, calendario, classifica, bilancio stagione) · `/diretta` e `/diretta/grafica` (live + grafica per OBS/Streamlabs) · `/tabellone` e `/tabellone/[chiave]` (tabellone elettronico a schermo) · `/disponibilita/[codice]` (le famiglie dicono se l'atleta c'è) · `/notifiche` · `/login` · `/minivolley` (+ `/notifiche`, `/presenze`) — *Minivolley è fuori ambito finché non diversamente deciso*.

### 1.3 Zona riservata `/admin` (≈ 50 pagine)
Dashboard · Allenamenti (elenco, nuovo, scheda, per data) · Partite (elenco, dettaglio, modifica, nuovo, **portale federazione**) · Presenze (registra, storico, atlete: elenco/nuova/scheda) · Assenze (link, regole, per partita) · **Schede** (piani di allenamento + import AI) · **Test fisici** (per atleta/sessione, riepilogo + PDF) · **Certificati medici** (scadenze + foto) · **Scout** (partita per partita, tabellino, pulsantiera) · Live score · Pronostici · Trasferte (+ rubrica numeri) · Staff (account, permessi) · Atlete (hub solo Developer) · Centro controllo · Manutenzione (backup/ripristino) · Guida · Cambia password.

### 1.4 API (26 route)
- **Pubbliche per scelta** (nessun dato personale, servono a OBS/Streamlabs/tabellone): `/api/diretta` (+`scritta`, `suono/[kind]`), `/api/livescore/pubblico`, `/api/tabellone/[chiave]`, `/api/federation/logo`, `/api/push/prompt`, `/api/push/status`.
- **Protette da permessi di pagina** (`requireStaffPage`): CSV/PDF di partite, presenze, test fisici; convocazioni/formazioni PDF.
- **Protette da accesso dedicato**: `/api/scout/[matchId]` (+pdf, manuale) via `requireScoutAccess`; `/api/trasferte/[matchId]/pdf` via `requireTripAccess`; `/api/certificati/[id]/foto`; `/api/admin/backup`; `/api/push/subscribe`; `/api/livescore` (scrittura).
- **Cron**: `/api/federation/refresh` protetta da `CRON_SECRET`.

### 1.5 Database (22 tabelle, tutte con RLS attiva)
`staff`, `athletes`, `athlete_contacts`, `athlete_family_links`, `training_sessions`, `training_plans`, `training_occurrence_plans`, `attendance_sessions`, `physical_tests`, `matches`, `match_lineups`, `match_scouts` (evento-sorgente dello Scout), `match_trips`, `match_availability`, `match_predictions`, `push_subscriptions`, `live_score_state`, `federation_sources`, `federation_snapshots`, `federation_decisions`, `app_settings`, `test_mode_store`. Storage: bucket privato `medical-certificates`.
Righe al 4/12: staff 11, atlete 58, partite 20, scout 14, schede 43, presenze 52, test fisici 171, pronostici 63, iscrizioni push 34, impostazioni 30.

### 1.6 Autenticazione e permessi
- Ruoli: `dev` e `admin`. Gli admin hanno una **matrice di pagine** (`ADMIN_PAGES`: allenamenti, partite, schede, presenze, test fisici, live score, scout, pronostici, trasferte, certificati, staff, guida) e un elenco di squadre consentite. Nuovi admin partono **senza** test fisici, trasferte, certificati.
- Protezione a 3 livelli: `proxy.ts` (cookie valido per `/admin/*`, cambio password obbligato) → guardie nelle pagine (`requireStaff`, `requireStaffPage`, `requireDev`, `requireTeam`) → guardie nelle API.
- Segreti (solo nomi, mai valori): `SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `BACKUP_PASSPHRASE`, `GEMINI_API_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. Tutti letti lato server; l'unico `NEXT_PUBLIC_` è la chiave pubblica VAPID (corretto).

### 1.7 Servizi esterni
Federazione (scraping risultati/classifiche del comitato di Udine + import calendario + proposte da approvare) · Web Push · Supabase Realtime (diretta/pulsantiera) · YouTube / VDO.Ninja / Streamlabs / OBS · feed `.ics` e script Google Calendar · Gemini (import piani).

---

## 2. Funzioni che NON devono andare perse (elenco di controllo)
1. Calendario partite/allenamenti, `.ics`, notifiche push, disponibilità famiglie.
2. Classifica, bilancio stagione, risultati recenti, **portale federazione** con proposte approvate a mano.
3. **Scout** completo (motore a eventi, tabellino, statistiche di squadra, PDF, manuale) e **pulsantiera**.
4. **Diretta**: punteggio, grafica per OBS, tabellone (lati, time-out, countdown), scritte, suoni, minuto di silenzio, formazioni (avversari solo numeri).
5. Presenze/assenze con regole, schede allenamento, test fisici, certificati medici (364 giorni, foto cifrata nello Storage), convocazioni, trasferte, pronostici.
6. Staff, permessi per pagina e squadra, cambio password, Centro controllo, backup `.vlbackup` + ripristino.
7. **Regola ferrea**: nella parte pubblica e nella grafica **mai le statistiche di una singola atleta** (prova «mai le statistiche di una singola atleta»).
8. Regole di gioco giovanili: cambio campo a ogni set, 5° set a 8 punti.

---

## 3. Criticità emerse

| # | Gravità | Cosa | Proposta |
|---|---|---|---|
| C1 | Media | RLS attiva ma **zero policy** su tutte le 22 tabelle: oggi è sicuro (nessun accesso con chiave pubblica, solo il server usa la service role), ma è una protezione «implicita». Il linter Supabase lo segnala come INFO | Documentarlo; mantenere service-role-solo-server. Se in futuro si usa la chiave pubblica dal browser, scrivere policy esplicite prima |
| C2 | Bassa | «Leaked password protection» disattivata — riguarda Supabase Auth, **che il sito non usa** (auth propria) | Nessuna azione; segnalato per trasparenza |
| C3 | Bassa | 15 indici mai usati (peso trascurabile con 58 atlete) | Non toccare finché i dati sono piccoli |
| C4 | Media | **Accesso solo Developer/Admin**: non esistono ruoli intermedi (es. allenatore di sola lettura, dirigente). Il brief chiede «utenti, ruoli e permessi» | Estendere la matrice esistente con ruoli nominati (migrazione controllata, retro-compatibile) |
| C5 | Media | `globals.css` è un unico file da 1.900 righe con stile misto (classi, `@utility`, glass iOS sovrapposto in più giri) | Il nuovo design system lo sostituisce con token + componenti coerenti |
| C6 | Media | Componenti UI sparsi in molte cartelle con varianti accumulate (Button, Field, Segmented, SiteTabs, AdminHeader …) | Ricostruire un set unico di primitive |
| C7 | Media | Test e2e legati ai selettori attuali (`data-*`, testi): una riscrittura grafica ne romperà molti | Conservare i `data-*` funzionali; aggiornare i test per fase (vedi §6) |
| C8 | Info | Vercel Hobby: un solo cron/giorno, funzioni brevi | Compatibile col piano; la diretta usa Realtime, non polling serverless |
| C9 | Media | **Non esistono** galleria foto, news/comunicati, gestione contenuti/immagini, presentazione del club | Sono moduli *nuovi*: richiedono nuove tabelle + bucket Storage (vedi §5) |
| C10 | Info | I dati sono veri e storici (stagione in corso): nessun contenuto fittizio ammesso in produzione | Contenuti nuovi partono **vuoti/nascosti** finché non li inserisce lo staff |
| C11 | Media | Privacy: `athlete_contacts` e `athlete_family_links` tengono numeri di telefono | Restano riservati (permesso «trasferte»); nel nuovo sito pubblico niente dati personali oltre numero di maglia (e nome se acceso dallo staff) |

Nessuna criticità bloccante: la sicurezza di base (cookie firmati, guardie a 3 livelli, segreti solo server, bucket privato, throttle login) è in ordine.

---

## 4. Valutazione tecnologie (raccomandazioni, nessuna migrazione automatica)

| Tecnologia | Decisione | Motivo |
|---|---|---|
| Next.js 16 + TypeScript | **Tenere** | È già la base; riscrivere framework = rischio senza beneficio |
| Tailwind 4 | **Tenere** | Già in uso; il nuovo design system si costruisce su token (`@theme`) |
| lucide-react | **Tenere** | Già presente, icone coerenti |
| Supabase (+ Storage/Realtime) | **Tenere** | Dati e backup già legati; cambiare DB è fuori discussione |
| Vercel | **Tenere** | Anteprime per ramo = ambiente di sviluppo separato gratuito |
| shadcn/ui | **Valutare, uso selettivo** | Non è una dipendenza ma codice copiato (Radix + Tailwind): utile per dialoghi, menu, tab, tooltip accessibili. Lo propongo **solo per le primitive interattive**, il resto lo disegno su misura (altrimenti il sito sembra «generico», cosa che vuoi evitare) |
| Recharts | **Valutare** | Servirebbe per grafici stagione/statistiche di squadra. Alternativa: SVG leggeri già in casa (zero peso). Propongo SVG per i grafici semplici e Recharts solo se serviranno grafici interattivi complessi |

---

## 5. Struttura proposta per 2.0

### 5.1 Principio
Si ricostruisce **l'aspetto e l'organizzazione delle pagine** (layout, componenti, navigazione, design system) mantenendo **intatti** logica di dominio (`src/lib/*`: scout, federazione, regole, PDF, push), accesso ai dati e API. Così le funzioni non si perdono e il rischio resta basso.

### 5.2 Design system «Lignano 2.0» (da presentare in fase 2 con anteprime)
Blu navy principale, blu secondario, azzurro chiaro, bianco, grigio chiaro; tipografia sportiva moderna (titoli condensati/geometrici + testo leggibile); card raffinate, icone lucide coerenti, animazioni leggere con `prefers-reduced-motion`; modalità scura; 320 px come minimo. Token in `@theme`, componenti: Button, Card, Badge, Tabs, Dialog, Sheet, Table→Cards su mobile, Form fields, Stat tile, Timeline, Avatar numero maglia.

### 5.3 Area pubblica (nuova)
Quattro schede, una cosa per schermata: Oggi (prossimo appuntamento, risultati, squadre) · Calendario · Classifica e bilancio · Diretta. Niente galleria né news (escluse dal proprietario).

### 5.4 Area admin (nuova)
Dashboard · Squadre · Atlete · Staff · Calendario · Allenamenti · Partite · Risultati/Classifica · Statistiche · Utenti, ruoli e permessi · Sistema (backup, centro controllo). Barra in basso adattata ai permessi di ciascun account, come oggi. Tutte le voci attuali (presenze, schede, test fisici, certificati, scout, trasferte, pronostici…) restano, riorganizzate per aree.

### 5.5 Cambiamenti al database (solo additivi, **da approvare**)
- ~~News, galleria foto, gestione immagini~~ — **esclusi per decisione del proprietario (6 dicembre 2026)**: nessuna nuova tabella né bucket.
- Ruoli ulteriori: estensione compatibile di `staff` (nessuna colonna rimossa) — ancora da decidere, solo alla fase database.
Tutto con migrazione controllata, riportata in `supabase/schema.sql`, RLS attiva, **nessun dato esistente toccato o cancellato**.

---

## 6. Piano di migrazione (a fasi, con riepilogo dopo ciascuna)

| Fase | Contenuto | Pubblicazione |
|---|---|---|
| 1 | **Audit** (questo documento) | — |
| 2 | Design grafico: design system + 3–4 schermate chiave (home pubblica, dashboard, partita, scheda atleta) mostrate come anteprima | Solo anteprima |
| 3 | Nuova architettura: cartelle, primitive UI, layout pubblico/admin, nav, tema | Ramo parallelo |
| 4 | Area pubblica | Anteprima Vercel del ramo parallelo |
| 5 | Area admin (per blocchi: dashboard → calendario/partite → atlete/staff → scout/diretta → sistema) | Anteprima |
| 6 | Integrazione DB: migrazioni additive approvate, nuovi moduli (news, galleria, immagini, ruoli) | Anteprima |
| 7 | Test: unit + e2e aggiornati, 320 px / iPhone / Android / tablet / desktop, sicurezza (security-review) | — |
| 8 | Ottimizzazione (peso, immagini, CSS), accessibilità | — |
| 9 | Preparazione deploy: checklist, backup `.vlbackup` fresco, piano di rientro | **Solo dopo tua approvazione esplicita** |

**Ambiente separato**: ramo `claude/volley-2-0-…` → Vercel crea un'*anteprima* con URL proprio, **produzione intatta**. Stesso database (nessuna copia dei dati personali); le prove usano la modalità prova già esistente. Non serve toccare chiavi né credenziali.
**Rollback**: produzione resta sul ramo attuale; il passaggio al 2.0 sarà un solo merge, annullabile da Vercel in un clic.

---

## 7. Cosa mi serve da te prima di iniziare
1. **Ramo parallelo**: posso creare e pubblicare un ramo separato per l'anteprima (non va in produzione)? Le mie regole mi permettono di pubblicare solo su quello attuale senza tuo permesso esplicito.
2. **Artefatti**: l'elenco da cancellare (16, molti non riguardano il sito: Ufficio Lori, D'Annunzio, Manuale patente B, Sirena 118, Taghleef, S.O.G.IT., olio d'oliva, Chemical Industry…) — cancello **tutti** o solo quelli di Volley Lignano? La cancellazione è definitiva.
3. **Minivolley**: resta fuori da 2.0 (regola attuale) o lo includi?
4. **Nuovi moduli** (news, galleria, gestione immagini, ruoli aggiuntivi): approvi le nuove tabelle additive di §5.5?
5. **Libertà sul design**: ok per un cambio totale (colori, tipografia, navigazione) mantenendo solo i dati e le funzioni?

Attendo il tuo via libera: **nessuna modifica strutturale, migrazione o pubblicazione verrà fatta prima**.

---

## 8. Aggiornamento del 6 dicembre 2026 (dopo la prima anteprima)
- Direzione cambiata: **stile iOS** (titoli grandi, elenchi raggruppati, barra in basso di vetro, interruttori, pannelli), **telefono prima di tutto**, uso semplice: una cosa per schermata. La prima anteprima «da tabellone sportivo» è stata scartata.
- Fuori ambito: foto, galleria, news, gestione immagini.
- Minivolley incluso.
