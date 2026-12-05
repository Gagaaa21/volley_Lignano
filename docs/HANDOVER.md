# Volley Lignano — passaggio di consegne (HANDOVER)

Scritto il **4 dicembre 2026**. Serve a ricostruire il sito **esattamente com'è adesso** se Vercel, Supabase o GitHub non
fossero più disponibili, o se si dovesse ripartire da zero con un nuovo account. Chi lo legge è, con ogni probabilità, un
assistente (Claude) a cui il proprietario del sito consegna: **questo file, il file di backup dei dati (`.vlbackup`) e il
pacchetto del codice (`volley-lignano.bundle`)**. Con questi tre pezzi, più le chiavi segrete che il proprietario conserva da
sé, il sito si rimette in piedi com'era.

> Regola di partenza: **non inventare**. Se un'informazione non è qui, nel codice o nei dati, chiedila al proprietario.
> **Non scrivere mai chiavi segrete in un file, in un commit o in una risposta.** In questo file ci sono solo i NOMI delle
> variabili segrete, mai i loro valori.

---

## 0. Come si usa (riassunto per chi ricostruisce)

1. Leggi tutto questo file e `CLAUDE.md` + `AGENTS.md` nella radice del codice (regole del proprietario e avvertenza su Next.js).
2. Rimetti il **codice** (§4): `git clone volley-lignano.bundle volley_Lignano`, poi usa il ramo e il commit indicati in §1.
3. Rimetti il **database e le foto** (§6): nuovo progetto Supabase → `supabase/schema.sql` → importa il file `.vlbackup` con
   `scripts/backup/restore.mjs`. Controlla le impronte della struttura (§6.4).
4. Rimetti la **pubblicazione** (§5): progetto Vercel collegato al repository, impostazioni e variabili d'ambiente (§3).
5. Fai le **verifiche finali** (§9). Se tutte passano, il sito è com'era.
6. Riavvia i pezzi fuori dal sito (§7): script Google Calendar, sorgenti di Streamlabs, link del tabellone.

Il proprietario parla **italiano**: rispondi sempre in italiano.

---

## 1. Istantanea di com'era (4 dicembre 2026)

