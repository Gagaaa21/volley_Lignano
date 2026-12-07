# Volley Lignano 2.0 — Inventario dei punti di accesso (base della verifica degli accessi)

Documento di **sola analisi**, generato dal codice in sola lettura con `scripts/permissions-v2/inventario.py` (8 dicembre 2026). Nessun file del sito è stato modificato.
**A che cosa serve:** la verifica definitiva dei permessi (proposta tecnica §12) deve coprire **ogni** pagina, API e azione. Questo elenco è il punto di partenza; in B1 diventa un **manifesto** e una prova automatica confronta il manifesto con il codice, così un punto di accesso nuovo non può restare senza prova.
**Limite:** il rilevamento delle guardie è per riconoscimento di testo (nomi delle funzioni di controllo): dove scrive «—» o «da verificare» va letto a mano in B1.

## Manifesto delle capacità reali (progettazione, 8 dicembre)
`scripts/permissions-v2/manifest.ts` trasforma questo inventario in un **manifesto**: per ognuna delle **156 superfici** (52 pagine + 26 API + 78 azioni) registra la **guardia di oggi** (`legacy`) e la **regola nuova** (`rule`: coppie funzione:azione, oppure `developer`, `personal`, `public`, `secret`, `key`, `session`). Una prova automatica (`unit/permessi-v2-equivalenza.spec.ts`) legge `src/app` e **fallisce** se un punto di accesso non è censito o se una regola nomina una coppia fuori dal catalogo; la proprietà «mai più ampio» del rollback si calcola sulle **capacità reali** di ogni pagina vecchia, non solo sul catalogo. **Capacità incluse in modo esplicito:** creazione account (`createStaffAction`, pagina «staff» → `developer`), PDF trasferte (`trasferte:export`), CSV anagrafica atlete (`atlete:export`), PDF convocazioni/formazioni, foto certificati, API Scout e Live Score, azioni solo Developer, personali e pubbliche.
*È un artefatto di progettazione e di prova: non è importato dal sito.*

## Riepilogo dei fatti utili alla migrazione
- **Le guardie non sono solo `requireStaffPage`:** **27 file** leggono `allowedPages` (elenco in fondo). Di questi, **quattro API hanno un controllo proprio** (sessione + `allowedPages`, senza passare da `requireStaffPage`): foto dei certificati, PDF convocazioni, PDF formazioni, stato del Live Score. Più `lib/scout/access.ts`, `lib/trips/access.ts`, `lib/push.ts`, `AdminHeader`, tour e Guida, dashboard, `admin/layout.tsx`. **Sono tutti punti da convertire in B4**, non solo i 54 file che nominano `requireStaffPage`.
- **Le azioni esportate sono 78** (non ~63): **64** dietro una pagina di sezione (comprese le 63 delle sezioni e `createStaffAction`, che richiede solo la pagina «staff»), **8** solo Developer, **2** personali, **4** pubbliche o di accesso.
- **Definizioni dei conteggi (non sommabili, sono superfici diverse):** 52 pagine · 26 API · 78 azioni · **54** file che *nominano* `requireStaffPage` (53 con la forma `requireStaffPage(`, 49 in codice non commentato) · **27** file che *leggono* `allowedPages` (controlli, dati/tipi, gestione dei permessi) · **4** API con controllo proprio · **61** coppie funzione/azione del catalogo (concetto diverso dalle 78 azioni del codice). Verificati il 8 dicembre sul ramo.
- **Nota (C1):** `createStaffAction` non è Developer-only: un Admin con «staff» può creare account.
- Le **API pubbliche per costruzione** (sotto) non hanno guardia di account: devono restare **senza dati riservati** (prova «mai le statistiche di una singola atleta» e prove di privacy).



## Pagine dell'area riservata (52)

