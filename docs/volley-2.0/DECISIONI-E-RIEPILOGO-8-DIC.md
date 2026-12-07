# Volley Lignano 2.0 — Decisioni necessarie e riepilogo delle modifiche documentali (8 dicembre 2026)

Documento per il proprietario. **Fase attuale: solo analisi, progettazione e documentazione.** Non autorizza fasi successive: ogni fase tecnica va presentata e approvata separatamente.

## 1. Decisioni già prese (dalla valutazione del consulente)
Permessi **individuali**, **nessun gruppo** · «Copia permessi» con differenze, senza legame dopo la copia · descrizione libera e facoltativa, senza effetti · Developer sempre completo, non declassabile, almeno uno · Gestione accessi e creazione/eliminazione account **solo Developer** · dato senza categoria **non accessibile** a chi è limitato · U14 e U15 separati **≠** tutta la squadra (ambito di squadra intera esplicito) · limite per categoria **solo** dove il dato la contiene (partite e atlete) · funzioni del Minivolley **invariate** (anche Assenze e Link famiglia) · salvataggio combinato **tutto o niente** · **togliere = non concedere** (niente «nega vince») · rollback che **non amplia** gli accessi · Assenze e Link famiglia indipendenti **solo dopo** la verifica del nuovo sistema.

## 2. Decisioni ancora necessarie al proprietario (con il mio consiglio)
| # | Domanda | Consiglio |
|---|---|---|
| 1 | **`deleteTraining` avvisa sempre le famiglie** (oggi senza interruttore). Con i permessi individuali, chi può eliminare un allenamento ma non notificare: elimina **senza avviso** o non può eliminare? | elimina senza avviso (l'interfaccia lo dice); resta identico per chi ha entrambi i permessi |
| 2 | **Invio manuale di notifiche** (Centro di controllo): solo Developer o permesso delegabile? | solo Developer |
| 3 | **«Notificare»**: azione sulle funzioni (Partite, Convocazioni, Allenamenti) o funzione «Notifiche» a parte? | azione sulle funzioni |
| 4 | **Salvataggio combinato**: confermi il rifiuto dell'intera operazione con messaggio sul permesso mancante, e il rifiuto dell'**avviso** richiesto senza «Notificare»? | sì |
| 5 | **Rientro dopo l'attivazione**: chi perde accesso perché il vecchio sistema non rappresenta i suoi limiti viene **riabilitato a mano** dal Developer dopo aver letto il rapporto? | sì |
| 6 | **Ombra** di una settimana: congelare la vecchia matrice (consiglio) o doppia scrittura (richiede di toccare un'azione del server)? | congelare |
| 7 | **Nomi delle atlete** dentro Test/Presenze/Certificati: visibili a chi ha quella funzione? | sì |
| 8 | **Accesso negato**: rimando alla dashboard con avviso (pagine) e 403 (API), o pagina «Non hai accesso»? | rimando con avviso |
| 9 | **Schede atlete** (hub con statistiche, solo Developer): restano solo Developer o si aprono per sezioni dopo l'attivazione? | restano Developer |
| 10 | **Barra in basso**: «cinque posti, Oggi compresa» come oggi, o «fino a cinque voci oltre a Oggi»? | come oggi (Oggi + 4 voci tutte; oltre: Oggi + 3 + Altro) |
| 11 | **Ordine fisso** delle voci: Partite · Presenze · Allenamenti · Trasferte · Live Score · Schede · Test fisici · Certificati · Pronostici · Scout · Guida · Staff | confermare o riordinare |
| 12 | **Descrizione libera**: colonna facoltativa `staff.description` o nessuna? | colonna facoltativa |
| 13 | **`src/lib/db/demoSeed.ts`** (dati di prova locali, solo con `VL_DEMO_SEED=1`, mai in produzione): spostarlo fuori da `src/lib`? | sì, quando c'è un'ondata di pulizia |

## 3. Riepilogo delle modifiche documentali (documento · che cosa · perché)
| Documento | Modifica | Ragione |
|---|---|---|
| `PERMESSI-V2-PROPOSTA-TECNICA.md` | **§8 rollback riscritto** (proiezione prudente, verifica «mai più ampio», rapporto, conferma, ordine campi→interruttore, canarini solo di prova) | criticità 5.1: l'«off» semplice amplierebbe gli accessi |
| | **§5.2 nuovo:** il trigger su `staff` agisce da M1 (non dipende dall'interruttore) e l'**annullamento ha un ordine** (trigger e funzione prima delle tabelle), provato; nomi delle colonne controllati su `schema.sql` (`full_name`, non `name`); rollback: si scrive **solo `allowed_pages`** | revisione finale: evitare un ampliamento nascosto e un blocco delle eliminazioni |
| | **§5.1 nuovo e SQL corretto**: registro **senza FK** verso `staff`, trigger di istantanea alla cancellazione, blocco `TRUNCATE`; provato su Postgres in memoria | criticità 5.2: l'eliminazione di un account falliva |
| | **§3.2 nuovo**: salvataggio combinato tutto o niente | criticità 5.3 |
| | **§3.1 nuovo**: notifiche in tre operazioni (famiglie, staff, manuale), con il caso `deleteTraining` | criticità 5.4 |
| | **«Nega vince» eliminato** dal modello, dalle tabelle e dalle prove | criticità 5.5 |
| | **§12 riscritto**: verifica definitiva (inventario 52/26/78, 11 account di prova, prova guidata dal manifesto e di completezza, nessuna scrittura reale) | criticità 5.6 |
| | §10 da «decisione aperta» a «decisione presa: nessun gruppo»; §11 complessità (19); §14 decisioni (prese / ancora necessarie); §15 proposta definitiva; §9 conteggi corretti (78 azioni, 4 API con controllo proprio) | direttive 4.1 e 11 |
| `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md` | catalogo (Convocazioni con «notificare», 61 coppie); §3.1 notifiche in tre operazioni; «Perché può?» e «persone senza permessi»; tabella di verifica con rientro, salvataggio combinato, navigazione; domande aggiornate | direttive 4, 5.4, 6 |
| `NAVIGAZIONE-E-DASHBOARD.md` | barra «cinque posti compresi Oggi»; **verifica sulle 7 configurazioni reali** (A–G, due squadre, Developer) al posto degli esempi dimostrativi | direttiva 7 |
| `PIANO-DI-SVILUPPO.md` | B0–B8 precisati (rientro, manifesto, FK); **tabella delle dipendenze**; §10 aggiornamento | direttive 10 e 11 |
| `RESOCONTO-PER-CHATGPT.md` | §00 e §9 riscritti; elenco documenti; conteggi (1012 prove) | resoconto coerente con i documenti |
| `AUDIT-FUNZIONALE-E-RUOLI.md`, `MAPPA-SITO.md`, `AUDIT.md`, `REVISIONE-ANTEPRIMA-E-PROPOSTE.md` | note e righe sui ruoli segnate come superate; niente «nega vince» | eliminare le contraddizioni col vecchio modello |
| **Nuovo** `INVENTARIO-ACCESSI.md` | elenco generato in sola lettura di pagine, API, azioni e guardie; 27 file che leggono `allowedPages` | base della verifica 5.6 |
| **Nuovo** `FLUSSI-OPERATIVI.md` | 8 flussi con partenza, tocchi, schermate, operazioni, riduzione, permessi | direttiva 8 |
| **Nuovo** `DECISIONI-E-RIEPILOGO-8-DIC.md` | questo documento | direttiva 11, punti 7 e 8 |
| Prototipo e prove (fuori dal sito) | `scripts/permissions-v2/model.ts` e `unit/permessi-v2-equivalenza.spec.ts` (22 prove): catalogo contro azioni reali, proiezione di rientro, salvataggio combinato, navigazione, senza «nega vince»; `inventario.py`; `prova-registro-pglite.mjs` | dimostrare, non solo descrivere |

## 4. Che cosa NON è stato fatto
Nessun SQL sul database reale, nessuna tabella creata, nessuna modifica a schema, permessi attuali, `requireStaffPage`, autenticazione, API, azioni del server, motori Scout/Live Score; nessuna scrittura sul database reale; nessuna pubblicazione in produzione; nessuna pagina o funzione eliminata; nessun porting delle pagine reali. L'unica prova «sul database» è stata fatta su un **Postgres in memoria** (PGlite), nella cartella temporanea, **senza collegamento a Supabase**.
**Limiti dichiarati:** i «tocchi» dei flussi sono stime dal codice (da misurare su telefono); la classificazione delle API pubbliche va confermata con prove in B6; l'anteprima grafica dei permessi è ancora a ruoli (superata) e il lavoro grafico richiede ancora prove su dispositivi reali.
