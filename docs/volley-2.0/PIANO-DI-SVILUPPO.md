# Volley Lignano 2.0 — Piano di sviluppo con fasi e criteri di verifica

Documento per il proprietario (punto 6 del «prossimo risultato richiesto»). Tre filoni che procedono **uno alla volta** e **solo con la tua approvazione di ogni passaggio**:

- **A — Aspetto** (design iOS e riorganizzazione delle pagine): solo `src/components`, layout, CSS e JSX delle pagine.
- **B — Permessi V2** (ruoli, azioni, squadre/categorie, pagina «Persone e ruoli»): **fermo alla progettazione** finché non approvi la proposta tecnica.
- **C — Riordino funzionale** (partita come centro, scheda atleta unica, ecc.): ingressi e collegamenti verso funzioni che già esistono.

**Sempre valido:** nessuna scrittura sul database reale durante i test grafici (modalità demo locale) · nessuna pubblicazione in produzione · nessuna modifica a `src/lib/**`, API, azioni, schema, autenticazione, motori Scout/Live score senza approvazione · nessuna funzione o pagina eliminata · vecchi indirizzi compatibili · prove esistenti sempre verdi e mai indebolite.

---

## 0. Dove siamo (7 dicembre 2026)
| Cosa | Stato |
|---|---|
| Audit tecnico, mappa del sito, revisione dell'anteprima, audit funzionale | ✅ consegnati |
| Anteprima corretta (P1–P16): calendario completo, Classifica+Bilancio, Diretta, colori U14/U15, identità Minivolley, tocchi/testi/area sicura/stati, navigazione per permessi, dashboard con soli blocchi esistenti | ✅ nell'anteprima privata, **da approvare** |
| Progettazione Persone e ruoli, matrice, dipendenze, proposta tecnica V2 | ✅ consegnata, **da approvare** |
| Porting delle pagine | ⏸ **non iniziato** (aspetta l'approvazione) |
| Qualsiasi migrazione / schema / permessi in produzione | ⏸ **non autorizzato** |

---

## 1. Filone A — Aspetto (ondate)
Ogni ondata termina con **anteprima privata + immagini a misura di telefono + elenco dei controlli**, e **aspetta il tuo via libera**.

| Ondata | Contenuto | Pagine | Criteri di uscita (tutti da soddisfare) |
|---|---|---|---|
| **A0 — Fondamenta** | componenti condivisi definitivi (barra, tab bar, elenchi, widget, fogli, stati, campi, interruttori), area sicura, chiusura del doppio sistema grafico *non ancora* | — | prove sui componenti; 320/375/390/430 px, tablet, computer; chiaro/scuro; movimento ridotto; nessun tocco < 44 px, nessun testo < 12 px (misurati con il controllo automatico già usato); nessuno sbordo orizzontale |
| **A1 — Sito pubblico** | Oggi, Calendario (mese, agenda, dettaglio), Classifica+Bilancio, Diretta; Minivolley (Oggi, Calendario, Presenze, Notifiche); Notifiche; Login; **pagina della famiglia** `/disponibilita/[codice]` | 11 | tutte le prove e2e pubbliche verdi; PDF e ICS identici; notifiche e PWA verificate; la prova «mai le statistiche di una singola atleta» verde; nessuna richiesta nuova al database; `/diretta/grafica` e tabellone **non toccati** |
| **A2 — Area riservata base** | navigazione adattiva vera, Oggi, Partite (hub), Allenamenti, Presenze | ~20 | e2e di creazione/modifica/cancellazione di allenamenti e partite; registrazione presenze; **permessi invariati** (stesse guardie di oggi); Minivolley; ogni pulsante nascosto ha ancora il controllo lato server |
| **A3 — Area riservata secondaria** | Assenze, Schede (IA), Test fisici, Certificati, Pronostici, Trasferte, Staff, Schede atlete, Guida, Cambio password | ~25 | e2e per sezione; **protezioni sensibili** (certificati, trasferte, contatti) verificate; PDF/CSV invariati nel contenuto |
| **A4 — Strumenti di gara** | Scout (4 pagine), Live score, Pulsantiera: **solo aspetto dei comandi** | 6 | **tutte** le prove Scout/Live score/diretta/tabellone verdi; nessuna differenza nei calcoli (confronto automatico dei risultati su partite di prova); a bordo campo: tocchi grandi, nessuno scorrimento accidentale |
| **A5 — Sistema** | Centro di controllo, Manutenzione, Modalità prova | 3 | backup e ripristino identici; modalità prova identica |
| **A6 — Pagine speciali e PDF** | verifica che `/diretta/grafica`, `/tabellone`, `/tabellone/[chiave]` restino **identici** (sfondo trasparente, schermo intero); PDF invariati nei contenuti | 3 | confronto visivo prima/dopo; prove diretta e tabellone verdi |
| **A7 — Chiusura** | eliminare il vecchio CSS non più usato, pulizia, prove complete, **prova su telefoni veri** (iPhone, Android), preparazione alla pubblicazione | — | **tutte** le prove verdi (unitarie 985+ ed e2e), build riuscita, nessun avviso nuovo, prova su dispositivo; **la pubblicazione richiede la tua approvazione esplicita** |

Regole delle ondate: si riscrive solo la presentazione; si mantengono gli attributi `data-*` delle prove (le prove si aggiornano solo dove cambia un testo, mai si indeboliscono); il porting passa per **modelli di pagina** (Elenco, Dettaglio/Hub, Modulo, Registro rapido, Strumento a schermo pieno, Sistema, Documento) per evitare 63 disegni diversi.

## 2. Filone C — Riordino funzionale (senza cambiare le funzioni)
Procede dentro le ondate A2–A3, perché sono collegamenti:

| Passo | Cosa | Dipende da | Criteri |
|---|---|---|---|
| C1 | **Partita come centro:** schede (Panoramica, Convocate, Formazioni, Assenze, Trasferta, Scout, Live score, Documenti, Pronostico) che aprono gli strumenti esistenti già filtrati sulla partita | A2 | ogni scheda compare solo col permesso attuale; nessun duplicato di logica; vecchi indirizzi funzionanti |
| C2 | **Federazione dentro Partite** (riquadro + riconciliazione in un'unica sezione) | A2 | stesse azioni e stessi dati; fonti nel Centro di controllo invariate |
| C3 | **Scheda atleta unica** (Presenze, Test, Certificato, Link famiglia, Contatti, Convocazioni; Statistiche solo Developer) | A3 | ogni sezione visibile come oggi (stessi permessi); vecchi indirizzi funzionanti; i dati delicati restano protetti |
| C4 | **Esportazioni contestuali** (menu «⋯») | A2–A3 | stessi percorsi PDF/CSV/ICS, un solo pulsante per documento |
| C5 | **Guida unificata** con tour richiamabili | A3 | contenuto invariato, filtrata per permessi |
| C6 | **Assenze e Link famiglia con permessi indipendenti** | **B3 (V2 in ombra)** | solo dopo la V2; fino ad allora seguono «Partite» come oggi |
| C7 | Rubrica genitori **mantenuta** (decisione tua) | — | nessuna modifica |

## 3. Filone B — Permessi V2 (fermo alla progettazione)
| Fase | Cosa | Autorizzazione richiesta | Criteri di uscita |
|---|---|---|---|
| **B0** | Approvazione della proposta tecnica e risposta alle 8 decisioni aperte | **tua** | decisioni scritte nel documento |
| **B1** | SQL definitivo + SQL di annullamento + script di equivalenza (sola lettura) + elenco esatto dei file | **tua** (su ciò che ho preparato) | nessuna esecuzione ancora |
| **B2** | **Migrazione «espandi»**: 5 tabelle nuove (nessun dato esistente toccato); interruttore `off` | **tua, esplicita** | schema aggiornato in `supabase/schema.sql`; sito identico a oggi (prove verdi) |
| **B3** | **Permessi attuali** in ruoli (deterministico) + **prova di equivalenza: 0 differenze**; poi **ombra** (una settimana di uso reale: 0 differenze registrate) | **tua** | rapporto di equivalenza mostrato; registro delle differenze vuoto |
| **B4** | Codice: `can()` / `requirePermission()`; `requireStaffPage` come adattatore; sostituzione sezione per sezione | **tua** (modifica delle cartelle protette) | matrice di test, proprietà, IDOR, azioni e API (§10 della proposta) tutte verdi |
| **B5** | Pagina **Persone e ruoli** (dall'anteprima grafica a pagina vera) | tua | ultimo Developer protetto; registro; «Vedi come» |
| **B6** | **Canarino**: V2 decide solo per un account di prova | **tua** | prove di sicurezza su anteprima e poi in produzione |
| **B7** | **Commutazione** per tutti; campi vecchi congelati | **tua, esplicita** | rollback provato; configurazione V2 esportata nel backup |
| **B8** | (facoltativa) pulizia del vecchio sistema dal codice | **separata, dopo almeno una stagione** | nessuna cancellazione di dati |

## 4. Ordine consigliato
1. **Tu approvi** anteprima e proposte (questo pacchetto).
2. **A0 → A1** (sito pubblico): il più visibile, il meno rischioso (nessun permesso coinvolto).
3. In parallelo, **B0–B1** (decisioni e materiali), senza toccare nulla.
4. **A2 → C1/C2/C4** (area riservata base, con gli stessi permessi di oggi).
5. **B2 → B3** (tabelle e ombra) mentre si fa **A3 → C3/C5**.
6. **B4 → B5 → B6 → B7**, poi **C6**.
7. **A4 → A5 → A6 → A7**, ultima la pubblicazione, con la tua approvazione.
Gli **strumenti di gara (A4)** sono volutamente tra gli ultimi: sono i più delicati e si usano durante le partite.

## 5. Controlli che accompagnano ogni passo
- **Sempre:** controllo dei tipi, analisi del codice, prove unitarie (985+), build, controllo automatico di tocchi ≥ 44 px / testi ≥ 12 px / sbordi, prova «mai le statistiche di una singola atleta».
- **Responsive:** 320, 375, 390, 430, tablet, computer; chiaro e scuro; movimento ridotto; area sicura iPhone.
- **Funzionale:** prove e2e della sezione toccata (creazione, modifica, cancellazione, esportazioni, notifiche, PWA); Scout, Live score, diretta e tabellone sempre verdi.
- **Sicurezza:** accesso diretto agli indirizzi con persone di prova, API senza permesso, IDOR per categoria, nessun dato sensibile in pubblico.
- **Dati:** test grafici **solo** in locale con dati di esempio; l'anteprima usa il database vero → **nessuna scrittura** da lì.
- **Pubblicazione:** ramo dedicato → anteprima privata → tua approvazione → solo allora il passaggio in produzione (e con possibilità di tornare indietro in un clic).

## 6. Rischi principali e come li gestiamo
| Rischio | Gestione |
|---|---|
| Rompere una funzione mentre si cambia l'aspetto | si cambia solo la presentazione; prove e2e per ondata; confronto dei risultati sugli strumenti di gara |
| Perdere un permesso o concederne uno in più | equivalenza a 0 differenze + ombra + canarino + rollback immediato |
| Esporre dati di minorenni | controlli di categoria e prove IDOR; nessun dato nuovo nel pubblico |
| Spazio di pubblicazione gratuito | poche pubblicazioni, a tappe; solo documentazione non compila |
| Ritardi dalle decisioni aperte | le decisioni sono elencate e hanno un mio consiglio predefinito |
| Staff confuso dal cambio | navigazione che mostra solo ciò che si può usare; «Vedi come»; guida unificata |

## 7. Che cosa decidi adesso
1. Approvi le correzioni dell'anteprima (sezione 0)? → parto con **A0 e A1** (sito pubblico).
2. Approvi l'**ordine** della sezione 4?
3. Le **8 decisioni aperte** della proposta tecnica (Permessi V2, §12), anche solo con «va bene i tuoi consigli».
4. Vuoi che prepari il **materiale della fase B1** (SQL definitivo, SQL di annullamento, script di equivalenza)? È solo testo e sola lettura: nulla viene eseguito.

---

## 8. Aggiornamento notturno (8 dicembre 2026)
Fatto in autonomia **solo** dentro l'anteprima privata e la documentazione (nessun porting delle pagine vere, nessuna modifica a permessi, schema, API, azioni, autenticazione, Scout/Live score, nessuna scrittura sul database, nessun push in produzione):
- schermate di anteprima aggiunte: Registra presenze, Atlete e scheda atleta unica, Nuovo allenamento, pagina della famiglia, Login, Presenze del Minivolley, e un rimando chiaro per le schermate non ancora ridisegnate (nessun collegamento morto);
- **prove automatiche** che incorporano i criteri di questo piano: `e2e/anteprima-2-0.spec.ts` (16 prove: sbordi, contenuto tagliato, tocchi ≥ 44 px, testi ≥ 12 px a 320/375/390/430 px; area sicura; vetro e alternativa; barra e dashboard per ruolo; accesso diretto negato; calendario; Classifica/Bilancio) e `unit/anteprima-ruoli.spec.ts` (6 prove sulle regole di navigazione e ruoli);
- **prova di equivalenza della migrazione dei permessi** su un prototipo (`scripts/permissions-v2`, non usato dal sito) con `unit/permessi-v2-equivalenza.spec.ts`: tutte le 4096 combinazioni di pagine × squadre × funzioni × azioni → **0 differenze** rispetto a oggi (criterio di B3, già soddisfatto in teoria; resta da ripetere sugli account reali con script di sola lettura);
- risultato: 996 prove unitarie verdi (985 + 11), 16 prove nel browser nuove verdi, build riuscita.