| Pagina | Guardia propria | Guardia del layout |
|---|---|---|
| `/admin/allenamenti/[id]` | account staff, controllo squadra | pagina «allenamenti» (admin/allenamenti/layout.tsx) |
| `/admin/allenamenti/elenco` | account staff | pagina «allenamenti» (admin/allenamenti/layout.tsx) |
| `/admin/allenamenti/nuovo` | account staff | pagina «allenamenti» (admin/allenamenti/layout.tsx) |
| `/admin/allenamenti` | account staff | pagina «allenamenti» (admin/allenamenti/layout.tsx) |
| `/admin/allenamenti/scheda/[ruleId]/[date]` | account staff, controllo squadra | pagina «allenamenti» (admin/allenamenti/layout.tsx) |
| `/admin/assenze/link` | controllo proprio con allowedPages, pagina «partite» | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/assenze` | pagina «partite» | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/assenze/partita/[id]` | pagina «partite» | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/assenze/regole` | pagina «partite» | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/atlete` | solo Developer | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/cambia-password` | — | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/centro-controllo` | controllo proprio con allowedPages, solo Developer | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/certificati` | controllo proprio con allowedPages, pagina «certificati» | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/guida` | account staff, controllo proprio con allowedPages | pagina «guida» (admin/guida/layout.tsx) |
| `/admin/livescore` | account staff | pagina «livescore» (admin/livescore/layout.tsx) |
| `/admin/manutenzione` | solo Developer | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin` | account staff, controllo proprio con allowedPages | account staff, controllo proprio con allowedPages (admin/layout.tsx) |
| `/admin/partite/[id]/modifica` | account staff | pagina «partite» (admin/partite/layout.tsx) |
| `/admin/partite/[id]` | account staff, controllo proprio con allowedPages | pagina «partite» (admin/partite/layout.tsx) |
| `/admin/partite/nuovo` | account staff | pagina «partite» (admin/partite/layout.tsx) |
| `/admin/partite` | account staff | pagina «partite» (admin/partite/layout.tsx) |
| `/admin/partite/portale` | account staff | pagina «partite» (admin/partite/layout.tsx) |
| `/admin/presenze/atleta/[id]` | — | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze/atlete/[id]` | account staff | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze/atlete/elenco` | account staff | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze/atlete/nuova` | account staff | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze/atlete` | account staff | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze` | account staff | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze/registra/[ruleId]/[date]` | — | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze/storico/[id]` | — | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/presenze/storico` | account staff | pagina «presenze» (admin/presenze/layout.tsx) |
| `/admin/pronostici/[matchId]` | account staff | pagina «pronostici» (admin/pronostici/layout.tsx) |
| `/admin/pronostici` | account staff | pagina «pronostici» (admin/pronostici/layout.tsx) |
| `/admin/schede/[id]` | — | pagina «schede» (admin/schede/layout.tsx) |
| `/admin/schede/nuova` | — | pagina «schede» (admin/schede/layout.tsx) |
| `/admin/schede` | account staff | pagina «schede» (admin/schede/layout.tsx) |
| `/admin/scout/[matchId]` | — | pagina «scout» (admin/scout/layout.tsx) |
| `/admin/scout/[matchId]/tabellino` | — | pagina «scout» (admin/scout/layout.tsx) |
| `/admin/scout` | pagina «scout» | pagina «scout» (admin/scout/layout.tsx) |
| `/admin/scout/pulsantiera` | pagina «scout» | pagina «scout» (admin/scout/layout.tsx) |
| `/admin/staff/[id]` | solo Developer | pagina «staff» (admin/staff/layout.tsx) |
| `/admin/staff` | account staff, controllo proprio con allowedPages | pagina «staff» (admin/staff/layout.tsx) |
| `/admin/test-fisici/[id]` | account staff | pagina «testfisici» (admin/test-fisici/layout.tsx) |
| `/admin/test-fisici/atleta/[athleteId]` | account staff | pagina «testfisici» (admin/test-fisici/layout.tsx) |
| `/admin/test-fisici/atleta/[athleteId]/sessione/[date]` | account staff | pagina «testfisici» (admin/test-fisici/layout.tsx) |
| `/admin/test-fisici/nuovo/[athleteId]` | account staff | pagina «testfisici» (admin/test-fisici/layout.tsx) |
| `/admin/test-fisici/nuovo` | account staff | pagina «testfisici» (admin/test-fisici/layout.tsx) |
| `/admin/test-fisici` | account staff | pagina «testfisici» (admin/test-fisici/layout.tsx) |
| `/admin/test-fisici/riepilogo` | account staff | pagina «testfisici» (admin/test-fisici/layout.tsx) |
| `/admin/trasferte/[matchId]` | controllo proprio con allowedPages, pagina «trasferte» | pagina «trasferte» (admin/trasferte/layout.tsx) |
| `/admin/trasferte` | pagina «trasferte» | pagina «trasferte» (admin/trasferte/layout.tsx) |
| `/admin/trasferte/rubrica` | pagina «trasferte» | pagina «trasferte» (admin/trasferte/layout.tsx) |

## API (26)

| Route | Guardia |
|---|---|
| `/api/admin/backup` | solo Developer |
| `/api/certificati/[athleteId]/foto` | controllo proprio con allowedPages |
| `/api/diretta` | **nessuna (pubblica o da verificare)** |
| `/api/diretta/scritta` | **nessuna (pubblica o da verificare)** |
| `/api/diretta/suono/[kind]` | **nessuna (pubblica o da verificare)** |
| `/api/federation/logo` | **nessuna (pubblica o da verificare)** |
| `/api/federation/refresh` | segreto del servizio |
| `/api/livescore/pubblico` | **nessuna (pubblica o da verificare)** |
| `/api/livescore` | controllo proprio con allowedPages, pagina «livescore» |
| `/api/partite/[id]/convocazioni/pdf` | controllo proprio con allowedPages |
| `/api/partite/[id]/formazioni/pdf` | controllo proprio con allowedPages |
| `/api/partite/csv` | pagina «partite» |
| `/api/partite/pdf` | pagina «partite» |
| `/api/presenze/atlete/csv` | pagina «presenze» |
| `/api/presenze/riepilogo/csv` | pagina «presenze» |
| `/api/presenze/riepilogo/pdf` | pagina «presenze» |
| `/api/presenze/storico/csv` | pagina «presenze» |
| `/api/push/prompt` | **nessuna (pubblica o da verificare)** |
| `/api/push/status` | **nessuna (pubblica o da verificare)** |
| `/api/push/subscribe` | sessione (da verificare) |
| `/api/scout/[matchId]/pdf` | accesso Scout |
| `/api/scout/[matchId]` | accesso Scout |
| `/api/scout/manuale` | accesso Scout |
| `/api/tabellone/[chiave]` | **nessuna (pubblica o da verificare)** |
| `/api/test-fisici/riepilogo/pdf` | pagina «testfisici» |
| `/api/trasferte/[matchId]/pdf` | accesso Trasferte |

## Azioni del server (file con azioni: 24)

| File | Azioni esportate | Guardie nel file |
|---|:-:|---|
| `admin/actions.ts` | 1 | account staff, solo Developer |
| `admin/allenamenti/actions.ts` | 7 | controllo squadra, pagina «allenamenti» |
| `admin/assenze/availability-actions.ts` | 1 | pagina «partite» |
| `admin/assenze/link/actions.ts` | 3 | pagina «partite» |
| `admin/assenze/reporting-actions.ts` | 2 | pagina «partite» |
| `admin/cambia-password/actions.ts` | 1 | — |
| `admin/centro-controllo/actions.ts` | 4 | controllo proprio con allowedPages, solo Developer |
| `admin/certificati/actions.ts` | 3 | pagina «certificati» |
| `admin/partite/actions.ts` | 4 | pagina «partite» |
| `admin/partite/official-actions.ts` | 9 | pagina «partite» |
| `admin/presenze/actions.ts` | 3 | controllo squadra, pagina «presenze» |
| `admin/presenze/atlete/actions.ts` | 4 | pagina «presenze» |
| `admin/pronostici/actions.ts` | 1 | pagina «pronostici» |
| `admin/schede/actions.ts` | 5 | pagina «schede» |
| `admin/schede/resplit-actions.ts` | 2 | pagina «schede» |
| `admin/scout/diretta-actions.ts` | 1 | pagina «scout» |
| `admin/scout/pulsantiera/actions.ts` | 6 | pagina «scout» |
| `admin/staff/actions.ts` | 3 | controllo proprio con allowedPages, pagina «staff», solo Developer |
| `admin/test-fisici/actions.ts` | 5 | pagina «testfisici» |
| `admin/test-mode/actions.ts` | 2 | solo Developer |
| `admin/trasferte/actions.ts` | 6 | pagina «trasferte» |
| `admin/trasferte/rubrica/actions.ts` | 1 | pagina «trasferte» |
| `disponibilita/[codice]/actions.ts` | 3 | — |
| `login/actions.ts` | 1 | — |

Totale azioni esportate: **78**.

## Classificazione delle API senza guardia di account (da confermare in B6 con prove)
| Route | Natura | Che cosa non deve mai contenere |
|---|---|---|
| `/api/diretta`, `/api/diretta/scritta`, `/api/diretta/suono/[kind]` | pubblica: dati e suoni della diretta | statistiche di singole atlete; nomi se lo staff non li accende |
| `/api/livescore/pubblico` | pubblica: punteggio live | statistiche di singole atlete |
| `/api/tabellone/[chiave]` | protetta da **chiave segreta** (senza account) | la chiave non va mai nei log |
| `/api/federation/logo` | pubblica: stemmi | — |
| `/api/push/prompt`, `/api/push/status` | pubbliche: aiuto per l'iscrizione alle notifiche | dati di altre persone |
| `/api/push/subscribe` | iscrizione pubblica; l'eventuale collegamento a un account staff viene **dal server** (sessione), mai dal client | un `staffId` scelto dal client |

## File che leggono `allowedPages` (da convertire in B4)
- `src/app/admin/assenze/link/page.tsx`
- `src/app/admin/centro-controllo/PermissionsMatrix.tsx`
- `src/app/admin/centro-controllo/actions.ts`
- `src/app/admin/centro-controllo/page.tsx`
- `src/app/admin/certificati/page.tsx`
- `src/app/admin/guida/page.tsx`
- `src/app/admin/layout.tsx`
- `src/app/admin/page.tsx`
- `src/app/admin/partite/[id]/page.tsx`
- `src/app/admin/staff/actions.ts`
- `src/app/admin/staff/page.tsx`
- `src/app/admin/trasferte/[matchId]/page.tsx`
- `src/app/api/certificati/[athleteId]/foto/route.ts`
- `src/app/api/livescore/route.ts`
- `src/app/api/partite/[id]/convocazioni/pdf/route.ts`
- `src/app/api/partite/[id]/formazioni/pdf/route.ts`
- `src/components/layout/AdminHeader.tsx`
- `src/components/tour/Tour.tsx`
- `src/components/tour/steps.ts`
- `src/lib/auth/guard.ts`
- `src/lib/db/memory.ts`
- `src/lib/db/repo.ts`
- `src/lib/db/supabase.ts`
- `src/lib/push.ts`
- `src/lib/scout/access.ts`
- `src/lib/trips/access.ts`
- `src/lib/types.ts`
