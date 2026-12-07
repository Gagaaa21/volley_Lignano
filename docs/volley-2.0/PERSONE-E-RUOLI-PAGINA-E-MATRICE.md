# Volley Lignano 2.0 — Pagina «Persone e ruoli» e matrice dei permessi

Documento per il proprietario (punti 3 e 4 del «prossimo risultato richiesto»). Solo progettazione: nulla viene salvato, nessun permesso attuale cambia.
**Disegno dal vivo (anteprima privata, persone di esempio):** `/nuovo/admin/persone?ruolo=developer` — tre viste (Persone · Ruoli · Matrice), scheda persona (`…/persone/p/4`) e editor di un ruolo (`…/persone/ruolo/allenatore`). Se si apre la stessa pagina con un altro ruolo si vede il messaggio «Non hai accesso a questa pagina».

---

## 1. Principi (dalle tue decisioni)
1. **Solo il Developer** gestisce persone e ruoli; il Developer ha **sempre** tutti i privilegi e non si può limitare né togliere.
2. **Ruoli personalizzabili:** si creano, si modificano, si duplicano. I ruoli proposti (Presidente, Dirigente, Allenatore, Viceallenatore, Preparatore atletico, Responsabile Minivolley, Segreteria, Collaboratore) sono **modelli di partenza**: **non vengono mai assegnati da soli**.
3. **Più ruoli per persona** (si sommano) + **eccezioni individuali** (concedi o nega; **«nega» vince sempre**).
4. Permessi **per singola funzione** e **per azione**: vedere · creare · modificare · eliminare · esportare · notificare.
5. Accesso **per squadra** (U14·U15, Minivolley) e **per categoria** (U14, U15).
6. **La migrazione preserva esattamente i permessi attuali** di ogni amministratore (vedi il documento tecnico).
7. Il controllo resta **sempre sul server**; l'interfaccia si adatta (nessuna voce o pulsante inutilizzabile).

## 2. La pagina «Persone e ruoli»

### 2.1 Struttura (telefono per primo)
**Titolo grande «Persone e ruoli»** + selettore a tre vie:

