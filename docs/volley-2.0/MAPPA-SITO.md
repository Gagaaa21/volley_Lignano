# Volley Lignano — mappa completa del sito (per il consulente)

> Documento di consegna a un consulente esterno (ChatGPT). Descrive **com'è fatto il sito oggi**, cosa non va toccato e a che punto è il rifacimento «Volley Lignano 2.0».
> Aggiornato al 6 dicembre 2026. **Non contiene segreti, password, chiavi, indirizzi e-mail né dati di atlete**: se ti servono, non chiederli, non servono per consigliare.
> Il proprietario del sito parla **italiano**: rispondi sempre in italiano, in modo semplice e concreto.

---

## 0. Come usare questo documento (istruzioni per il consulente)

**Il tuo ruolo:** consulente di prodotto, grafica e architettura. Non hai accesso al codice né ai dati; ragioni solo su questa mappa. Quando consigli qualcosa:
1. Dì **a quale parte della mappa** si riferisce (usa i numeri di sezione).
2. Dì **cosa si guadagna e cosa si rischia** (soprattutto: funzioni che si perderebbero, dati personali, complessità d'uso).
3. Distingui **consiglio** (opzionale) da **problema** (da risolvere).
4. Ricorda i vincoli: sito usato **soprattutto da telefono**, deve restare **facile e poco complesso**, stile **iOS** gradito, **niente news/foto/galleria**.
5. Non proporre di cancellare dati, cambiare credenziali, cambiare database o rifare funzioni che già vanno senza un motivo forte.
6. Se manca un'informazione, **chiedila al proprietario** invece di inventarla.

**Domande utili che il proprietario potrebbe farti:** semplificare un flusso, migliorare la grafica di una schermata, ordinare il menu, ridurre i passaggi per registrare presenze/risultati, controllare accessibilità e privacy, pianificare l'ordine di lavoro del 2.0.

---

## 1. Cos'è il sito e chi lo usa

Sito e area riservata di una **società di pallavolo giovanile femminile** di Lignano Sabbiadoro (squadre **Under 14** e **Under 15**, più il **Minivolley**, il settore dei più piccoli).

| Chi | Cosa fa | Da dove |
|---|---|---|
| **Famiglie e atlete** (nessun account) | Vedono calendario, convocazioni (solo nomi), risultati, classifica, diretta; segnalano assenze e caricano il certificato medico dal **link personale** | Quasi sempre **telefono** |
| **Staff / allenatori** (account «Admin») | Gestiscono allenamenti, partite, presenze, schede, scout, ecc. secondo i **permessi** ricevuti | **Telefono** a bordo campo, a volte computer |
| **Developer** (1 account) | Tutto, più Centro di controllo, backup, modalità prova, statistiche per atleta | Telefono e computer |
| **Pubblico dei social / diretta** | Guarda la partita con punteggio in sovraimpressione | YouTube + grafica OBS/Streamlabs |
| **Tabellone in palestra** | Pagina a schermo intero collegata a un monitor/TV | Computer o tablet in palestra |

Il sito è un'**app web installabile (PWA)** con notifiche push. Lingua: italiano. Fuso orario: Europe/Rome.

---

## 2. Tecnologia e infrastruttura (senza segreti)

| Parte | Stato |
|---|---|
| Framework | **Next.js 16** (App Router, Turbopack, file `proxy.ts` al posto del vecchio middleware), **React 19**, **TypeScript 5**. Attenzione: è una versione con differenze rispetto a quelle comuni; il repository chiede di leggere la guida inclusa prima di scrivere codice |
| Stile attuale | **Tailwind 4**, un unico `globals.css` (~1.900 righe) con token (colori «sea» azzurri, «sand» oro), utilità «glass» (vetro iOS), modalità chiaro/scuro/automatico, icone `lucide-react`. Caratteri: Inter (testo), Archivo (titoli), Baloo 2 (solo Minivolley) |
| Dati | **Supabase** (Postgres 17 + Storage + Realtime). Il browser **non** parla mai col database: tutto passa dal server con la chiave di servizio (RLS attiva su tutte le tabelle, nessuna policy: accesso solo da server) |
| Accesso | Sistema proprio (non Supabase Auth): `bcryptjs` + cookie JWT (`jose`) di 14 giorni, blocco dei tentativi di login |
| Notifiche | `web-push` (Web Push standard, chiavi VAPID) |
| PDF | `pdf-lib` generato lato server |
| IA | `@google/genai` (Gemini): solo per dividere in blocchi i testi degli allenamenti incollati |
| Validazione | `zod` 4 |
| Hosting | **Vercel** piano gratuito (Hobby), funzioni in `fra1`, 1 cron al giorno. Ogni push sul ramo di produzione va online; una regola salta le pubblicazioni di sole prove/documenti per risparmiare spazio |
| Dimensione | ~490 file TS/TSX, ~76.000 righe, 380+ commit |
| Prove | Playwright: ~67 file di prove nel browser (e2e) + ~69 file di prove unitarie (985 prove unitarie, tutte verdi) |
| Modalità demo | Senza chiavi Supabase il sito usa un **archivio in memoria**; con `VL_DEMO_SEED=1` in locale si riempie di dati di finta per guardare i disegni |

**Variabili d'ambiente (solo nomi):** sessione, URL e chiave di servizio Supabase, segreto del cron, passphrase dei backup, chiave Gemini, chiavi VAPID (pubblica/privata/oggetto). Tutte lette dal server; l'unica pubblica è la chiave VAPID pubblica.

---

## 3. Pagine pubbliche (senza accesso)

| Indirizzo | A cosa serve | Dati |
|---|---|---|
| `/` | **Home**: schede **Calendario** (con riquadro «Prossimo appuntamento» + ultimi risultati + calendario mensile + agenda), **Classifica** (dal portale federale), **Bilancio** (vinte/perse/set per categoria). Filtro U14/U15, PDF delle partite, «Aggiungi al calendario» (.ics) | Calendario pubblico, risultati, classifica, bilancio |
| `/diretta` | Pagina per i genitori: video YouTube + punteggio live | Stato live pubblico |
| `/diretta/grafica` | **Grafica per OBS/Streamlabs** (sfondo trasparente, dimensioni fisse): punteggio, copertina, formazioni, cambi, scritte, suoni | Snapshot live |
| `/tabellone/[chiave]` (e `/tabellone` per lo staff con permesso Scout, che porta al link) | **Tabellone elettronico** a schermo intero per la palestra (punteggio grande, time-out con conto alla rovescia, lati campo che si invertono ogni set, tasto «Scambia lati») | Snapshot dello Scout |
| `/disponibilita/[codice]` | **Pagina personale del genitore** (link segreto per atleta): «Non ci sarà» alle partite, carica data e foto del certificato medico | Assenze, certificato |
| `/notifiche` | Attivazione/gestione notifiche del dispositivo | Iscrizioni push |
| `/login` | Accesso staff | — |
| `/minivolley`, `/minivolley/presenze`, `/minivolley/notifiche` | **Sito del Minivolley**: calendario di allenamenti e tornei, registro presenze pubblico, notifiche | Solo allenamenti/tornei, niente partite |
| Percorsi di file | `/calendario.ics`, `/minivolley/calendario.ics` (abbonamento calendario), `/calendario-partite.pdf`, `/esci` | — |

**Sito pubblico: cosa si mostra e cosa MAI.** Si mostrano: orari, luoghi, convocate (solo nomi), risultati, classifica, elenco presenze di un allenamento, schede allenamento solo se rese pubbliche. **Mai:** statistiche di una singola atleta, assenze, certificati, trasferte, telefoni, formazioni nascoste, note interne.

---

## 4. Area riservata `/admin` (≈ 50 pagine)

Permessi per pagina (`ADMIN_PAGES`): **allenamenti, partite, schede, presenze, test fisici, live score, scout, pronostici, trasferte, certificati, staff, guida**. Un nuovo Admin parte **senza** test fisici, trasferte e certificati (dati delicati). Ogni account ha anche le **squadre consentite** (U14/U15 e/o Minivolley).

| Area | Indirizzi | Cosa si fa | Permesso |
|---|---|---|---|
| **Dashboard** | `/admin` | Riquadro **«Prossima partita»** (conto alla rovescia, pulsanti Convocazioni / Assenze / Trasferta / Scout), blocco **«Oggi»**, prossimi impegni, numeri | tutti |
| **Allenamenti** | `/admin/allenamenti` (+ `nuovo`, `elenco`, `[id]`, `scheda/[regola]/[data]`) | Regole ricorrenti (giorni, orario, luogo, periodo, colore), singola data diversa («modifica solo questo»), tornei, torneo/Minivolley, notifica push alla modifica. Scelte rapide per orari, durata e giorno | allenamenti |
| **Partite** | `/admin/partite` (+ `nuovo`, `[id]`, `[id]/modifica`, `portale`) | Partita (categoria, avversaria, casa/trasferta, data, luogo, ritrovo), **convocazioni**, **formazioni a 5 set** su campo interattivo, risultato set per set, **PDF convocazioni / formazioni**, esportazione calendario PDF/CSV, **Portale FIPAV** (allineamento con calendario e risultati ufficiali) | partite |
| **Assenze** | `/admin/assenze` (+ `partita/[id]`, `link`, `regole`) | Chi non ci sarà a una partita (segnalato dal genitore o dallo staff), chiusura segnalazioni, link personali, promemoria per il gruppo | partite |
| **Presenze** | `/admin/presenze` (+ `registra/[regola]/[data]`, `storico`, `atlete`, `atleta/[id]`) | Registro presenze per allenamento; anagrafica **atlete** (elenco, nuova, scheda, numero di maglia); storico e % di presenza; PDF/CSV | presenze |
| **Schede** | `/admin/schede` (+ `nuova`, `[id]`) | Piani di allenamento: incolli il testo, l'IA lo divide in blocchi; si collegano a un allenamento (pubblici o privati) | schede |
| **Test fisici** | `/admin/test-fisici` (+ `nuovo`, per atleta, per sessione, `riepilogo`) | Squat Jump, misure corporee, altri test; confronto nel tempo; riepilogo + PDF | test fisici |
| **Certificati medici** | `/admin/certificati` | Per atleta: valido / in scadenza / scaduto / da inserire, foto (visibile solo allo staff), «Avvisa il genitore» su WhatsApp. **Valido 364 giorni** | certificati |
| **Scout** | `/admin/scout` (+ `[partita]`, `[partita]/tabellino`, `pulsantiera`) | Si segna la partita scambio per scambio (livelli Base / Con ricezioni / …), ne esce il **tabellino** e le statistiche di squadra; funziona anche con rete instabile (salva in locale e ritenta); **pulsantiera** per scritte e suoni della grafica | scout |
| **Live score** | `/admin/livescore` | Tabellone punteggio dal vivo per allenamenti e partite (2 contro 2 fino a 6 contro 6), formazioni, libero, diretta sul sito | live score |
| **Pronostici** | `/admin/pronostici` (+ `[partita]`) | Gioco interno dello staff: pronostico dei set, classifica a punti | pronostici |
| **Trasferte** | `/admin/trasferte` (+ `[partita]`, `rubrica`) | Mezzi, posti, chi va con chi (trascinamento), rubrica genitori (telefoni), **PDF riepilogo**. Dati personali di minorenni: mai pubblici | trasferte |
| **Staff** | `/admin/staff` (+ `[id]`) | Account, password temporanee, **matrice permessi**, squadre consentite | staff (Developer per creare/rimuovere) |
| **Schede atlete** *(solo Developer)* | `/admin/atlete` | Per atleta: statistiche Scout + test fisici + presenze + certificato + convocazioni. **Mai esposto al pubblico** | Developer |
| **Centro di controllo** *(Developer)* | `/admin/centro-controllo` | Stato del sistema, sorgenti federazione (indirizzo girone e alias squadra), impostazioni | Developer |
| **Manutenzione** *(Developer)* | `/admin/manutenzione` | **Backup cifrato `.vlbackup`** e ripristino, controlli | Developer |
| **Modalità prova** *(Developer)* | azione in `/admin` | Lavora su una **copia temporanea** dei dati (formazioni, schede, presenze, atlete) senza toccare i veri; sparisce all'uscita | Developer |
| **Guida / Account** | `/admin/guida`, `/admin/cambia-password` | Guida in app (con tour guidati) e cambio password forzato al primo accesso | tutti |

**Navigazione attuale:** intestazione blu + **barra in basso di vetro** adattiva: con fino a 5 voci le mostra tutte (la capsula si stringe), con più voci scorre di lato con «Altro». Interruttore di squadra (U14/U15 ↔ Minivolley). Per il **Minivolley** non esistono (neanche per il Developer): **Partite, Pronostici, Test fisici, Scout, Trasferte, Certificati**; restano Allenamenti (compresi i tornei), Presenze (per gruppo, solo chi c'era), Schede, Live score, Staff, Guida.

---

## 5. API e percorsi server (26 + 4)

| Gruppo | Percorsi | Accesso |
|---|---|---|
| **Pubblici per scelta** (servono a OBS, tabellone, app) | `/api/diretta`, `/api/diretta/scritta`, `/api/diretta/suono/[tipo]`, `/api/livescore/pubblico`, `/api/tabellone/[chiave]`, `/api/federation/logo`, `/api/push/prompt`, `/api/push/status` | senza accesso, nessun dato personale |
| **Scout** | `/api/scout/[partita]` (lettura/scrittura con versione), `/api/scout/[partita]/pdf`, `/api/scout/manuale` | accesso Scout |
| **Live score** | `/api/livescore` (scrittura) | staff |
| **PDF/CSV** | `/api/partite/pdf`, `/api/partite/csv`, `/api/partite/[id]/convocazioni/pdf`, `/api/partite/[id]/formazioni/pdf`, `/api/presenze/*/csv|pdf`, `/api/test-fisici/riepilogo/pdf`, `/api/trasferte/[partita]/pdf` | permesso della pagina corrispondente |
| **Dati sensibili** | `/api/certificati/[atleta]/foto`, `/api/admin/backup` | permesso/Developer |
| **Notifiche** | `/api/push/subscribe` | iscrizione dispositivo |
| **Federazione** | `/api/federation/refresh` | **cron** protetto da segreto (ogni giorno alle 05:00) |

Le scritture dell'area riservata passano da **azioni del server** (un file `actions.ts` per sezione) con controllo dei permessi e validazione.

---

## 6. Flussi principali (come funziona davvero)

1. **Calendario pubblico.** Allenamenti = regole ricorrenti espanse in date; partite = record singoli. La home legge dati in cache (5 minuti, invalidata dalle modifiche); chi ha attivato le notifiche riceve subito un avviso per ogni aggiunta/modifica/rimozione. Un impegno **già finito** non compare più come «prossimo».
2. **Federazione (FIPAV).** Il sito legge il portale del comitato (classifica, calendario e risultati ufficiali del girone) al massimo ogni 2 ore (e col cron giornaliero). Mostra solo le **differenze da confermare** (risultati, partite mancanti, orari cambiati): lo staff conferma o scarta, la decisione si ricorda. La lettura non rompe mai i dati già buoni.
3. **Scout.** Motore a eventi (ogni punto/cambio/time-out è un evento; lo stato si ricalcola). Formazione, rotazioni, libero, set con regola dei 2 punti di scarto. Da qui escono: tabellino PDF, statistiche **di squadra**, punteggio live pubblico, grafica e tabellone. **Nel pubblico mai una singola atleta**: formazioni con numero (e nome solo se lo staff lo accende).
4. **Diretta video.** Telecamera = telefono su cavalletto (VDO.Ninja), eventualmente audio da un secondo telefono; Streamlabs/OBS compone video + `/diretta/grafica`; YouTube trasmette; i genitori guardano da `/diretta` o dal link YouTube. La grafica fa da sola quello che farebbe una regia (copertina prima del via, formazioni, cambi, time-out, «set point»…). L'avversaria compare **solo con i numeri**.
5. **Tabellone palestra.** Collegamento diretto allo Scout: punteggio, set, time-out con conto alla rovescia grande, lati invertiti automaticamente (Lignano parte a destra; si cambia campo **a ogni set**; nel set decisivo si cambia a 8 punti di una squadra), correzione manuale con «Scambia lati».
6. **Assenze e certificato.** Ogni atleta ha un **link segreto** che si manda al genitore: da lì segnala «non ci sarà» (fino a una scadenza) e carica data e foto del certificato; la foto non è più visibile al genitore, solo allo staff autorizzato. Le assenze non compaiono mai sul sito pubblico.
7. **Schede con IA.** Il testo incollato viene diviso in blocchi (titolo + durata) senza modificarne il contenuto; lo staff riordina/rimuove; è privata di default, si rende visibile alle atlete a scelta.
8. **Backup e ripristino.** File cifrato che contiene dati e foto; ripristino con uno script dedicato; documento di consegna `docs/HANDOVER.md` per ricostruire tutto da zero.
9. **Notifiche.** Separate per squadra (U14/U15 e Minivolley sono due «app» diverse sullo stesso sito, con propri manifest e service worker). Su iPhone funzionano solo se il sito è aggiunto alla schermata Home.

---

## 7. Database (22 tabelle) e relazioni

| Tabella | Contenuto (nomi dei campi) |
|---|---|
| `staff` | account: nome utente, nome, ruolo (`dev`/`admin`), obbligo cambio password, guida vista, pagine permesse, squadre permesse, nascosto agli admin *(contiene l'impronta della password: mai esporre)* |
| `athletes` | anagrafica: nome, squadra, categoria, gruppo (Minivolley), numero di maglia, attiva, note |
| `athlete_contacts` | contatti dei genitori (telefoni) per atleta *(riservato al permesso Trasferte)* |
| `athlete_family_links` | link segreto per atleta (token, rotazione) |
| `training_sessions` | **regole di allenamento**: titolo, luogo, ripetizione, giorni, orari, periodo, attiva, squadra, torneo, colore (+ date escluse/modificate) |
| `training_plans`, `training_occurrence_plans` | schede (blocchi) e loro collegamento a una singola data (pubblica sì/no) |
| `attendance_sessions` | registro presenze per allenamento/data (righe per atleta) |
| `matches` | partite: squadra, categoria, avversaria, casa/trasferta, data, luogo, amichevole/torneo, ritrovo, note, **convocate**, set (parziali), set vinti/persi, gare del torneo |
| `match_lineups` | formazioni dei 5 set (riservate) |
| `match_scouts` | **dati dello Scout** (eventi) con versione |
| `match_trips` | trasferte: mezzi, posti, chi va con chi (versione) |
| `match_availability` | assenze per partita/atleta: stato, motivo, nota, chi ha risposto |
| `match_predictions` | pronostici dello staff per partita |
| `physical_tests` | test fisici: atleta, nome test, valore, data |
| `push_subscriptions` | iscrizioni push per dispositivo e squadra |
| `live_score_state` | stato del tabellone Live score (scade dopo 3 ore) |
| `federation_sources`, `federation_snapshots`, `federation_decisions` | dove leggere il girone, ultimo contenuto letto, scelte dello staff |
| `app_settings` | impostazioni a chiave/valore (regole assenze, diretta YouTube, scritte, ecc.) |
| `test_mode_store` | copia temporanea della modalità prova |

**Storage:** bucket **privato** per le foto dei certificati.
**Relazioni chiave:** atleta ↔ presenze/test/contatti/link; partita ↔ formazioni/scout/trasferta/assenze/pronostici/convocate; regola di allenamento ↔ presenze/schede; categoria ↔ federazione.
**Dati reali** (4/12): ~58 atlete, ~20 partite, ~14 scout, ~43 schede, ~171 test fisici, ~34 iscrizioni push.

---

## 8. Accessi, ruoli e permessi

- Tre difese: il filtro in ingresso (`/admin/*` richiede cookie valido; password temporanea → cambio obbligato) → controllo nella pagina → controllo nell'API/azione.
- **Developer**: tutto; **Admin**: solo le pagine e le squadre assegnate; il Developer può nascondere un account agli altri.
- Le pagine e azioni da Developer (Centro di controllo, Manutenzione, Modalità prova, Schede atlete, dettaglio e creazione account Staff) controllano il ruolo **dentro la pagina/azione**, non solo nel menu.
- I link dei genitori sono segreti e ruotabili; le foto dei certificati passano da un percorso protetto.
- Nessun dato personale oltre il necessario: niente date di nascita, indirizzi, documenti.

---

## 9. Servizi esterni

Portale della federazione (lettura risultati/classifiche) · Web Push · Supabase Realtime (pulsantiera → grafica) · YouTube (diretta) · VDO.Ninja (telecamera/audio da telefono) · Streamlabs Desktop/OBS (grafica) · Google Calendar (abbonamento .ics + script) · Gemini (schede) · Vercel (hosting, cron).

---

## 10. Regole del proprietario e di prodotto (non negoziabili)

1. **Mai le statistiche di una singola atleta** nel pubblico, nella diretta, nella grafica, nel punteggio live. Solo statistiche di squadra; delle nostre atlete solo il numero (e il nome se lo staff lo accende) in formazione e cambi. C'è una prova automatica che lo controlla.
2. **Nessun dato personale di minorenni** (telefoni, assenze, certificati, trasferte) fuori dall'area riservata.
3. **Non inventare dati**: niente contenuti finti in produzione.
4. **Non cancellare dati**; ogni modifica allo schema = migrazione controllata e riportata nello schema del repository.
5. **Uso semplice da telefono**: poche cose per schermata, pulsanti grandi, niente complessità inutile.
6. **Cambio campo**: nelle giovanili si cambia **ogni set**; il 5° set si cambia a 8 punti di una squadra (la regola «ogni 2 set» vale solo in Serie A).
7. **Certificato medico valido 364 giorni**; «in scadenza» da un mese prima.
8. Le **partite finite** non compaiono più come «prossimo appuntamento».
9. **Minivolley** ha un sito e notifiche distinti, senza partite di campionato; presenze per gruppo.
10. Diretta/pulsantiera/tabellone hanno sfondi e dimensioni dedicate (trasparente per OBS): non vanno incorniciati dal «guscio» del sito.

---

## 11. Grafica: com'è oggi e dove si va

**Oggi:** intestazione blu, blu «sea» + oro «sand» come accento, verde acqua U14 / viola U15, **stile iOS «vetro liquido»** (pulsanti a capsula di vetro, barre fluttuanti, segmentati, pannelli), chiaro/scuro/automatico, animazioni leggere con rispetto di `prefers-reduced-motion`.

**Volley Lignano 2.0 — decisioni del proprietario (6 dicembre 2026):**
- Rifare il sito **da zero nell'aspetto**, mantenendo tutte le funzioni.
- **Stile iOS** (titoli grandi, elenchi raggruppati con righe ≥ 44 px, barra in basso di vetro, interruttori, widget), **telefono prima di tutto**, **semplice**.
- **Fuori ambito:** news, foto, galleria, gestione immagini. **Minivolley incluso.**
- Prima anteprima «sportiva» (titoli inclinati, accento acido) **scartata**: non convinceva e si allontanava dall'iOS.
- Nessuna pubblicazione in produzione senza approvazione; sviluppo su un **ramo separato** con anteprima **privata** (login Vercel), stesso database.

**Direzione attuale (in anteprima, solo dati di esempio):**
- Sito pubblico in 4 schede: **Oggi · Calendario · Classifica · Diretta** (+ «Area tecnici» come icona in alto).
- «Oggi»: widget blu della prossima partita (conto alla rovescia, Diretta, Aggiungi al calendario), ultimi risultati (Vinta/Persa + punteggio), prossimi impegni, squadre.
- Area riservata: **Oggi** (widget prossima partita, 4 azioni rapide, «Da fare», numeri, presenze per mese), **dettaglio partita** (convocate con interruttore iOS, set per set), **Altro** (elenco tipo Impostazioni di iOS con icone colorate), barra in basso che **segue i permessi** (poche voci → tutte in barra; molte → «Altro»). Su computer: elenco laterale.
- Colori: navy `#0a1f44`, blu `#1f5fd9`, azzurro, grigio iOS `#f2f2f7`, carte bianche; verde/rosso di sistema per vinta/persa **sempre con parola**; scuro con fondo quasi nero bluastro.
- Caratteri: sistema Apple (SF) su iPhone, Inter altrove; numeri in «rounded».
- Verificato a 320/390 px e computer, chiaro e scuro, nessuno sbordo; il vetro si applica anche nel codice di produzione.

**Da decidere/verificare:** cosa del primo disegno non convinceva (colori? carattere? struttura? troppo simile all'attuale?); resa su iPhone vero; ordine di porting delle ~50 pagine dell'area riservata.

---

## 12. Struttura del codice (dove sta cosa)

```
src/
  app/                  pagine e API (App Router)
    page.tsx            home pubblica
    admin/…             area riservata (una cartella per sezione, con actions.ts)
    api/…               percorsi server (26)
    diretta/ tabellone/ disponibilita/ minivolley/ login/ notifiche/
    nuovo/…             ANTEPRIMA del design 2.0 (solo fuori produzione; in produzione → 404)
  components/           interfaccia: admin, availability, calendar, dashboard, diretta, files, forms,
                        layout, matches, medical, presenze, pwa, schede, scout, statistiche, theme, tour, trips, ui
  lib/                  logica di dominio (NON si riscrive nel 2.0)
    auth/ db/ federation/ scout/ diretta/ pdf/ medical/ backup/ trips/ availability/ pwa/
    calendar.ts volleyRules.ts publicCalendarData.ts push.ts ics.ts …
  assets/               stemmi (Under 14/15 e Minivolley), loghi squadre, font per i PDF
supabase/schema.sql     schema completo (fonte di verità per ricostruire il database)
docs/                   HANDOVER.md (ricostruzione da zero) · volley-2.0/AUDIT.md · MAPPA-SITO.md
e2e/ unit/              prove
scripts/                seed, backup/ripristino, regola di pubblicazione
```

Principio del 2.0: si riscrivono **componenti e pagine** (aspetto, navigazione); **non** si toccano `src/lib/**`, API, azioni del server, schema e permessi, salvo migrazioni approvate.

---

## 13. Lavoro e pubblicazione

- Ramo di produzione: ogni push → Vercel → sito vero. Ramo del 2.0: ogni push → **anteprima privata** (richiede il login Vercel del proprietario); la produzione non cambia.
- Prima di pubblicare: controllo dei tipi, analisi del codice, prove unitarie, build; poi le prove nel browser.
- L'anteprima usa **lo stesso database vero**: per questo il design si prova in locale con dati di esempio e sull'anteprima non si inserisce nulla.
- Piano gratuito Vercel: spazio limitato per le pubblicazioni → pochi push, a tappe.

---

## 14. Piano del 2.0 e stato

| Fase | Contenuto | Stato |
|---|---|---|
| 1 | Audit tecnico (`docs/volley-2.0/AUDIT.md`) | ✅ |
| 2 | Design system + schermate chiave (prima in stile sportivo, poi **rifatte in stile iOS**) | ✅ in anteprima, **in attesa del parere del proprietario** |
| 3 | Nuova architettura di componenti e navigazione | da fare |
| 4 | Area pubblica | da fare (schede già impostate) |
| 5 | Area riservata, per blocchi (Oggi → calendario/partite → atlete/staff → scout/diretta → sistema) | da fare |
| 6 | Integrazione dati/ruoli (migrazioni additive solo se approvate; news/foto **escluse**) | da fare |
| 7–9 | Prove (telefono, 320 px, sicurezza), ottimizzazione, preparazione al passaggio in produzione (solo con approvazione esplicita) | da fare |

**Funzioni da non perdere (controllo):** calendario + .ics + notifiche · classifica/bilancio/portale federale · Scout completo + pulsantiera · diretta, grafica, tabellone · presenze/assenze/schede/test/certificati/convocazioni/trasferte/pronostici · staff e permessi · Centro di controllo, backup, modalità prova · regola «mai statistiche di una singola atleta».

---

## 15. Punti su cui un consiglio esterno è più utile

1. **Navigazione dell'area riservata** con ~13 voci e permessi diversi: la barra adattiva + «Altro» è la scelta migliore per un telefono? Quali sono le 4 voci da tenere sempre in barra?
2. **Flussi ripetuti a bordo campo** (registrare presenze, inserire il risultato, convocare): quanti tocchi servono oggi e come ridurli.
3. **Pagina «Oggi» pubblica**: cosa devono vedere per prime famiglie e atlete (prossimo impegno? diretta? ultimo risultato?).
4. **Accessibilità** (contrasto, dimensione del testo, «Vinta/Persa» non solo a colori, tocchi grandi, movimento ridotto) e **prestazioni** su telefoni modesti con rete di palestra.
5. **Privacy dei minorenni** nei nuovi disegni (nomi, numeri, foto: mai foto in questo progetto).
6. **Ordine di migrazione** delle pagine per rischiare il meno possibile.

---

## 16. Aggiornamento del 7 dicembre 2026
Il proprietario ha **approvato la direzione generale** e deciso di procedere per fasi. Decisioni: dashboard amministrativa **solo con blocchi e dati già esistenti**; calendario completo (mese, agenda, PDF, ICS); **Classifica e Bilancio** nella stessa scheda con selettore; pagina Diretta progettata; colori U14 (verde acqua) / U15 (viola) e identità Minivolley (corallo e turchese) ripristinati; navigazione basata sui **permessi effettivi**; partita come centro, **scheda atleta unica**, federazione dentro Partite, guida unificata, esportazioni contestuali; **Rubrica genitori mantenuta**; **Assenze e Link famiglia con permessi indipendenti** (dopo la V2); **ruoli personalizzabili** con permessi per azione, squadra e categoria, gestiti dal Developer in «Persone e ruoli» (solo progettazione: nessuna migrazione/schema/permesso modificato).
Documenti nuovi in `docs/volley-2.0/`: `REVISIONE-ANTEPRIMA-E-PROPOSTE.md`, `AUDIT-FUNZIONALE-E-RUOLI.md`, `NAVIGAZIONE-E-DASHBOARD.md` (ex «…PER-RUOLO»), `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md` (ex «PERSONE-E-RUOLI…»), `PERMESSI-V2-PROPOSTA-TECNICA.md`, `PIANO-DI-SVILUPPO.md`.
Fatti verificati nel codice: i permessi si leggono dal database a ogni richiesta (non dal cookie); 54 file nominano `requireStaffPage` (circa 50 lo usano), soprattutto 11 layout di sezione (Assenze e Certificati sono controllate pagina per pagina; `/tabellone` richiede «Scout»); la categoria U14/U15 oggi non è un permesso; le pagine Assenze e Link famiglia sono protette da «Partite»; la visibilità dei telefoni nelle pagine Certificati e Link segue «Trasferte».

## 17. Aggiornamento dell'8 dicembre 2026 (handover del consulente)
**Nessun ruolo fisso: permessi individuali.** Ogni amministratore ha permessi propri (vedere · creare · modificare · eliminare · esportare · notificare) per **funzione**, per **squadra** (U14, U15, Minivolley) e per **categoria solo dove il dato la contiene** (partite e atlete; per allenamenti, schede, presenze e live score solo la squadra). Qualifiche come Presidente o Segreteria sono al massimo descrizioni libere, senza effetto. Il Developer ha sempre accesso completo, non si declassa dalla normale interfaccia e ne deve esistere almeno uno. La pagina «Persone e ruoli» diventa **«Gestione accessi»** (solo Developer): persone, schede per gruppi di funzioni (Gare · Allenamenti e squadra · Famiglie · Società), «Copia permessi», cronologia con ripristino. Modello: **Persona × Funzione × Azione × Ambito**, Togliere un permesso significa non concederlo (nessun divieto esplicito, nessun gruppo).
Fatti verificati (sola lettura): `matches.category` e `athletes.category` sono facoltative con valori U14/U15; non hanno categoria allenamenti, schede, sedute di presenze e stato del live score; le atlete del Minivolley non hanno categoria (normale); oggi 0 atlete e 0 partite U14·U15 senza categoria. I 10 Admin hanno **7 configurazioni** di permessi diverse. Le pagine Assenze e Link famiglia (protette da «Partite») non esistono per il Minivolley.
Documenti aggiornati: `GESTIONE-ACCESSI-PAGINA-E-MATRICE.md`, `PERMESSI-V2-PROPOSTA-TECNICA.md`, `NAVIGAZIONE-E-DASHBOARD.md`, `PIANO-DI-SVILUPPO.md`, `AUDIT-FUNZIONALE-E-RUOLI.md` (parti sui ruoli superate), `RESOCONTO-PER-CHATGPT.md`. **L'anteprima grafica dei permessi e il selettore «vedi come» per ruolo sono ancora a ruoli e vanno considerati superati.** Nessun SQL eseguito, nessuna modifica a schema, autenticazione, permessi in produzione, API o azioni del server.
