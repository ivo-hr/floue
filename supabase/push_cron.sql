-- Petalli: run the push sender every 10 minutes.
-- Run in Supabase → SQL Editor AFTER 0002_push.sql, after enabling the pg_cron
-- and pg_net extensions, and after deploying the petalli-push Edge Function.
-- Replace the two placeholders first (see docs/CLOUD_SETUP.md, Part 7).
-- Both values are stored in Supabase Vault, not in the job text.

select vault.create_secret(
  'https://YOUR-PROJECT-REF.supabase.co/functions/v1/petalli-push',
  'petalli_push_url'
);
select vault.create_secret(
  'PASTE-THE-SAME-CRON_SECRET-YOU-SET-ON-THE-FUNCTION',
  'petalli_cron_secret'
);

select cron.schedule(
  'petalli-push',
  '*/10 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'petalli_push_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'petalli_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);

-- Check it's running (after ~10 minutes):
--   select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;
-- Stop it:
--   select cron.unschedule('petalli-push');