**① Persone** — elenco
- In cima la riga fissa «Developer (tu) — tutti i permessi, sempre — non modificabile».
- Una riga per persona: iniziali, nome, **ruoli** («Allenatore + Preparatore atletico»), **squadre e categorie** («U14·U15 · U15»), badge «N eccezioni» se ce ne sono; tocco → scheda persona.
- «Nuova persona» in fondo (oggi si crea dall'attuale pagina Staff: stessa operazione, stessa password temporanea).

**② Ruoli** — elenco dei ruoli
- Per ogni ruolo: nome, descrizione di una riga, **quante persone lo hanno**; tocco → editor del ruolo.
- «Nuovo ruolo (da un modello)» e, dentro l'editor, «Duplica come nuovo ruolo».

**③ Matrice** — vista d'insieme (sola lettura) di **ruolo × funzione × azione** (tabella orizzontale con la prima colonna fissa; sul telefono si scorre di lato). Serve a controllare in un colpo d'occhio chi può fare cosa.

### 2.2 Scheda persona
| Sezione | Contenuto |
|---|---|
| **Ruoli (si sommano)** | chip attivabili: ogni ruolo spuntato aggiunge i suoi permessi |
| **Squadre e categorie** | chip: U14·U15, Minivolley, Categoria U14, Categoria U15 (senza scelta = nessun limite di categoria dentro le squadre consentite) |
| **Eccezioni individuali** | elenco (funzione · azione · «concede»/«nega» · nota obbligatoria) + «Aggiungi un'eccezione». Avviso fisso: «se un ruolo concede e un'eccezione nega, vince “nega”» |
| **Che cosa vedrà nell'app** | riepilogo (Visibile/Nascosto per le funzioni principali) + **«Vedi l'area come …»** (apre l'anteprima con i suoi permessi) |
| **Salvataggio** | ogni modifica è registrata (chi, quando, cosa, prima/dopo) e vale **subito**, senza che la persona debba riaccedere |

Sicurezze della pagina: non si può rimuovere l'ultimo Developer; il Developer non si può declassare da questa pagina; conferma esplicita prima di togliere permessi a una persona collegata; segnalazione se una persona resta senza alcun permesso o senza ruoli.

### 2.3 Editor di un ruolo
- Campi: **nome**, **descrizione**, **dove vale** (squadre/categorie predefinite del modello, modificabili per persona).
- **Permessi a gruppi** (Gare · Allenamenti e squadra · Famiglie): per ogni funzione una riga con **sei pulsanti** (V C M E X N) da almeno 44 px; i pulsanti per funzioni che non esistono per il Minivolley sono barrati.
- «Persone e ruoli» e «Sistema» **non sono assegnabili**: restano sempre e solo del Developer.
- Tutte le azioni: «Duplica», «Salva». Cancellare un ruolo in uso è bloccato finché ha persone (si spostano prima).

### 2.4 Stati dell'interfaccia
Caricamento (scheletri), vuoto («Nessuna eccezione»), errore di salvataggio (avviso + «Riprova»), conferma, pulsante «in corso», campo con errore: tutti già in libreria (`/nuovo/stati`).

### 2.5 Registro delle modifiche
Elenco leggibile («chi ha cambiato cosa a chi, quando, valore prima/dopo»). Non modificabile da nessuno; visibile solo al Developer.

---

## 3. Come si leggono i permessi
- **Funzione** = una voce della tabella (es. «Convocazioni»).
- **Azione:** **V** vedere · **C** creare · **M** modificare · **E** eliminare · **X** esportare (PDF/CSV/calendario) · **N** notificare (inviare notifiche push agli iscritti).
- **Ambito:** squadra e categoria.
- **Calcolo finale** per una persona: unione dei permessi dei suoi ruoli → applico le eccezioni «concedi» → applico le eccezioni «nega» (vince) → limito a squadre/categorie consentite → tolgo ciò che per quella squadra non esiste (regole del Minivolley) → Developer: sempre tutto.

## 4. Matrice dei permessi — modelli iniziali
*(sono i modelli mostrati nell'anteprima; **non assegnati da soli**, modificabili; «—» = nessun permesso)*

| Funzione | Developer | Presidente | Dirigente | Allenatore | Viceallenatore | Preparatore atletico | Responsabile Minivolley | Segreteria | Collaboratore |
|---|---|---|---|---|---|---|---|---|---|
| Partite | VCMEXN | VX | VCMXN | VM | V | — | — | VX | V |
| Convocazioni | VCMEXN | VX | V | VMX | VM | — | — | VX | V |
| Formazioni | VCMEXN | V | V | VCMX | VM | — | — | — | — |
| Scout | VCMEXN | V | — | VCMX | VCM | — | — | — | — |
| Live score | VCMEXN | V | — | VCM | VCM | — | — | — | — |
| Pronostici | VCMEXN | VC | VC | VC | VC | VC | — | — | VC |
| Trasferte | VCMEXN | VX | VCMX | V | — | — | — | VCMX | — |
| Allenamenti | VCMEXN | VX | VCMXN | VCMN | VCM | V | VCMEXN | V | V |
| Presenze | VCMEXN | VX | VX | VCMX | VCM | V | VCMX | VX | VCM |
| Schede allenamento | VCMEXN | V | V | VCM | VC | VCM | VCM | — | V |
| Test fisici | VCMEXN | V | — | V | — | VCMEX | — | — | — |
| Atlete (anagrafica) | VCMEXN | VX | VCM | V | V | V | VCM | VCMX | V |
| Certificati medici | VCMEXN | V | V | — | — | — | — | VCMX | — |
| Assenze | VCMEXN | VX | VM | VM | VM | — | V | VMX | V |
| Link famiglia | VCMEXN | — | VC | V | — | — | VC | VCMX | — |
| Rubrica genitori | VCMEXN | — | V | — | — | — | — | VCM | — |
| Persone e ruoli | VCMEXN | — | — | — | — | — | — | — | — |
| Sistema | VCMEXN | — | — | — | — | — | — | — | — |

**Note sulla matrice**
- **Allenatore / Viceallenatore / Collaboratore** sono pensati per **una squadra e una categoria** (nell'esempio U15): la limitazione sta nell'ambito della persona, non nel ruolo, quindi lo stesso ruolo vale per U14 e U15.
- **Preparatore atletico** vede tutte le atlete U14·U15 per i test; **Responsabile Minivolley** solo il Minivolley (le funzioni che per il Minivolley non esistono sono comunque escluse).
- **Presidente:** vede quasi tutto ed esporta, non modifica il lavoro tecnico; **non** gestisce persone (solo il Developer).
- **Assenze e Link famiglia hanno permessi indipendenti** (come hai chiesto): la Segreteria li ha entrambi, il Dirigente può creare i link ma solo correggere le assenze, l'Allenatore vede i link e gestisce le assenze.
- **Rubrica genitori** (telefoni di minorenni) è una funzione a sé: oggi è legata a «Trasferte».
- Per «Certificati medici»: la **foto** segue il permesso «vedere»; inserire o togliere data e foto richiede «modificare».
- **Notificare** riguarda l'invio di notifiche ai dispositivi: oggi parte da sola alle modifiche di calendario; il permesso N decide chi può modificare **con** avviso (vedi documento tecnico).

## 5. Come si traducono i permessi di oggi (per la migrazione)
Oggi una pagina assegnata = **tutte le azioni** su quella pagina, per le squadre consentite, su tutte le categorie. La migrazione ricrea esattamente questo:

| Pagina di oggi | Funzioni V2 che riceve (tutte le azioni) | Nota |
|---|---|---|
| allenamenti | Allenamenti | — |
| partite | Partite, Convocazioni, Formazioni, **Assenze, Link famiglia** | oggi le pagine Assenze e Link famiglia sono protette da «partite»: si conserva, poi il Developer le separa |
| presenze | Presenze, Atlete (anagrafica) | l'anagrafica è oggi sotto «presenze» |
| schede | Schede allenamento | — |
| testfisici | Test fisici | — |
| livescore | Live score | — |
| scout | Scout | include pulsantiera e diretta |
| pronostici | Pronostici | — |
| trasferte | Trasferte, **Rubrica genitori** | la rubrica e la visibilità dei numeri nelle pagine Certificati/Link seguono «trasferte» |
| certificati | Certificati medici | — |
| staff | Staff (elenco, sola lettura) | creare/togliere account resta del Developer |
| guida | Guida | sempre disponibile |
Squadre: `allowed_teams` → ambito squadra. Categorie: nessun limite (come oggi).

## 6. Domande aperte per te
1. Ti vanno bene i **6 verbi** (V C M E X N)? In particolare «Notificare» come permesso a sé.
2. **Categoria** (U14/U15) come limite **oltre** alla squadra: serve davvero per tutte le funzioni o solo per alcune (Convocazioni, Formazioni, Presenze, Test, Certificati)?
3. Il **registro delle modifiche** ai permessi: ok conservarlo (solo Developer, non modificabile)?
4. **Eccezione con scadenza** (es. «fino a fine mese») utile, o è una complicazione inutile?
5. Quali dei 8 modelli servono davvero alla società adesso? (Gli altri si possono togliere dall'elenco.)
