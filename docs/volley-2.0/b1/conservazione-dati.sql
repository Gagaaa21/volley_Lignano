-- PROVA DI CONSERVAZIONE DEI DATI — SOLA LETTURA (B1: NON ESEGUITA).
-- Da lanciare PRIMA e DOPO ogni fase tecnica, sullo stesso database, e confrontare le due uscite riga per riga.
-- Produce, per ogni tabella: quante righe ci sono e l'impronta (md5) dell'elenco delle chiavi. NESSUN dato personale: solo conteggi e impronte.
-- Un conteggio o un'impronta diversi da quelli attesi bloccano la fase (differenze previste: solo le tabelle nuove).

select 'staff' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.staff
union all
select 'training_sessions' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.training_sessions
union all
select 'matches' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.matches
union all
select 'match_lineups' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((match_id)::text, ',' order by (match_id)::text)), 'vuota') as impronta_chiavi from public.match_lineups
union all
select 'match_scouts' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((match_id)::text, ',' order by (match_id)::text)), 'vuota') as impronta_chiavi from public.match_scouts
union all
select 'match_trips' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((match_id)::text, ',' order by (match_id)::text)), 'vuota') as impronta_chiavi from public.match_trips
union all
select 'athlete_contacts' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((athlete_id)::text, ',' order by (athlete_id)::text)), 'vuota') as impronta_chiavi from public.athlete_contacts
union all
select 'athlete_family_links' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((athlete_id)::text, ',' order by (athlete_id)::text)), 'vuota') as impronta_chiavi from public.athlete_family_links
union all
select 'match_availability' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((match_id::text || ':' || athlete_id::text)::text, ',' order by (match_id::text || ':' || athlete_id::text)::text)), 'vuota') as impronta_chiavi from public.match_availability
union all
select 'match_predictions' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.match_predictions
union all
select 'training_plans' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.training_plans
union all
select 'training_occurrence_plans' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.training_occurrence_plans
union all
select 'athletes' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.athletes
union all
select 'attendance_sessions' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.attendance_sessions
union all
select 'physical_tests' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.physical_tests
union all
select 'push_subscriptions' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.push_subscriptions
union all
select 'test_mode_store' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.test_mode_store
union all
select 'live_score_state' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((id)::text, ',' order by (id)::text)), 'vuota') as impronta_chiavi from public.live_score_state
union all
select 'federation_sources' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((category)::text, ',' order by (category)::text)), 'vuota') as impronta_chiavi from public.federation_sources
union all
select 'federation_snapshots' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((category)::text, ',' order by (category)::text)), 'vuota') as impronta_chiavi from public.federation_snapshots
union all
select 'federation_decisions' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((category::text || ':' || external_id::text)::text, ',' order by (category::text || ':' || external_id::text)::text)), 'vuota') as impronta_chiavi from public.federation_decisions
union all
select 'app_settings' as tabella, count(*)::bigint as righe, coalesce(md5(string_agg((key)::text, ',' order by (key)::text)), 'vuota') as impronta_chiavi from public.app_settings
order by tabella;

-- Facoltative (da adattare allo schema reale in B1): oggetti di storage e verifica dei riferimenti.
-- select bucket_id, count(*) from storage.objects group by bucket_id order by bucket_id;
-- Integrità referenziale: righe «orfane» (devono essere 0). Esempio:
-- select count(*) from public.athlete_family_links l left join public.athletes a on a.id = l.athlete_id where a.id is null;
