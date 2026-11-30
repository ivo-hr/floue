-- Petalli cloud schema v1
-- Run once in Supabase → SQL Editor (or `supabase db push`).
--
-- Design (see docs/SECURITY.md):
--   * The device remains the source of truth. The cloud only holds
--     client-side-encrypted records for backup and multi-device sync.
--   * Every row is scoped to auth.uid() by Row Level Security.
--   * Health data is AES-GCM encrypted in the browser before upload.
--     Per the product decision "Google login only", the per-user data key is
--     stored server-side in `user_keys`, protected by RLS but readable by the
--     project operator. This is NOT end-to-end encryption.

-- ─── Records ────────────────────────────────────────────────────────────────

create sequence if not exists public.sync_rev_seq;

create table if not exists public.encrypted_records (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  -- Opaque id (HMAC of kind + local key), so dates are not visible in clear text.
  record_id   text        not null check (char_length(record_id) between 8 and 128),
  kind        text        not null check (kind in ('daily_log', 'cycle_event', 'custom_symptom', 'prefs')),
  ciphertext  text        not null check (char_length(ciphertext) <= 200000), -- base64 AES-GCM
  iv          text        not null check (char_length(iv) between 12 and 32),  -- base64 96-bit IV
  key_version int         not null default 1,
  deleted     boolean     not null default false,                             -- tombstone
  device_id   text        not null check (char_length(device_id) <= 64),
  server_rev  bigint      not null default nextval('public.sync_rev_seq'),
  updated_at  timestamptz not null default now(),
  primary key (user_id, record_id)
);

create index if not exists encrypted_records_user_rev_idx
  on public.encrypted_records (user_id, server_rev);

-- Every insert/update gets a fresh, monotonically increasing revision, so
-- clients can pull "everything after the last revision I saw".
create or replace function public.bump_sync_rev()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.server_rev := nextval('public.sync_rev_seq');
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists encrypted_records_bump_rev on public.encrypted_records;
create trigger encrypted_records_bump_rev
  before insert or update on public.encrypted_records
  for each row execute function public.bump_sync_rev();

-- ─── Keys ───────────────────────────────────────────────────────────────────

create table if not exists public.user_keys (
  user_id     uuid        primary key references auth.users (id) on delete cascade,
  data_key    text        not null check (char_length(data_key) between 40 and 64), -- base64 AES-256 key
  key_version int         not null default 1,
  created_at  timestamptz not null default now()
);

-- ─── Device sync cursors ────────────────────────────────────────────────────

create table if not exists public.sync_metadata (
  user_id         uuid        not null references auth.users (id) on delete cascade,
  device_id       text        not null check (char_length(device_id) <= 64),
  last_pulled_rev bigint      not null default 0,
  updated_at      timestamptz not null default now(),
  primary key (user_id, device_id)
);

-- ─── Row Level Security ─────────────────────────────────────────────────────

alter table public.encrypted_records enable row level security;
alter table public.user_keys         enable row level security;
alter table public.sync_metadata     enable row level security;

-- Never accessible without a signed-in user.
revoke all on public.encrypted_records, public.user_keys, public.sync_metadata from anon;
grant select, insert, update, delete on public.encrypted_records to authenticated;
grant select, insert on public.user_keys to authenticated;
grant select, insert, update on public.sync_metadata to authenticated;
grant usage on sequence public.sync_rev_seq to authenticated;

drop policy if exists "own records" on public.encrypted_records;
create policy "own records" on public.encrypted_records
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Keys: read and create your own; never update (prevents silent key swaps).
drop policy if exists "read own key" on public.user_keys;
create policy "read own key" on public.user_keys
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "create own key" on public.user_keys;
create policy "create own key" on public.user_keys
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "own sync metadata" on public.sync_metadata;
create policy "own sync metadata" on public.sync_metadata
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ─── Account & data deletion ────────────────────────────────────────────────

-- Deletes all cloud data for the caller, keeping the account.
create or replace function public.delete_my_cloud_data()
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.encrypted_records where user_id = (select auth.uid());
  delete from public.sync_metadata     where user_id = (select auth.uid());
$$;

-- Deletes the caller's auth account; every table cascades from auth.users.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_cloud_data() from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_cloud_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
