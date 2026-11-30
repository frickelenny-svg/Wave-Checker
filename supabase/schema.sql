-- Wave Checker Community – Datenbank für Supabase (30.11.2026, Lenny)
-- Ausführen: Supabase → SQL Editor → New query → ganze Datei einfügen → Run. Mehrfach ausführbar (Änderungen später einfach erneut ausführen).
-- Übersicht und Ablauf: docs/community.md
--
-- Sicherheitsmodell
-- · Row Level Security (RLS) ist auf jeder Tabelle an. Es gibt nur Lese-Regeln (SELECT), keine Schreib-Regeln:
--   Direktes Einfügen, Ändern oder Löschen über die API ist damit für alle verboten.
-- · Geschrieben wird nur über die Funktionen unten (security definer). Jede prüft selbst: angemeldet, nicht gesperrt,
--   Rang, Tageslimits, keine Links bei Gästen, nur eigene Inhalte löschen (außer Admin).
-- · Gäste = anonyme Supabase-Anmeldung (Authentication → „Allow anonymous sign-ins“). Die zufällige ID des Geräts ist die
--   anonyme Nutzer-ID, die der Browser in localStorage hält. Konten = Anmeldung per E-Mail-Link.
-- · Admin: Spalte profiles.is_admin, nur per SQL setzbar (siehe ganz unten).

-- =====================================================================================================================
-- Tabellen
-- =====================================================================================================================
create table if not exists public.channels (
  id        text primary key,
  section   text not null check (section in ('lernen','all','gold')),
  label     text not null,
  min_rank  int  not null default 0 check (min_rank between 0 and 4),  -- 0 = alle (auch Gäste), 3 = Gold
  sort      int  not null default 0
);

insert into public.channels (id, section, label, min_rank, sort) values
  ('lernen-fragen',  'lernen', 'Fragen & Antworten', 0, 1),
  ('all-aktien',     'all',    'Aktien',             0, 2),
  ('all-crypto',     'all',    'Crypto',             0, 3),
  ('all-rohstoffe',  'all',    'Rohstoffe',          0, 4),
  ('gold-aktien',    'gold',   'Aktien',             3, 5),
  ('gold-crypto',    'gold',   'Crypto',             3, 6),
  ('gold-rohstoffe', 'gold',   'Rohstoffe',          3, 7)
on conflict (id) do update set section = excluded.section, label = excluded.label, min_rank = excluded.min_rank, sort = excluded.sort;

-- Ein Profil je Nutzer (Gast oder Konto), angelegt beim ersten Schreiben (_me).
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text check (name is null or char_length(name) between 2 and 24),
  is_anon     boolean not null default true,       -- Gast (anonyme Anmeldung)
  level       int not null default 0 check (level between 0 and 1000),  -- aus der App übernommen (nur steigend)
  boost       int not null default 0 check (boost between 0 and 4),     -- Rang durch Upranken
  rank_cap    int check (rank_cap is null or rank_cap between 0 and 4), -- vom Admin zurückgesetzt: höchstens dieser Rang
  is_admin    boolean not null default false,
  banned      boolean not null default false,
  created_at  timestamptz not null default now()
);
create unique index if not exists profiles_name_uniq on public.profiles (lower(name)) where not is_anon and name is not null;

