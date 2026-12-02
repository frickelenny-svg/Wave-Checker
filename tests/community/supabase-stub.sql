-- Nachbau der Supabase-Teile, die supabase/schema.sql braucht, für die lokale Test-Datenbank (PGlite), 30.11.2026 (Lenny).
-- Wie bei Supabase: Rollen anon/authenticated, auth.users mit is_anonymous, auth.uid() aus request.jwt.claims, Storage-Tabellen.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls; -- Edge Functions mit Service-Schlüssel
grant usage on schema public to anon, authenticated, service_role;

create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, is_anonymous boolean not null default false);
create function auth.uid() returns uuid language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
$$;
create function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb, '{}'::jsonb)
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.jwt() to anon, authenticated;

create schema storage;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid,
  created_at timestamptz not null default now());
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$
  select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1]
$$;
grant usage on schema storage to anon, authenticated;
grant select, insert, delete on storage.objects to anon, authenticated;
grant execute on function storage.foldername(text) to anon, authenticated;
create publication supabase_realtime;
-- pg_net (02.12.2026, Push-Mitteilungen): Aufrufe der Edge Function werden nur mitgeschrieben (Tabelle net.calls)
create schema net;
create table net.calls (id bigint generated always as identity primary key, url text, body jsonb, headers jsonb, at timestamptz default now());
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000)
returns bigint language sql as $$ insert into net.calls (url, body, headers) values (url, body, headers) returning id $$;
