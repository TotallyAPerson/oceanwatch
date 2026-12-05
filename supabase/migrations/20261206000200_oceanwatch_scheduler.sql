-- Background jobs: every 2 minutes pg_cron asks the Edge Function to add simulated social posts,
-- keep the demo window populated, expire alerts and draft new ones from hotspots.
-- The shared secrets are generated inside the database and never leave it except in the
-- X-Tick-Key header that pg_net sends to the function (which reads the same row).
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

insert into public.ow_meta (key, value) values
  ('tick_key',   to_jsonb(encode(extensions.gen_random_bytes(32), 'hex'))),
  ('ingest_key', to_jsonb(encode(extensions.gen_random_bytes(24), 'hex')))
on conflict (key) do nothing;

create or replace function public.ow_call_api(path text)
returns bigint
language sql
security definer
set search_path = ''
as $$
  select net.http_post(
    url     := 'https://deikpgcunefzmrrspwsu.supabase.co/functions/v1/api' || path,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Tick-Key', (select value #>> '{}' from public.ow_meta where key = 'tick_key')),
    body    := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
$$;
revoke all on function public.ow_call_api(text) from public, anon, authenticated;

select cron.schedule('oceanwatch-tick', '*/2 * * * *', $$ select public.ow_call_api('/internal/tick') $$);