create table if not exists public.posts (
  id           bigint generated always as identity primary key,
  channel_id   text not null references public.channels(id),
  author_id    uuid not null references public.profiles(id) on delete cascade,
  author_name  text not null check (char_length(author_name) between 2 and 24),
  kind         text not null check (kind in ('text','image','count')),  -- count = geteilte Zählung aus „Eigenen Chart prüfen“
  title        text not null check (char_length(title) between 3 and 120),
  body         text not null default '' check (char_length(body) <= 4000),
  image_path   text check (image_path is null or char_length(image_path) <= 200),
  check_state  text check (check_state is null or check_state in ('ok','warn','bad')),
  check_text   text check (check_text is null or char_length(check_text) <= 600),
  hidden       boolean not null default false,   -- nach 3 Meldungen ausgeblendet, bis der Admin entscheidet
  report_count int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists posts_channel_idx on public.posts (channel_id, created_at desc);

create table if not exists public.comments (
  id           bigint generated always as identity primary key,
  post_id      bigint not null references public.posts(id) on delete cascade,
  author_id    uuid not null references public.profiles(id) on delete cascade,
  author_name  text not null check (char_length(author_name) between 2 and 24),
  body         text not null check (char_length(body) between 1 and 1000),
  hidden       boolean not null default false,
  report_count int not null default 0,
  created_at   timestamptz not null default now()
);
create index if not exists comments_post_idx on public.comments (post_id, created_at);

create table if not exists public.reports (
  id           bigint generated always as identity primary key,
  target_type  text not null check (target_type in ('post','comment')),
  target_id    bigint not null,
  reason       text not null check (reason in ('spam','beleidigend','anlage','sonstiges')),
  note         text check (note is null or char_length(note) <= 300),
  reporter_id  uuid not null references public.profiles(id) on delete cascade,
  resolved     boolean not null default false,
  created_at   timestamptz not null default now(),
  unique (target_type, target_id, reporter_id)
);

-- Zähler je Tag (Löschen setzt das Limit nicht zurück)
create table if not exists public.usage_day (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  day       date not null default current_date,
  posts     int not null default 0,
  comments  int not null default 0,
  primary key (user_id, day)
);

create table if not exists public.uprank_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid not null references public.profiles(id) on delete cascade,
  target_id  uuid not null references public.profiles(id) on delete cascade,
  from_rank  int not null,
  to_rank    int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_log (
  id         bigint generated always as identity primary key,
  admin_id   uuid not null,
  action     text not null,
  target     text not null,
  created_at timestamptz not null default now()
);

-- =====================================================================================================================
-- Row Level Security: überall an, nur Lese-Regeln
-- =====================================================================================================================
alter table public.channels   enable row level security;
alter table public.profiles   enable row level security;
alter table public.posts      enable row level security;
alter table public.comments   enable row level security;
alter table public.reports    enable row level security;
alter table public.usage_day  enable row level security;
alter table public.uprank_log enable row level security;
alter table public.admin_log  enable row level security;

revoke insert, update, delete, truncate on public.channels, public.profiles, public.posts, public.comments, public.reports,
  public.usage_day, public.uprank_log, public.admin_log from anon, authenticated;
grant select on public.channels, public.profiles, public.posts, public.comments, public.reports,
  public.usage_day, public.uprank_log, public.admin_log to anon, authenticated;

-- Admin? (security definer, damit die Regel auf profiles nicht sich selbst abfragt)
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_admin and not p.banned from public.profiles p where p.id = auth.uid()), false)
$$;

drop policy if exists channels_read on public.channels;
create policy channels_read on public.channels for select using (true);

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (id = auth.uid() or public.is_admin());

drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select using (not hidden or author_id = auth.uid() or public.is_admin());

drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select using (not hidden or author_id = auth.uid() or public.is_admin());

drop policy if exists reports_read on public.reports;
create policy reports_read on public.reports for select using (public.is_admin());

drop policy if exists usage_read on public.usage_day;
create policy usage_read on public.usage_day for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists uprank_read on public.uprank_log;
create policy uprank_read on public.uprank_log for select using (actor_id = auth.uid() or target_id = auth.uid() or public.is_admin());

drop policy if exists admin_log_read on public.admin_log;
create policy admin_log_read on public.admin_log for select using (public.is_admin());

-- =====================================================================================================================
-- Hilfsfunktionen
-- =====================================================================================================================
-- Allgemeiner Rang nach Level: 0 ohne, 1 Bronze ab 5, 2 Silber ab 20, 3 Gold ab 35, 4 Platin ab 55
create or replace function public.rank_of_level(l int) returns int
language sql immutable as $$
  select case when l >= 55 then 4 when l >= 35 then 3 when l >= 20 then 2 when l >= 5 then 1 else 0 end
