# Volley Lignano 2.0 — 3/3 Verifiche, scoperte, rischi, domande al consulente

> **Aggiornamento (7 dicembre 2026, sera):** la fase «solo documenti» è superata dal lavoro autorizzato dal proprietario. M1–M3 sono applicate sul database (2 tabelle nuove + righe generate, zero differenze sui dati), il codice dei permessi individuali (B4), la pagina Gestione accessi in sola lettura (B5) e le prove (B6) sono pubblicati sul ramo di anteprima **con la modalità spenta**: il sito si comporta come prima. Stato e limiti: `docs/volley-2.0/STATO-B4-B5-B6.md`. Dove sotto si legge «nessun SQL / nessuna modifica al codice», va letto come stato dell'8 dicembre.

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
