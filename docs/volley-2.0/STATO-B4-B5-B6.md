# Volley Lignano 2.0 — Stato di B4, B5, B6 (permessi individuali) — 7 dicembre 2026

**In una riga:** il codice dei permessi individuali c'è, è **spento** (modalità `off`) e il sito si comporta **esattamente come prima**. Nulla è stato acceso, nessun account di prova è stato creato nel database vero, `permissions_v2_mode` non è mai stato scritto.

## Che cosa c'è
| Parte | Cosa | Dove |
|---|---|---|
| Catalogo e regole | 63 coppie funzione·azione, ambiti `u14u15`/`U14`/`U15`/`minivolley`, disponibilità per squadra, validazione, differenze | `src/lib/auth/permissions.ts` (fonte unica) |
| Controlli | `requirePermission` (pagine e azioni), `canDo`, `canDoFunction`, `canDoOnRecord`, `filterByRecordPermission`, `getVisiblePages`, `staffMemberSeesPage`; modalità `off`/`shadow`/`canary`/`on` | `src/lib/auth/guard.ts` |
| Azioni convertite | allenamenti, partite (+ ufficiali), assenze, link famiglia, presenze e atlete, schede, test fisici, certificati, pronostici, trasferte e rubrica, scout (diretta e pulsantiera). Salvataggio combinato convocazioni+formazioni **tutto o niente** | `src/app/admin/*/actions.ts` |
| API convertite | PDF convocazioni, PDF formazioni, foto certificato, Live Score, Scout (JSON, PDF, manuale), PDF trasferta, CSV/PDF di partite, presenze, atlete, test fisici (CSV atlete e PDF test fisici filtrati per categoria del singolo record) | `src/app/api/**`, `src/lib/scout/access.ts`, `src/lib/trips/access.ts` |
| Menu, dashboard, guida, giro guidato, destinatari degli avvisi staff | leggono i permessi individuali solo per chi li ha accesi; altrimenti `allowed_pages` come prima | `getVisiblePages`, `staffMemberSeesPage` |
| Registro | solo aggiunta, istantanee prima/dopo, senza chiavi esterne verso `staff` | tabelle `staff_permissions`, `permission_audit_log` (create e popolate in M1–M3) |
| **Gestione accessi (B5)** | elenco persone; scheda con matrice per funzione e ambito; «Vedi cosa cambia»; Salva; «Copia permessi da…» con differenza e senza legami; cronologia. **Sola lettura finché la modalità è `off`** (nessuna casella si tocca, il salvataggio è rifiutato dal server). Solo Developer | `/admin/accessi`, `/admin/accessi/[id]`; link dalla pagina Staff |
| Creazione account | solo Developer (`requireDev` in `createStaffAction`, form visibile solo al Developer) | `src/app/admin/staff/` |

## Prove (tutte in locale, archivio demo in memoria)
- **Prove unitarie: 1044 verdi** (erano 1027): equivalenza su tutte le combinazioni, manifesto delle superfici (**54 pagine, 26 API, 79 azioni**: +2 pagine e +1 azione per Gestione accessi), prova guidata dal manifesto («ogni azione chiede la sua coppia»), fonte unica, creazione account solo Developer, **11 account in memoria** (1 Developer + 10 Admin nelle 7 configurazioni reali: decisioni come oggi, catena del registro, copia senza legami, ripristino, persone senza permessi).
- **e2e con modalità `off`**: permessi, accessi (sola lettura), PDF e CSV, presenze, assenze, certificati, diretta: verdi. Suite completa: vedi «Esito della suite completa» più sotto.
- **e2e con modalità `on` forzata** (`npx playwright test -c playwright.v2.config.ts`, server a parte con `VL_PERMISSIONS_V2_MODE=on`): un Admin nuovo non entra in nulla; il Developer gli dà «Presenze» da Gestione accessi (anteprima della differenza, salvataggio, «nulla è cambiato» al secondo salvataggio, cronologia); l'Admin vede solo Presenze nel menu e viene rimandato alla dashboard dalle altre pagine e dal CSV senza «Esportare»; «Copia permessi da…».
- Un difetto trovato e corretto dalle prove: dopo «Vedi cosa cambia» React azzerava le caselle e «Salva» non trovava più le scelte (ora lo stato è del componente, non del modulo).
- `tsc`, `eslint`, `next build`: puliti.