| Cosa | Valore |
|---|---|
| Sito pubblico | https://volley-lignano.vercel.app (anche `volley-lignano-sog1t.vercel.app`) |
| Repository | https://github.com/Gagaaa21/volley_Lignano |
| Ramo di produzione | `claude/inspiring-pasteur-wlru7k` — **ogni push su questo ramo va in produzione** su Vercel |
| Commit del codice | vedi `docs/HANDOVER-COMMIT.txt` (scritto all'ultimo aggiornamento di questo file); il pacchetto `volley-lignano.bundle` contiene tutta la storia |
| Vercel | team `sog1t` (`team_FVt1r7DQa8dbmMnHEZ1Z8UFV`), progetto `volley-lignano` (`prj_2XkApFyg5PPfuoYmgaPjy3H2IORY`), piano **Hobby**, regione funzioni **fra1**, Node **24.x**, framework Next.js |
| Supabase | progetto «Gestionale Volley Lignano», ref `ypbzjnumrxmdkoilkzya`, regione eu-west-1, Postgres 17 |
| Stack | Next.js **16.4.6** (App Router, Turbopack), React 19.2, Tailwind 4, TypeScript 5, Supabase (Postgres + Storage + Realtime), `web-push`, `pdf-lib`, `jose`, `bcryptjs`, `zod` 4, Playwright per le prove |
| Dati (righe) | staff 11, atlete 58, partite 20, scout 14, schede 43, presenze 52, test fisici 171, pronostici 63, iscrizioni push 34, impostazioni 30, … (22 tabelle) |
| Foto dei certificati | contenitore privato `medical-certificates`, 19 file, ~4,7 MB |
| Dimensione database | ~15 MB (limite del piano gratuito 500 MB) |

Squadre del sito: **U14/U15** (squadra principale) e **Minivolley** (con due sedi: Lignano e San Michele al Tagliamento).
Per ordine del proprietario il Minivolley «non si tocca» (CLAUDE.md) finché non dice di toglierlo.

---

## 2. Che cosa fa il sito (mappa delle funzioni)

Il `README.md` nella radice del codice ha l'elenco completo e aggiornato. In breve:

- **Sito pubblico** (`/`): intestazione blu del club (`site-header`, `src/components/layout/PublicHeader.tsx`) e **schede** nell'indirizzo
  (`?vista=classifica|bilancio`, il calendario è la pagina di partenza; da computer nell'intestazione, da telefono in una barra fissa in
  basso: `src/components/layout/SiteTabs.tsx`); calendario di allenamenti e partite (griglia mensile + agenda), filtro U14/U15, feed `.ics`
  (`/calendario.ics`, `?cat=`, `?solo=partite`), PDF delle partite, classifiche del girone, bilancio stagionale, banner
  «in diretta», notifiche push, `/diretta` (pagina del video con punteggio), `/minivolley` (sito gemello), `/notifiche`.
- **Area tecnici** (`/login` → `/admin`): ruoli **Developer** (`dev`, account iniziale `Gaga`) e **Admin**; permessi per pagina e
  per squadra dal «Centro di controllo»; Dashboard, Allenamenti, Partite (convocazioni, formazioni, risultati, trasferte), Assenze
  (link per i genitori), Schede (con lettura IA facoltativa), Presenze, Certificati medici (giorno della visita + foto; validità
  **364 giorni**), Test fisici, Live score, **Scout** (punto per punto, formazione, cambi correggibili, tabellino, PDF), Pronostici,
  Trasferte, Staff, Guida, Manutenzione, modalità prova (solo Developer).
- **Diretta video**: `/diretta/grafica` (grafica da mettere come Browser Source in Streamlabs/OBS, 1920×1080), `/diretta/…`,
  **pulsantiera** (`/admin/scout/pulsantiera`, scritte e minuto di silenzio), **tabellone della palestra**
  (`/tabellone/<chiave>`, link privato, derivato da `SESSION_SECRET`).
- **Federazione**: classifiche e partite lette dal portale della federazione (sorgenti per categoria in `federation_sources`),
  aggiornate dal cron ogni giorno alle 05:00 UTC e quando qualcuno apre il sito (almeno 2 ore dopo l'ultima lettura).

Tutte le pagine e i testi sono in italiano.

---

## 3. Variabili d'ambiente (Vercel → Settings → Environment Variables)

**Solo i nomi. I valori sono segreti e li conserva il proprietario** (gestore di password). Mai nei file.

| Nome | Obbligatoria | A cosa serve | Se va rifatta |
|---|---|---|---|
| `SUPABASE_URL` | sì | indirizzo del progetto Supabase | si legge dal nuovo progetto |
| `SUPABASE_SERVICE_ROLE_KEY` | sì | chiave del server (salta le RLS). **Mai** in `NEXT_PUBLIC_` | si legge dal nuovo progetto |
| `SESSION_SECRET` | sì | firma delle sessioni di accesso **e** deriva la chiave del link del tabellone | una nuova chiave **disconnette tutti** e **cambia il link del tabellone** (`boardHref()` in `src/lib/scout/boardLink.ts`): rimetterlo sul tablet |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | per le notifiche | chiave pubblica Web Push (letta anche dal browser) | **vedi nota VAPID** |
| `VAPID_PRIVATE_KEY` | per le notifiche | chiave privata Web Push | **vedi nota VAPID** |
| `VAPID_SUBJECT` | per le notifiche | contatto (`mailto:` o URL) richiesto da Web Push | qualunque contatto valido del club |
| `CRON_SECRET` | facoltativa | protegge `/api/federation/refresh` per il cron di Vercel; senza, il cron è spento e le classifiche si aggiornano comunque quando qualcuno apre il sito | una stringa casuale lunga |
| `GEMINI_API_KEY` | facoltativa | «IA delle schede» (legge un testo e lo trasforma in scheda); senza, quella funzione è spenta | dal proprio account Google AI |

Altre variabili sono impostate da Vercel da sole (`VERCEL_ENV`, `VERCEL_GIT_*`, `NODE_ENV`); `TZ` si imposta da codice
(`src/instrumentation.ts`, Europe/Rome).

**Nota VAPID.** Le iscrizioni alle notifiche (tabella `push_subscriptions`, 34 righe) sono legate alla coppia di chiavi con cui
sono state fatte. Con le **stesse** chiavi le iscrizioni restano valide dopo il ripristino. Con chiavi **nuove** le vecchie
iscrizioni non funzionano più: ognuno deve riattivare le notifiche (il sito lo propone da solo).

Il sito usa anche la chiave **«publishable»** di Supabase, scritta nel codice (`src/lib/diretta/realtime.ts`, canale
`pulsantiera`): è fatta per stare nel browser e da sola non dà accesso a niente (tutte le tabelle hanno RLS senza policy, il
contenitore delle foto è privato). Su un **nuovo** progetto Supabase va sostituita con la nuova chiave «publishable» in quel
file (e va riprovata la pulsantiera).

---

## 4. Il codice

- Tutto il codice è nel repository Git (§1). Il pacchetto `volley-lignano.bundle` è una copia completa con tutta la storia:
  `git clone volley-lignano.bundle volley_Lignano && cd volley_Lignano && git checkout claude/inspiring-pasteur-wlru7k`.
  Il commit in produzione è quello scritto in `docs/HANDOVER-COMMIT.txt` (o la punta del ramo se il file manca).
- Dopo il clone: `npm ci` (Node 22 o 24). **Non** usare `npm install` al posto di `npm ci`: il `package-lock.json` è quello
  provato. Poi `npm run build` deve passare senza errori.
- **Next.js 16 non è quello che conosci**: ha cambiamenti importanti (`AGENTS.md` lo dice). Prima di scrivere codice leggi la guida in
  `node_modules/next/dist/docs/`. Il file `proxy.ts` sostituisce il vecchio `middleware.ts`. Il server di sviluppo (`next dev`)
  riscrive `AGENTS.md` (cambia `##` in `#`): se succede, ripristinalo prima di fare un commit.
- Mappa delle cartelle:
  - `src/app/` pagine e API (`/admin/*` area riservata, `/api/*`, `/diretta/*`, `/tabellone/*`, `/minivolley/*`, `calendario.ics/`,
    `calendario-partite.pdf/`)
  - `src/components/` componenti (calendario, layout, scout, diretta, tour guidato, ui…)
  - `src/lib/` logica: `db/` (repository `supabase.ts` e `memory.ts`, stessa interfaccia `repo.ts`), `scout/`, `diretta/`, `medical/`,
    `federation/`, `auth/`, `pdf/`, `backup/`
  - `supabase/schema.sql` struttura del database (si rilancia senza danni: `create … if not exists`)
  - `scripts/` (`seed.mjs`, `vercel-ignore.sh`, `google-calendar/`, `backup/restore.mjs`, script dei suoni)
  - `e2e/` prove nel browser (Playwright), `unit/` prove unitarie
  - `public/` icone, manifest PWA, service worker (`sw.js`), suoni della diretta
- Senza `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` il sito parte in **modalità demo** (archivio in memoria): serve per sviluppo e
  prove; l'account iniziale è `Gaga` con la password temporanea di `scripts/seed.mjs`/`src/lib/db/memory.ts`. Le prove nel browser
  (`npm run test:e2e`) usano la modalità demo e si fanno un account con la password fissa di `e2e/helpers.ts`.
- Comandi: `npx tsc --noEmit -p .`, `npx eslint`, `npm run test:unit` (≈950 prove, 15 s), `npm run build`, `npm run test:e2e`
  (lente: decine di minuti; **mai due esecuzioni insieme**, e non modificare `src` o le prove mentre girano).

---

## 5. Vercel

- Progetto collegato al repository GitHub; **ramo di produzione = `claude/inspiring-pasteur-wlru7k`**. Se si ricostruisce su un
  altro ramo (per esempio `main`), impostare quello come ramo di produzione.
- `vercel.json`: regione `fra1`; `ignoreCommand: bash scripts/vercel-ignore.sh` (salta la pubblicazione quando cambiano solo prove,
  documentazione, script e simili: risparmia lo spazio «Function Storage», 10 GB sul piano Hobby); un cron `GET /api/federation/refresh`
  alle `0 5 * * *`.
- `next.config.ts`: limite 3 MB per le azioni del modulo (foto del certificato), esclusione di `sharp` e `@vercel/og` dalle funzioni
  (spazio), reindirizzamenti vecchi indirizzi → `/admin/assenze`, intestazioni di sicurezza.
- Protezione SSO di Vercel attiva solo sulle anteprime dei rami (`all_except_custom_domains`); il dominio di produzione è pubblico.
- Piano **Hobby**: 4 ore/mese di «Fluid Active CPU», 1 milione di invocazioni, 360 GB-ore di memoria. Se si superano, Vercel
  mette in pausa il sito per 30 giorni. Consumo a fine novembre: ~1 h 10 su 4. Le pagine «vive» (grafica in Streamlabs ogni secondo,
  tabellone ogni secondo in partita) sono le più costose: chiudere Streamlabs e il tabellone a fine partita.
- Nessun dominio personalizzato (solo `*.vercel.app`).

---

## 6. Supabase (database, foto, tempo reale)

### 6.1 Ricreare il progetto
1. Nuovo progetto Supabase (regione UE, Postgres 17). Anotare URL, chiave `service_role` e chiave `publishable`.
2. Estensioni: bastano quelle di serie (`pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault`).
3. Eseguire **`supabase/schema.sql`** per intero (SQL Editor o `execute_sql`): crea le 22 tabelle, gli indici, la funzione
   `table_sizes()`, attiva la RLS e toglie i permessi a `anon`/`authenticated`. È idempotente. **Nessuna policy RLS**: tutto passa
   dal server con la chiave `service_role`.
4. Il contenitore delle foto `medical-certificates` (privato) lo crea il sito alla prima foto; `restore.mjs` lo crea comunque.

### 6.2 Le 22 tabelle
`staff`, `training_sessions`, `matches`, `match_lineups`, `match_scouts`, `match_trips`, `athlete_contacts`, `athlete_family_links`,
`match_availability`, `match_predictions`, `training_plans`, `training_occurrence_plans`, `athletes`, `attendance_sessions`,
`physical_tests`, `push_subscriptions`, `test_mode_store`, `live_score_state`, `federation_sources`, `federation_snapshots`,
`federation_decisions`, `app_settings`.

`app_settings` (chiave → testo) contiene: `availability_rules`, `availability_match:<id>`, `board_scout` (punteggio del tabellone),
`public_live_scout` (punteggio pubblico), `live_cues`, `live_cue_last`, `live_silence`, `live_stream`, `login_failures:<id>`,
`medical_certificate:<id atleta>` (giorno della visita, chi l'ha scritto, dati della foto), `notify_prompt_at`.

### 6.3 Il file di backup (`.vlbackup`)
Lo produce il pulsante **«Backup completo»** nella pagina **Manutenzione** (solo Developer): `src/lib/backup/` + `POST /api/admin/backup`.
- Contiene **tutte** le righe delle 22 tabelle (lette a pagine con la chiave `service_role`) e le **foto** del contenitore
  `medical-certificates`, dentro un JSON compresso (gzip) e **cifrato** con la password scelta al momento (AES-256-GCM, chiave da `scrypt`).
- Dentro ci sono dati personali di minorenni, dati sanitari (foto dei certificati) e gli **hash delle password** dello staff.
  **Nessun segreto d'ambiente** (vedi §3). Va tenuto su una chiavetta, con la password scritta **altrove**.
- Formato: intestazione `VLBK1E` (cifrato) o `VLBK1P` (in chiaro), poi sale 16 B, IV 12 B, dati, tag 16 B. Dettagli in
  `src/lib/backup/format.ts`; l'import è in `scripts/backup/restore.mjs` (stesso formato, provato in `unit/backup.spec.ts`).

### 6.4 Importare i dati
```bash
# in una cartella con il codice e `npm ci` fatto
export SUPABASE_URL=...                    # del NUOVO progetto
export SUPABASE_SERVICE_ROLE_KEY=...       # del NUOVO progetto (mai in un file)
export BACKUP_PASSPHRASE=...               # la password del file
node scripts/backup/restore.mjs inspect  /percorso/volley-lignano-backup-AAAA-MM-GG.vlbackup   # conta, non scrive
node scripts/backup/restore.mjs restore  /percorso/volley-lignano-backup-AAAA-MM-GG.vlbackup --yes
```
`restore` carica le tabelle **nell'ordine delle dipendenze** (`staff` → `athletes`/`matches`/`training_*` → figlie), con `upsert` a gruppi
da 200 righe (si può rilanciare), ricrea il contenitore privato e rimette le foto con lo stesso nome (l'id dell'atleta); alla fine
confronta le righe lette con quelle scritte. **Importa solo in un database vuoto o che si vuole sovrascrivere.**

Dopo l'importazione, **verifica la struttura** con questa query: i numeri e le impronte devono essere **uguali** a quelli di
questa istantanea (4 dicembre 2026):

```sql
select 'columns' k, count(*) n, md5(string_agg(format('%s.%s %s %s %s', table_name, column_name, data_type, is_nullable, coalesce(column_default,'')), E'\n' order by table_name, column_name)) h from information_schema.columns where table_schema='public'
union all select 'constraints', count(*), md5(string_agg(format('%s %s %s', conrelid::regclass, conname, pg_get_constraintdef(oid)), E'\n' order by conrelid::regclass::text, conname)) from pg_constraint where connamespace='public'::regnamespace
union all select 'indexes', count(*), md5(string_agg(indexdef, E'\n' order by indexname)) from pg_indexes where schemaname='public'
union all select 'tables', count(*), md5(string_agg(relname||relrowsecurity::text, ',' order by relname)) from pg_class where relnamespace='public'::regnamespace and relkind='r';
```

| k | n | h (md5) |
|---|---|---|
| columns | 167 | `db48efae996e3f4bfa06665283497614` |
| constraints | 73 | `499604451fdd8226e334716511f0267a` |
| indexes | 63 | `31f74adbe4aff106ddedd7006f4ad65a` |
| tables | 22 | `ebc70d831b2a0cdf1dcf10f6c1ddec6d` |

Se un'impronta non torna, **la struttura è diversa**: confronta colonna per colonna con `supabase/schema.sql` e correggi **lo schema**
(ogni modifica al database va riportata anche in `supabase/schema.sql`: è regola del proprietario).

### 6.5 Dopo l'importazione
- Account: gli **hash** delle password dello staff sono nel backup, quindi **le password non cambiano**. Il Developer iniziale è `Gaga`.
  Con un `SESSION_SECRET` nuovo tutte le sessioni decadono: basta rifare l'accesso.
- Ricontrollare nel «Centro di controllo» che VAPID, CRON e IA risultino «impostate».
- La pulsantiera usa Supabase Realtime (canale `pulsantiera`, broadcast): nessuna configurazione sul progetto, ma la chiave
  `publishable` nel codice (§3) deve essere quella del progetto nuovo.

---

## 7. Cose fuori dal sito (da rimettere a mano)

- **Google Calendar del proprietario**: script `scripts/google-calendar/PartiteVolleyLignano.gs` incollato in script.google.com (istruzioni
  in cima al file), legge `https://volley-lignano.vercel.app/calendario.ics?solo=partite` ogni 5 minuti e scrive nel calendario «Partite
  Volley Lignano» (in casa = Mirtillo, in trasferta = Mandarino; i numeri dei colori sono in cima allo script). Se cambia l'indirizzo
  del sito, cambiare `FEED_URL` nello script.
- **Streamlabs / OBS**: Browser Source con `https://<sito>/diretta/grafica`, 1920×1080, «Control audio via OBS» per i suoni. Audio della
  palestra: telefono con VDO.Ninja (`?push=<nome>&videodevice=0&stereo`, e in Streamlabs `?view=<nome>&stereo`); istruzioni nella Guida del
  sito («Diretta video»). Dopo un cambio del sito, in Streamlabs «Aggiorna la cache della pagina corrente».
- **Tabellone della palestra**: aprire sul tablet il link privato che compare nello Scout (derivato da `SESSION_SECRET`).
- **Sorgenti della federazione**: gli indirizzi dei gironi sono in `federation_sources` (si impostano dal «Centro di controllo»);
  stanno nei dati del backup.
- **Notifiche**: vedi nota VAPID (§3).

---

## 8. Regole del proprietario (da rispettare sempre)

Dal `CLAUDE.md` del repository (leggerlo, può essere più aggiornato):
- **Minivolley: da ignorare** fino a nuovo ordine (non si tocca, non si prova, non si estende).
- **Usare le skill gratuite** quando aiutano (security-review, code-review, simplify, run).
- **Supabase: interventi autorizzati in automatico** (migrazioni, permessi, indici, impostazioni), ma **ogni modifica allo schema va
  riportata anche in `supabase/schema.sql`**.
- **Diretta: MAI le statistiche di una singola atleta** nel pubblico (grafica, /diretta, punteggio live): solo statistiche di
  squadra; delle nostre atlete solo il numero di maglia (e il nome se lo staff lo accende). Lo controlla la prova «mai le
  statistiche di una singola atleta» in `unit/scout-public.spec.ts`.
- **Pubblicare subito, poi provare**: finiti i controlli veloci (tsc, eslint, prove unitarie, build) si fa push sul ramo (che va in
  produzione); le prove nel browser continuano dopo e, se falliscono, si corregge e si ripubblica.

Dalle conversazioni con il proprietario:
- Rispondere **sempre in italiano**. Niente pull request. Lavorare solo sul ramo di produzione indicato in §1.
- Messaggi dei commit in italiano, chiusi con le righe di attribuzione richieste dall'ambiente.
- Sicurezza: non stampare né decifrare segreti, non cancellare pubblicazioni su Vercel, non lanciare Prettier, **mai due esecuzioni di
  Playwright insieme**, non modificare `src` o le prove mentre ne gira una. L'email del proprietario è privata.
- Non scaricare, incorporare né imitare materiale protetto (es. il «Monster Block» di SuperLega/LVF): la grafica e i suoni sono originali.
- Il certificato medico vale **364 giorni** dalla visita (non 365).

---

## 9. Verifiche finali dopo una ricostruzione

1. `npx tsc --noEmit -p .` e `npx eslint` senza errori; `npm run test:unit` tutte verdi (≈ 950); `npm run build` ok.
2. Il sito pubblico si apre; il calendario mostra le partite (confronta con il numero di righe di `matches`).
3. Accesso con l'account `Gaga` (password invariata). «Centro di controllo»: Supabase, VAPID, CRON, IA tutte «impostate».
4. «Manutenzione»: righe per tabella come nell'istantanea (§1) e il pulsante «Backup completo» scarica un file.
5. Un certificato con foto si apre dalla scheda dell'atleta (foto ripristinate).
6. Scout: si apre una partita salvata, il tabellino e il PDF si generano.
7. `/calendario.ics?solo=partite` restituisce le partite (lo script Google Calendar si ricollega da solo).
8. Pulsantiera: un tasto di prova arriva a `/diretta/grafica?prova=1` aperta in un'altra scheda.
9. Una notifica di prova arriva a un telefono (solo se le chiavi VAPID sono le stesse o le iscrizioni sono state rifatte).
10. Impronte della struttura (§6.4) uguali.

---

## 10. Cosa NON è nel backup e va conservato a parte

- I **valori** delle variabili d'ambiente di §3 (soprattutto `SESSION_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`).
- Gli **accessi** a GitHub, Vercel, Supabase, Google (script del calendario) e al canale YouTube.
- La **password del file di backup** (senza, il file non si apre: non c'è modo di recuperarla).
- Le impostazioni di Streamlabs/OBS e del telefono usato come microfono.

---

## 11. Aggiornare questo file

Ripetere backup e pacchetto del codice dopo cambi importanti (il pulsante del backup si può usare quando si vuole). Se cambia la
struttura del database: aggiornare `supabase/schema.sql`, rifare le impronte di §6.4 e l'elenco `BACKUP_TABLES` in
`src/lib/backup/format.ts` (la prova `unit/backup.spec.ts` fallisce se una tabella dello schema manca dal backup).
