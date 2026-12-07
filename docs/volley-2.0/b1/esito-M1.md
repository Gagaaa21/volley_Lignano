# Esito di M1 (applicata il 7 dicembre 2026)
**Che cosa è stato fatto:** migrazione `permessi_individuali_m1_tabelle` sul progetto Supabase reale: create `staff_permissions` e `permission_audit_log` (vuote), la funzione e i due trigger del registro (UPDATE/DELETE e TRUNCATE bloccati), l'indice, RLS attiva senza policy, revoche ad `anon`/`authenticated`. **Non** applicato il trigger su `staff` (M1b): le eliminazioni degli account si comportano come prima.
**Prima di agire:** backup `.vlbackup` fatto dal proprietario (non ho potuto aprirlo: il controllo che si apra resta a carico del proprietario); stato «prima» con `conservazione-dati.sql`.
**Controllo dopo:** stessa prova di conservazione, eseguita subito dopo la migrazione.

| Tabella | Righe prima = dopo | Impronta delle chiavi |
|---|:-:|---|
| app_settings | 30 | invariata |
| athlete_contacts | 0 | invariata |
| athlete_family_links | 21 | invariata |
| athletes | 58 | invariata |
| attendance_sessions | 53 | invariata |
| federation_decisions | 18 | invariata |
| federation_snapshots | 2 | invariata |
| federation_sources | 2 | invariata |
| live_score_state | 0 | invariata |
| match_availability | 27 | invariata |
| match_lineups | 16 | invariata |
| match_predictions | 72 | invariata |
| match_scouts | 16 | invariata |
| match_trips | 3 | invariata |
| matches | 20 | invariata |
| physical_tests | 171 | invariata |
| push_subscriptions | 34 | invariata |
| staff | 11 | invariata |
| test_mode_store | 1 | invariata |
| training_occurrence_plans | 34 | invariata |
| training_plans | 43 | invariata |
| training_sessions | 22 | invariata |

**Risultato: 22 tabelle su 22 con righe e impronte identiche; differenze: solo le 2 tabelle nuove (0 righe).** Le due tabelle hanno RLS attiva e nessun privilegio per `anon`/`authenticated`.
**Nota:** i conteggi si confrontano a pochi secondi di distanza; l'uso normale del sito durante la finestra (es. iscrizioni push) avrebbe potuto cambiarli, e non è successo.
