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