$$;

-- Wirksamer Rang: Gäste 0; sonst der höhere aus Level und Uprank, höchstens rank_cap
create or replace function public.eff_rank(p public.profiles) returns int
language sql stable as $$
  select case when p.is_anon then 0
              else least(coalesce(p.rank_cap, 4), greatest(public.rank_of_level(p.level), p.boost)) end
$$;

-- Links (Gäste dürfen keine posten); dieselbe Regel steht in js/community/daten.js (CM_LINK)
create or replace function public.has_link(t text) returns boolean
language sql immutable as $$
  select coalesce(t, '') ~* '(https?:|www\.|[a-z0-9-]\.(com|de|net|org|io|ly|me|co|info|xyz|app|gg|to|ru|cn|tk|eu|at|ch|uk|us|biz|link|site|online|shop|club|top|live|pro|vip|cc|tv|ai|bit)([^a-z0-9]|$))'
$$;

-- Profil holen (und beim ersten Mal anlegen); Gast/Konto aus auth.users. _me() = eigenes Profil,
-- _profile(u) = Profil eines Gasts für die Edge Function gast-schreiben (nach geprüftem Turnstile-Token, 01.12.2026)
create or replace function public._profile(u uuid) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  a boolean;
  r public.profiles;
begin
  if u is null then raise exception 'not_signed_in'; end if;
  select coalesce(x.is_anonymous, false) into a from auth.users x where x.id = u;
  if not found then raise exception 'not_signed_in'; end if;
  insert into public.profiles (id, is_anon) values (u, a)
    on conflict (id) do update set is_anon = excluded.is_anon where public.profiles.is_anon is distinct from excluded.is_anon;
  select * into r from public.profiles where id = u;
  return r;
end $$;

create or replace function public._me() returns public.profiles
language sql security definer set search_path = public as $$ select public._profile(auth.uid()) $$;

-- Tageslimit zählen (Fehler bricht alles ab, der Zähler steigt dann auch nicht)
create or replace function public._count(u uuid, what text, maxn int) returns void
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.usage_day (user_id, day) values (u, current_date) on conflict do nothing;
  if what = 'post' then
    update public.usage_day set posts = posts + 1 where user_id = u and day = current_date returning posts into n;
  else
    update public.usage_day set comments = comments + 1 where user_id = u and day = current_date returning comments into n;
  end if;
  if n > maxn then raise exception 'limit_%', what; end if;
end $$;

-- Schreib-Prüfung für einen Kanal: Name, Sperre, Rang
create or replace function public._may_write(me public.profiles, ch text) returns void
language plpgsql stable security definer set search_path = public as $$
declare need int;
begin
  if me.banned then raise exception 'banned'; end if;
  select c.min_rank into need from public.channels c where c.id = ch;
  if not found then raise exception 'no_channel'; end if;
  if need > 0 and me.is_anon then raise exception 'need_account'; end if;
  if public.eff_rank(me) < need then raise exception 'need_rank'; end if;
end $$;

-- Anzeigename: Konten immer ihr Profilname, Gäste der eingegebene Spitzname
create or replace function public._name(me public.profiles, p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare n text := btrim(coalesce(p_name, ''));
begin
  if not me.is_anon then
    if me.name is null then raise exception 'need_name'; end if;
    return me.name;
  end if;
  if char_length(n) < 2 or char_length(n) > 24 then raise exception 'bad_name'; end if;
  if public.has_link(n) then raise exception 'no_links'; end if;
  return n;
end $$;

-- Ein Beitrag als JSON (für Listen und Detail)
create or replace function public._post_json(p public.posts, pr public.profiles) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'channel', p.channel_id, 'kind', p.kind, 'title', p.title, 'body', p.body, 'image', p.image_path,
    'check_state', p.check_state, 'check_text', p.check_text, 'hidden', p.hidden, 'created_at', p.created_at,
    'author_id', p.author_id, 'author', case when pr.is_anon then p.author_name else coalesce(pr.name, p.author_name) end,
    'author_anon', pr.is_anon, 'rank', public.eff_rank(pr), 'mine', coalesce(p.author_id = auth.uid(), false),
    'comments', (select count(*) from public.comments c where c.post_id = p.id
                   and (not c.hidden or c.author_id = auth.uid() or public.is_admin())))
