# Volley Lignano 2.0 — 1/3 Contesto e decisioni (8 dicembre 2026)

> **Aggiornamento (7 dicembre 2026, sera):** la fase «solo documenti» è superata dal lavoro autorizzato dal proprietario. M1–M3 sono applicate sul database (2 tabelle nuove + righe generate, zero differenze sui dati), il codice dei permessi individuali (B4), la pagina Gestione accessi in sola lettura (B5) e le prove (B6) sono pubblicati sul ramo di anteprima **con la modalità spenta**: il sito si comporta come prima. Stato e limiti: `docs/volley-2.0/STATO-B4-B5-B6.md`. Dove sotto si legge «nessun SQL / nessuna modifica al codice», va letto come stato dell'8 dicembre.
Rispondi in italiano, semplice e concreto. Non hai accesso al codice. Fase attuale: SOLO analisi e documenti (nessun SQL, migrazione, modifica a codice, permessi o produzione). Segui anche i file 2 e 3.

## Il progetto
Sito + area riservata di una società di pallavolo giovanile femminile (U14, U15, Minivolley). Usato da famiglie (pubblico, da telefono), 10 Admin e 1 Developer. Stack: Next.js 16, React 19, TypeScript, Supabase, Vercel gratuito.
**Mandato 2.0:** rifare l'aspetto (stile iOS sobrio, Liquid Glass moderato, mobile-first, navy #0A1F44 / blu #1F5FD9, U14 verde acqua, U15 viola, Minivolley corallo+turchese) **senza cambiare funzioni, dati, regole sportive, API, azioni del server, schema, autenticazione, Scout, Live Score, federazione**. Niente news/blog/foto/gallerie. Minivolley incluso. Vecchi indirizzi compatibili. Nessuna pubblicazione in produzione senza approvazione.
**Privacy (priorità assoluta, minorenni):** mai statistiche di singole atlete in pubblico; mai telefoni, assenze, certificati, trasferte in pubblico; controlli sempre sul server (nascondere un pulsante non è sicurezza).
**Vincolo trasversale:** tutti gli account, le atlete e i dati esistenti restano intatti in ogni fase (niente cancellazioni, duplicati, nuovi id, reset, adattamenti retroattivi). Prima e dopo ogni migrazione: backup verificabile, conteggi e impronte degli id, integrità, rapporto differenze; se c'è una differenza imprevista ci si ferma.

## Stato
Anteprima grafica privata sotto `/nuovo` (dati di esempio, produzione invariata, `/nuovo` risponde 404 in produzione). Nessuna pagina vera portata. L'anteprima dei **permessi** è ancora a ruoli fissi: è **superata**, da non valutare. Mancano prove su iPhone/Android reali, telefoni vecchi, reti lente.
Prove automatiche: 1044 unitarie verdi (inclusi il prototipo dei permessi e un manifesto di tutti i punti di accesso).

## Decisioni DEFINITIVE del proprietario
- Permessi **solo individuali**; **nessun gruppo**, nessun ruolo che assegni permessi. Qualifica (Allenatore, Segreteria…) = descrizione libera facoltativa senza effetti.
- Modello: **Persona × Funzione × Azione × Ambito**. Sei azioni (vedere, creare, modificare, eliminare, esportare, notificare), solo se applicabili. Togliere = non concedere (nessun «nega vince»).
- Ambiti: tutta U14·U15 (`u14u15`, compresi dati senza categoria), solo U14, solo U15, Minivolley. Categoria **solo dove il dato la contiene** (partite e atlete); per allenamenti, schede, presenze, live score, assenze solo la squadra intera.
- Dato senza categoria **non accessibile** a chi è limitato; U14+U15 separati ≠ squadra intera; la categoria si ricava dal record sul server, mai dal client.
- «Copia permessi» esplicita, con confronto delle differenze, nessun legame dopo.
- Developer sempre completo (da `staff.role`), non declassabile, ne esiste almeno uno. Gestione accessi e **creazione/eliminazione account solo Developer**.
- Minivolley invariato (anche per il Developer): non esistono Partite, Convocazioni, Formazioni, Pronostici, Test fisici, Scout, Trasferte, Certificati, Assenze, Link famiglia, Rubrica.
- Salvataggio convocazioni+formazioni: **tutto o niente**. «Notificare» è un'azione sulle funzioni; invio manuale solo Developer; avvisi allo staff: destinatari = chi può vedere.
- Nomi atlete visibili nelle funzioni autorizzate; Schede atlete solo Developer; barra mobile a 5 posti (Oggi compresa: ≤5 voci tutte, oltre Oggi+3+Altro); ombra di una settimana con vecchia matrice congelata; rollback che non amplia mai gli accessi.
- Catalogo a **63 coppie** funzione/azione (aggiunte *Trasferte · esportare* e *Atlete · esportare*; il CSV atlete filtra per categoria record per record, stesse colonne).
- Assenze e Link famiglia diventano indipendenti solo dopo la verifica del nuovo sistema.