## Limiti dichiarati (da non nascondere)
1. **Nessuna prova su telefoni veri**; la Gestione accessi è funzionale ma l'impaginazione definitiva (foglio dal basso, «Perché può?», «Vedi come questa persona», filtro «Senza permessi») non è ancora fatta: la scheda è una pagina semplice.
2. **«Notificare»** è controllato nelle azioni (rifiuto dell'avviso richiesto senza il permesso); la coerenza dei destinatari con «chi può vedere» è implementata per gli avvisi allo staff (`staffMemberSeesPage`), ma non è stata provata con notifiche vere.
3. Le **tessere-conteggio della dashboard** continuano a mostrare i collegamenti a tutte le sezioni, come oggi; chi non ha il permesso, toccandole, torna alla dashboard.
4. **Rollback verso `allowed_pages` (N-6) non implementato**: resta solo progettato e provato sul prototipo. Finché non è approvato, spegnere la modalità non riscrive nulla in `allowed_pages` (e quindi non amplia nulla).
5. Il trigger sull'eliminazione di un account (M1b) **non è applicato**: eliminare un account non scrive ancora nel registro.
6. Minivolley: regole invariate (funzioni inesistenti restano inesistenti, anche per il Developer).

## Che cosa serve dalla proprietà prima di andare oltre
Nessuna di queste cose è stata fatta senza la tua parola: pubblicare in produzione; partire con `shadow` (scrivere `permissions_v2_mode` nel database vero); applicare M1b; N-6 (scrivere `allowed_pages` nel rientro); A1–A5 e N-3…N-5 di `DECISIONI-E-RIEPILOGO-8-DIC.md`.

**Ordine consigliato per l'accensione:** (1) pubblicare con la modalità `off`; (2) `shadow` per una settimana e controllare i log «differenza in ombra»; (3) `canary` su un solo account; (4) `on`. Ad ogni passo si può tornare a `off` senza perdere dati.

## Esito della suite completa nel browser (modalità spenta)
La suite completa (circa 180 prove) è stata interrotta al limite di tempo verso la 170ª. Fino a lì: **28 prove rosse, tutte controllate una per una; nessuna è dovuta alle modifiche ai permessi.**
- **Live Score (livescore-*, maglie):** passano se lanciate da sole su un server pulito (provato: `livescore-timeout`, 3 su 3). Nella suite completa falliscono per lo stato lasciato dalle prove precedenti (limite già documentato in `playwright.config.ts`: queste prove vogliono un elenco atlete senza numeri di maglia).
- **disponibilita (1 prova):** il test cerca `[data-tour="nav-assenze"]` ma ora il menu in alto e la barra in basso hanno entrambi quel marcatore; l'intestazione non è stata toccata da questo lavoro (ultima modifica: commit `91c37a5`).
- **push-squadre, pdf-iphone (e una di push-notifiche, una di scout-condividi dal telefono):** falliscono **identiche anche sul commit `21ee72d`, precedente a ogni modifica di questa fase** (provato in locale). Sono difetti già presenti, da sistemare a parte.
- `public-site.spec.ts` («le schede del sito…»): già rossa prima, come annotato in precedenza.

## Progetto Vercel dedicato al sito 2.0 (7 dicembre 2026)
Per non lavorare su due rami dello stesso progetto, il sito 2.0 ha un **progetto Vercel suo**: `volley-lignano-2` (team «Gaga»), collegato allo stesso repository ma che pubblica **solo** il ramo `claude/volley-2-0` (`VL_ONLY_BRANCH`; gli altri rami vengono saltati dallo script `scripts/vercel-ignore.sh`). Il progetto di produzione `volley-lignano` non è stato toccato.
- **Indirizzi:** `https://volley-lignano-2.vercel.app` (e `volley-lignano-2-git-claude-volley-2-0-sog1t.vercel.app`). **Protezione Vercel attiva su tutto** («Vercel Authentication»: lo vede solo chi ha accesso al team su Vercel; genitori e altri tecnici non lo aprono).
- **Variabili impostate:** `SUPABASE_URL` (stesso database), `SESSION_SECRET` **nuova** (le sessioni sono separate da quelle di produzione), `VL_NEW_DESIGN=1` (nuovo design agli indirizzi veri), `VL_ONLY_BRANCH`. **Non copiate di proposito:** `VAPID_*` (così da qui non parte nessuna notifica vera alle famiglie) e `CRON_SECRET` (il cron della federazione resta chiuso: gira solo nel progetto di produzione).
- **Da fare a mano da parte del proprietario:** aggiungere `SUPABASE_SERVICE_ROLE_KEY` (valore segreto che da qui non si può leggere) in Vercel → progetto `volley-lignano-2` → Settings → Environment Variables, poi «Redeploy». Finché manca, il sito si apre ma le pagine che leggono i dati non funzionano.
- **Attenzione:** il progetto 2.0 usa **lo stesso database di produzione**: chi accede (account veri) e salva, scrive dati veri. Con i permessi individuali spenti il sito si comporta come prima.
- Il progetto di produzione continua a costruire anche `claude/volley-2-0` come anteprima (protetta): se si vuole smettere, si disattiva da lì (non toccato senza la tua parola).