$$;

-- =====================================================================================================================
-- Lesen (für alle, auch ohne Anmeldung)
-- =====================================================================================================================
create or replace function public.channel_list() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'section', c.section, 'label', c.label, 'min_rank', c.min_rank,
      'n', (select count(*) from public.posts p where p.channel_id = c.id and not p.hidden),
      'last', (select max(p.created_at) from public.posts p where p.channel_id = c.id and not p.hidden))
    order by c.sort), '[]'::jsonb)
  from public.channels c
$$;

create or replace function public.post_list(p_channel text, p_before bigint default null, p_limit int default 30) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(public._post_json(p, pr) order by p.id desc), '[]'::jsonb)
  from public.posts p join public.profiles pr on pr.id = p.author_id
  where p.id in (select q.id from public.posts q
                  where q.channel_id = p_channel and (p_before is null or q.id < p_before)
                    and (not q.hidden or q.author_id = auth.uid() or public.is_admin())
                  order by q.id desc limit least(greatest(coalesce(p_limit, 30), 1), 50))
$$;

create or replace function public.post_get(p_id bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select public._post_json(p, pr) || jsonb_build_object('list', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', c.id, 'body', c.body, 'hidden', c.hidden, 'created_at', c.created_at, 'author_id', c.author_id,
          'author', case when cp.is_anon then c.author_name else coalesce(cp.name, c.author_name) end,
          'author_anon', cp.is_anon, 'rank', public.eff_rank(cp), 'mine', coalesce(c.author_id = auth.uid(), false))
        order by c.id)
      from public.comments c join public.profiles cp on cp.id = c.author_id
      where c.post_id = p.id and (not c.hidden or c.author_id = auth.uid() or public.is_admin())), '[]'::jsonb))
  from public.posts p join public.profiles pr on pr.id = p.author_id
  where p.id = p_id and (not p.hidden or p.author_id = auth.uid() or public.is_admin())
$$;

-- Eigenes Profil (null ohne Anmeldung)
create or replace function public.community_me() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; d public.usage_day;
begin
  if auth.uid() is null then return null; end if;
  me := public._me();
  select * into d from public.usage_day where user_id = me.id and day = current_date;
  return jsonb_build_object('id', me.id, 'name', me.name, 'anon', me.is_anon, 'level', me.level, 'rank', public.eff_rank(me),
    'capped', me.rank_cap is not null, 'admin', me.is_admin, 'banned', me.banned,
    'posts_today', coalesce(d.posts, 0), 'comments_today', coalesce(d.comments, 0));
end $$;

-- =====================================================================================================================
-- Schreiben
-- Limits je Tag: Gäste 5 Beiträge / 30 Kommentare, Konten 20 / 100 (hier und in js/community/daten.js, CM_LIM)
-- =====================================================================================================================
-- Turnstile (01.12.2026): Gäste schreiben nur über die Edge Function gast-schreiben. Sie prüft das Turnstile-Token mit dem
-- Secret TURNSTILE_SECRET und ruft dann guest_post_create bzw. guest_comment_create (nur für service_role). Direkt über die API
-- (post_create/comment_create) bekommen Gäste den Fehler need_captcha. Konten brauchen kein Token.
create or replace function public._post_create(me public.profiles, p_channel text, p_name text, p_title text, p_body text, p_kind text,
  p_image text, p_check_state text, p_check_text text) returns bigint
