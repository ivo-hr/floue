-- Petalli push notifications (Web Push)
-- Run once in Supabase → SQL Editor, after 0001_init.sql.
--
-- Privacy design (see docs/SECURITY.md):
--   * The device encrypts every reminder for its own push subscription
--     (RFC 8291) before upload. The server stores opaque bytes + a send time.
--   * Devices are identified by a random id + secret, not by the Google
--     account, so reminders are not linked to an identity or to cloud sync.
--   * Send times can hint at cycle dates; that is the accepted trade-off for
--     reminders that arrive while the app is closed.
--   * Tables are closed to everyone; the only way in is through the functions
--     below.

create table if not exists public.push_devices (
  device_id   uuid        primary key,
  secret_hash text        not null,
  endpoint    text        not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.push_queue (
  id        bigint generated always as identity primary key,
  device_id uuid        not null references public.push_devices (device_id) on delete cascade,
  send_at   timestamptz not null,
  body      text        not null check (char_length(body) <= 6000) -- base64url, encrypted
);

create index if not exists push_queue_send_at_idx on public.push_queue (send_at);

alter table public.push_devices enable row level security;
alter table public.push_queue   enable row level security;
revoke all on public.push_devices, public.push_queue from anon, authenticated;

-- Only real browser push services, so the sender can't be used to call
-- arbitrary URLs (Google/Chrome/Edge/Opera, Mozilla, Apple, Microsoft).
create or replace function public.push_endpoint_ok(p_endpoint text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select char_length(p_endpoint) <= 1024
     and p_endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)/';
$$;

create or replace function public.push_secret_hash(p_secret text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(extensions.digest(convert_to(p_secret, 'UTF8'), 'sha256'), 'hex');
$$;

-- Register (or update) this device's push endpoint.
create or replace function public.push_register(p_device uuid, p_secret text, p_endpoint text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if char_length(coalesce(p_secret, '')) < 32 then raise exception 'invalid secret'; end if;
  if not public.push_endpoint_ok(p_endpoint) then raise exception 'unsupported push service'; end if;
  insert into public.push_devices (device_id, secret_hash, endpoint)
  values (p_device, public.push_secret_hash(p_secret), p_endpoint)
  on conflict (device_id) do update
    set endpoint = excluded.endpoint, updated_at = now()
    where public.push_devices.secret_hash = public.push_secret_hash(p_secret);
  if not found then raise exception 'forbidden'; end if;
end;
$$;

-- Replace this device's pending reminders (max 30, within the next 120 days).
create or replace function public.push_set_schedule(p_device uuid, p_secret text, p_items jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if not exists (
    select 1 from public.push_devices
    where device_id = p_device and secret_hash = public.push_secret_hash(p_secret)
  ) then
    raise exception 'forbidden';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 30 then
    raise exception 'invalid schedule';
  end if;
  delete from public.push_queue where device_id = p_device;
  insert into public.push_queue (device_id, send_at, body)
  select p_device, (x ->> 'send_at')::timestamptz, x ->> 'body'
  from jsonb_array_elements(p_items) as x
  where (x ->> 'send_at')::timestamptz between now() and now() + interval '120 days';
  get diagnostics n = row_count;
  update public.push_devices set updated_at = now() where device_id = p_device;
  return n;
end;
$$;

-- Forget this device and all its reminders.
create or replace function public.push_unregister(p_device uuid, p_secret text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_devices
  where device_id = p_device and secret_hash = public.push_secret_hash(p_secret);
$$;

-- For the sender function only: take (and remove) due reminders.
create or replace function public.push_take_due(p_limit integer default 200)
returns table (endpoint text, body text)
language sql
security definer
set search_path = ''
as $$
  with due as (
    select q.id
    from public.push_queue q
    where q.send_at <= now()
    order by q.send_at
    limit least(greatest(p_limit, 1), 500)
    for update skip locked
  )
  delete from public.push_queue q
  using due, public.push_devices d
  where q.id = due.id and d.device_id = q.device_id
  returning d.endpoint, q.body;
$$;

-- For the sender function only: drop a subscription the push service says is gone.
create or replace function public.push_forget(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_devices where endpoint = p_endpoint;
$$;

-- Housekeeping: devices silent for 180 days are removed (with their queue).
create or replace function public.push_cleanup()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_devices where updated_at < now() - interval '180 days';
$$;

revoke all on function public.push_register(uuid, text, text) from public;
revoke all on function public.push_set_schedule(uuid, text, jsonb) from public;
revoke all on function public.push_unregister(uuid, text) from public;
revoke all on function public.push_take_due(integer) from public, anon, authenticated;
revoke all on function public.push_forget(text) from public, anon, authenticated;
revoke all on function public.push_cleanup() from public, anon, authenticated;

grant execute on function public.push_register(uuid, text, text) to anon, authenticated;
grant execute on function public.push_set_schedule(uuid, text, jsonb) to anon, authenticated;
grant execute on function public.push_unregister(uuid, text) to anon, authenticated;
grant execute on function public.push_take_due(integer) to service_role;
grant execute on function public.push_forget(text) to service_role;
grant execute on function public.push_cleanup() to service_role;
