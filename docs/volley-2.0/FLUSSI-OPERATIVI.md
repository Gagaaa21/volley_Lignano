# Volley Lignano 2.0 — Flussi operativi da accorciare (analisi, nessuna modifica)

Documento di **sola analisi** (8 dicembre 2026). Obiettivo: **ridurre i passaggi senza cambiare le operazioni** e senza duplicare logiche. Ogni flusso ha: (1) da dove parte l'utente, (2) quanti tocchi, (3) quali schermate attraversa, (4) quali operazioni esegue, (5) come ridurre i passaggi, (6) quali permessi servono.

> **Come sono stati ricavati i «tocchi».** Sono **stime dal codice** (collegamenti e moduli reali delle pagine di oggi), contando i tocchi **fissi** per arrivare e salvare; i tocchi **variabili** (scelta di ogni atleta, ogni set) sono indicati a parte. **Non sono misure su un telefono:** vanno misurate in B6/A2 con persone di prova prima e dopo. Nessuna scorciatoia proposta crea logica nuova: sono **collegamenti** verso funzioni che già esistono.
> **Permessi:** la sigla è «funzione · azione» del catalogo (documento «Gestione accessi», §3). Un collegamento compare **solo** se la persona ha il permesso, e la funzione di destinazione lo ricontrolla comunque sul server.

---