language plpgsql security definer set search_path = public as $$
declare n text; nid bigint;
begin
  perform public._may_write(me, p_channel);
  n := public._name(me, p_name);
  if p_kind not in ('text','image','count') then raise exception 'bad_kind'; end if;
  if p_kind in ('image','count') and p_image is null then raise exception 'need_image'; end if;
  if p_image is not null and p_image not like me.id::text || '/%' then raise exception 'bad_image'; end if;
  if p_kind = 'text' and char_length(btrim(coalesce(p_body, ''))) = 0 then raise exception 'need_body'; end if;
  if me.is_anon and (public.has_link(p_title) or public.has_link(p_body)) then raise exception 'no_links'; end if;
  perform public._count(me.id, 'post', case when me.is_anon then 5 else 20 end);
  insert into public.posts (channel_id, author_id, author_name, kind, title, body, image_path, check_state, check_text)
  values (p_channel, me.id, n, p_kind, btrim(p_title), btrim(coalesce(p_body, '')), p_image,
          case when p_kind = 'count' then p_check_state end, case when p_kind = 'count' then left(p_check_text, 600) end)
  returning posts.id into nid;
  return nid;
end $$;

create or replace function public._comment_create(me public.profiles, p_post bigint, p_name text, p_body text) returns bigint
language plpgsql security definer set search_path = public as $$
declare n text; ch text; nid bigint;
begin
  select p.channel_id into ch from public.posts p where p.id = p_post and (not p.hidden or public.is_admin());
  if not found then raise exception 'no_post'; end if;
  perform public._may_write(me, ch);
  n := public._name(me, p_name);
  if char_length(btrim(coalesce(p_body, ''))) = 0 then raise exception 'need_body'; end if;
  if me.is_anon and public.has_link(p_body) then raise exception 'no_links'; end if;
  perform public._count(me.id, 'comment', case when me.is_anon then 30 else 100 end);
  insert into public.comments (post_id, author_id, author_name, body) values (p_post, me.id, n, btrim(p_body))
  returning comments.id into nid;
  return nid;
end $$;

