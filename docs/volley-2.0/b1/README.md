# B1 — Materiali (bozze di testo, NULLA ESEGUITO)
Preparati l'8 dicembre 2026 in attesa dell'approvazione del proprietario. Nessun file qui è stato eseguito, nessuna tabella creata, `supabase/schema.sql` non modificato.

| File | Che cosa è | Quando serve |
|---|---|---|
| `conservazione-dati.sql` | **sola lettura**: conteggio e impronta (md5) delle chiavi di tutte le 22 tabelle, senza dati personali | prima e dopo OGNI fase; le due uscite vanno confrontate |
| `M1-crea-tabelle.sql` | bozza di M1: 2 tabelle, funzioni e trigger (con `search_path` fissato e revoche come `schema.sql`) | solo dopo B2 e backup verificato |
| `M1-annulla.sql` | annullamento di M1, nell'ordine corretto | se M1 va annullato |
| (nel repository) `scripts/permissions-v2/manifest.ts`, `model.ts`, prove in `unit/` | manifesto di 156 superfici, modello, rollback e prove | già pronti |
| `scripts/permissions-v2/prova-registro-pglite.mjs` | prova locale del registro su Postgres in memoria | già eseguita |

## Prima di eseguire QUALSIASI cosa (criteri di blocco)
1. **Backup verificabile:** il file `.vlbackup` dal Centro di controllo (lo scarica solo il Developer), aperto e controllato; procedura di ripristino scritta.
2. **Prova di conservazione** `conservazione-dati.sql` lanciata e salvata (stato «prima»).
3. Decisioni N-3 (trigger da M1), N-6 (scrittura di `allowed_pages`) e N-4 (prova su Postgres reale: ramo/progetto di prova) prese dal proprietario.
4. Dopo ogni fase: stessa prova di conservazione; le uniche differenze ammesse sono le 2 tabelle nuove. Qualunque altra differenza ferma tutto.