## 1. Registrazione presenze
| | |
|---|---|
| **1. Parte da** | **Oggi** (blocco «Oggi»/«Da registrare», pulsante «Registra») oppure **Presenze** (elenco delle sedute) |
| **2. Tocchi fissi** | da Oggi: **2** (Registra → Salva); da Presenze: **3** (voce Presenze → seduta → Salva); + **un tocco per ogni atleta** da cambiare |
| **3. Schermate** | Oggi → *Registra presenze* (`/admin/presenze/registra/[regola]/[data]`) · oppure Presenze → stessa pagina |
| **4. Operazioni** | scrive il registro della seduta (presente/assente per atleta); nel Minivolley `saveMiniAttendance` |
| **5. Ridurre** | tenere il pulsante «Registra» in **Oggi** come ingresso principale (già c'è); in barra, la voce Presenze apre **direttamente la prima seduta da registrare** quando ce n'è una sola; contatore e «Salva» sempre visibili in basso (solo disposizione). Nessuna preselezione nuova: se la pagina di oggi parte da un valore, resta quello |
| **6. Permessi** | Presenze · vedere + creare/modificare (registrare). I nomi delle atlete nell'elenco restano visibili a chi ha Presenze (decisione n. 7, da confermare): non serve un permesso su «Atlete». Il pulsante in Oggi richiede «creare» su Presenze. Squadra: controllo `requireTeam` come oggi |

## 2. Convocazioni
| | |
|---|---|
| **1. Parte da** | **Oggi** (scorciatoia «Convocazioni» della prossima partita) oppure **Partite → partita** |
| **2. Tocchi fissi** | da Oggi: **3** (Convocazioni → apri la finestra «Convocazioni e formazioni» → Salva); da Partite: **4**; + **un tocco per atleta** |
| **3. Schermate** | Oggi → *Partita* (`/admin/partite/[id]`) → finestra «Convocazioni e formazioni» |
| **4. Operazioni** | aggiorna le atlete convocate della partita (`updateMatch` con le convocate), può inviare l'avviso alle famiglie (interruttore) |
| **5. Ridurre** | il pulsante «Convocazioni» di Oggi apre **già la finestra** (parametro nell'indirizzo, solo navigazione) → da 3 a **2** tocchi fissi; accanto al nome si mostra già l'avviso di assenza (esiste); le atlete che non possono giocare nella categoria restano bloccate come oggi |
| **6. Permessi** | Partite · vedere, Convocazioni · modificare; **notificare** per l'interruttore dell'avviso; vedi §3.2 della proposta tecnica per il salvataggio combinato |

## 3. Formazioni
| | |
|---|---|
| **1. Parte da** | la stessa finestra delle convocazioni (partita) |
| **2. Tocchi fissi** | **3–4** per arrivare + **uno per ogni posizione** per ogni set |
| **3. Schermate** | Partita → finestra «Convocazioni e formazioni» → scheda del set |
| **4. Operazioni** | `saveMatchLineup` (formazione per set) |
| **5. Ridurre** | dalla partita, un pulsante «Formazioni» che apre la finestra **sulla scheda delle formazioni**; l'editor già propone le convocate. **Nessun cambio all'editor** |
| **6. Permessi** | Formazioni · vedere/modificare; l'esportazione PDF richiede Formazioni · esportare |

> **Salvataggio combinato (§3.2 della proposta tecnica):** convocazioni e formazioni oggi si salvano con un'**unica azione**. Con i permessi individuali: si controlla **prima** tutto ciò che è cambiato; se manca un permesso necessario si **rifiuta l'intero salvataggio** dicendo quale; non si scrive nulla a metà.

## 4. Registrazione del risultato
| | |
|---|---|
| **1. Parte da** | **Partita** (a partita giocata compare la scheda «Risultato») |
| **2. Tocchi fissi** | da Partite: **4** (Partite → partita → set → Salva); + **un inserimento per set** |
| **3. Schermate** | Partite → partita → scheda risultato (nei tornei, una per ogni gara) |
| **4. Operazioni** | `saveMatchResult`; può avvisare le famiglie (interruttore) |
| **5. Ridurre** | in **Oggi**, quando la prossima partita è già passata, il pulsante principale diventa «Risultato» (collegamento alla scheda, nessuna logica nuova); scelte rapide per i punteggi dei set (solo presentazione) |
| **6. Permessi** | Partite · vedere/modificare; **notificare** per l'avviso |

## 5. Apertura dello Scout
| | |
|---|---|
| **1. Parte da** | **Oggi** (scorciatoia «Scout», se la partita è scoutabile), **Partita** («Scout della partita»), o la voce **Scout** (elenco con «Apri») |
| **2. Tocchi fissi** | **1–2** (già corto) |
| **3. Schermate** | → `/admin/scout/[partita]` (e `/tabellino` a fine partita) |
| **4. Operazioni** | apre lo strumento (lettura/scrittura del deposito Scout, pulsantiera, PDF) — **motore invariato** |
| **5. Ridurre** | un solo ingresso «Segna la partita» dalla partita, che propone Scout o Live Score secondo il livello scelto (la scelta resta all'utente); a bordo campo tocchi grandi, nessuno scorrimento accidentale (solo aspetto, ondata A4) |
| **6. Permessi** | Scout · vedere (aprire), modificare (segnare), esportare (PDF e manuale). Categoria della partita verificata |

## 6. Apertura del Live Score
| | |
|---|---|
| **1. Parte da** | voce **Live Score** (barra o «Altro») |
| **2. Tocchi fissi** | **1** da barra/«Altro»; da Oggi **2** |
| **3. Schermate** | `/admin/livescore` (strumento a schermo pieno) |
| **4. Operazioni** | lettura e scrittura dello stato del punteggio (API `livescore`) — **motore invariato** |
| **5. Ridurre** | dalla partita, la stessa scheda «Segna la partita» (vedi 5) che apre lo strumento già sulla partita; nessuna duplicazione dei due contatori (restano entrambi) |
| **6. Permessi** | Live Score · vedere/modificare. **Solo squadra intera** (lo stato non ha categoria) |

## 7. Modifica di un allenamento
| | |
|---|---|
| **1. Parte da** | **Allenamenti** (calendario) oppure **Oggi → Prossimi impegni** |
| **2. Tocchi fissi** | **3** (Allenamenti → allenamento → Salva); per **una sola data**: scheda della data → variazione → Salva |
| **3. Schermate** | Allenamenti → *Allenamento* (`/admin/allenamenti/[id]`) · oppure → *Scheda della data* |
| **4. Operazioni** | modifica regola, salta/ripristina una data, cambia orario/luogo per una data, collega una scheda; possono partire avvisi |
| **5. Ridurre** | da **Oggi/Prossimi impegni** un tocco sull'allenamento apre direttamente la sua scheda; «Modifica» e «Solo questa data» come due azioni chiare nella stessa pagina (collegamenti già esistenti) |
| **6. Permessi** | Allenamenti · vedere/modificare; **notificare** per gli avvisi; Schede · vedere per i collegamenti. Squadra controllata |

## 8. Gestione trasferte
| | |
|---|---|
| **1. Parte da** | **Trasferte** (elenco) oppure **Partita** fuori casa («Trasferta») o **Oggi** (scorciatoia, solo fuori casa) |
| **2. Tocchi fissi** | da Oggi: **1–2**; da Trasferte: **2**; + mezzi, posti, note |
| **3. Schermate** | → `/admin/trasferte/[partita]` (mezzi, posti, spostamento atlete, note riservate, PDF) |
| **4. Operazioni** | crea/modifica mezzi e posti, sposta atlete, note, PDF; rubrica genitori a parte |
| **5. Ridurre** | tenere la scorciatoia in Oggi e nella partita (già c'è); l'elenco Trasferte ordina per prossima partita; «Rubrica genitori» sempre a un tocco dalla trasferta |
| **6. Permessi** | Trasferte · vedere/creare/modificare/eliminare; PDF: «esportare» **se il catalogo lo includerà** (oggi Trasferte non ha «esportare»: decisione N-2, `RAPPORTO-CONSOLIDAMENTO-HANDOVER.md` §6); numeri di telefono: **Rubrica genitori · vedere** (oggi seguono «trasferte»). Categoria della partita verificata |

---

## Regola comune
Un collegamento che porta a uno strumento compare solo se la persona ha il permesso **e** lo strumento ricontrolla sul server (nascondere non protegge). Nessuna scorciatoia introduce un'azione nuova: sono ingressi in più verso le funzioni esistenti. La **partita** è il punto da cui partono Convocazioni, Formazioni, Risultato, Assenze, Trasferta, Scout, Live Score, Documenti e Pronostico.