create or replace function public.post_create(p_channel text, p_name text, p_title text, p_body text, p_kind text,
  p_image text default null, p_check_state text default null, p_check_text text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if me.is_anon then raise exception 'need_captcha'; end if;
  return public._post_create(me, p_channel, p_name, p_title, p_body, p_kind, p_image, p_check_state, p_check_text);
end $$;

create or replace function public.comment_create(p_post bigint, p_name text, p_body text) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if me.is_anon then raise exception 'need_captcha'; end if;
  return public._comment_create(me, p_post, p_name, p_body);
end $$;

create or replace function public.guest_post_create(p_uid uuid, p_channel text, p_name text, p_title text, p_body text, p_kind text,
  p_image text default null, p_check_state text default null, p_check_text text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._profile(p_uid);
begin
  if not me.is_anon then raise exception 'not_guest'; end if;
  return public._post_create(me, p_channel, p_name, p_title, p_body, p_kind, p_image, p_check_state, p_check_text);
end $$;

create or replace function public.guest_comment_create(p_uid uuid, p_post bigint, p_name text, p_body text) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._profile(p_uid);
begin
  if not me.is_anon then raise exception 'not_guest'; end if;
  return public._comment_create(me, p_post, p_name, p_body);
end $$;

-- Löschen: eigene Inhalte (Gäste: vom selben Gerät) oder Admin. Gibt den Bildpfad zurück (Datei löscht der Browser).
create or replace function public.post_delete(p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); p public.posts;
begin
  select * into p from public.posts where id = p_id;
  if not found then raise exception 'no_post'; end if;
  if p.author_id <> me.id and not public.is_admin() then raise exception 'not_allowed'; end if;
  delete from public.reports where target_type = 'comment' and target_id in (select c.id from public.comments c where c.post_id = p_id);
  delete from public.reports where target_type = 'post' and target_id = p_id;
  delete from public.posts where id = p_id;
  if p.author_id <> me.id then
    insert into public.admin_log (admin_id, action, target) values (me.id, 'post_delete', p_id::text || ' ' || p.title);
  end if;
  return p.image_path;
end $$;

create or replace function public.comment_delete(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); c public.comments;
begin
  select * into c from public.comments where id = p_id;
  if not found then raise exception 'no_comment'; end if;
  if c.author_id <> me.id and not public.is_admin() then raise exception 'not_allowed'; end if;
  delete from public.reports where target_type = 'comment' and target_id = p_id;
  delete from public.comments where id = p_id;
  if c.author_id <> me.id then
    insert into public.admin_log (admin_id, action, target) values (me.id, 'comment_delete', p_id::text || ' ' || left(c.body, 80));
  end if;
end $$;

-- Melden: je Person und Inhalt einmal; ab 3 offenen Meldungen ausgeblendet
create or replace function public.report_create(p_type text, p_id bigint, p_reason text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); a uuid; n int;
begin
  if me.banned then raise exception 'banned'; end if;
  if p_type = 'post' then select author_id into a from public.posts where id = p_id;
  elsif p_type = 'comment' then select author_id into a from public.comments where id = p_id;
  else raise exception 'bad_type'; end if;
  if a is null then raise exception 'no_target'; end if;
  if a = me.id then raise exception 'own_content'; end if;
  insert into public.reports (target_type, target_id, reason, note, reporter_id)
  values (p_type, p_id, p_reason, nullif(left(btrim(coalesce(p_note, '')), 300), ''), me.id)
  on conflict (target_type, target_id, reporter_id) do nothing;
  select count(*) into n from public.reports where target_type = p_type and target_id = p_id and not resolved;
  if p_type = 'post' then update public.posts set report_count = n, hidden = hidden or n >= 3 where id = p_id;
  else update public.comments set report_count = n, hidden = hidden or n >= 3 where id = p_id; end if;
  return jsonb_build_object('count', n, 'hidden', n >= 3);
end $$;

-- =====================================================================================================================
-- Konten und Ränge
-- =====================================================================================================================
create or replace function public.profile_set_name(p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); n text := btrim(coalesce(p_name, ''));
begin
  if me.is_anon then raise exception 'need_account'; end if;
  if char_length(n) < 2 or char_length(n) > 24 then raise exception 'bad_name'; end if;
  if public.has_link(n) then raise exception 'no_links'; end if;
  if exists (select 1 from public.profiles x where not x.is_anon and lower(x.name) = lower(n) and x.id <> me.id) then
    raise exception 'name_taken';
  end if;
  update public.profiles set name = n where id = me.id;
end $$;

-- Level aus der App übernehmen (steigt nur; das Level stammt aus dem Browser und ist nicht fälschungssicher)
create or replace function public.sync_level(p_level int) returns int
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if me.is_anon then raise exception 'need_account'; end if;
  update public.profiles set level = greatest(level, least(greatest(coalesce(p_level, 0), 0), 1000)) where id = me.id;
  select * into me from public.profiles where id = me.id;
  return public.eff_rank(me);
end $$;

-- Upranken: ein Konto hebt ein anderes um eine Stufe, höchstens bis zum eigenen Rang. Wird protokolliert.
create or replace function public.uprank(p_target uuid) returns int
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); t public.profiles; mr int; tr int; nr int;
begin
  if me.banned then raise exception 'banned'; end if;
  if me.is_anon then raise exception 'need_account'; end if;
  select * into t from public.profiles where id = p_target;
  if not found or t.is_anon then raise exception 'target_not_account'; end if;
  if t.id = me.id then raise exception 'not_self'; end if;
  if t.banned then raise exception 'target_banned'; end if;
  mr := public.eff_rank(me); tr := public.eff_rank(t);
  if tr >= mr then raise exception 'rank_too_low'; end if;
  nr := tr + 1;
  if t.rank_cap is not null and nr > t.rank_cap then raise exception 'target_capped'; end if;
  update public.profiles set boost = greatest(boost, nr) where id = t.id;
  insert into public.uprank_log (actor_id, target_id, from_rank, to_rank) values (me.id, t.id, tr, nr);
  return nr;
end $$;

-- =====================================================================================================================
-- Moderation (nur Admin)
-- =====================================================================================================================
create or replace function public._admin() returns public.profiles
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if not me.is_admin or me.banned then raise exception 'not_admin'; end if;
  return me;
end $$;

create or replace function public._user_json(u uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.id, 'name', p.name, 'anon', p.is_anon, 'level', p.level, 'rank', public.eff_rank(p),
    'boost', p.boost, 'capped', p.rank_cap is not null, 'banned', p.banned)
  from public.profiles p where p.id = u
$$;

-- Gemeldete und ausgeblendete Inhalte, neueste Meldung zuerst
create or replace function public.admin_reports() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public._admin();
  return coalesce((select jsonb_agg(x order by x->>'last' desc) from (
    select jsonb_build_object('type', 'post', 'id', p.id, 'post_id', p.id, 'channel', p.channel_id, 'title', p.title,
        'body', left(p.body, 400), 'image', p.image_path, 'hidden', p.hidden, 'created_at', p.created_at,
        'author', p.author_name, 'user', public._user_json(p.author_id),
        'reasons', (select jsonb_object_agg(r.reason, r.n) from (select reason, count(*) n from public.reports
                     where target_type = 'post' and target_id = p.id and not resolved group by reason) r),
        'notes', (select jsonb_agg(note) from public.reports where target_type = 'post' and target_id = p.id and not resolved and note is not null),
        'last', (select max(created_at) from public.reports where target_type = 'post' and target_id = p.id)) x
    from public.posts p
    where p.hidden or exists (select 1 from public.reports r where r.target_type = 'post' and r.target_id = p.id and not r.resolved)
    union all
    select jsonb_build_object('type', 'comment', 'id', c.id, 'post_id', c.post_id, 'channel', p.channel_id, 'title', p.title,
        'body', c.body, 'image', null, 'hidden', c.hidden, 'created_at', c.created_at,
        'author', c.author_name, 'user', public._user_json(c.author_id),
        'reasons', (select jsonb_object_agg(r.reason, r.n) from (select reason, count(*) n from public.reports
                     where target_type = 'comment' and target_id = c.id and not resolved group by reason) r),
        'notes', (select jsonb_agg(note) from public.reports where target_type = 'comment' and target_id = c.id and not resolved and note is not null),
        'last', (select max(created_at) from public.reports where target_type = 'comment' and target_id = c.id)) x
    from public.comments c join public.posts p on p.id = c.post_id
    where c.hidden or exists (select 1 from public.reports r where r.target_type = 'comment' and r.target_id = c.id and not r.resolved)
  ) q), '[]'::jsonb);
end $$;

-- Freigeben: wieder sichtbar, offene Meldungen erledigt
create or replace function public.admin_release(p_type text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._admin();
begin
  update public.reports set resolved = true where target_type = p_type and target_id = p_id;
  if p_type = 'post' then update public.posts set hidden = false, report_count = 0 where id = p_id;
  else update public.comments set hidden = false, report_count = 0 where id = p_id; end if;
  insert into public.admin_log (admin_id, action, target) values (me.id, 'release', p_type || ' ' || p_id);
end $$;

-- Gerät (Gast) bzw. Konto sperren oder entsperren
create or replace function public.admin_ban(p_user uuid, p_ban boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._admin();
begin
  if p_user = me.id then raise exception 'not_self'; end if;
  insert into public.profiles (id, is_anon, banned) select x.id, coalesce(x.is_anonymous, false), p_ban from auth.users x where x.id = p_user
    on conflict (id) do update set banned = excluded.banned;
  insert into public.admin_log (admin_id, action, target) values (me.id, case when p_ban then 'ban' else 'unban' end, p_user::text);
end $$;

-- Rang zurücksetzen: Upranks weg, Rang auf 0 begrenzt (auch das Level hebt ihn nicht mehr); p_reset = false hebt die Grenze auf
create or replace function public.admin_rank(p_user uuid, p_reset boolean) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._admin();
begin
  if p_reset then update public.profiles set boost = 0, rank_cap = 0 where id = p_user;
  else update public.profiles set rank_cap = null where id = p_user; end if;
  insert into public.admin_log (admin_id, action, target) values (me.id, case when p_reset then 'rank_reset' else 'rank_free' end, p_user::text);
end $$;

-- Für die tägliche Abfrage gegen die Inaktivitäts-Pause (GitHub Action)
create or replace function public.ping() returns int
language sql stable as $$ select count(*)::int from public.channels $$;

-- =====================================================================================================================
-- Rechte auf Funktionen: interne Helfer nur intern, öffentliche für alle
-- =====================================================================================================================
revoke all on function public._me(), public._profile(uuid),
  public._post_create(public.profiles, text, text, text, text, text, text, text, text), public._comment_create(public.profiles, bigint, text, text),
  public.guest_post_create(uuid, text, text, text, text, text, text, text, text), public.guest_comment_create(uuid, bigint, text, text), public._count(uuid, text, int), public._may_write(public.profiles, text),
  public._name(public.profiles, text), public._post_json(public.posts, public.profiles), public._admin(), public._user_json(uuid)
  from public, anon, authenticated;
grant execute on function public.channel_list(), public.post_list(text, bigint, int), public.post_get(bigint), public.community_me(),
  public.post_create(text, text, text, text, text, text, text, text), public.comment_create(bigint, text, text),
  public.post_delete(bigint), public.comment_delete(bigint), public.report_create(text, bigint, text, text),
  public.profile_set_name(text), public.sync_level(int), public.uprank(uuid), public.admin_reports(),
  public.admin_release(text, bigint), public.admin_ban(uuid, boolean), public.admin_rank(uuid, boolean), public.ping(),
  public.is_admin(), public.rank_of_level(int), public.eff_rank(public.profiles), public.has_link(text)
  to anon, authenticated;

-- nur die Edge Function (Service-Rolle) darf für Gäste schreiben
grant execute on function public.guest_post_create(uuid, text, text, text, text, text, text, text, text),
  public.guest_comment_create(uuid, bigint, text, text) to service_role;

-- =====================================================================================================================
-- Bilder: Storage-Bucket „community“ (öffentlich lesbar, höchstens 256 KB, nur JPEG/WebP/PNG)
-- Hochladen nur in den eigenen Ordner (<Nutzer-ID>/…), höchstens 15 Bilder je Tag, nicht gesperrt. Löschen: eigene oder Admin.
-- =====================================================================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community', 'community', true, 262144, array['image/jpeg','image/webp','image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.upload_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
     and not coalesce((select banned from public.profiles where id = auth.uid()), false)
     and (select count(*) from storage.objects o
           where o.bucket_id = 'community' and o.name like auth.uid()::text || '/%'
             and o.created_at > now() - interval '1 day') < 15
$$;
grant execute on function public.upload_ok() to anon, authenticated;

drop policy if exists community_upload on storage.objects;
create policy community_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'community' and (storage.foldername(name))[1] = auth.uid()::text and public.upload_ok());

drop policy if exists community_own_read on storage.objects;
create policy community_own_read on storage.objects for select to authenticated
  using (bucket_id = 'community' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists community_delete on storage.objects;
create policy community_delete on storage.objects for delete to authenticated
  using (bucket_id = 'community' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- =====================================================================================================================
-- Dich als Admin markieren (einmalig, NACHDEM du dich in der App per E-Mail-Link angemeldet hast).
-- Zeile ohne die zwei Striche am Anfang ausführen und deine E-Mail-Adresse einsetzen:
-- update public.profiles set is_admin = true where id = (select id from auth.users where email = 'DEINE@EMAIL.DE');
-- =====================================================================================================================
