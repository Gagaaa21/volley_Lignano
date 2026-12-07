# Volley Lignano 2.0 — 2/3 Permessi: modello, tabelle, migrazione, rollback

> **Aggiornamento (7 dicembre 2026, sera):** la fase «solo documenti» è superata dal lavoro autorizzato dal proprietario. M1–M3 sono applicate sul database (2 tabelle nuove + righe generate, zero differenze sui dati), il codice dei permessi individuali (B4), la pagina Gestione accessi in sola lettura (B5) e le prove (B6) sono pubblicati sul ramo di anteprima **con la modalità spenta**: il sito si comporta come prima. Stato e limiti: `docs/volley-2.0/STATO-B4-B5-B6.md`. Dove sotto si legge «nessun SQL / nessuna modifica al codice», va letto come stato dell'8 dicembre.

## Stato di oggi (verificato)
`staff.role` (dev/admin), `allowed_pages` (12 chiavi), `allowed_teams` (u14u15/minivolley), `hidden_from_admins`. Controllo centrale `requireStaffPage(pagina)`, letto dal database a ogni richiesta (non dal cookie). La categoria non è un permesso. I 10 Admin hanno 7 configurazioni diverse.
Punti di accesso nel codice: 54 pagine admin, 26 API, 79 azioni del server; 54 file nominano `requireStaffPage`; 27 file leggono `allowedPages`; 4 API hanno un controllo proprio. Sono superfici diverse, non sommabili. Il catalogo (63 coppie) è un concetto diverso dalle 78 azioni.

## Tabelle proposte (NON eseguite) — solo 2
1. `staff_permissions(staff_id, resource, action, scope, created_by, created_at)`, chiave primaria sui quattro campi; CHECK che vieta ambito U14/U15 sulle funzioni senza categoria verificabile; RLS attiva senza policy.
2. `permission_audit_log`: solo aggiunta (trigger blocca UPDATE/DELETE/TRUNCATE), **senza chiavi esterne verso `staff`**, con istantanee complete prima/dopo e nome «al momento dell'evento».
Perché senza FK: con `ON DELETE SET NULL` il trigger di immutabilità bloccava l'eliminazione di un account (provato su Postgres in memoria). Un trigger `BEFORE DELETE` su `staff` scrive l'ultima istantanea prima della cascata. Annullamento: prima trigger e funzione su `staff`, poi le tabelle (ordine inverso fa fallire ogni eliminazione di account; provato). Il trigger agisce da M1 anche con interruttore `off` (da approvare, N-3).
Interruttore: `app_settings.permissions_v2_mode` = off / shadow / canary / on.

## Calcolo
`can(persona, funzione, azione, squadra, categoria)`: sessione valida → funzione esistente per la squadra (regola Minivolley, anche Developer) → Developer sì → altrimenti serve una riga il cui ambito copre il dato (`u14u15` copre tutto, anche senza categoria; U14/U15 solo la categoria esatta; senza categoria solo `u14u15`). Ogni ambito concesso ⊆ `allowed_teams`.

## Migrazione (M0–M7) e corrispondenza con le fasi (B0–B8)
M0 backup · M1 tabelle · M2 generazione deterministica delle righe dai permessi attuali (ambito = squadra intera, nessun limite di categoria, nessuna riga per funzioni inesistenti nel Minivolley) · M3 prova di equivalenza sul database reale (0 differenze) · M4 ombra 1 settimana · M5 canarino solo su account di prova · M6 attivazione (dopo rapporto approvato) · M7 pulizia facoltativa.
B1 prepara M0–M3 · B2 approva · B3 esegue M0–M3 · B4 codice compatibile (`requireStaffPage` come adattatore) · B5 pagina Gestione accessi · B6 prove con account di prova · B7 = M4–M6 · B8 = M7. **Non iniziare B2, B3, B4 senza nuova approvazione.**

## Rollback che non amplia gli accessi
Rischio: dopo l'attivazione, riportare a `off` riattiverebbe i vecchi `allowed_pages` (es. chi ora ha solo le partite U15 riavrebbe anche le U14).
Soluzione: **proiezione prudente** calcolata dai permessi attuali (mai da una copia vecchia). Una pagina vecchia si concede solo se la persona ha **tutte le capacità reali** di quella pagina su tutta la squadra, per ogni squadra del suo `allowed_teams`. Si scrive **solo `allowed_pages`**; `allowed_teams` non si tocca. Prima: verifica «mai più ampio», rapporto per persona di ciò che si perde, conferma; poi scrittura dei campi, poi interruttore a `off`. La pagina «staff» non si proietta mai (dà la creazione account, ora riservata al Developer). Nessuna riabilitazione automatica. Preferenza: correggere in avanti.

## Regole specifiche
- **Salvataggio combinato convocazioni+formazioni:** il server calcola cosa cambia davvero, serve il permesso solo per le parti cambiate, verifica tutto prima di scrivere, se manca un permesso rifiuta l'intero salvataggio nominando il permesso mancante, se non cambia nulla non scrive. Anche l'avviso richiesto senza «Notificare» è rifiutato. (Le due scritture di oggi non sono atomiche: problema preesistente.)
- **Notifiche in 3 flussi:** (1) famiglie: azione «Notificare» su Partite, Convocazioni, Allenamenti, controllata sul server prima dell'invio; (2) staff automatiche: destinatari = chi può vedere la funzione; (3) manuale dal Centro di controllo: solo Developer.
- **CSV atlete:** serve *Atlete · esportare*, filtro per record su squadra e categoria (non il cookie), senza categoria solo con ambito squadra intera, colonne invariate.
- **PDF trasferta:** serve *Trasferte · esportare* + categoria della partita + vincoli attuali; contenuto limitato a quella partita.
