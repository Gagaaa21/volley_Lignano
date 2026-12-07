# Esito di M2 e M3 (eseguite il 7 dicembre 2026)
**M2 — generazione delle righe di permesso:** `M2-genera-righe.sql` scrive **solo** in `staff_permissions` e `permission_audit_log` (10 righe `migration.generated`, una per Admin, con l'istantanea dei vecchi campi). Non modifica `staff`. Ambito sempre «squadra intera» (`u14u15` e/o `minivolley`), nessun limite di categoria, nessuna riga per funzioni inesistenti nel Minivolley. La tabella di traduzione è generata dal prototipo.
**M3 — prova di equivalenza sul database reale (sola lettura):**
| Controllo | Esito |
|---|---|
| Decisioni pagina × squadra confrontate (10 Admin × 12 pagine × 2 squadre) | 240 |
| **Differenze tra il sistema di oggi (`allowed_pages`/`allowed_teams` + regola Minivolley) e le nuove righe** | **0** |
| Persone con righe / Admin totali | 10 / 10 |
| Righe di permesso create | 479 |
| Righe con ambito diverso da squadra intera | 0 |
| Righe per funzioni inesistenti nel Minivolley | 0 |
| Righe fuori da `allowed_teams` (invariante ambito ⊆ squadre) | 0 |
| Righe attribuite a un Developer | 0 |
| **Impronta di TUTTE le colonne di `staff` prima e dopo** | **identica** (`41289a27f0bea973a725382a9abed6c4`) |
| Distribuzione delle righe per persona (anonima) | 8×1, 13×3, 22×1, 81×4, 86×1 — coerente con le 7 configurazioni reali (G; B+B+D; C; A×3+E; F) |
**Conclusione:** il nuovo modello riproduce esattamente gli accessi di oggi per tutti i 10 Admin. Il sito **non legge ancora** queste tabelle: i permessi che decidono sono ancora quelli di prima (interruttore `permissions_v2_mode` non impostato = «off»). Account, password, `allowed_pages`, `allowed_teams`, `hidden_from_admins`: non toccati.
**Non fatto:** M1b (trigger su `staff`), M4 (ombra), M5, M6, scrittura di `allowed_pages`, correzione del codice dei controlli (B4).