## Decisioni ANCORA APERTE (non presumere)
A1 `deleteTraining` avvisa sempre le famiglie: chi può eliminare ma non notificare elimina senza avviso o è bloccato? · A2 riabilitazione manuale dopo il rapporto di rientro · A3 accesso negato: rimando alla dashboard con avviso o pagina «Non hai accesso»; per record di altra categoria 403 o 404 · A4 ordine esatto delle voci (proposta: Partite, Presenze, Allenamenti, Trasferte, Live Score, Schede, Test fisici, Certificati, Pronostici, Scout, Guida, Staff) · A5 spostare `demoSeed.ts` · N-3 approvare che un trigger su `staff` agisca già da M1 · N-4 progetto/ramo Supabase di prova (costi) · N-5 riga `account.delete_requested` per l'autore · N-6 scrittura di `allowed_pages` (unica modifica a righe esistenti di `staff`) in attivazione e rientro.
# Volley Lignano 2.0 — 2/3 Permessi: modello, tabelle, migrazione, rollback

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
# Volley Lignano 2.0 — 3/3 Verifiche, scoperte, rischi, domande al consulente

## Verifiche fatte (sul codice, in sola lettura, e su un prototipo fuori dal sito)
- Prototipo dei permessi: 4.423.680 controlli (tutti i sottoinsiemi delle 12 pagine × squadre × funzioni × categorie × azioni) = **0 differenze** rispetto a oggi; le 7 configurazioni reali dei 10 Admin si traducono senza differenze. Limite: dimostra le decisioni sul catalogo, non l'intera applicazione.
- Rollback: andata e ritorno su tutte le combinazioni; «mai più ampio» su 6.000 configurazioni modificate casualmente; caso «due squadre, Presenze piene solo su U14·U15» non apre il Minivolley.
- Manifesto di tutti i 156 punti di accesso (pagine, API, azioni) con guardia di oggi e regola nuova; una prova legge il codice e fallisce se un punto non è censito.
- Salvataggio combinato: tutte le 64 combinazioni di permessi, modifiche e avviso. Navigazione: barre calcolate sulle 7 configurazioni reali, nessuna voce inutilizzabile.
- Registro e chiavi esterne, ordine dell'annullamento: provati su Postgres in memoria (non su Supabase).

## Scoperte importanti
1. **La creazione di account oggi non è riservata al Developer:** `createStaffAction` richiede solo la pagina «staff» (1 Admin su 10 la ha; i nuovi Admin la ricevono di default) → possibile escalation. Decisione: riservarla al Developer; correzione in B4, non applicata.
2. Il catalogo iniziale non copriva il PDF trasferta e il CSV atlete; il CSV oggi esporta tutte le atlete della squadra attiva senza filtro di categoria. Ora entrambi sono nel catalogo (63 coppie).
3. Il rollback è sicuro solo se la prova considera le capacità reali delle pagine vecchie, non solo il catalogo: per questo esiste il manifesto.
4. `deleteTraining` avvisa sempre le famiglie senza interruttore (A1).
5. La disponibilità di una funzione per squadra è dedotta oggi dalla pagina «proprietaria»: quando Assenze/Link famiglia diventeranno indipendenti serve una tabella esplicita «funzione → squadre» (sennò potrebbero comparire nel Minivolley).
6. Le funzioni di notifica non ricevono autore né permesso: si propone di renderli obbligatori in B4.
7. La squadra attiva letta dal cookie non basta: nelle API la squadra e la categoria vanno ricavate dal record.

## Rischi non risolti
Catalogo vs capacità reali da riverificare in B1 · SQL non provato su Postgres reale (PGlite non è Supabase) · effetto del trigger da M1 non ancora approvato · scrittura di `allowed_pages` (N-6) · esportazioni e API senza filtro di categoria da portare al filtro per record · salvataggio combinato non atomico (preesistente) · «tocchi» dei flussi operativi sono stime dal codice · nessuna prova su dispositivi reali.

## Verifica definitiva prevista (prima di ogni attivazione)
11 account di prova (nessun permesso, solo vedere, parziale, completo, solo U14, solo U15, solo Minivolley, squadra intera, account eliminato con cookie valido, permesso revocato con sessione attiva, Developer); tutte le pagine, API, azioni, esportazioni, foto certificati, identificativi diretti (IDOR), Scout e Live Score, notifiche (nessuna reale nei test), filtri categoria, squadra errata, sessioni vecchie. Criteri: pagina negata → mai contenuto; API anonima 401, senza permesso 403; azione rifiutata → zero scritture; export rifiutato → nessun file; nessuna informazione riservata nei log; tutto in locale con dati demo, mai sul database reale.

## Piano
A (grafica): A0 componenti, A1 sito pubblico, A2 area riservata base, A3 secondaria, A4 strumenti di gara (solo aspetto), A5 sistema e Gestione accessi, A6 pagine speciali e PDF, A7 prove su dispositivi reali e chiusura. B (permessi): B0–B8 come nel file 2. C (riordino): partita come centro operativo, scheda atleta unica, Federazione dentro Partite, esportazioni contestuali, Guida unificata, senza duplicare logiche.

## Dove vorremmo il tuo parere
1. Il modello (persona × funzione × azione × ambito, 63 coppie, categoria solo dove verificabile, niente gruppi) è proporzionato per 10 amministratori?
2. La procedura di rollback (proiezione prudente, verifica, rapporto, conferma) ha lacune? Cosa manca?
3. Le decisioni aperte A1–A5, N-3…N-6: quale scelta consigli e perché (rischi, compatibilità, semplicità)? In particolare accesso negato (A3) e scrittura di `allowed_pages` (N-6).
4. Come provare l'SQL su un Postgres reale senza toccare dati veri (ramo o progetto di prova)?
5. Ci sono rischi di privacy o sicurezza non visti, soprattutto su esportazioni, API e notifiche?
