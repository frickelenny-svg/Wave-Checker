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
-- Geteilte Zählung als Daten (03.12.2026, Lenny): Punkte, Labels, Wellengrößen, Prüfergebnis, Invalidierungslinien. Die App zeichnet sie live über das
-- Bild (ohne Labels). Gesetzt nach dem Anlegen über post_count_set (so bleibt die Edge Function gast-schreiben unverändert).
alter table public.posts add column if not exists count_data jsonb;
-- Sprache des Textes (09.12.2026, Abschnitt „Übersetzen mit DeepL“ am Ende): de | en, gesetzt beim Absenden
alter table public.posts add column if not exists lang text check (lang is null or lang in ('de','en'));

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
alter table public.comments add column if not exists lang text check (lang is null or lang in ('de','en')); -- Sprache (09.12.2026)

-- Chart-Galerie, Teilen und Gegenzählungen (04.12.2026, Lenny). Tabellen hier oben, weil post_get/_post_json sie lesen; Regeln und Funktionen im
-- Abschnitt „Chart-Galerie“ weiter unten. Kerzen bzw. Verlauf der Bilderkennung (path_data) werden mitgeteilt, damit eine eigene Zählung auf demselben
-- Bild ohne neue Erkennung beginnt.
alter table public.posts add column if not exists path_data jsonb;
-- „Meine Charts“: nur für den Besitzer lesbar (RLS). Geteilt wird immer eine Kopie (Privatchat: dm_messages.chart, Beitrag: posts), nie diese Zeile.
create table if not exists public.charts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references public.profiles(id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 80),
  image_path   text not null check (char_length(image_path) <= 200),     -- Bucket „charts“, <Nutzer-ID>/<Datei>, Bild ohne Labels (verkleinert)
  count_data   jsonb not null default '{}'::jsonb,                       -- Zählung (wie posts.count_data)
  path_data    jsonb,                                                    -- erkannter Verlauf und Kerzen
  check_state  text check (check_state is null or check_state in ('ok','warn','bad')),
  tmpl_data    jsonb,                                                    -- Zählung des Originals als Vorlage („Eigene Zählung erstellen“)
  tmpl_by      text check (tmpl_by is null or char_length(tmpl_by) <= 40),
  origin_kind  text check (origin_kind is null or origin_kind in ('dm','post','counter')),
  origin_id    bigint,
  origin_title text check (origin_title is null or char_length(origin_title) <= 120),
  counter_post bigint references public.posts(id) on delete set null,   -- Gegenzählung zu diesem Beitrag
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists charts_user_idx on public.charts (user_id, updated_at desc);
-- Gegenzählungen unter einem Beitrag mit Zählung: je Konto und Beitrag eine (erneutes Speichern ersetzt sie), löschbar und meldbar wie Kommentare
create table if not exists public.post_counts (
  id           bigint generated always as identity primary key,
  post_id      bigint not null references public.posts(id) on delete cascade,
  author_id    uuid not null references public.profiles(id) on delete cascade,
  count_data   jsonb not null,
  check_state  text check (check_state is null or check_state in ('ok','warn','bad')),
  hidden       boolean not null default false,
  report_count int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (post_id, author_id)
);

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
-- seit 04.12.2026 auch Gegenzählungen (post_counts)
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports add constraint reports_target_type_check check (target_type in ('post','comment','counter'));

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

-- Sperren mit Grund und Zeitraum (02.12.2026, Lenny): eine Zeile je Sperre, until = null solange gesperrt. Nur der Admin liest.
create table if not exists public.ban_log (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  admin_id uuid,
  reason   text check (reason is null or char_length(reason) <= 200),
  since    timestamptz not null default now(),
  until    timestamptz
);
create index if not exists ban_log_user_idx on public.ban_log (user_id, since desc);
alter table public.ban_log enable row level security;
revoke insert, update, delete, truncate on public.ban_log from anon, authenticated;
grant select on public.ban_log to anon, authenticated;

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

-- Prognose eines Beitrags (05.12.2026, Lenny; Tabelle forecasts im Abschnitt „Prognosen“ weiter unten). plpgsql, damit die Tabelle erst beim Aufruf da sein muss.
create or replace function public._fc_of(p_post bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  return (select public._fc_json(f) from public.forecasts f where f.post_id = p_post);
exception when undefined_table or undefined_function then return null;
end $$;

-- Ein Beitrag als JSON (für Listen und Detail)
create or replace function public._post_json(p public.posts, pr public.profiles) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'channel', p.channel_id, 'kind', p.kind, 'title', p.title, 'body', p.body, 'image', p.image_path,
    'check_state', p.check_state, 'check_text', p.check_text, 'count', p.count_data, 'hidden', p.hidden, 'created_at', p.created_at, 'lang', p.lang,
    'author_id', p.author_id, 'author', case when pr.is_anon then p.author_name else coalesce(pr.name, p.author_name) end,
    'author_anon', pr.is_anon, 'rank', public.eff_rank(pr), 'mine', coalesce(p.author_id = auth.uid(), false),
    'comments', (select count(*) from public.comments c where c.post_id = p.id
                   and (not c.hidden or c.author_id = auth.uid() or public.is_admin())),
    -- seit 04.12.2026: @Name des Verfassers (Vorlage „Zählung von @Name“) und Anzahl der Gegenzählungen
    'handle', case when pr.is_anon then null else to_jsonb(pr)->>'handle' end, -- to_jsonb: Spalte handle entsteht erst weiter unten (Freunde)
    'counters', (select count(*) from public.post_counts k where k.post_id = p.id
                   and (not k.hidden or k.author_id = auth.uid() or public.is_admin())),
    'forecast', public._fc_of(p.id)) -- Prognose (05.12.2026)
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
          'id', c.id, 'body', c.body, 'hidden', c.hidden, 'created_at', c.created_at, 'author_id', c.author_id, 'lang', c.lang,
          'author', case when cp.is_anon then c.author_name else coalesce(cp.name, c.author_name) end,
          'author_anon', cp.is_anon, 'rank', public.eff_rank(cp), 'mine', coalesce(c.author_id = auth.uid(), false))
        order by c.id)
      from public.comments c join public.profiles cp on cp.id = c.author_id
      where c.post_id = p.id and (not c.hidden or c.author_id = auth.uid() or public.is_admin())), '[]'::jsonb),
    -- seit 04.12.2026: Verlauf/Kerzen (für „Eigene Zählung erstellen“) und Gegenzählungen (Reiter über dem Chart)
    'path', p.path_data,
    'counter_list', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', k.id, 'author_id', k.author_id, 'handle', to_jsonb(kp)->>'handle', 'author', coalesce(kp.name, to_jsonb(kp)->>'handle', 'Mitglied'), 'rank', public.eff_rank(kp),
          'count', k.count_data, 'check_state', k.check_state, 'hidden', k.hidden, 'mine', coalesce(k.author_id = auth.uid(), false),
          'created_at', k.created_at, 'updated_at', k.updated_at)
        order by k.id)
      from public.post_counts k join public.profiles kp on kp.id = k.author_id
      where k.post_id = p.id and (not k.hidden or k.author_id = auth.uid() or public.is_admin())), '[]'::jsonb))
  from public.posts p join public.profiles pr on pr.id = p.author_id
  where p.id = p_id and (not p.hidden or p.author_id = auth.uid() or public.is_admin())
$$;

-- Eigenes Profil (null ohne Anmeldung); seit 01.12.2026 mit @Name, nächster möglicher Änderung und Zähler für Freunde
create or replace function public.community_me() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; d public.usage_day;
begin
  if auth.uid() is null then return null; end if;
  me := public._me();
  select * into d from public.usage_day where user_id = me.id and day = current_date;
  return jsonb_build_object('id', me.id, 'name', me.name, 'anon', me.is_anon, 'level', me.level, 'rank', public.eff_rank(me),
    'capped', me.rank_cap is not null, 'admin', me.is_admin, 'banned', me.banned,
    'posts_today', coalesce(d.posts, 0), 'comments_today', coalesce(d.comments, 0),
    'handle', me.handle, 'handle_next', case when me.handle is null then null else me.handle_at + interval '30 days' end,
    'badge', case when me.is_anon then 0 else public._badge(me.id) end);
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

-- Zählungsdaten an einen eigenen, frischen Beitrag hängen (03.12.2026, Lenny). Nur Art 'count', nur einmal, höchstens 15 Minuten nach dem Anlegen,
-- höchstens 16000 Zeichen, keine Links. p_post = 0 prüft nur, ob die Funktion da ist (die App teilt sonst wie früher ein fertiges Bild).
-- Seit 04.12.2026 optional p_path: erkannter Verlauf und Kerzen (höchstens 200000 Zeichen), damit andere „Eigene Zählung erstellen“ ohne neue Erkennung können.
-- _count_ok (02.01.2027, Lenny): Aufbau einer geteilten Zählung wie ocData in js/modi/prognose.js, für post_count_set, dm_send, chart_save und counter_set. Pflicht sind nur Breite
-- und Höhe; alles andere darf fehlen (ältere Zählungen: Linien ohne Wellengröße, keine Befunde, res null), muss aber die erwartete Form haben.
create or replace function public._count_ok(d jsonb) returns boolean
language plpgsql immutable set search_path = public as $$
declare k text; x jsonb; y jsonb; n int;
begin
  if d is null or jsonb_typeof(d) <> 'object' then return false; end if;
  foreach k in array array['w','h'] loop
    if jsonb_typeof(d->k) is distinct from 'number' then return false; end if;
    if (d->>k)::numeric < 1 or (d->>k)::numeric > 20000 then return false; end if;
  end loop;
  foreach k in array array['pts','err','lines','ew','zzw','zz'] loop
    if jsonb_typeof(coalesce(d->k, 'null')) not in ('array','null') then return false; end if;
  end loop;
  foreach k in array array['lev','res'] loop
    if jsonb_typeof(coalesce(d->k, 'null')) not in ('object','null') then return false; end if;
  end loop;
  -- Punkte: [id, Zählung, Zählweise, Label-Index, Zeit, Preis]
  if jsonb_typeof(d->'pts') = 'array' then
    for x in select value from jsonb_array_elements(d->'pts') loop
      if jsonb_typeof(x) <> 'array' then return false; end if;
      if jsonb_array_length(x) < 6 or jsonb_typeof(x->2) <> 'string' or x->>2 not in ('N','ABC','TRI','WXY','TZ') then return false; end if;
      foreach n in array array[0,1,3,4,5] loop if jsonb_typeof(x->n) not in ('number','null') then return false; end if; end loop;
    end loop;
  end if;
  if jsonb_typeof(d->'lev') = 'object' then
    for x in select value from jsonb_each(d->'lev') loop if jsonb_typeof(x) not in ('number','null') then return false; end if; end loop;
  end if;
  if jsonb_typeof(d->'err') = 'array' then
    for x in select value from jsonb_array_elements(d->'err') loop if jsonb_typeof(x) not in ('number','null') then return false; end if; end loop;
  end if;
  if jsonb_typeof(d->'lines') = 'array' then
    for x in select value from jsonb_array_elements(d->'lines') loop if jsonb_typeof(x) <> 'object' then return false; end if; end loop;
  end if;
  -- hervorgehobene Wellen: [von, bis]
  foreach k in array array['ew','zzw'] loop
    if jsonb_typeof(d->k) = 'array' then
      for x in select value from jsonb_array_elements(d->k) loop if jsonb_typeof(x) <> 'array' then return false; end if; end loop;
    end if;
  end loop;
  -- gefundene Wendepunkte: je Welle eine Liste aus [Zeit, Preis]
  if jsonb_typeof(d->'zz') = 'array' then
    for x in select value from jsonb_array_elements(d->'zz') loop
      if jsonb_typeof(x) <> 'array' then return false; end if;
      for y in select value from jsonb_array_elements(x) loop if jsonb_typeof(y) <> 'array' then return false; end if; end loop;
    end loop;
  end if;
  -- Prüfergebnis: Zeilen mit Name und Text
  if jsonb_typeof(d->'res') = 'object' then
    if jsonb_typeof(coalesce(d->'res'->'rows', 'null')) not in ('array','null') then return false; end if;
    if jsonb_typeof(d->'res'->'rows') = 'array' then
      for x in select value from jsonb_array_elements(d->'res'->'rows') loop
        if jsonb_typeof(x) <> 'object' then return false; end if;
        if jsonb_typeof(x->'n') is distinct from 'string' or jsonb_typeof(x->'t') is distinct from 'string' then return false; end if;
      end loop;
    end if;
  end if;
  return true;
end $$;
revoke all on function public._count_ok(jsonb) from public, anon, authenticated;
drop function if exists public.post_count_set(bigint, jsonb);
create or replace function public.post_count_set(p_post bigint, p_data jsonb, p_path jsonb default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); p public.posts;
begin
  if p_post = 0 then return true; end if;
  select * into p from public.posts where id = p_post;
  if not found or p.author_id <> me.id then raise exception 'not_found'; end if;
  if p.kind <> 'count' or p.count_data is not null or p.created_at < now() - interval '15 minutes' then raise exception 'not_allowed'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or char_length(p_data::text) > 16000 then raise exception 'bad_data'; end if;
  if p_path is not null and (jsonb_typeof(p_path) <> 'object' or char_length(p_path::text) > 200000) then raise exception 'bad_data'; end if;
  if public.has_link(p_data::text) then raise exception 'no_links'; end if;
  if not public._count_ok(p_data) then raise exception 'bad_data'; end if;
  update public.posts set count_data = p_data, path_data = p_path where id = p_post;
  return true;
end $$;
revoke all on function public.post_count_set(bigint, jsonb, jsonb) from public, anon;
grant execute on function public.post_count_set(bigint, jsonb, jsonb) to authenticated;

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
  delete from public.reports where target_type = 'counter' and target_id in (select k.id from public.post_counts k where k.post_id = p_id);
  -- Prognose (05.12.2026): offene bleibt in der Statistik als „zurückgezogen“, ausgewertete behalten ihren Status (post_id wird null)
  begin
    update public.forecasts set status = 'withdrawn', resolved_at = now() where post_id = p_id and status = 'open' and not private;
    -- privat erstellte, später geteilte (05.12.2026 abends): nur die Verknüpfung fällt weg, die private Prognose bleibt unverändert
    update public.forecasts set post_id = null, shared_at = null, shared_status = null, channel_id = null where post_id = p_id and private;
  exception when undefined_table then null;
  end;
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
  elsif p_type = 'counter' then select author_id into a from public.post_counts where id = p_id; -- Gegenzählung (04.12.2026)
  else raise exception 'bad_type'; end if;
  if a is null then raise exception 'no_target'; end if;
  if a = me.id then raise exception 'own_content'; end if;
  insert into public.reports (target_type, target_id, reason, note, reporter_id)
  values (p_type, p_id, p_reason, nullif(left(btrim(coalesce(p_note, '')), 300), ''), me.id)
  on conflict (target_type, target_id, reporter_id) do nothing;
  select count(*) into n from public.reports where target_type = p_type and target_id = p_id and not resolved;
  if p_type = 'post' then update public.posts set report_count = n, hidden = hidden or n >= 3 where id = p_id;
  elsif p_type = 'counter' then update public.post_counts set report_count = n, hidden = hidden or n >= 3 where id = p_id;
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
    union all
    -- Gegenzählungen (04.12.2026): Bild des Beitrags, Zählung zum Ansehen über „Ansehen“
    select jsonb_build_object('type', 'counter', 'id', k.id, 'post_id', k.post_id, 'channel', p.channel_id, 'title', p.title,
        'body', null::text, -- Art „Gegenzählung“ zeigt die App selbst in der Sprache des Lesers (09.12.2026)
        'image', p.image_path, 'hidden', k.hidden, 'created_at', k.created_at,
        'author', coalesce(kp.name, to_jsonb(kp)->>'handle', 'Mitglied'), 'user', public._user_json(k.author_id),
        'reasons', (select jsonb_object_agg(r.reason, r.n) from (select reason, count(*) n from public.reports
                     where target_type = 'counter' and target_id = k.id and not resolved group by reason) r),
        'notes', (select jsonb_agg(note) from public.reports where target_type = 'counter' and target_id = k.id and not resolved and note is not null),
        'last', (select max(created_at) from public.reports where target_type = 'counter' and target_id = k.id)) x
    from public.post_counts k join public.posts p on p.id = k.post_id join public.profiles kp on kp.id = k.author_id
    where k.hidden or exists (select 1 from public.reports r where r.target_type = 'counter' and r.target_id = k.id and not r.resolved)
  ) q), '[]'::jsonb);
end $$;

-- Freigeben: wieder sichtbar, offene Meldungen erledigt
create or replace function public.admin_release(p_type text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._admin();
begin
  update public.reports set resolved = true where target_type = p_type and target_id = p_id;
  if p_type = 'post' then update public.posts set hidden = false, report_count = 0 where id = p_id;
  elsif p_type = 'counter' then update public.post_counts set hidden = false, report_count = 0 where id = p_id;
  else update public.comments set hidden = false, report_count = 0 where id = p_id; end if;
  insert into public.admin_log (admin_id, action, target) values (me.id, 'release', p_type || ' ' || p_id);
end $$;

-- Gerät (Gast) bzw. Konto sperren oder entsperren; seit 02.12.2026 mit Grund und Verlauf (ban_log, Abschnitt „Gesperrte Nutzer“ unten)
drop function if exists public.admin_ban(uuid, boolean);
create or replace function public.admin_ban(p_user uuid, p_ban boolean, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._admin(); was boolean;
begin
  if p_user = me.id then raise exception 'not_self'; end if;
  select banned into was from public.profiles where id = p_user;
  insert into public.profiles (id, is_anon, banned) select x.id, coalesce(x.is_anonymous, false), p_ban from auth.users x where x.id = p_user
    on conflict (id) do update set banned = excluded.banned;
  if p_ban and not coalesce(was, false) then
    insert into public.ban_log (user_id, admin_id, reason) values (p_user, me.id, nullif(left(trim(coalesce(p_reason, '')), 200), ''));
  elsif not p_ban then
    update public.ban_log set until = now() where user_id = p_user and until is null;
  end if;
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
  public.admin_release(text, bigint), public.admin_ban(uuid, boolean, text), public.admin_rank(uuid, boolean), public.ping(),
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
-- Freunde und Privatchats (01.12.2026, Lenny; Vorlage „Freunde“ auf dem Design-Canvas, Übersicht docs/community.md)
-- · Nur Konten (keine Gäste). Jedes Konto bekommt einen eindeutigen @Namen (profiles.handle, 3–20 Zeichen A–Z a–z 0–9 _,
--   Groß/klein beim Vergleich egal), änderbar höchstens alle 30 Tage (handle_at).
-- · Anfragen (friend_requests, höchstens 20 offene gesendete), Freundschaften (friendships, a < b), Blockierungen (blocks).
--   Blockieren (in eine Richtung gespeichert) verhindert Anfragen und Nachrichten in beide Richtungen.
-- · Ein Chat je Paar (dm_chats, a < b), Nachrichten (dm_messages) mit optional einer Datei (Bild oder PDF, höchstens 5 MB)
--   im privaten Bucket „dm“ unter <Chat-ID>/<Absender-ID>/<Datei>. Schreiben nur zwischen Freunden ohne Blockierung,
--   höchstens 60 Nachrichten pro Minute und 50 Dateien pro Tag. Keine Ende-zu-Ende-Verschlüsselung (bewusst).
-- · Lesen: Nachrichten, Chats und Dateien nur für die zwei Teilnehmer (RLS, auch für Supabase Realtime). Der Admin sieht in der
--   App nur gemeldete Chats (dm_reports, Nachrichten bis zur Meldung) und deren Dateien, sonst nichts.
-- · Dateien: 90 Tage nach der letzten Nachricht im Chat löscht die Edge Function dateien-aufraeumen (täglich, GitHub Action)
--   die Dateien; die Texte bleiben (file_gone). Konto löschen (Supabase → Authentication → Users) löscht über „on delete cascade“
--   Profil, Anfragen, Freundschaften und Chats samt Nachrichten; die Dateien ohne Nachricht entfernt derselbe tägliche Job.
-- =====================================================================================================================
alter table public.profiles add column if not exists handle text;
alter table public.profiles add column if not exists handle_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_handle_chk') then
    alter table public.profiles add constraint profiles_handle_chk check (handle is null or handle ~ '^[A-Za-z0-9_]{3,20}$');
  end if;
end $$;
create unique index if not exists profiles_handle_uniq on public.profiles (lower(handle)) where handle is not null;

create table if not exists public.friend_requests (
  from_id    uuid not null references public.profiles(id) on delete cascade,
  to_id      uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);
create index if not exists friend_requests_to_idx on public.friend_requests (to_id);

create table if not exists public.friendships (
  a          uuid not null references public.profiles(id) on delete cascade,
  b          uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists friendships_b_idx on public.friendships (b);

create table if not exists public.blocks (
  blocker    uuid not null references public.profiles(id) on delete cascade,
  blocked    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists blocks_blocked_idx on public.blocks (blocked);

create table if not exists public.dm_chats (
  id         bigint generated always as identity primary key,
  a          uuid not null references public.profiles(id) on delete cascade,
  b          uuid not null references public.profiles(id) on delete cascade,
  a_read     bigint not null default 0,            -- letzte gelesene Nachricht von a bzw. b
  b_read     bigint not null default 0,
  last_at    timestamptz not null default now(),   -- letzte Aktivität (Nachricht); Grundlage der 90-Tage-Regel
  created_at timestamptz not null default now(),
  unique (a, b),
  check (a < b)
);
create index if not exists dm_chats_b_idx on public.dm_chats (b);

create table if not exists public.dm_messages (
  id         bigint generated always as identity primary key,
  chat_id    bigint not null references public.dm_chats(id) on delete cascade,
  sender_id  uuid not null references public.profiles(id) on delete cascade,
  body       text not null default '' check (char_length(body) <= 2000),
  file_path  text check (file_path is null or char_length(file_path) <= 300),
  file_name  text check (file_name is null or char_length(file_name) <= 120),
  file_type  text check (file_type is null or file_type in ('image','pdf')),
  file_size  int  check (file_size is null or file_size between 1 and 5242880),
  file_gone  boolean not null default false,       -- Datei nach 90 Tagen ohne Aktivität gelöscht
  created_at timestamptz not null default now()
);
create index if not exists dm_messages_chat_idx on public.dm_messages (chat_id, id desc);
create index if not exists dm_messages_sender_idx on public.dm_messages (sender_id, created_at desc);
-- Geteilter Chart (04.12.2026, Lenny): Momentaufnahme {title, count, path, state}; das Bild ohne Labels ist die Datei der Nachricht (Bucket dm, 90-Tage-Regel).
-- Nach dem Löschen der Datei bleibt nur der Titel ({title, gone}).
alter table public.dm_messages add column if not exists chart jsonb;
-- Geteilte Prognose (05.12.2026 abends): Momentaufnahme wie _fc_json plus sent_at, sent_status
alter table public.dm_messages add column if not exists fc jsonb;
alter table public.dm_messages add column if not exists lang text check (lang is null or lang in ('de','en')); -- Sprache (09.12.2026)

create table if not exists public.dm_reports (
  id          bigint generated always as identity primary key,
  chat_id     bigint not null references public.dm_chats(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason      text not null check (reason in ('spam','beleidigend','anlage','sonstiges')),
  note        text check (note is null or char_length(note) <= 300),
  upto_id     bigint not null default 0,          -- der Admin sieht die Nachrichten bis zu dieser
  resolved    boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (chat_id, reporter_id)
);

create table if not exists public.job_runs (name text primary key, at timestamptz not null);

alter table public.friend_requests enable row level security;
alter table public.friendships     enable row level security;
alter table public.blocks          enable row level security;
alter table public.dm_chats        enable row level security;
alter table public.dm_messages     enable row level security;
alter table public.dm_reports      enable row level security;
alter table public.job_runs        enable row level security;
revoke all on public.friend_requests, public.friendships, public.blocks, public.dm_chats, public.dm_messages, public.dm_reports,
  public.job_runs from anon, authenticated;
grant select on public.friend_requests, public.friendships, public.blocks, public.dm_chats, public.dm_messages, public.dm_reports
  to authenticated;

drop policy if exists friend_requests_read on public.friend_requests;
create policy friend_requests_read on public.friend_requests for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
drop policy if exists friendships_read on public.friendships;
create policy friendships_read on public.friendships for select to authenticated using (a = auth.uid() or b = auth.uid());
drop policy if exists blocks_read on public.blocks;
create policy blocks_read on public.blocks for select to authenticated using (blocker = auth.uid());
drop policy if exists dm_chats_read on public.dm_chats;
create policy dm_chats_read on public.dm_chats for select to authenticated using (a = auth.uid() or b = auth.uid());
-- bewusst ohne Admin: Auch der Admin liest Nachrichten nur über admin_dm_reports (nur gemeldete Chats)
drop policy if exists dm_messages_read on public.dm_messages;
create policy dm_messages_read on public.dm_messages for select to authenticated
  using (exists (select 1 from public.dm_chats c where c.id = chat_id and (c.a = auth.uid() or c.b = auth.uid())));
drop policy if exists dm_reports_read on public.dm_reports;
create policy dm_reports_read on public.dm_reports for select to authenticated using (public.is_admin());

-- Echtzeit (Supabase Realtime): neue Nachrichten und Anfragen; Realtime liefert nur Zeilen, die die Lese-Regel erlaubt
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'dm_messages') then
      alter publication supabase_realtime add table public.dm_messages;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'friend_requests') then
      alter publication supabase_realtime add table public.friend_requests;
    end if;
  end if;
end $$;

-- ---- Hilfen
create or replace function public._acct() returns public.profiles
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if me.is_anon then raise exception 'need_account'; end if;
  if me.banned then raise exception 'banned'; end if;
  return me;
end $$;

-- gültiger @Name: 3–20 Zeichen A–Z a–z 0–9 _, keine Namen, die nach Betreiber aussehen
create or replace function public._handle_ok(h text) returns boolean
language sql immutable as $$
  select coalesce(h, '') ~ '^[A-Za-z0-9_]{3,20}$'
     and lower(h) !~ '^(admin|administrator|moderator|moderation|mod|support|wavechecker|wave_checker|system|lenny)$'
$$;

create or replace function public._blocked(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks where (blocker = x and blocked = y) or (blocker = y and blocked = x))
$$;

create or replace function public._friends(x uuid, y uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friendships where a = least(x, y) and b = greatest(x, y))
$$;

-- Beziehung aus meiner Sicht: friend, sent (ich habe angefragt), received (wurde angefragt), blocked (ich habe blockiert), none
create or replace function public._rel(me uuid, u uuid) returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from public.blocks where blocker = me and blocked = u) then 'blocked'
    when public._friends(me, u) then 'friend'
    when exists (select 1 from public.friend_requests where from_id = me and to_id = u) then 'sent'
    when exists (select 1 from public.friend_requests where from_id = u and to_id = me) then 'received'
    else 'none' end
$$;

create or replace function public._user_mini(u uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', p.id, 'handle', p.handle, 'name', p.name, 'rank', public.eff_rank(p))
  from public.profiles p where p.id = u
$$;

-- Chat eines Paars (legt ihn beim ersten Mal an)
create or replace function public._chat(x uuid, y uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare cid bigint;
begin
  insert into public.dm_chats (a, b) values (least(x, y), greatest(x, y)) on conflict (a, b) do nothing;
  select id into cid from public.dm_chats where a = least(x, y) and b = greatest(x, y);
  return cid;
end $$;

-- Teilnehmer eines Chats (sonst Fehler no_chat)
create or replace function public._chat_of(me uuid, p_chat bigint) returns public.dm_chats
language plpgsql stable security definer set search_path = public as $$
declare c public.dm_chats;
begin
  select * into c from public.dm_chats where id = p_chat and (a = me or b = me);
  if not found then raise exception 'no_chat'; end if;
  return c;
end $$;

create or replace function public._msg_json(m public.dm_messages, me uuid) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', m.id, 'chat', m.chat_id, 'mine', m.sender_id = me, 'sender', m.sender_id, 'body', m.body,
    'file', case when m.file_type is null then null else jsonb_build_object('path', case when m.file_gone then null else m.file_path end,
      'name', m.file_name, 'type', m.file_type, 'size', m.file_size, 'gone', m.file_gone) end,
    'chart', case when m.chart is null then null when m.file_gone then jsonb_build_object('title', m.chart->>'title', 'gone', true) else m.chart end,
    'fc', m.fc, 'at', m.created_at, 'lang', m.lang)
$$;

-- ---- @Name
-- Prüfung beim Tippen: ok (frei), mine (schon meiner), taken, bad
create or replace function public.handle_check(p_handle text) returns text
language plpgsql stable security definer set search_path = public as $$
declare h text := btrim(coalesce(p_handle, ''));
begin
  if not public._handle_ok(h) then return 'bad'; end if;
  if exists (select 1 from public.profiles where lower(handle) = lower(h) and id = auth.uid()) then return 'mine'; end if;
  if exists (select 1 from public.profiles where lower(handle) = lower(h)) then return 'taken'; end if;
  return 'ok';
end $$;

-- Setzen bzw. ändern (höchstens alle 30 Tage). Konten ohne Anzeigenamen bekommen den @Namen auch als Namen.
create or replace function public.handle_set(p_handle text) returns text
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); h text := btrim(coalesce(p_handle, ''));
begin
  if not public._handle_ok(h) then raise exception 'handle_bad'; end if;
  if me.handle = h then return h; end if;
  if exists (select 1 from public.profiles where lower(handle) = lower(h) and id <> me.id) then raise exception 'handle_taken'; end if;
  if me.handle is not null and me.handle_at > now() - interval '30 days' then raise exception 'handle_wait'; end if;
  begin
    update public.profiles set handle = h, handle_at = now() where id = me.id;
  exception when unique_violation then raise exception 'handle_taken';
  end;
  if me.name is null then
    begin
      update public.profiles set name = h where id = me.id;
    exception when unique_violation then null; -- Anzeigename schon vergeben: bleibt leer, die App fragt danach
    end;
  end if;
  return h;
end $$;

-- ---- Suche und Anfragen
-- Teiltreffer im @Namen (ohne @, Groß/klein egal), höchstens 20; wer mich blockiert hat, erscheint nicht
create or replace function public.user_search(p_q text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
  q text := lower(regexp_replace(btrim(coalesce(p_q, '')), '^@', ''));
begin
  if q !~ '^[a-z0-9_]{1,20}$' then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(public._user_mini(p.id) || jsonb_build_object('rel', public._rel(me.id, p.id))
      order by (lower(p.handle) like q || '%') desc, char_length(p.handle), lower(p.handle))
    from (select * from public.profiles x
          where x.handle is not null and not x.is_anon and not x.banned and x.id <> me.id
            and strpos(lower(x.handle), q) > 0
            and not exists (select 1 from public.blocks b where b.blocker = x.id and b.blocked = me.id)
          order by (lower(x.handle) like q || '%') desc, char_length(x.handle), lower(x.handle) limit 20) p), '[]'::jsonb);
end $$;

-- Beziehung zu mehreren Nutzern (Symbol „Person +“ an Beiträgen): {id: {rel, handle}}; Gäste und ohne Anmeldung: rel none
create or replace function public.user_rel(p_ids uuid[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(p.id, jsonb_build_object('rel',
           case when auth.uid() is null then 'none' else public._rel(auth.uid(), p.id) end, 'handle', p.handle)), '{}'::jsonb)
  from public.profiles p
  where p.id = any(coalesce(p_ids, '{}')) and not p.is_anon and p.id is distinct from auth.uid()
    and (auth.uid() is null or not exists (select 1 from public.blocks b where b.blocker = p.id and b.blocked = auth.uid()))
$$;

-- Anfrage senden. Hat der andere mich schon angefragt, sind wir sofort Freunde. Ergebnis: sent | friend
create or replace function public.friend_request(p_user uuid) returns text
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); t public.profiles;
begin
  if me.handle is null then raise exception 'need_handle'; end if;
  select * into t from public.profiles where id = p_user;
  if not found or t.is_anon then raise exception 'target_not_account'; end if;
  if t.id = me.id then raise exception 'not_self'; end if;
  if t.banned then raise exception 'target_banned'; end if;
  if public._blocked(me.id, t.id) then raise exception 'blocked'; end if;
  if public._friends(me.id, t.id) then return 'friend'; end if;
  if exists (select 1 from public.friend_requests where from_id = t.id and to_id = me.id) then
    delete from public.friend_requests where from_id = t.id and to_id = me.id;
    insert into public.friendships (a, b) values (least(me.id, t.id), greatest(me.id, t.id)) on conflict do nothing;
    perform public._chat(me.id, t.id);
    return 'friend';
  end if;
  if exists (select 1 from public.friend_requests where from_id = me.id and to_id = t.id) then return 'sent'; end if;
  if (select count(*) from public.friend_requests where from_id = me.id) >= 20 then raise exception 'limit_requests'; end if;
  insert into public.friend_requests (from_id, to_id) values (me.id, t.id);
  return 'sent';
end $$;

create or replace function public.friend_accept(p_user uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  if me.handle is null then raise exception 'need_handle'; end if;
  delete from public.friend_requests where from_id = p_user and to_id = me.id;
  if not found then raise exception 'no_request'; end if;
  if public._blocked(me.id, p_user) then raise exception 'blocked'; end if;
  insert into public.friendships (a, b) values (least(me.id, p_user), greatest(me.id, p_user)) on conflict do nothing;
  return public._chat(me.id, p_user);
end $$;

-- ablehnen (Anfrage an mich) bzw. zurückziehen (meine Anfrage)
create or replace function public.friend_decline(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  delete from public.friend_requests where (from_id = p_user and to_id = me.id) or (from_id = me.id and to_id = p_user);
end $$;

create or replace function public.friend_remove(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  delete from public.friendships where a = least(me.id, p_user) and b = greatest(me.id, p_user);
end $$;

-- Blockieren: Freundschaft und Anfragen in beide Richtungen weg, danach weder Anfragen noch Nachrichten
create or replace function public.user_block(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if me.is_anon then raise exception 'need_account'; end if;
  if p_user = me.id then raise exception 'not_self'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'target_not_account'; end if;
  delete from public.friendships where a = least(me.id, p_user) and b = greatest(me.id, p_user);
  delete from public.friend_requests where (from_id = p_user and to_id = me.id) or (from_id = me.id and to_id = p_user);
  insert into public.blocks (blocker, blocked) values (me.id, p_user) on conflict do nothing;
end $$;

create or replace function public.user_unblock(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  delete from public.blocks where blocker = me.id and blocked = p_user;
end $$;

-- Ungelesenes aller Chats mit Freunden + offene Anfragen an mich (roter Zähler an der Sprechblase)
create or replace function public._badge(me uuid) returns int
language sql stable security definer set search_path = public as $$
  select ((select count(*) from public.friend_requests r where r.to_id = me
             and not exists (select 1 from public.blocks b where b.blocker = me and b.blocked = r.from_id))
        + (select count(*) from public.dm_messages m join public.dm_chats c on c.id = m.chat_id
             where (c.a = me or c.b = me) and m.sender_id <> me and m.id > case when c.a = me then c.a_read else c.b_read end
               and public._friends(c.a, c.b)))::int
$$;

create or replace function public.friends_badge() returns int
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then return 0; end if;
  return public._badge(auth.uid());
end $$;

-- Übersicht für „Freunde“: Chats (nur Freunde, neueste zuerst), Anfragen an mich und von mir, Blockierte, Zähler
create or replace function public.friends_overview() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  return jsonb_build_object(
    'badge', public._badge(me.id),
    'chats', coalesce((select jsonb_agg(x.j order by x.t desc) from (
        select public._user_mini(case when c.a = me.id then c.b else c.a end) || jsonb_build_object('chat', c.id,
          'unread', (select count(*) from public.dm_messages m where m.chat_id = c.id and m.sender_id <> me.id
                       and m.id > case when c.a = me.id then c.a_read else c.b_read end),
          'last', (select jsonb_build_object('body', m.body, 'type', case when m.chart is not null then 'chart' when m.fc is not null then 'fc' else m.file_type end,
                     'mine', m.sender_id = me.id, 'at', m.created_at,
                     'fc', case when m.fc is not null then jsonb_build_object('symbol', m.fc->>'symbol', 'dir', m.fc->>'dir') end) -- Prognose als Ereignis (09.12.2026)
                     from public.dm_messages m where m.chat_id = c.id order by m.id desc limit 1)) j,
          greatest(c.last_at, f.created_at) t
        from public.friendships f join public.dm_chats c on c.a = f.a and c.b = f.b
        where f.a = me.id or f.b = me.id) x), '[]'::jsonb),
    'req_in', coalesce((select jsonb_agg(public._user_mini(r.from_id) || jsonb_build_object('at', r.created_at) order by r.created_at desc)
        from public.friend_requests r where r.to_id = me.id), '[]'::jsonb),
    'req_out', coalesce((select jsonb_agg(public._user_mini(r.to_id) || jsonb_build_object('at', r.created_at) order by r.created_at desc)
        from public.friend_requests r where r.from_id = me.id), '[]'::jsonb),
    'blocked', coalesce((select jsonb_agg(public._user_mini(b.blocked) order by b.created_at desc)
        from public.blocks b where b.blocker = me.id), '[]'::jsonb));
end $$;

-- ---- Privatchat
-- Chat mit einem Freund öffnen (legt ihn an); nur Freunde
create or replace function public.dm_open(p_user uuid) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  if not public._friends(me.id, p_user) then raise exception 'not_friends'; end if;
  return public._chat(me.id, p_user);
end $$;

-- Nachrichten lesen (neueste 50, aufsteigend; p_before = ältere nachladen). Ohne p_before gilt der Chat als gelesen.
create or replace function public.dm_list(p_chat bigint, p_before bigint default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); c public.dm_chats := public._chat_of(me.id, p_chat);
  other uuid := case when c.a = me.id then c.b else c.a end; mx bigint;
begin
  if p_before is null then
    select max(id) into mx from public.dm_messages where chat_id = c.id;
    if mx is not null then
      if c.a = me.id then update public.dm_chats set a_read = greatest(a_read, mx) where id = c.id;
      else update public.dm_chats set b_read = greatest(b_read, mx) where id = c.id; end if;
    end if;
  end if;
  return jsonb_build_object('chat', c.id, 'user', public._user_mini(other), 'friend', public._friends(me.id, other),
    'blocked', exists (select 1 from public.blocks where blocker = me.id and blocked = other),
    'list', coalesce((select jsonb_agg(public._msg_json(m, me.id) order by m.id) from (
        select * from public.dm_messages where chat_id = c.id and (p_before is null or id < p_before) order by id desc limit 50) m), '[]'::jsonb));
end $$;

-- gelesen bis zur neuesten Nachricht (beim Empfang in Echtzeit)
create or replace function public.dm_read(p_chat bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); c public.dm_chats := public._chat_of(me.id, p_chat); mx bigint;
begin
  select max(id) into mx from public.dm_messages where chat_id = c.id;
  if mx is null then return; end if;
  if c.a = me.id then update public.dm_chats set a_read = greatest(a_read, mx) where id = c.id;
  else update public.dm_chats set b_read = greatest(b_read, mx) where id = c.id; end if;
end $$;

-- Senden: nur zwischen Freunden ohne Blockierung, höchstens 60 je Minute; Datei vorher in den Bucket dm hochgeladen
-- Seit 04.12.2026 p_chart: geteilter Chart (nur mit Bild als Datei, höchstens 250000 Zeichen)
drop function if exists public.dm_send(bigint, text, text, text, text, int);
create or replace function public.dm_send(p_chat bigint, p_body text, p_file_path text default null, p_file_name text default null,
  p_file_type text default null, p_file_size int default null, p_chart jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); c public.dm_chats := public._chat_of(me.id, p_chat);
  other uuid := case when c.a = me.id then c.b else c.a end; txt text := btrim(coalesce(p_body, '')); m public.dm_messages;
begin
  if public._blocked(me.id, other) then raise exception 'blocked'; end if;
  if not public._friends(me.id, other) then raise exception 'not_friends'; end if;
  if char_length(txt) > 2000 then raise exception 'too_long'; end if;
  if p_file_path is null and txt = '' then raise exception 'need_body'; end if;
  if p_file_path is not null then
    if p_file_type is null or p_file_type not in ('image','pdf') then raise exception 'file_type'; end if;
    if p_file_size is null or p_file_size < 1 or p_file_size > 5242880 then raise exception 'file_big'; end if;
    if p_file_path not like c.id::text || '/' || me.id::text || '/%' then raise exception 'bad_file'; end if;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'dm' and o.name = p_file_path) then raise exception 'bad_file'; end if;
  end if;
  if p_chart is not null and (p_file_path is null or p_file_type <> 'image' or jsonb_typeof(p_chart) <> 'object'
      or char_length(p_chart::text) > 250000) then raise exception 'bad_data'; end if;
  -- Zählung, Prüfstatus und Verlauf wie beim Speichern in der Galerie (02.01.2027); höchstens 60000 Zeichen für die Zählung wie in chart_save
  if p_chart is not null and (not public._count_ok(p_chart->'count') or char_length((p_chart->'count')::text) > 60000
      or coalesce(p_chart->>'state', 'ok') not in ('ok','warn','bad') or jsonb_typeof(coalesce(p_chart->'path', 'null')) not in ('object','null'))
    then raise exception 'bad_data'; end if;
  if (select count(*) from public.dm_messages where sender_id = me.id and created_at > now() - interval '1 minute') >= 60 then
    raise exception 'limit_dm';
  end if;
  insert into public.dm_messages (chat_id, sender_id, body, file_path, file_name, file_type, file_size, chart)
  values (c.id, me.id, txt, p_file_path, case when p_file_path is null then null else left(coalesce(nullif(btrim(p_file_name), ''), 'Datei'), 120) end,
          case when p_file_path is null then null else p_file_type end, case when p_file_path is null then null else p_file_size end,
          case when p_chart is null then null else p_chart || jsonb_build_object('title', left(coalesce(nullif(btrim(p_chart->>'title'), ''), 'Chart'), 80)) end)
  returning * into m;
  update public.dm_chats set last_at = now(),
    a_read = case when a = me.id then m.id else a_read end, b_read = case when b = me.id then m.id else b_read end
  where id = c.id;
  return public._msg_json(m, me.id);
end $$;

-- Chat melden: der Admin sieht danach die Nachrichten bis zu diesem Zeitpunkt (und nur diese)
create or replace function public.dm_report(p_chat bigint, p_reason text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); c public.dm_chats := public._chat_of(me.id, p_chat); mx bigint;
begin
  if p_reason not in ('spam','beleidigend','anlage','sonstiges') then raise exception 'bad_reason'; end if;
  select coalesce(max(id), 0) into mx from public.dm_messages where chat_id = c.id;
  insert into public.dm_reports (chat_id, reporter_id, reason, note, upto_id)
  values (c.id, me.id, p_reason, nullif(left(btrim(coalesce(p_note, '')), 300), ''), mx)
  on conflict (chat_id, reporter_id) do update set reason = excluded.reason, note = excluded.note, upto_id = excluded.upto_id,
    resolved = false, created_at = now();
end $$;

-- Admin: gemeldete Chats mit den Nachrichten bis zur Meldung (höchstens die letzten 100)
create or replace function public.admin_dm_reports() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public._admin();
  return coalesce((select jsonb_agg(x order by x->>'last' desc) from (
    select jsonb_build_object('chat', c.id,
        'users', jsonb_build_array(public._user_mini(c.a) || jsonb_build_object('banned', pa.banned),
                                   public._user_mini(c.b) || jsonb_build_object('banned', pb.banned)),
        'reasons', (select jsonb_object_agg(r.reason, r.n) from (select reason, count(*) n from public.dm_reports
                     where chat_id = c.id and not resolved group by reason) r),
        'notes', (select jsonb_agg(note) from public.dm_reports where chat_id = c.id and not resolved and note is not null),
        'reporters', (select jsonb_agg(reporter_id) from public.dm_reports where chat_id = c.id and not resolved),
        'last', (select max(created_at) from public.dm_reports where chat_id = c.id and not resolved),
        'list', coalesce((select jsonb_agg(public._msg_json(m, null) order by m.id) from (
            select * from public.dm_messages where chat_id = c.id
              and id <= (select max(upto_id) from public.dm_reports where chat_id = c.id and not resolved)
            order by id desc limit 100) m), '[]'::jsonb)) x
    from public.dm_chats c join public.profiles pa on pa.id = c.a join public.profiles pb on pb.id = c.b
    where exists (select 1 from public.dm_reports r where r.chat_id = c.id and not r.resolved)) q), '[]'::jsonb);
end $$;

create or replace function public.admin_dm_resolve(p_chat bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._admin();
begin
  update public.dm_reports set resolved = true where chat_id = p_chat;
  insert into public.admin_log (admin_id, action, target) values (me.id, 'dm_resolve', 'chat ' || p_chat);
end $$;

-- ---- Dateien im privaten Bucket „dm“ (höchstens 5 MB, Bilder und PDF), Pfad <Chat-ID>/<Absender-ID>/<Datei>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dm', 'dm', false, 5242880, array['image/jpeg','image/webp','image/png','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Hochladen: eigener Ordner im Chat, Freunde, keine Blockierung, höchstens 50 Dateien je Tag
create or replace function public.dm_upload_ok(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); c public.dm_chats;
begin
  if me is null or coalesce(p_name, '') !~ '^[0-9]{1,18}/[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$' then return false; end if;
  if split_part(p_name, '/', 2) <> me::text then return false; end if;
  select * into c from public.dm_chats where id = split_part(p_name, '/', 1)::bigint and (a = me or b = me);
  if not found then return false; end if;
  if coalesce((select banned or is_anon from public.profiles where id = me), true) then return false; end if;
  if not public._friends(c.a, c.b) or public._blocked(c.a, c.b) then return false; end if;
  return (select count(*) from storage.objects o where o.bucket_id = 'dm' and split_part(o.name, '/', 2) = me::text
            and o.created_at > now() - interval '1 day') < 50;
end $$;

-- Lesen (signierte Links): die zwei Teilnehmer; der Admin nur Dateien gemeldeter Chats
create or replace function public.dm_file_ok(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid(); cid bigint;
begin
  if me is null or coalesce(p_name, '') !~ '^[0-9]{1,18}/' then return false; end if;
  cid := split_part(p_name, '/', 1)::bigint;
  return exists (select 1 from public.dm_chats where id = cid and (a = me or b = me))
      or (public.is_admin() and exists (select 1 from public.dm_reports where chat_id = cid and not resolved));
end $$;

drop policy if exists dm_upload on storage.objects;
create policy dm_upload on storage.objects for insert to authenticated with check (bucket_id = 'dm' and public.dm_upload_ok(name));
drop policy if exists dm_read on storage.objects;
create policy dm_read on storage.objects for select to authenticated using (bucket_id = 'dm' and public.dm_file_ok(name));
drop policy if exists dm_delete on storage.objects;
create policy dm_delete on storage.objects for delete to authenticated
  using (bucket_id = 'dm' and split_part(name, '/', 2) = auth.uid()::text);

-- ---- Täglicher Job (Edge Function dateien-aufraeumen, nur Service-Rolle): Dateien von Chats ohne Nachricht seit 90 Tagen,
-- dazu Dateien ohne Nachricht (Konto gelöscht, Senden abgebrochen; älter als 1 Tag). Die Function löscht sie über die Storage-API
-- (direktes Löschen in storage.objects lässt Supabase nicht zu) und meldet sie mit dm_files_gone zurück.
create or replace function public.dm_cleanup_claim() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into public.job_runs (name, at) values ('dm_cleanup', now())
  on conflict (name) do update set at = now() where public.job_runs.at < now() - interval '1 hour';
  return found;
end $$;

create or replace function public.dm_files_due(p_limit int default 500) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(n), '[]'::jsonb) from (
    select m.file_path n from public.dm_messages m join public.dm_chats c on c.id = m.chat_id
     where m.file_path is not null and not m.file_gone and c.last_at < now() - interval '90 days'
    union
    select o.name from storage.objects o
     where o.bucket_id = 'dm' and o.created_at < now() - interval '1 day'
       and not exists (select 1 from public.dm_messages m where m.file_path = o.name and not m.file_gone)
    limit greatest(1, least(coalesce(p_limit, 500), 1000))) q
$$;

create or replace function public.dm_files_gone(p_paths text[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.dm_messages set file_gone = true, chart = case when chart is null then null else jsonb_build_object('title', chart->>'title') end
   where file_path = any(coalesce(p_paths, '{}')) and not file_gone; -- geteilter Chart: nur der Titel bleibt (04.12.2026)
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public._acct(), public._blocked(uuid, uuid), public._friends(uuid, uuid), public._rel(uuid, uuid),
  public._user_mini(uuid), public._chat(uuid, uuid), public._chat_of(uuid, bigint), public._msg_json(public.dm_messages, uuid),
  public._badge(uuid), public.dm_cleanup_claim(), public.dm_files_due(int), public.dm_files_gone(text[])
  from public, anon, authenticated;
grant execute on function public.handle_check(text), public.handle_set(text), public.user_search(text), public.user_rel(uuid[]),
  public.friend_request(uuid), public.friend_accept(uuid), public.friend_decline(uuid), public.friend_remove(uuid),
  public.user_block(uuid), public.user_unblock(uuid), public.friends_badge(), public.friends_overview(), public.dm_open(uuid),
  public.dm_list(bigint, bigint), public.dm_read(bigint), public.dm_send(bigint, text, text, text, text, int, jsonb),
  public.dm_report(bigint, text, text), public.admin_dm_reports(), public.admin_dm_resolve(bigint),
  public.dm_upload_ok(text), public.dm_file_ok(text), public._handle_ok(text)
  to anon, authenticated;
grant execute on function public.dm_cleanup_claim(), public.dm_files_due(int), public.dm_files_gone(text[]) to service_role;

-- =====================================================================================================================
-- Gesperrte Nutzer (02.12.2026, Lenny): Liste in der Moderation, Verlauf im Profil (nur Admin), Konto löschen
-- =====================================================================================================================
drop policy if exists ban_log_read on public.ban_log;
create policy ban_log_read on public.ban_log for select using (public.is_admin());

-- Sperren von vor dem 02.12.2026 bekommen eine Zeile (Datum aus admin_log, ohne Grund)
insert into public.ban_log (user_id, admin_id, since)
  select p.id, l.admin_id, coalesce(l.created_at, now()) from public.profiles p
  left join lateral (select admin_id, created_at from public.admin_log where action = 'ban' and target = p.id::text order by id desc limit 1) l on true
  where p.banned and not exists (select 1 from public.ban_log b where b.user_id = p.id and b.until is null);

-- Zuletzt benutzter Name (Gäste haben kein Profil-Namen, nur den Namen je Beitrag bzw. Kommentar)
create or replace function public._last_name(u uuid) returns text
language sql stable security definer set search_path = public as $$
  select author_name from (select author_name, created_at from public.posts where author_id = u
    union all select author_name, created_at from public.comments where author_id = u) x order by created_at desc limit 1
$$;
revoke all on function public._last_name(uuid) from public, anon, authenticated;

-- Alle gesperrten Geräte und Konten, zuletzt gesperrt zuerst
create or replace function public.admin_banned() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public._admin();
  return coalesce((select jsonb_agg(x order by x->>'since' desc) from (
    select public._user_json(p.id) || jsonb_build_object('handle', p.handle,
      'since', coalesce(b.since, p.created_at), 'reason', b.reason, 'last_name', public._last_name(p.id)) x
    from public.profiles p
    left join lateral (select since, reason from public.ban_log where user_id = p.id and until is null order by since desc limit 1) b on true
    where p.banned) q), '[]'::jsonb);
end $$;

-- Profil für den Admin: Mitglied samt Sperr-Verlauf (neueste zuerst)
create or replace function public.admin_user(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public._admin();
  return (select public._user_json(p.id) || jsonb_build_object('handle', p.handle, 'last_name', public._last_name(p.id), 'bans', coalesce((select jsonb_agg(
      jsonb_build_object('since', b.since, 'until', b.until, 'reason', b.reason) order by b.since desc) from public.ban_log b where b.user_id = p.id), '[]'::jsonb))
    from public.profiles p where p.id = p_user);
end $$;

-- Eigenes Konto löschen (nur Konten, nicht Gäste). Mit dem Nutzer verschwinden über on delete cascade Profil, Beiträge, Kommentare,
-- Freunde und Privatchats. Bilder im Storage löscht die App vorher über die Storage-API (eigener Ordner).
create or replace function public.account_delete() returns void
language plpgsql security definer set search_path = public, auth as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'not_signed_in'; end if;
  if coalesce((select is_anonymous from auth.users where id = u), true) then raise exception 'need_account'; end if;
  -- Wertungsmeldungen (08.12.2026): Verbindung zum Konto entfernen (user_id per on delete set null, Spamschutz-Schlüssel nur noch als Hash)
  update public.ff_reports set src = 'x:' || md5(src) where src = 'u:' || u::text;
  delete from auth.users where id = u;
end $$;

revoke all on function public.account_delete() from public, anon;
grant execute on function public.admin_banned(), public.admin_user(uuid) to anon, authenticated;
grant execute on function public.account_delete() to authenticated;

-- =====================================================================================================================
-- Push-Mitteilungen (02.12.2026, Lenny). Übersicht und Einrichtung: docs/community.md, Abschnitt „Push-Mitteilungen“.
-- · Nur Konten. Ein Abo je Gerät und Browser (push_subs, Adresse des Push-Dienstes + Schlüssel), Einstellungen je Konto (push_prefs).
--   Lesen nur eigene (RLS), geschrieben wird über die Funktionen unten. Konto löschen entfernt alles (on delete cascade).
-- · Neue Privatnachricht, Freundschaftsanfrage, angenommene Anfrage und Kommentar unter einem eigenen Beitrag legen per Trigger
--   eine Zeile in push_queue an (nur wenn der Empfänger ein Abo hat) und stoßen über pg_net die Edge Function push-senden an.
--   Die Function holt nach 4 Sekunden alles Fällige ab (push_claim: fasst zusammen, prüft Einstellungen, gelesen, Chat offen)
--   und schickt die Mitteilungen. Abgelaufene Abos (404/410) löscht sie (push_gone).
-- · Der Aufruf trägt einen zufälligen Schlüssel aus push_cfg (nur die Datenbank und die Function kennen ihn); ohne ihn tut
--   die Function nichts. Fehlt pg_net oder ist die Function nicht erreichbar, bleibt das Schreiben davon unberührt.
-- =====================================================================================================================
do $$ begin
  create extension if not exists pg_net with schema extensions;
exception when others then raise notice 'pg_net nicht verfügbar: %', sqlerrm;
end $$;

create table if not exists public.push_subs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  endpoint   text not null unique check (char_length(endpoint) between 12 and 1000 and endpoint like 'https://%'),
  p256dh     text not null check (char_length(p256dh) between 40 and 200),
  auth       text not null check (char_length(auth) between 10 and 100),
  device     text check (device is null or char_length(device) <= 40),   -- Handy, Tablet, PC (nur zur Anzeige)
  created_at timestamptz not null default now(),
  last_ok    timestamptz                                                 -- letzte erfolgreiche Zustellung
);
create index if not exists push_subs_user_idx on public.push_subs (user_id);

create table if not exists public.push_prefs (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  dm      boolean not null default true,   -- Privatnachrichten
  req     boolean not null default true,   -- Freundschaftsanfragen und angenommene Anfragen
  reply   boolean not null default true    -- Antworten (Kommentare) auf meine Beiträge
);
alter table public.push_prefs add column if not exists fc boolean not null default true; -- eigene Prognose ausgewertet (05.12.2026)
-- Wochenrückblick „Mein Lernstand“ (05.12.2026): anfangs aus; wk_at = letzter Versand (höchstens einmal je Woche, learn_week_kick)
alter table public.push_prefs add column if not exists wk boolean not null default false;
alter table public.push_prefs add column if not exists wk_at timestamptz;
-- EW-Marathon (09.12.2026): „Neuer EW-Marathon ist live“ montags, anfangs an; mt_at = letzter Versand (marathon_week_kick)
alter table public.push_prefs add column if not exists mt boolean not null default true;
alter table public.push_prefs add column if not exists mt_at timestamptz;

-- „Chat gerade offen“: die App meldet alle 15 Sekunden, solange ein Privatchat sichtbar ist (dm_here); 35 Sekunden gilt er als offen
create table if not exists public.push_here (
  user_id uuid not null references public.profiles(id) on delete cascade,
  chat_id bigint not null references public.dm_chats(id) on delete cascade,
  at      timestamptz,
  primary key (user_id, chat_id)
);

create table if not exists public.push_queue (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,  -- Empfänger
  kind       text not null check (kind in ('dm','req','acc','reply')),
  ref        bigint,                       -- Chat bzw. Beitrag
  actor      uuid,                         -- Absender bzw. Anfragender
  item       bigint,                       -- Nachricht bzw. Kommentar
  created_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index if not exists push_queue_open_idx on public.push_queue (created_at) where claimed_at is null;
-- seit 05.12.2026 auch 'fc' (eigene Prognose ausgewertet; ref = Prognose)
alter table public.push_queue drop constraint if exists push_queue_kind_check;
alter table public.push_queue add constraint push_queue_kind_check check (kind in ('dm','req','acc','reply','fc','wk','ff','mt')); -- wk: Wochenrückblick (05.12.2026), ff: Wertungsmeldung an den Admin (08.12.2026), mt: neuer EW-Marathon (09.12.2026)

create table if not exists public.push_cfg (
  id  int primary key check (id = 1),
  url text not null,   -- Adresse der Edge Function push-senden
  key text not null    -- zufälliger Schlüssel für den Aufruf (bleibt beim erneuten Ausführen gleich)
);
insert into public.push_cfg (id, url, key)
values (1, 'https://yepybpgsnlxfeaqidkqj.supabase.co/functions/v1/push-senden',
        replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (id) do update set url = excluded.url;

alter table public.push_subs  enable row level security;
alter table public.push_prefs enable row level security;
alter table public.push_here  enable row level security;
alter table public.push_queue enable row level security;
alter table public.push_cfg   enable row level security;
revoke all on public.push_subs, public.push_prefs, public.push_here, public.push_queue, public.push_cfg from anon, authenticated;
grant select on public.push_subs, public.push_prefs to authenticated;
drop policy if exists push_subs_read on public.push_subs;
create policy push_subs_read on public.push_subs for select to authenticated using (user_id = auth.uid());
drop policy if exists push_prefs_read on public.push_prefs;
create policy push_prefs_read on public.push_prefs for select to authenticated using (user_id = auth.uid());

-- ---- App: Abo speichern, löschen, Zustand, Einstellungen, Chat offen
-- Abo dieses Geräts speichern. Gehörte die Adresse einem anderen Konto (anderer Nutzer auf demselben Gerät), wechselt sie zu mir.
-- Höchstens 10 Geräte je Konto (das älteste fällt weg).
create or replace function public.push_sub_save(p_endpoint text, p_p256dh text, p_auth text, p_device text default null) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  if coalesce(p_endpoint, '') !~ '^https://[^\s]{8,}$' then raise exception 'bad_sub'; end if;
  insert into public.push_subs (user_id, endpoint, p256dh, auth, device)
  values (me.id, p_endpoint, p_p256dh, p_auth, left(p_device, 40))
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
    device = excluded.device, created_at = now();
  insert into public.push_prefs (user_id) values (me.id) on conflict do nothing;
  delete from public.push_subs where user_id = me.id and id not in (
    select id from public.push_subs where user_id = me.id order by created_at desc limit 10);
end $$;

-- Abo eines Geräts löschen (Mitteilungen aus, Abmelden); p_endpoint null = alle Geräte („Alle Mitteilungen aus“)
create or replace function public.push_sub_delete(p_endpoint text default null) returns int
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); n int;
begin
  if u is null then raise exception 'not_signed_in'; end if;
  delete from public.push_subs where user_id = u and (p_endpoint is null or endpoint = p_endpoint);
  get diagnostics n = row_count;
  return n;
end $$;

-- Zustand für den Konto-Bereich: Abo dieses Geräts, Anzahl Geräte, Einstellungen
create or replace function public.push_state(p_endpoint text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); pr public.push_prefs;
begin
  select * into pr from public.push_prefs where user_id = me.id;
  return jsonb_build_object('on', exists (select 1 from public.push_subs where user_id = me.id and endpoint = p_endpoint),
    'devices', (select count(*) from public.push_subs where user_id = me.id),
    'dm', coalesce(pr.dm, true), 'req', coalesce(pr.req, true), 'reply', coalesce(pr.reply, true), 'fc', coalesce(pr.fc, true), 'wk', coalesce(pr.wk, false), 'mt', coalesce(pr.mt, true));
end $$;

-- p_fc (05.12.2026): Prognose ausgewertet; null = unverändert (ältere App-Versionen schicken nur drei Werte)
-- p_wk (05.12.2026): Wochenrückblick „Mein Lernstand“; null = unverändert
drop function if exists public.push_prefs_set(boolean, boolean, boolean);
-- p_mt (09.12.2026): „Neuer EW-Marathon“ am Montag; null = unverändert
drop function if exists public.push_prefs_set(boolean, boolean, boolean, boolean);
drop function if exists public.push_prefs_set(boolean, boolean, boolean, boolean, boolean);
create or replace function public.push_prefs_set(p_dm boolean, p_req boolean, p_reply boolean, p_fc boolean default null, p_wk boolean default null, p_mt boolean default null) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  insert into public.push_prefs (user_id, dm, req, reply, fc, wk, mt) values (me.id, coalesce(p_dm, true), coalesce(p_req, true), coalesce(p_reply, true), coalesce(p_fc, true), coalesce(p_wk, false), coalesce(p_mt, true))
  on conflict (user_id) do update set dm = excluded.dm, req = excluded.req, reply = excluded.reply, fc = coalesce(p_fc, public.push_prefs.fc),
    wk = coalesce(p_wk, public.push_prefs.wk), mt = coalesce(p_mt, public.push_prefs.mt);
end $$;

-- Privatchat sichtbar (p_on) bzw. verlassen
create or replace function public.dm_here(p_chat bigint, p_on boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); c public.dm_chats := public._chat_of(me.id, p_chat);
begin
  insert into public.push_here (user_id, chat_id, at) values (me.id, c.id, case when p_on then now() end)
  on conflict (user_id, chat_id) do update set at = excluded.at;
end $$;

-- ---- Trigger: Eintrag in die Warteschlange und Edge Function anstoßen (Fehler hier halten das Schreiben nie auf)
create or replace function public._push_add(p_user uuid, p_kind text, p_ref bigint, p_actor uuid, p_item bigint) returns void
language plpgsql security definer set search_path = public as $$
declare cfg public.push_cfg;
begin
  if p_user is null or p_user = p_actor or not exists (select 1 from public.push_subs where user_id = p_user) then return; end if;
  insert into public.push_queue (user_id, kind, ref, actor, item) values (p_user, p_kind, p_ref, p_actor, p_item);
  select * into cfg from public.push_cfg where id = 1;
  begin
    -- pg_net schickt den Aufruf erst nach dem Ende der Transaktion; die Function sieht die Zeile also sicher
    perform net.http_post(url := cfg.url, body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-key', cfg.key), timeout_milliseconds := 3000);
  exception when others then null;
  end;
end $$;

create or replace function public._push_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare x uuid; p public.posts;
begin
  begin
    if tg_table_name = 'dm_messages' then
      select case when c.a = new.sender_id then c.b else c.a end into x from public.dm_chats c where c.id = new.chat_id;
      perform public._push_add(x, 'dm', new.chat_id, new.sender_id, new.id);
    elsif tg_table_name = 'friend_requests' then
      perform public._push_add(new.to_id, 'req', null, new.from_id, null);
    elsif tg_table_name = 'friendships' then
      -- wer die Freundschaft auslöst (annimmt bzw. gegenseitig anfragt), bekommt nichts; der andere „hat deine Anfrage angenommen“
      x := auth.uid();
      if x = new.a then perform public._push_add(new.b, 'acc', null, x, null);
      elsif x = new.b then perform public._push_add(new.a, 'acc', null, x, null); end if;
    elsif tg_table_name = 'comments' then
      select * into p from public.posts where id = new.post_id;
      if found and not exists (select 1 from public.profiles where id = p.author_id and is_anon) then
        perform public._push_add(p.author_id, 'reply', new.post_id, new.author_id, new.id);
      end if;
    end if;
  exception when others then null;
  end;
  return null;
end $$;

drop trigger if exists push_dm on public.dm_messages;
create trigger push_dm after insert on public.dm_messages for each row execute function public._push_trg();
drop trigger if exists push_req on public.friend_requests;
create trigger push_req after insert on public.friend_requests for each row execute function public._push_trg();
drop trigger if exists push_acc on public.friendships;
create trigger push_acc after insert on public.friendships for each row execute function public._push_trg();
drop trigger if exists push_reply on public.comments;
create trigger push_reply after insert on public.comments for each row execute function public._push_trg();

-- ---- Edge Function push-senden (nur Service-Rolle, mit Schlüssel aus push_cfg)
-- Holt alle Einträge ab, die mindestens 4 Sekunden alt sind (so werden schnelle Folgen zusammengefasst), und liefert je Empfänger und
-- Chat bzw. Beitrag eine Mitteilung mit den Abos. Weggelassen wird: Einstellung aus, Nachricht schon gelesen bzw. Chat gerade offen,
-- Blockierung, Anfrage schon erledigt, Kommentar gelöscht oder ausgeblendet. wait = Sekunden bis zum nächsten fälligen Eintrag.
-- Seit 09.12.2026 mit lang (Sprache des Empfängers, _user_lang, Abschnitt „Lernfortschritt im Konto“) und ev (Ereignis einer Privatnachricht:
-- geteilte Prognose bzw. Chart).
create or replace function public.push_claim(p_key text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare items jsonb; w numeric;
begin
  if p_key is null or p_key is distinct from (select key from public.push_cfg where id = 1) then raise exception 'bad_key'; end if;
  delete from public.push_queue where created_at < now() - interval '1 day';
  with c as (
    update public.push_queue q set claimed_at = now()
    where q.id in (select id from public.push_queue where claimed_at is null and created_at <= now() - interval '4 seconds' for update skip locked)
    returning q.*),
  live as (
    select c.* from c
    where (c.kind <> 'req' or exists (select 1 from public.friend_requests r where r.from_id = c.actor and r.to_id = c.user_id))
      and (c.kind <> 'acc' or public._friends(c.user_id, c.actor))
      and (c.kind <> 'reply' or exists (select 1 from public.comments m where m.id = c.item and not m.hidden))
      and (c.kind <> 'dm' or not public._blocked(c.user_id, c.actor))
      and (c.kind <> 'fc' or exists (select 1 from public.forecasts f where f.id = c.ref and f.status <> 'open'))
      -- Wertungsmeldung (08.12.2026): nur an Admins und nur, solange sie nicht erledigt ist
      and (c.kind <> 'ff' or (exists (select 1 from public.profiles p where p.id = c.user_id and p.is_admin)
                              and exists (select 1 from public.ff_reports r where r.id = c.ref and r.done_at is null)))),
  g as (
    select user_id, kind, ref, count(*) n, count(distinct actor) actors, max(item) item,
      (array_agg(actor order by id desc))[1] actor
    from live group by user_id, kind, ref),
  x as (
    select g.*, pr.dm, pr.req, pr.reply, pr.fc, pr.wk, pr.mt, ch.a, ch.b, ch.a_read, ch.b_read, h.at here_at
    from g
    left join public.push_prefs pr on pr.user_id = g.user_id
    left join public.dm_chats ch on g.kind = 'dm' and ch.id = g.ref
    left join public.push_here h on g.kind = 'dm' and h.user_id = g.user_id and h.chat_id = g.ref)
  select coalesce(jsonb_agg(it), '[]'::jsonb) into items from (
    select jsonb_build_object('kind', x.kind, 'ref', x.ref, 'n', x.n, 'actors', x.actors,
      'actor', (select coalesce('@' || p.handle, p.name) from public.profiles p where p.id = x.actor),
      'unread', case when x.kind = 'dm' then (select count(*) from public.dm_messages m where m.chat_id = x.ref and m.sender_id <> x.user_id
                  and m.id > case when x.a = x.user_id then x.a_read else x.b_read end) end,
      'body', case when x.kind = 'dm' then (select left(m.body, 160) from public.dm_messages m where m.id = x.item)
                   when x.kind = 'reply' then (select left(m.body, 160) from public.comments m where m.id = x.item) end,
      'file', case when x.kind = 'dm' then (select m.file_type from public.dm_messages m where m.id = x.item) end,
      'who', case when x.kind = 'reply' then (select m.author_name from public.comments m where m.id = x.item) end,
      'title', case when x.kind = 'reply' then (select left(p.title, 80) from public.posts p where p.id = x.ref) end,
      'chat', case when x.kind = 'acc' then public._chat(x.user_id, x.actor) end,
      'fc', case when x.kind = 'fc' then (select jsonb_build_object('symbol', f.symbol, 'market', f.market, 'status', f.status, 'post', f.post_id, 'private', f.private,
                                                 'target', f.target, 'inval', f.inval) -- Werte für den Text mit Währung (05.12.2026)
                                          from public.forecasts f where f.id = x.ref) end,
      -- Wochenrückblick (05.12.2026): Runden seit Montag (Berlin) und in der Vorwoche, davon beim 1. Versuch richtig, meistgeübtes Muster; ohne eigene Charts
      'wk', case when x.kind = 'wk' then (select jsonb_build_object('n', count(*) filter (where l.at >= w.a), 'prev', count(*) filter (where l.at < w.a),
                   'e', count(*) filter (where l.at >= w.a and l.data ->> 'r' = 'e'),
                   'top', (select l2.data ->> 'p' from public.learn_results l2 where l2.user_id = x.user_id and l2.at >= w.a and coalesce(l2.data ->> 'm', '') <> 'own'
                           group by 1 order by count(*) desc, 1 limit 1))
                 from (select (date_trunc('week', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin') a) w
                 left join public.learn_results l on l.user_id = x.user_id and l.at >= w.a - interval '7 days' and coalesce(l.data ->> 'm', '') <> 'own'
                 group by w.a) end,
      'mt', case when x.kind = 'mt' then public._mt_week() end, -- neuer EW-Marathon: Woche '2026-W51' (09.12.2026)
      'lang', public._user_lang(x.user_id), -- Sprache des Empfängers (09.12.2026)
      'ev', case when x.kind = 'dm' then (select case when m.fc is not null then jsonb_build_object('typ', 'prognose', 'symbol', m.fc->>'symbol', 'dir', m.fc->>'dir')
                                                      when m.chart is not null then jsonb_build_object('typ', 'chart') end
                                          from public.dm_messages m where m.id = x.item) end, -- Ereignis statt fertigem Satz (09.12.2026)
      'ff', case when x.kind = 'ff' then (select jsonb_build_object('answer', left(r.answer, 120), 'pattern', r.pattern, 'rule', r.rule)
                                          from public.ff_reports r where r.id = x.ref) end, -- Wertungsmeldung (08.12.2026)
      'subs', (select jsonb_agg(jsonb_build_object('id', s.id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
               from public.push_subs s where s.user_id = x.user_id)) it
    from x
    where exists (select 1 from public.push_subs s where s.user_id = x.user_id)
      and case x.kind when 'dm' then coalesce(x.dm, true) when 'reply' then coalesce(x.reply, true) when 'fc' then coalesce(x.fc, true) when 'wk' then coalesce(x.wk, false) when 'mt' then coalesce(x.mt, true) when 'ff' then true else coalesce(x.req, true) end
      and (x.kind <> 'dm' or (
            x.item > case when x.a = x.user_id then x.a_read else x.b_read end          -- noch nicht gelesen
        and (x.here_at is null or x.here_at < now() - interval '35 seconds')))        -- Chat nicht gerade offen
  ) q;
  select extract(epoch from (min(created_at) + interval '4 seconds' - now())) into w from public.push_queue where claimed_at is null;
  return jsonb_build_object('items', items, 'wait', case when w is null then null else greatest(w, 0.2) end);
end $$;

-- Ergebnis der Zustellung: abgelaufene Abos (404/410) löschen, erfolgreiche merken
create or replace function public.push_gone(p_key text, p_gone bigint[], p_ok bigint[] default '{}') returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_key is null or p_key is distinct from (select key from public.push_cfg where id = 1) then raise exception 'bad_key'; end if;
  update public.push_subs set last_ok = now() where id = any(coalesce(p_ok, '{}'));
  delete from public.push_subs where id = any(coalesce(p_gone, '{}'));
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public._push_add(uuid, text, bigint, uuid, bigint), public._push_trg(), public.push_claim(text),
  public.push_gone(text, bigint[], bigint[]) from public, anon, authenticated;
grant execute on function public.push_claim(text), public.push_gone(text, bigint[], bigint[]) to service_role;
revoke all on function public.push_sub_save(text, text, text, text), public.push_sub_delete(text), public.push_state(text),
  public.push_prefs_set(boolean, boolean, boolean, boolean, boolean, boolean), public.dm_here(bigint, boolean) from public, anon;
grant execute on function public.push_sub_save(text, text, text, text), public.push_sub_delete(text), public.push_state(text),
  public.push_prefs_set(boolean, boolean, boolean, boolean, boolean, boolean), public.dm_here(bigint, boolean) to authenticated;

-- =====================================================================================================================
-- Lernfortschritt im Konto (03.12.2026, Lenny): Level/Punkte/Serie (progress), Ränge (ranks), Tagesaufgabe (daily), Rangaufstiege (rankNew),
-- Quiz (quiz ohne rep). Nur Konten, Gäste speichern nur im Browser. Zusammenführen pro Wert: der höhere Stand gilt (_jmax), so geht bei zwei
-- Geräten nie Fortschritt verloren. Modus: merge = alles höher (erste Anmeldung auf einem Gerät), save = wie merge, aber die Serie von diesem
-- Gerät (eine Serie darf enden), pull = wie merge, aber die Serie vom Server (Start der App), reset = ersetzen (Fortschritt zurücksetzen).
-- =====================================================================================================================
create table if not exists public.progress (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security; -- keine Regeln: nur über progress_save

-- Zwei Stände zusammenführen: Zahlen das Maximum, ja/nein oder, Texte der größere (Datum JJJJ-MM-TT), Objekte je Schlüssel; Objekte mit
-- verschiedenem 'date' (Tagesaufgabe eines Tages) als Ganzes das neuere; Listen die längere.
create or replace function public._jmax(a jsonb, b jsonb) returns jsonb
language plpgsql immutable set search_path = public as $$
declare k text; r jsonb; ta text := jsonb_typeof(a); tb text := jsonb_typeof(b);
begin
  if a is null or ta = 'null' then return b; end if;
  if b is null or tb = 'null' then return a; end if;
  if ta <> tb then return b; end if;
  if ta = 'number' then return case when (a #>> '{}')::numeric >= (b #>> '{}')::numeric then a else b end; end if;
  if ta = 'boolean' then return to_jsonb((a #>> '{}')::boolean or (b #>> '{}')::boolean); end if;
  if ta = 'string' then return case when a #>> '{}' >= b #>> '{}' then a else b end; end if;
  if ta = 'array' then return case when jsonb_array_length(a) >= jsonb_array_length(b) then a else b end; end if;
  if a ? 'date' and b ? 'date' and a ->> 'date' is distinct from b ->> 'date' then
    return case when coalesce(a ->> 'date', '') > coalesce(b ->> 'date', '') then a else b end;
  end if;
  r := a;
  for k in select jsonb_object_keys(b) loop r := jsonb_set(r, array[k], public._jmax(a -> k, b -> k), true); end loop;
  return r;
end $$;

create or replace function public.progress_save(p_data jsonb, p_mode text default 'save') returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); old jsonb; had boolean; n jsonb;
begin
  if me.is_anon then raise exception 'need_account'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or char_length(p_data::text) > 60000 then raise exception 'bad_data'; end if;
  if p_mode not in ('merge','save','pull','reset') then raise exception 'bad_mode'; end if;
  select data into old from public.progress where user_id = me.id for update;
  had := found and old <> '{}'::jsonb;
  if p_mode = 'reset' or not had then n := p_data;
  else
    n := public._jmax(old, p_data);
    if p_mode = 'save' and p_data #> '{progress,streak}' is not null then n := jsonb_set(n, '{progress,streak}', p_data #> '{progress,streak}');
    elsif p_mode = 'pull' and old #> '{progress,streak}' is not null then n := jsonb_set(n, '{progress,streak}', old #> '{progress,streak}');
    end if;
  end if;
  n := (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(n) e where e.key in ('progress','ranks','daily','rankNew','quiz','lang','einstieg')); -- 'lang': Sprachwahl (08.12.2026); 'einstieg': Einstufung beim ersten Besuch (20.12.2026)
  insert into public.progress (user_id, data, updated_at) values (me.id, n, now())
  on conflict (user_id) do update set data = excluded.data, updated_at = now();
  return jsonb_build_object('data', n, 'had', had);
end $$;
revoke all on function public._jmax(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.progress_save(jsonb, text) from public, anon;
grant execute on function public.progress_save(jsonb, text) to authenticated;

-- Sprache eines Kontos (09.12.2026, Lenny): Sprachwahl aus dem Fortschritt (data.lang = {de, en: Zeitpunkt}, die jüngere gilt, wie sprWahl in
-- js/sprache.js). Gäste, Konten ohne Wahl bzw. ohne Fortschritt: Deutsch. Genutzt für Push-Mitteilungen (push_claim) und als Rückfall der
-- Textsprache beim Absenden (_text_lang, Abschnitt „Übersetzen“).
create or replace function public._user_lang(p_user uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when coalesce((d #>> '{lang,en}')::numeric, 0) > coalesce((d #>> '{lang,de}')::numeric, 0) then 'en' else 'de' end
  from (select (select data from public.progress where user_id = p_user) d) x
$$;
revoke all on function public._user_lang(uuid) from public, anon, authenticated;

-- =====================================================================================================================
-- Chart-Galerie „Meine Charts“, Teilen und Gegenzählungen (04.12.2026, Lenny). Übersicht: docs/community.md, Abschnitt „Chart-Galerie“.
-- · Nur Konten. Höchstens 50 Charts je Konto (limit_charts). Lesen nur eigene (RLS), geschrieben wird nur über die Funktionen unten.
-- · Bilder im privaten Bucket „charts“ (<Nutzer-ID>/<Datei>, höchstens 400 KB, JPEG/PNG/WebP); lesen nur der Besitzer (signierte Links).
-- · Teilen ist immer eine Kopie (Momentaufnahme): an Freunde über dm_send(p_chart) mit dem Bild als Datei im Bucket dm (90-Tage-Regel der
--   Privatchats), als Beitrag über post_create + post_count_set (Bild im Bucket community). Spätere Änderungen in der Galerie ändern Geteiltes nicht.
-- · Gegenzählungen (post_counts, Tabelle oben): eine eigene Zählung auf dem Bild eines Beitrags mit Zählung; counter_set kopiert sie aus einem
--   eigenen Chart, der als Gegenzählung zu diesem Beitrag angelegt wurde (charts.counter_post). Löschen: eigene oder Admin; Melden wie Kommentare.
-- =====================================================================================================================
alter table public.charts      enable row level security;
alter table public.post_counts enable row level security;
revoke all on public.charts, public.post_counts from anon, authenticated;
grant select on public.charts to authenticated;
grant select on public.post_counts to anon, authenticated;
drop policy if exists charts_read on public.charts;
create policy charts_read on public.charts for select to authenticated using (user_id = auth.uid());
drop policy if exists post_counts_read on public.post_counts;
create policy post_counts_read on public.post_counts for select using (not hidden or author_id = auth.uid() or public.is_admin());

create or replace function public._chart_json(c public.charts, p_full boolean) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', c.id, 'title', c.title, 'image', c.image_path, 'count', c.count_data, 'check_state', c.check_state,
    'tmpl_by', c.tmpl_by, 'origin_kind', c.origin_kind, 'origin_id', c.origin_id, 'origin_title', c.origin_title, 'counter_post', c.counter_post,
    'created_at', c.created_at, 'updated_at', c.updated_at, 'has_path', c.path_data is not null)
    || case when p_full then jsonb_build_object('path', c.path_data, 'tmpl', c.tmpl_data) else '{}'::jsonb end
$$;

-- Galerie: alle eigenen Charts, zuletzt geändert zuerst (ohne Verlauf und Vorlage)
create or replace function public.chart_list() returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  return jsonb_build_object('max', 50, 'list', coalesce((select jsonb_agg(public._chart_json(c, false) order by c.updated_at desc, c.id desc)
    from public.charts c where c.user_id = me.id), '[]'::jsonb));
end $$;

-- Ein eigener Chart ganz (zum Öffnen und Teilen)
create or replace function public.chart_get(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); c public.charts;
begin
  select * into c from public.charts where id = p_id and user_id = me.id;
  if not found then raise exception 'no_chart'; end if;
  return public._chart_json(c, true);
end $$;

-- Speichern: p_id null = neu anlegen (höchstens 50, Bild vorher in den eigenen Ordner des Buckets charts hochgeladen), sonst Zählung, Verlauf und
-- Prüfergebnis des eigenen Charts ersetzen (Titel nur, wenn angegeben). Ergebnis {id, n = Anzahl Charts}.
create or replace function public.chart_save(p_id bigint, p_title text, p_image text, p_count jsonb, p_path jsonb, p_state text,
  p_tmpl jsonb default null, p_tmpl_by text default null, p_origin_kind text default null, p_origin_id bigint default null,
  p_origin_title text default null, p_counter_post bigint default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); c public.charts; n int; t text := left(btrim(coalesce(p_title, '')), 80);
begin
  if p_count is null or not public._count_ok(p_count) or char_length(p_count::text) > 60000 then raise exception 'bad_data'; end if;
  if p_path is not null and (jsonb_typeof(p_path) <> 'object' or char_length(p_path::text) > 200000) then raise exception 'bad_data'; end if;
  if p_state is not null and p_state not in ('ok','warn','bad') then raise exception 'bad_data'; end if;
  if p_id is not null then
    select * into c from public.charts where id = p_id and user_id = me.id for update;
    if not found then raise exception 'no_chart'; end if;
    update public.charts set count_data = p_count, path_data = coalesce(p_path, path_data), check_state = p_state,
      title = case when t = '' then title else t end, updated_at = now() where id = c.id;
    select count(*) into n from public.charts where user_id = me.id;
    return jsonb_build_object('id', c.id, 'n', n);
  end if;
  if t = '' then raise exception 'need_title'; end if;
  perform 1 from public.profiles where id = me.id for update; -- gleichzeitiges Speichern zählt nacheinander
  select count(*) into n from public.charts where user_id = me.id;
  if n >= 50 then raise exception 'limit_charts'; end if;
  if p_image is null or p_image not like me.id::text || '/%'
     or not exists (select 1 from storage.objects o where o.bucket_id = 'charts' and o.name = p_image)
     or exists (select 1 from public.charts x where x.image_path = p_image) then raise exception 'bad_image'; end if;
  if p_tmpl is not null and (not public._count_ok(p_tmpl) or char_length(p_tmpl::text) > 60000) then raise exception 'bad_data'; end if;
  if p_origin_kind is not null and p_origin_kind not in ('dm','post','counter') then raise exception 'bad_data'; end if;
  if p_counter_post is not null and not exists (select 1 from public.posts where id = p_counter_post and kind = 'count' and count_data is not null)
    then raise exception 'no_post'; end if;
  insert into public.charts (user_id, title, image_path, count_data, path_data, check_state, tmpl_data, tmpl_by, origin_kind, origin_id, origin_title, counter_post)
  values (me.id, t, p_image, p_count, p_path, p_state, p_tmpl, left(nullif(btrim(p_tmpl_by), ''), 40), p_origin_kind, p_origin_id,
          left(nullif(btrim(p_origin_title), ''), 120), p_counter_post)
  returning * into c;
  return jsonb_build_object('id', c.id, 'n', n + 1);
end $$;

create or replace function public.chart_rename(p_id bigint, p_title text) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); t text := left(btrim(coalesce(p_title, '')), 80);
begin
  if t = '' then raise exception 'need_title'; end if;
  update public.charts set title = t, updated_at = now() where id = p_id and user_id = me.id;
  if not found then raise exception 'no_chart'; end if;
end $$;

-- Löschen: gibt den Bildpfad zurück (die Datei löscht der Browser über die Storage-API, wie bei Beiträgen)
create or replace function public.chart_delete(p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); c public.charts;
begin
  delete from public.charts where id = p_id and user_id = me.id returning * into c;
  if not found then raise exception 'no_chart'; end if;
  return c.image_path;
end $$;

-- Gegenzählung an einen Beitrag hängen bzw. ersetzen (je Konto und Beitrag eine). Zählung aus dem eigenen Chart p_chart, der als Gegenzählung zu
-- diesem Beitrag angelegt wurde; gleiches Bild (Breite/Höhe), mindestens ein Punkt, Rechte des Chats wie beim Kommentieren, zählt beim ersten Mal
-- als Kommentar (Tageslimit).
create or replace function public.counter_set(p_post bigint, p_chart bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); p public.posts; c public.charts; kid bigint;
begin
  select * into p from public.posts where id = p_post and (not hidden or public.is_admin());
  if not found then raise exception 'no_post'; end if;
  if p.kind <> 'count' or p.count_data is null or p.image_path is null then raise exception 'not_allowed'; end if;
  perform public._may_write(me, p.channel_id);
  select * into c from public.charts where id = p_chart and user_id = me.id;
  if not found then raise exception 'no_chart'; end if;
  if c.counter_post is distinct from p_post then raise exception 'not_allowed'; end if;
  if jsonb_typeof(c.count_data->'pts') <> 'array' or jsonb_array_length(c.count_data->'pts') = 0 then raise exception 'need_points'; end if;
  if (c.count_data->>'w') is distinct from (p.count_data->>'w') or (c.count_data->>'h') is distinct from (p.count_data->>'h') then raise exception 'bad_data'; end if;
  if not public._count_ok(c.count_data) or char_length(c.count_data::text) > 60000 then raise exception 'bad_data'; end if; -- Aufbau auch hier: der Chart kann älter sein als die Prüfung in chart_save
  if public.has_link(c.count_data::text) then raise exception 'no_links'; end if;
  if not exists (select 1 from public.post_counts where post_id = p_post and author_id = me.id) then
    perform public._count(me.id, 'comment', 100);
  end if;
  insert into public.post_counts (post_id, author_id, count_data, check_state) values (p_post, me.id, c.count_data, c.check_state)
  on conflict (post_id, author_id) do update set count_data = excluded.count_data, check_state = excluded.check_state, updated_at = now()
  returning id into kid;
  return kid;
end $$;

create or replace function public.counter_delete(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); k public.post_counts;
begin
  select * into k from public.post_counts where id = p_id;
  if not found then raise exception 'no_counter'; end if;
  if k.author_id <> me.id and not public.is_admin() then raise exception 'not_allowed'; end if;
  delete from public.reports where target_type = 'counter' and target_id = p_id;
  delete from public.post_counts where id = p_id;
  if k.author_id <> me.id then
    insert into public.admin_log (admin_id, action, target) values (me.id, 'counter_delete', p_id::text || ' zu Beitrag ' || k.post_id);
  end if;
end $$;

-- Bilder der Galerie: privater Bucket „charts“
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('charts', 'charts', false, 409600, array['image/jpeg','image/webp','image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Hochladen: nur Konten, nicht gesperrt, eigener Ordner, höchstens 55 Dateien im Ordner (50 Charts + Reste abgebrochener Speicherungen), 100 am Tag
create or replace function public.chart_upload_ok(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and split_part(coalesce(p_name, ''), '/', 1) = auth.uid()::text
     and not coalesce((select banned or is_anon from public.profiles where id = auth.uid()), true)
     and (select count(*) from storage.objects o where o.bucket_id = 'charts' and o.name like auth.uid()::text || '/%') < 55
     and (select count(*) from storage.objects o where o.bucket_id = 'charts' and o.name like auth.uid()::text || '/%'
            and o.created_at > now() - interval '1 day') < 100
$$;

drop policy if exists charts_files_upload on storage.objects;
create policy charts_files_upload on storage.objects for insert to authenticated with check (bucket_id = 'charts' and public.chart_upload_ok(name));
drop policy if exists charts_files_read on storage.objects;
create policy charts_files_read on storage.objects for select to authenticated
  using (bucket_id = 'charts' and split_part(name, '/', 1) = auth.uid()::text);
drop policy if exists charts_files_delete on storage.objects;
create policy charts_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'charts' and split_part(name, '/', 1) = auth.uid()::text);

revoke all on function public._chart_json(public.charts, boolean) from public, anon, authenticated;
grant execute on function public.chart_list(), public.chart_get(bigint),
  public.chart_save(bigint, text, text, jsonb, jsonb, text, jsonb, text, text, bigint, text, bigint), public.chart_rename(bigint, text),
  public.chart_delete(bigint), public.counter_set(bigint, bigint), public.counter_delete(bigint), public.chart_upload_ok(text)
  to anon, authenticated;

-- =====================================================================================================================
-- Ungelesen je Chat (seit 04.12.2026, Lenny): Die Zahl neben einem Chat = Beiträge und Gegenzählungen anderer seit dem letzten Besuch dieses
-- Chats. Konten speichern den letzten Besuch je Chat hier (stimmt auf allen Geräten), Gäste nur im Browser (localStorage waveChecker.commSeen,
-- als p_seen mitgeschickt). Ein Chat ohne bekannten Besuch zählt ab dem ersten Start der Community auf diesem Gerät (p_init; beim allerersten Mal
-- ist nichts neu). Der erste Start ist kein Besuch: Er überdeckt nie den Stand im Konto (sonst wäre auf einem neuen Gerät nach der Anmeldung alles gelesen).
-- =====================================================================================================================
create table if not exists public.channel_seen (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  channel_id text not null references public.channels(id) on delete cascade,
  seen_at    timestamptz not null default now(),
  primary key (user_id, channel_id)
);
alter table public.channel_seen enable row level security; -- keine Regeln: nur über channel_unread / channel_seen_set
create index if not exists post_counts_post_idx on public.post_counts (post_id, created_at);

-- Zeitpunkt aus dem Browser lesen (ungültig = null, Zukunft = jetzt; least/greatest übergehen null, darum hier)
create or replace function public._seen_ts(v text) returns timestamptz
language plpgsql stable set search_path = public as $$
begin
  return case when v is null then null else least(v::timestamptz, now()) end;
exception when others then return null;
end $$;

-- p_seen = {Chat: Zeitpunkt des letzten Besuchs} aus dem Browser, p_init = erster Start auf dem Gerät. Ergebnis {u: {Chat: Anzahl ungelesen},
-- seen: {Chat: Besuch} (nur echte Besuche bzw. der Stand im Konto, den der Browser übernimmt), init: jetzt (für den ersten Start)}.
-- Konten: je Chat der spätere Zeitpunkt aus Browser und Konto, gespeichert im Konto.
drop function if exists public.channel_unread(jsonb);
create or replace function public.channel_unread(p_seen jsonb default null, p_init text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); acct boolean; c record; s timestamptz; v timestamptz; n int; ru jsonb := '{}'::jsonb; rs jsonb := '{}'::jsonb;
begin
  acct := u is not null and not coalesce((select is_anon from public.profiles where id = u), true);
  if jsonb_typeof(p_seen) is distinct from 'object' then p_seen := '{}'::jsonb; end if;
  for c in select id from public.channels order by sort loop
    v := public._seen_ts(p_seen->>c.id);
    if acct then v := greatest(v, (select seen_at from public.channel_seen where user_id = u and channel_id = c.id)); end if;
    s := coalesce(v, public._seen_ts(p_init), now());
    if acct then
      insert into public.channel_seen (user_id, channel_id, seen_at) values (u, c.id, s)
      on conflict (user_id, channel_id) do update set seen_at = greatest(public.channel_seen.seen_at, excluded.seen_at);
    end if;
    select (select count(*) from public.posts p where p.channel_id = c.id and not p.hidden and p.created_at > s
              and p.author_id is distinct from u)
         + (select count(*) from public.post_counts k join public.posts p on p.id = k.post_id
             where p.channel_id = c.id and not p.hidden and not k.hidden and k.created_at > s and k.author_id is distinct from u)
      into n;
    if n > 0 then ru := ru || jsonb_build_object(c.id, n); end if;
    if acct or v is not null then rs := rs || jsonb_build_object(c.id, s); end if;
  end loop;
  return jsonb_build_object('u', ru, 'seen', rs, 'init', now());
end $$;

-- Chat geöffnet: Zähler auf 0. Gibt den Zeitpunkt des Servers zurück (der Browser merkt ihn sich); Konten speichern ihn im Konto.
create or replace function public.channel_seen_set(p_channel text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); t timestamptz := now();
begin
  if not exists (select 1 from public.channels where id = p_channel) then raise exception 'no_channel'; end if;
  if u is not null and not coalesce((select is_anon from public.profiles where id = u), true) then
    insert into public.channel_seen (user_id, channel_id, seen_at) values (u, p_channel, t)
    on conflict (user_id, channel_id) do update set seen_at = greatest(public.channel_seen.seen_at, excluded.seen_at);
  end if;
  return to_jsonb(t);
end $$;

revoke all on function public._seen_ts(text) from public, anon, authenticated;
grant execute on function public.channel_unread(jsonb, text), public.channel_seen_set(text) to anon, authenticated;

-- =====================================================================================================================
-- Prognosen mit automatischer Auswertung und Trefferquote (05.12.2026, Lenny). Übersicht und Einrichtung: docs/community.md, Abschnitt „Prognosen“.
-- · Nur Konten, nur in # Aktien und # Crypto (Allgemein und Gold+). Angelegt wird ein Beitrag mit Prognose ausschließlich über die Edge Function
--   prognosen (Aktion create): Sie fragt den aktuellen Kurs bei der Kursquelle ab und ruft forecast_post_create als Service-Rolle auf. So kann
--   niemand einen erfundenen Startkurs speichern. Symbol, Richtung, Ziel, Invalidierung und Frist lassen sich danach nicht mehr ändern
--   (es gibt keine Funktion dafür; RLS ohne Regeln = kein direkter Zugriff).
-- · Auswertung: dieselbe Edge Function (Aktion run, per pg_cron nach US-Börsenschluss) holt mit fc_due die offenen Prognosen je Symbol (jedes
--   Symbol einmal pro Lauf), prüft die Tageskerzen seit checked_to und schreibt mit fc_save das Ergebnis. Statuswechsel → Push an den Verfasser.
-- · Löscht der Verfasser den Beitrag einer offenen Prognose, bleibt sie als „zurückgezogen“ in der Statistik (post_delete).
-- · Trefferquote je Zeitraum: kurz (1 Woche, 1 Monat), mittel (3, 6 Monate), lang (1, 2 Jahre); forecast_stats für alle lesbar.
-- =====================================================================================================================
create table if not exists public.forecasts (
  id             bigint generated always as identity primary key,
  post_id        bigint references public.posts(id) on delete set null,     -- null = Beitrag gelöscht
  user_id        uuid not null references public.profiles(id) on delete cascade,
  channel_id     text not null references public.channels(id),
  symbol         text not null check (symbol ~ '^[A-Z0-9.]{1,16}$'),          -- Anzeige, z. B. BTCUSD, AAPL, EURUSD
  market         text not null check (market in ('crypto','us','fx')),
  source         text not null check (source ~ '^[a-z0-9]{2,20}$'),          -- Kursquelle, z. B. binance, twelvedata
  src_symbol     text not null check (char_length(src_symbol) between 1 and 30), -- Symbol bei der Quelle, z. B. BTCUSDT, EUR/USD
  name           text check (name is null or char_length(name) <= 80),
  dir            text not null check (dir in ('up','down')),
  start_price    numeric not null check (start_price > 0 and start_price < 1e12),
  target         numeric not null check (target > 0 and target < 1e12),
  inval          numeric not null check (inval > 0 and inval < 1e12),
  horizon        text not null check (horizon in ('1w','1m','3m','6m','1y','2y')),
  created_at     timestamptz not null default now(),
  until          timestamptz not null,                                         -- Frist
  status         text not null default 'open' check (status in ('open','hit','invalid','expired','unclear','withdrawn')),
  resolved_at    timestamptz,
  resolved_price numeric,
  checked_to     timestamptz not null default now(),                           -- bis hierhin ohne Treffer geprüft
  checked_at     timestamptz,                                                  -- letzter Lauf
  constraint forecasts_order check ((dir = 'up' and target > start_price and start_price > inval)
                                 or (dir = 'down' and target < start_price and start_price < inval))
);
create unique index if not exists forecasts_post_uniq on public.forecasts (post_id) where post_id is not null;
create index if not exists forecasts_open_idx on public.forecasts (source, src_symbol) where status = 'open';
create index if not exists forecasts_user_idx on public.forecasts (user_id);
-- ---- Private Prognosen (05.12.2026 abends, Lenny): in „Meine Charts & Prognosen“ angelegt, nur für den Verfasser sichtbar, genauso ausgewertet.
-- private = beim Erstellen privat (bleibt true, auch wenn sie später geteilt wird; zählt nie für die öffentliche Trefferquote). Später als Beitrag
-- geteilt: post_id, shared_at, shared_status (Status beim Teilen). Gelöscht: hidden_at (offene zählen dann als „zurückgezogen“, ausgewertete behalten
-- ihr Ergebnis). Schalter im Konto: fc_priv = Trefferquote inkl. privater Prognosen im Profil zeigen (Wiedereinschalten erst 30 Tage nach fc_priv_off).
alter table public.forecasts alter column channel_id drop not null;
alter table public.forecasts add column if not exists private boolean not null default false;
alter table public.forecasts add column if not exists note text check (note is null or char_length(note) <= 500);
alter table public.forecasts add column if not exists chart_id bigint references public.charts(id) on delete set null;
alter table public.forecasts add column if not exists shared_at timestamptz;
alter table public.forecasts add column if not exists shared_status text;
alter table public.forecasts add column if not exists hidden_at timestamptz;
alter table public.profiles add column if not exists fc_priv boolean not null default false;
alter table public.profiles add column if not exists fc_priv_off timestamptz;

-- Zwischenspeicher der Edge Function (Kurse 60 s, Symbolsuche 7 Tage, Symbolliste Binance 1 Tag) und Abfragezähler je Quelle (Tag/Minute)
create table if not exists public.fc_cache (k text primary key, v jsonb not null, at timestamptz not null default now());
create table if not exists public.fc_rate (source text not null, slot text not null, n int not null default 0, at timestamptz not null default now(),
  primary key (source, slot));
-- Adresse und Schlüssel für den Aufruf der Auswertung durch pg_cron (wie push_cfg; nur die Datenbank und die Function kennen ihn)
create table if not exists public.fc_cfg (id int primary key check (id = 1), url text not null, key text not null);
insert into public.fc_cfg (id, url, key)
values (1, 'https://yepybpgsnlxfeaqidkqj.supabase.co/functions/v1/prognosen',
        replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (id) do update set url = excluded.url;

alter table public.forecasts enable row level security; -- keine Regeln: nur über die Funktionen
alter table public.fc_cache  enable row level security;
alter table public.fc_rate   enable row level security;
alter table public.fc_cfg    enable row level security;
revoke all on public.forecasts, public.fc_cache, public.fc_rate, public.fc_cfg from anon, authenticated;

-- Zeitraum der Trefferquote
create or replace function public._fc_period(h text) returns text
language sql immutable as $$ select case when h in ('1w','1m') then 'kurz' when h in ('3m','6m') then 'mittel' else 'lang' end $$;
create or replace function public._fc_interval(h text) returns interval
language sql immutable as $$
  select case h when '1w' then interval '7 days' when '1m' then interval '1 month' when '3m' then interval '3 months'
                when '6m' then interval '6 months' when '1y' then interval '1 year' when '2y' then interval '2 years' end
$$;
-- Prognose als JSON für den Kasten im Beitrag (ohne Kursquelle, ohne Live-Kurse)
create or replace function public._fc_json(f public.forecasts) returns jsonb
language sql stable as $$
  select jsonb_build_object('id', f.id, 'symbol', f.symbol, 'name', f.name, 'market', f.market, 'dir', f.dir, 'start', f.start_price,
    'target', f.target, 'inval', f.inval, 'horizon', f.horizon, 'created_at', f.created_at, 'until', f.until, 'status', f.status,
    'resolved_at', f.resolved_at, 'resolved_price', f.resolved_price, 'private', f.private, 'shared_at', f.shared_at, 'shared_status', f.shared_status)
$$;

-- Beitrag mit Prognose anlegen (nur Edge Function prognosen, Service-Rolle). p_fc = {symbol, market, source, src_symbol, name, dir, target,
-- inval, horizon, price}; price = gerade abgefragter Kurs. Fehler: need_account, fc_channel, fc_bad, fc_order (Ziel/Kurs/Invalidierung).
create or replace function public.forecast_post_create(p_uid uuid, p_channel text, p_title text, p_body text, p_kind text, p_image text,
  p_check_state text, p_check_text text, p_fc jsonb) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._profile(p_uid); d text; t numeric; i numeric; pr numeric; h text; nid bigint;
begin
  if me.is_anon then raise exception 'need_account'; end if;
  if p_channel not in ('all-aktien','all-crypto','gold-aktien','gold-crypto') then raise exception 'fc_channel'; end if;
  begin
    d := p_fc->>'dir'; h := p_fc->>'horizon'; t := (p_fc->>'target')::numeric; i := (p_fc->>'inval')::numeric; pr := (p_fc->>'price')::numeric;
  exception when others then raise exception 'fc_bad';
  end;
  if d not in ('up','down') or h not in ('1w','1m','3m','6m','1y','2y') or t is null or i is null or pr is null
     or t <= 0 or i <= 0 or pr <= 0 or t >= 1e12 or i >= 1e12
     or coalesce(p_fc->>'symbol', '') !~ '^[A-Z0-9.]{1,16}$' or coalesce(p_fc->>'market', '') not in ('crypto','us','fx') then
    raise exception 'fc_bad';
  end if;
  if (d = 'up' and not (t > pr and pr > i)) or (d = 'down' and not (t < pr and pr < i)) then raise exception 'fc_order'; end if;
  nid := public._post_create(me, p_channel, null, p_title, p_body, p_kind, p_image, p_check_state, p_check_text);
  insert into public.forecasts (post_id, user_id, channel_id, symbol, market, source, src_symbol, name, dir, start_price, target, inval, horizon,
    until, checked_to)
  values (nid, me.id, p_channel, p_fc->>'symbol', p_fc->>'market', p_fc->>'source', p_fc->>'src_symbol', left(p_fc->>'name', 80), d, pr, t, i, h,
    now() + public._fc_interval(h), now());
  return nid;
end $$;

-- Trefferquote eines Mitglieds (für alle lesbar): je Zeitraum Treffer (Ziel erreicht), kein Treffer (invalidiert, abgelaufen), unklar, offen,
-- zurückgezogen. Die App zeigt die Quote erst ab 5 aufgelösten (Treffer + kein Treffer) im Zeitraum.
create or replace function public.forecast_stats(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  -- k = nur beim Erstellen öffentliche (nachträglich geteilte zählen nicht); ka = alle inkl. privater (nur Zahlen): für mich selbst bzw. wenn der
  -- Schalter fc_priv an ist (05.12.2026 abends); priv = Stand des Schalters, nur für mich
  with pr as (select * from public.profiles where id = p_user),
  agg as (
    select z.per, w.pub, jsonb_build_object(
      'hit', count(f.id) filter (where f.status = 'hit'),
      'miss', count(f.id) filter (where f.status in ('invalid','expired')),
      'unclear', count(f.id) filter (where f.status = 'unclear'),
      'open', count(f.id) filter (where f.status = 'open'),
      'withdrawn', count(f.id) filter (where f.status = 'withdrawn')) j
    from (values ('kurz'), ('mittel'), ('lang')) z(per) cross join (values (true), (false)) w(pub)
    left join public.forecasts f on f.user_id = p_user and public._fc_period(f.horizon) = z.per and (not w.pub or not f.private)
    group by z.per, w.pub)
  select jsonb_build_object(
    'user', (select jsonb_build_object('id', p.id, 'name', coalesce(p.name, to_jsonb(p)->>'handle'), 'handle', to_jsonb(p)->>'handle',
               'rank', public.eff_rank(p), 'anon', p.is_anon) from pr p),
    'k', (select jsonb_object_agg(per, j) from agg where pub),
    'ka', case when p_user = auth.uid() or coalesce((select fc_priv from pr), false) then (select jsonb_object_agg(per, j) from agg where not pub) end,
    'priv_on', coalesce((select fc_priv from pr), false),
    'priv', case when p_user = auth.uid() then (select jsonb_build_object('on', fc_priv, 'off_at', fc_priv_off, 'again_at', fc_priv_off + interval '30 days') from pr) end)
$$;

-- ---- Edge Function prognosen (nur Service-Rolle)
create or replace function public._fc_key(p_key text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if p_key is null or p_key is distinct from (select key from public.fc_cfg where id = 1) then raise exception 'bad_key'; end if;
end $$;

create or replace function public.fc_cache_get(p_k text, p_sec int) returns jsonb
language sql stable security definer set search_path = public as $$
  select v from public.fc_cache where k = p_k and at > now() - make_interval(secs => p_sec)
$$;
create or replace function public.fc_cache_put(p_k text, p_v jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  if char_length(p_k) > 200 or char_length(p_v::text) > 400000 then return; end if;
  insert into public.fc_cache (k, v, at) values (p_k, p_v, now()) on conflict (k) do update set v = excluded.v, at = now();
  delete from public.fc_cache where at < now() - interval '30 days';
end $$;

-- Eine Abfrage bei einer Quelle anmelden: 'ok', 'minute' (Minutengrenze erreicht) oder 'day' (Tagesgrenze erreicht). Zählt nur bei 'ok'.
create or replace function public.fc_take(p_source text, p_min int, p_day int) returns text
language plpgsql security definer set search_path = public as $$
declare d text := 'd:' || to_char(now() at time zone 'utc', 'YYYY-MM-DD'); m text := 'm:' || to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI');
  dn int; mn int;
begin
  insert into public.fc_rate (source, slot) values (p_source, d), (p_source, m) on conflict do nothing;
  select n into dn from public.fc_rate where source = p_source and slot = d for update;
  select n into mn from public.fc_rate where source = p_source and slot = m for update;
  if dn >= p_day then return 'day'; end if;
  if mn >= p_min then return 'minute'; end if;
  update public.fc_rate set n = n + 1 where source = p_source and slot in (d, m);
  delete from public.fc_rate where at < now() - interval '3 days';
  return 'ok';
end $$;

-- Offene Prognosen je Symbol, die heute noch nicht geprüft wurden (älteste zuerst). Jedes Symbol kommt einmal vor, mit allen seinen Prognosen.
create or replace function public.fc_due(p_key text, p_max int default 200) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  perform public._fc_key(p_key);
  select coalesce(jsonb_agg(g.j order by g.oldest), '[]'::jsonb) into r from (
    select min(coalesce(f.checked_at, 'epoch'::timestamptz)) oldest,
      jsonb_build_object('source', f.source, 'src_symbol', f.src_symbol, 'symbol', f.symbol, 'market', f.market,
        'items', jsonb_agg(jsonb_build_object('id', f.id, 'dir', f.dir, 'target', f.target, 'inval', f.inval, 'created_at', f.created_at,
                 'until', f.until, 'checked_to', f.checked_to) order by f.id)) j
    from public.forecasts f
    where f.status = 'open' and (f.checked_at is null or f.checked_at < now() - interval '20 hours')
    group by f.source, f.src_symbol, f.symbol, f.market
    order by 1 limit least(greatest(coalesce(p_max, 200), 1), 500)) g;
  return r;
end $$;

-- Ergebnis speichern: p_list = [{id, status? ('hit','invalid','expired','unclear'), at?, price?, checked_to?}]. Nur offene Prognosen ändern sich;
-- bei einem Statuswechsel bekommt der Verfasser eine Push-Mitteilung (falls er Mitteilungen erlaubt hat).
create or replace function public.fc_save(p_key text, p_list jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare x jsonb; f public.forecasts; st text; n int := 0;
begin
  perform public._fc_key(p_key);
  for x in select * from jsonb_array_elements(coalesce(p_list, '[]'::jsonb)) loop
    select * into f from public.forecasts where id = (x->>'id')::bigint and status = 'open' for update;
    if not found then continue; end if;
    st := x->>'status';
    if st is not null and st not in ('hit','invalid','expired','unclear') then raise exception 'bad_status'; end if;
    update public.forecasts set checked_at = now(),
      checked_to = greatest(checked_to, least(coalesce((x->>'checked_to')::timestamptz, checked_to), now())),
      status = coalesce(st, status),
      resolved_at = case when st is not null then coalesce((x->>'at')::timestamptz, now()) end,
      resolved_price = case when st is not null then (x->>'price')::numeric end
    where id = f.id;
    if st is not null then
      n := n + 1;
      perform public._push_add(f.user_id, 'fc', f.id, null, null);
    end if;
  end loop;
  return n;
end $$;

-- Anstoß durch pg_cron (Fehler halten nichts auf)
create or replace function public.fc_kick() returns void
language plpgsql security definer set search_path = public as $$
declare c public.fc_cfg;
begin
  select * into c from public.fc_cfg where id = 1;
  perform net.http_post(url := c.url, body := '{"action":"run"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-fc-key', c.key, 'x-region', 'eu-central-1'), timeout_milliseconds := 5000);
exception when others then null;
end $$;

-- Zeitplan: alle 15 Minuten von 21:00 bis 03:45 UTC (nach US-Börsenschluss 20:00 bzw. 21:00 UTC). Jeder Lauf nimmt nur Symbole, die heute
-- noch nicht dran waren; ist ein Tages- oder Minutenlimit erreicht, macht der nächste Lauf weiter. Ohne pg_cron: Hinweis, sonst nichts.
do $$ begin
  create extension if not exists pg_cron;
exception when others then raise notice 'pg_cron nicht verfügbar: %', sqlerrm;
end $$;
do $$ begin
  perform cron.schedule('prognosen-auswerten', '*/15 21-23,0-3 * * *', 'select public.fc_kick()');
exception when others then raise notice 'Zeitplan für Prognosen nicht angelegt: %', sqlerrm;
end $$;

revoke all on function public._fc_period(text), public._fc_interval(text), public._fc_json(public.forecasts), public._fc_of(bigint),
  public.forecast_post_create(uuid, text, text, text, text, text, text, text, jsonb), public._fc_key(text), public.fc_cache_get(text, int),
  public.fc_cache_put(text, jsonb), public.fc_take(text, int, int), public.fc_due(text, int), public.fc_save(text, jsonb), public.fc_kick()
  from public, anon, authenticated;
grant execute on function public._fc_of(bigint) to anon, authenticated; -- wird in _post_json (security definer) aufgerufen
grant execute on function public.forecast_post_create(uuid, text, text, text, text, text, text, text, jsonb), public.fc_cache_get(text, int),
  public.fc_cache_put(text, jsonb), public.fc_take(text, int, int), public.fc_due(text, int), public.fc_save(text, jsonb) to service_role;
grant execute on function public.forecast_stats(uuid) to anon, authenticated;

-- ---- Private Prognosen: Funktionen (05.12.2026 abends, Lenny)
-- Anlegen nur über die Edge Function prognosen (Aktion create mit private: true), damit der Startkurs vom Server kommt.
create or replace function public.forecast_private_create(p_uid uuid, p_fc jsonb, p_note text, p_chart bigint) returns bigint
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._profile(p_uid); d text; t numeric; i numeric; pr numeric; h text; nid bigint; n text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if me.is_anon then raise exception 'need_account'; end if;
  if me.banned then raise exception 'banned'; end if;
  begin
    d := p_fc->>'dir'; h := p_fc->>'horizon'; t := (p_fc->>'target')::numeric; i := (p_fc->>'inval')::numeric; pr := (p_fc->>'price')::numeric;
  exception when others then raise exception 'fc_bad';
  end;
  if d not in ('up','down') or h not in ('1w','1m','3m','6m','1y','2y') or t is null or i is null or pr is null
     or t <= 0 or i <= 0 or pr <= 0 or t >= 1e12 or i >= 1e12
     or coalesce(p_fc->>'symbol', '') !~ '^[A-Z0-9.]{1,16}$' or coalesce(p_fc->>'market', '') not in ('crypto','us','fx') then
    raise exception 'fc_bad';
  end if;
  if char_length(coalesce(n, '')) > 500 then raise exception 'too_long'; end if;
  if (d = 'up' and not (t > pr and pr > i)) or (d = 'down' and not (t < pr and pr < i)) then raise exception 'fc_order'; end if;
  if p_chart is not null and not exists (select 1 from public.charts c where c.id = p_chart and c.user_id = me.id) then raise exception 'bad_chart'; end if;
  if (select count(*) from public.forecasts where user_id = me.id and private and created_at > now() - interval '1 day') >= 30 then raise exception 'limit_fc'; end if;
  insert into public.forecasts (post_id, user_id, channel_id, symbol, market, source, src_symbol, name, dir, start_price, target, inval, horizon,
    until, checked_to, private, note, chart_id)
  values (null, me.id, null, p_fc->>'symbol', p_fc->>'market', p_fc->>'source', p_fc->>'src_symbol', left(p_fc->>'name', 80), d, pr, t, i, h,
    now() + public._fc_interval(h), now(), true, n, p_chart)
  returning id into nid;
  return nid;
end $$;

-- Eigene Prognosen (privat und öffentlich) für den Reiter „Prognosen“: p_filter 'open' | 'done' | 'all'; gelöschte private fehlen
-- nicht stable (05.12.2026, Lenny): PostgREST führt stable-Funktionen schreibgeschützt aus, _acct() → _profile() schreibt aber (INSERT … on conflict)
create or replace function public.fc_mine(p_filter text default 'all') returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); r jsonb;
begin
  select coalesce(jsonb_agg(x.j order by x.c desc, x.id desc), '[]'::jsonb) into r from (
    select f.created_at c, f.id, public._fc_json(f) || jsonb_build_object('note', f.note, 'post', f.post_id, 'channel', f.channel_id,
      'chart', case when c.id is null then null else jsonb_build_object('id', c.id, 'title', c.title, 'image', c.image_path, 'count', c.count_data,
        'state', c.check_state, 'has_path', c.path_data is not null) end) j
    from public.forecasts f left join public.charts c on c.id = f.chart_id and c.user_id = f.user_id
    where f.user_id = me.id and f.hidden_at is null
      and (coalesce(p_filter, 'all') = 'all' or (p_filter = 'open' and f.status = 'open') or (p_filter = 'done' and f.status <> 'open'))
    order by f.created_at desc limit 300) x;
  return r;
end $$;

-- Private Prognose löschen: verschwindet aus der Liste, offene zählen als „zurückgezogen“ (privat), ausgewertete behalten ihr Ergebnis
create or replace function public.fc_private_delete(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  update public.forecasts set hidden_at = now(),
    resolved_at = case when status = 'open' then now() else resolved_at end,
    status = case when status = 'open' then 'withdrawn' else status end
  where id = p_id and user_id = me.id and private and hidden_at is null;
  if not found then raise exception 'not_found'; end if;
end $$;

-- Private Prognose später als Beitrag teilen: der Beitrag ist schon angelegt (post_create bzw. Zählung mit post_count_set), hier wird sie angehängt.
-- Nur eigener Beitrag in # Aktien/# Crypto, höchstens 10 Minuten alt, ohne andere Prognose. Gespeichert: Zeitpunkt und Status beim Teilen.
create or replace function public.forecast_share_post(p_id bigint, p_post bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); f public.forecasts; p public.posts;
begin
  select * into f from public.forecasts where id = p_id and user_id = me.id and hidden_at is null for update;
  if not found then raise exception 'not_found'; end if;
  if not f.private then raise exception 'fc_public'; end if;
  if f.post_id is not null then raise exception 'fc_shared'; end if;
  select * into p from public.posts where id = p_post and author_id = me.id;
  if not found or p.created_at < now() - interval '10 minutes' then raise exception 'not_allowed'; end if;
  if p.channel_id not in ('all-aktien','all-crypto','gold-aktien','gold-crypto') then raise exception 'fc_channel'; end if;
  if exists (select 1 from public.forecasts where post_id = p_post) then raise exception 'fc_shared'; end if;
  update public.forecasts set post_id = p_post, channel_id = p.channel_id, shared_at = now(), shared_status = status where id = f.id returning * into f;
  return public._fc_json(f);
end $$;

-- Prognose (privat oder öffentlich) an einen Freund schicken: Nachricht mit Karte (Momentaufnahme samt Status beim Teilen, ohne Notiz)
create or replace function public.forecast_share_dm(p_id bigint, p_chat bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); c public.dm_chats := public._chat_of(me.id, p_chat); other uuid := case when c.a = me.id then c.b else c.a end;
  f public.forecasts; m public.dm_messages;
begin
  select * into f from public.forecasts where id = p_id and user_id = me.id and hidden_at is null;
  if not found then raise exception 'not_found'; end if;
  if public._blocked(me.id, other) then raise exception 'blocked'; end if;
  if not public._friends(me.id, other) then raise exception 'not_friends'; end if;
  if (select count(*) from public.dm_messages where sender_id = me.id and created_at > now() - interval '1 minute') >= 60 then raise exception 'limit_dm'; end if;
  insert into public.dm_messages (chat_id, sender_id, body, fc)
  values (c.id, me.id, '', -- seit 09.12.2026 kein fertiger Satz („Prognose BTC ▲ steigt“): die Karte fc ist das Ereignis, jeder liest sie in seiner Sprache
          public._fc_json(f) || jsonb_build_object('sent_at', now(), 'sent_status', f.status))
  returning * into m;
  update public.dm_chats set last_at = now(),
    a_read = case when a = me.id then m.id else a_read end, b_read = case when b = me.id then m.id else b_read end
  where id = c.id;
  return public._msg_json(m, me.id);
end $$;
-- Umwandlung bestehender Einträge (09.12.2026): alte Nachrichten mit Prognose-Karte trugen den Satz „Prognose BTC ▲ steigt“ als Text; jetzt
-- nur noch das Ereignis (fc). Mehrfach ausführbar.
update public.dm_messages set body = '' where fc is not null and body ~ '^Prognose \S+ [▲▼] (steigt|fällt)$';

-- Schalter „Trefferquote inkl. privater Prognosen im Profil zeigen“: aus jederzeit, wieder an erst 30 Tage nach dem Ausschalten (fc_priv_wait)
create or replace function public.fc_priv_set(p_on boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct();
begin
  if p_on and not me.fc_priv then
    if me.fc_priv_off is not null and me.fc_priv_off > now() - interval '30 days' then raise exception 'fc_priv_wait'; end if;
    update public.profiles set fc_priv = true where id = me.id returning * into me;
  elsif not p_on and me.fc_priv then
    update public.profiles set fc_priv = false, fc_priv_off = now() where id = me.id returning * into me;
  end if;
  return jsonb_build_object('on', me.fc_priv, 'off_at', me.fc_priv_off, 'again_at', me.fc_priv_off + interval '30 days');
end $$;

revoke all on function public.forecast_private_create(uuid, jsonb, text, bigint), public.fc_mine(text), public.fc_private_delete(bigint),
  public.forecast_share_post(bigint, bigint), public.forecast_share_dm(bigint, bigint), public.fc_priv_set(boolean) from public, anon, authenticated;
grant execute on function public.forecast_private_create(uuid, jsonb, text, bigint) to service_role;
grant execute on function public.fc_mine(text), public.fc_private_delete(bigint), public.forecast_share_post(bigint, bigint),
  public.forecast_share_dm(bigint, bigint), public.fc_priv_set(boolean) to authenticated;


-- =====================================================================================================================
-- Nutzungsstatistik (05.12.2026, Lenny). Übersicht: docs/community.md, Abschnitt „Statistik“. Kein externer Dienst, keine Cookies, keine IP.
-- · stat_active: einmal pro Tag und Gerät „aktiv“ (Tag, zufällige Geräte-Kennung aus dem Browser, Konto-ID nur bei Anmeldung, Gerätetyp h/t/p).
--   Nach 90 Tagen fasst stat_rollup die Zeilen zu reinen Tageszahlen (stat_daily) zusammen und löscht sie.
-- · stat_count: Zähler je Tag ohne Personenbezug (Runden je Modus r:…, geprüfte Charts, neue Konten, Beiträge, Kommentare, Prognosen).
-- · Schreiben nur über stat_ping (Browser) und die Trigger; lesen nur der Admin (RLS und admin_stats). „Gerade online“ = Realtime Presence, speichert nichts.
-- · Tag = Kalendertag in Deutschland (Europe/Berlin).
-- · Admin zählt nie (18.12.2026): Admin-Konto, Geräte mit „Dieses Gerät nicht zählen“ (stat_skip) und Gast-Anmeldungen darauf; einmaliges Aufräumen _stat_cleanup.
-- =====================================================================================================================
create table if not exists public.stat_active (
  day    date not null,
  dev    text not null check (dev ~ '^[a-z0-9-]{8,40}$'),            -- zufällige Geräte-Kennung (localStorage waveChecker.statDev)
  acct   uuid references auth.users(id) on delete set null,           -- nur angemeldete Konten (nicht Gäste)
  konto  boolean not null default false,                               -- war angemeldet (bleibt nach dem Löschen des Kontos)
  typ    text not null check (typ in ('h','t','p')),                   -- Handy, Tablet, PC
  primary key (day, dev)
);
create table if not exists public.stat_count (
  day date not null,
  k   text not null check (k ~ '^[a-z0-9:-]{1,24}$'),
  n   int not null default 0,
  primary key (day, k)
);
create table if not exists public.stat_daily (                         -- nach 90 Tagen: nur noch Tageszahlen
  day date primary key, users int not null, accts int not null, guests int not null, h int not null, t int not null, p int not null
);

-- Gäste mit mindestens einer Runde (20.12.2026): stat_ping setzt runde, sobald an diesem Tag ein Rundenzähler r:… von diesem Gerät kommt
alter table public.stat_active add column if not exists runde boolean not null default false;
-- Verweildauer (20.12.2026, Lenny): je Besuch (zufällige Besuchs-ID aus sessionStorage, verfällt mit dem Tab, kein Bezug zu Gerät oder Konto) die aktive
-- Zeit in Sekunden, gesamt und je Bereich (a:start|lern|modi|mt|own|cm) bzw. Lernseite (l:k5 = Kapitel 5 des Regelwerks, l:quiz); konto = angemeldet.
-- Geschrieben nur über stat_visit, gelesen nur über admin_stats. Nach 90 Tagen gelöscht (stat_rollup).
create table if not exists public.stat_visit (
  id    text primary key check (id ~ '^[a-z0-9-]{8,40}$'),
  day   date not null,
  konto boolean not null default false,
  secs  int not null default 0 check (secs between 0 and 43200),
  areas jsonb not null default '{}'::jsonb
);
create index if not exists stat_visit_day on public.stat_visit (day);
alter table public.stat_visit enable row level security;
revoke all on public.stat_visit from anon, authenticated;

alter table public.stat_active enable row level security;
alter table public.stat_count  enable row level security;
alter table public.stat_daily  enable row level security;
revoke insert, update, delete, truncate on public.stat_active, public.stat_count, public.stat_daily from anon, authenticated;
revoke select on public.stat_active, public.stat_count, public.stat_daily from anon;
grant select on public.stat_active, public.stat_count, public.stat_daily to authenticated;
drop policy if exists stat_active_read on public.stat_active;
create policy stat_active_read on public.stat_active for select using (public.is_admin());
drop policy if exists stat_count_read on public.stat_count;
create policy stat_count_read on public.stat_count for select using (public.is_admin());
drop policy if exists stat_daily_read on public.stat_daily;
create policy stat_daily_read on public.stat_daily for select using (public.is_admin());

-- Tag zu einem Zeitpunkt nach deutscher Zeit (Wechsel um Mitternacht Europe/Berlin, Sommer- und Winterzeit); _stat_day = heute
create or replace function public._stat_day_at(p_t timestamptz) returns date
language sql immutable as $$ select (p_t at time zone 'Europe/Berlin')::date $$;
create or replace function public._stat_day() returns date
language sql stable as $$ select public._stat_day_at(now()) $$;

create or replace function public._stat_add(p_k text, p_n int) returns void
language sql security definer set search_path = public as $$
  insert into public.stat_count (day, k, n) values (public._stat_day(), p_k, p_n)
  on conflict (day, k) do update set n = public.stat_count.n + excluded.n
$$;

-- Admin nicht mitzählen (18.12.2026, Lenny). stat_skip = Geräte des Admins ('dev', Geräte-Kennung aus waveChecker.statDev) und Gast-Anmeldungen
-- (anonyme Supabase-Nutzer) auf diesen Geräten ('uid', z. B. für Gast-Läufe im EW-Marathon). Nur Daten des Admins selbst, nie anderer Nutzer.
-- Ein Gerät kommt hierher, wenn der Browser „Dieses Gerät nicht zählen“ gesetzt hat (automatisch beim ersten Anmelden als Admin, js/community/erfassung.js)
-- bzw. beim einmaligen Aufräumen (_stat_cleanup: Geräte, auf denen das Admin-Konto schon aktiv war).
create table if not exists public.stat_skip (
  id   text primary key,
  kind text not null check (kind in ('dev', 'uid')),
  at   timestamptz not null default now()
);
alter table public.stat_skip enable row level security;
revoke all on public.stat_skip from anon, authenticated;
-- Ergebnis des einmaligen Aufräumens (eine Zeile), angezeigt auf der Seite „Statistik“
create table if not exists public.stat_cleanup (
  id int primary key default 1 check (id = 1), at timestamptz not null default now(),
  devs int not null default 0, rows int not null default 0, post int not null default 0, comment int not null default 0, fc int not null default 0
);
alter table public.stat_cleanup enable row level security;
revoke all on public.stat_cleanup from anon, authenticated;
-- Zeitpunkt, ab dem die Trigger den Admin auslassen (erstes Einspielen dieses Stands): ältere Beiträge usw. des Admins zieht _stat_cleanup ab
alter table public.stat_cleanup add column if not exists since timestamptz;
create table if not exists public.stat_meta (k text primary key, t timestamptz not null default now());
alter table public.stat_meta enable row level security;
revoke all on public.stat_meta from anon, authenticated;
insert into public.stat_meta (k) values ('admin_aus') on conflict (k) do nothing;

-- Admin-Testmodus (21.12.2026, Lenny; Funktionen am Ende dieser Datei): laufende Testsitzungen des Admins und ihre Wegwerf-Gäste (anonyme
-- Supabase-Nutzer, nur für den EW-Marathon im Testmodus). Beides wird beim Beenden gelöscht. Steht hier, weil _stat_nostat die Tabelle liest.
create table if not exists public.test_sessions (
  token   uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  until   timestamptz not null default now() + interval '24 hours'
);
create table if not exists public.test_guests (
  uid   uuid primary key references auth.users(id) on delete cascade,
  token uuid not null references public.test_sessions(token) on delete cascade
);
alter table public.test_sessions enable row level security;
alter table public.test_guests enable row level security;
revoke all on public.test_sessions, public.test_guests from anon, authenticated;

-- zählt dieser Nutzer nicht? Admin-Konto, Gast-Anmeldung auf einem Admin-Gerät oder Gast aus dem Testmodus (21.12.2026)
create or replace function public._stat_nostat(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select p_uid is not null and (coalesce((select p.is_admin from public.profiles p where p.id = p_uid), false)
    or exists (select 1 from public.stat_skip s where s.kind = 'uid' and s.id = p_uid::text)
    or exists (select 1 from public.test_guests g where g.uid = p_uid))
$$;

-- Aus dem Browser: „aktiv“ (einmal pro Tag und Gerät; ein späterer Aufruf mit Anmeldung ergänzt das Konto) und gesammelte Zähler.
-- p_hits = {"r:count": 2, "chart": 1}; nur bekannte Schlüssel, je Schlüssel höchstens 200 pro Aufruf. Nie stable (schreibt).
-- Seit 18.12.2026: Antwort {skip, adm, dev}. Nichts gezählt wird für das Admin-Konto (adm) und, solange kein anderes Konto angemeldet ist, für
-- Admin-Geräte (dev) bzw. Gast-Anmeldungen darauf. p_off = Browser hat „Dieses Gerät nicht zählen“: Gerät (und Gast-Anmeldung) merken und seine
-- Gast-Einträge löschen. Ein anderes, normales Konto auf so einem Gerät zählt weiter.
-- Herkunft über eigene Links /?von=… (24.12.2026, Lenny): erlaubte Werte. Neuer Link: hier und in NSVON (js/community/erfassung.js) eintragen, dann diese
-- Datei erneut ausführen (a–z, 0–9, Bindestrich, höchstens 19 Zeichen). Zähler in stat_count: von:<Link> = Besuche, vonr:<Link> = Besuche mit Runde.
create or replace function public._stat_von() returns text[]
language sql immutable as $$ select array['x-profil', 'x-post', 'x-antwort'] $$;

drop function if exists public.stat_ping(text, text, jsonb);
create or replace function public.stat_ping(p_dev text, p_typ text, p_hits jsonb default null, p_off boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  u uuid := auth.uid();
  a boolean := false;
  k text; v jsonb; n int; i int := 0; rd boolean := false;
begin
  if p_dev is null or p_dev !~ '^[a-z0-9-]{8,40}$' then raise exception 'bad_dev'; end if;
  if p_typ is null or p_typ not in ('h','t','p') then raise exception 'bad_typ'; end if;
  if u is not null then select not coalesce(x.is_anonymous, true) into a from auth.users x where x.id = u; a := coalesce(a, false); end if;
  if u is not null and coalesce((select p.is_admin from public.profiles p where p.id = u), false) then
    -- Admin mit Vermerk „nicht zählen“: Gerät merken, damit es auch nach dem Abmelden nicht zählt
    if coalesce(p_off, false) then
      insert into public.stat_skip (id, kind) values (p_dev, 'dev') on conflict (id) do nothing;
      delete from public.stat_active where dev = p_dev and not konto;
    end if;
    return jsonb_build_object('skip', true, 'adm', true);
  end if;
  if not a then
    if coalesce(p_off, false) then
      insert into public.stat_skip (id, kind) values (p_dev, 'dev') on conflict (id) do nothing;
      if u is not null then insert into public.stat_skip (id, kind) values (u::text, 'uid') on conflict (id) do nothing; end if;
      delete from public.stat_active where dev = p_dev and not konto;
      return jsonb_build_object('skip', true, 'dev', true);
    end if;
    if exists (select 1 from public.stat_skip s where (s.kind = 'dev' and s.id = p_dev) or (u is not null and s.kind = 'uid' and s.id = u::text)) then
      return jsonb_build_object('skip', true, 'dev', true);
    end if;
  end if;
  insert into public.stat_active (day, dev, acct, konto, typ) values (public._stat_day(), p_dev, case when a then u end, a, p_typ)
  on conflict (day, dev) do update set acct = coalesce(excluded.acct, public.stat_active.acct),
    konto = public.stat_active.konto or excluded.konto, typ = excluded.typ;
  if p_hits is not null and jsonb_typeof(p_hits) = 'object' then
    for k, v in select * from jsonb_each(p_hits) loop
      i := i + 1; exit when i > 30;
      continue when k !~ '^(chart|r:(count|find|recog|daily|sub|blitz|progn|quiz|marathon)|ein:(a|b|c|d|u|q)|vonr?:[a-z0-9-]+)$' or jsonb_typeof(v) <> 'number'; -- ein:… = Einstufung (20.12.2026), ein:q = Frage angezeigt (23.12.2026)
      continue when k like 'von%' and not (split_part(k, ':', 2) = any (public._stat_von())); -- Herkunft (24.12.2026): nur bekannte Links
      n := least(greatest(floor((v #>> '{}')::numeric)::int, 0), case when k like 'von%' then 1 else 200 end); -- Herkunft: einmal je Sitzung
      if n > 0 then perform public._stat_add(k, n); if k like 'r:%' then rd := true; end if; end if;
    end loop;
    if rd then update public.stat_active set runde = true where day = public._stat_day() and dev = p_dev and not runde; end if; -- Gäste mit Runde (20.12.2026)
  end if;
  return jsonb_build_object('skip', false);
end $$;

-- Verweildauer eines Besuchs (20.12.2026): Browser schickt die bisherigen Summen (Sekunden gesamt und je Bereich), der Server behält je Wert den höheren.
-- p_dev nur für die Prüfung „Admin zählt nicht“ (wie stat_ping), wird nicht gespeichert. Nie stable (schreibt).
create or replace function public.stat_visit(p_id text, p_dev text, p_secs int, p_areas jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  u uuid := auth.uid();
  a boolean := false;
  ar jsonb := '{}'::jsonb; k text; v jsonb; i int := 0;
begin
  if p_id is null or p_id !~ '^[a-z0-9-]{8,40}$' then raise exception 'bad_id'; end if;
  if p_dev is null or p_dev !~ '^[a-z0-9-]{8,40}$' then raise exception 'bad_dev'; end if;
  if u is not null then select not coalesce(x.is_anonymous, true) into a from auth.users x where x.id = u; a := coalesce(a, false); end if;
  if public._stat_nostat(u) or (not a and exists (select 1 from public.stat_skip s where s.kind = 'dev' and s.id = p_dev)) then
    return jsonb_build_object('skip', true);
  end if;
  if p_areas is not null and jsonb_typeof(p_areas) = 'object' then
    for k, v in select * from jsonb_each(p_areas) loop
      i := i + 1; exit when i > 40;
      continue when k !~ '^(a:(start|lern|modi|mt|own|cm)|l:(k[0-9]{1,2}|quiz))$' or jsonb_typeof(v) <> 'number';
      ar := ar || jsonb_build_object(k, least(greatest(floor((v #>> '{}')::numeric)::int, 0), 43200));
    end loop;
  end if;
  insert into public.stat_visit (id, day, konto, secs, areas)
  values (p_id, public._stat_day(), a, least(greatest(coalesce(p_secs, 0), 0), 43200), ar)
  on conflict (id) do update set secs = greatest(public.stat_visit.secs, excluded.secs), konto = public.stat_visit.konto or excluded.konto,
    areas = public._jmax(public.stat_visit.areas, excluded.areas);
  return jsonb_build_object('skip', false);
end $$;

-- Schalter „Dieses Gerät nicht zählen“ ausschalten (nur Admin): Gerät wieder zählen, wenn niemand angemeldet ist
create or replace function public.stat_skip_off(p_dev text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._admin();
  delete from public.stat_skip where kind = 'dev' and id = p_dev;
end $$;

-- Zähler aus der Datenbank: neue Konten, Beiträge, Kommentare, Prognosen (nur die Anzahl, ohne Bezug zur Person).
-- tg_argv[1] = Spalte mit dem Verfasser; Admin bzw. Gast-Anmeldung auf einem Admin-Gerät zählt nicht (18.12.2026).
create or replace function public._stat_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_nargs > 1 and public._stat_nostat((to_jsonb(new) ->> tg_argv[1])::uuid) then return null; end if;
  perform public._stat_add(tg_argv[0], 1);
  return null;
exception when others then return null; -- die Statistik hält das Schreiben nie auf
end $$;
drop trigger if exists stat_post on public.posts;
create trigger stat_post after insert on public.posts for each row execute function public._stat_trg('post', 'author_id');
drop trigger if exists stat_comment on public.comments;
create trigger stat_comment after insert on public.comments for each row execute function public._stat_trg('comment', 'author_id');
drop trigger if exists stat_fc on public.forecasts;
create trigger stat_fc after insert on public.forecasts for each row execute function public._stat_trg('fc', 'user_id');
drop trigger if exists stat_konto on public.profiles;
create trigger stat_konto after insert on public.profiles for each row when (not new.is_anon) execute function public._stat_trg('konto');
drop trigger if exists stat_konto_up on public.profiles;
create trigger stat_konto_up after update of is_anon on public.profiles for each row when (old.is_anon and not new.is_anon)
  execute function public._stat_trg('konto');

-- Einträge älter als 90 Tage zu Tageszahlen zusammenfassen und löschen (pg_cron täglich, außerdem beim Öffnen der Statistik)
create or replace function public.stat_rollup() returns int
language plpgsql security definer set search_path = public as $$
declare lim date := public._stat_day() - 90; n int;
begin
  insert into public.stat_daily (day, users, accts, guests, h, t, p)
  select day, count(distinct coalesce(acct::text, dev)), count(distinct acct) filter (where konto), count(*) filter (where not konto),
    count(*) filter (where typ = 'h'), count(*) filter (where typ = 't'), count(*) filter (where typ = 'p')
  from public.stat_active where day < lim group by day
  on conflict (day) do nothing;
  delete from public.stat_active where day < lim;
  get diagnostics n = row_count;
  delete from public.stat_visit where day < lim; -- Verweildauer: nach 90 Tagen weg (20.12.2026)
  return n;
end $$;

-- Einmal rückwirkend (18.12.2026): alles entfernen, was sich dem Admin-Konto zuordnen lässt. Läuft beim ersten Öffnen der Statistik nach dem
-- Einspielen (sobald es einen Admin gibt), Ergebnis in stat_cleanup. Entfernt: Tageseinträge des Admin-Kontos und die Gast-Einträge seiner Geräte
-- (Geräte, auf denen das Konto aktiv war, kommen nach stat_skip), Beiträge, Kommentare und Prognosen des Admins aus den Tageszählern.
-- Nicht zuzuordnen (bleiben): Runden je Modus und geprüfte Charts (Zähler ohne Bezug zur Person), Gast-Beiträge, Marathon-Gast-Läufe.
create or replace function public._stat_cleanup() returns void
language plpgsql security definer set search_path = public as $$
declare nd int := 0; nr int := 0; np int := 0; nc int := 0; nf int := 0;
  t0 timestamptz := coalesce((select t from public.stat_meta where k = 'admin_aus'), now());
begin
  if exists (select 1 from public.stat_cleanup) or not exists (select 1 from public.profiles where is_admin) then return; end if;
  with x as (insert into public.stat_skip (id, kind)
             select distinct s.dev, 'dev' from public.stat_active s join public.profiles p on p.id = s.acct where p.is_admin
             on conflict (id) do nothing returning 1) select count(*) into nd from x;
  with x as (delete from public.stat_active s
             where s.acct in (select id from public.profiles where is_admin)
                or (not s.konto and s.dev in (select id from public.stat_skip where kind = 'dev')) returning 1) select count(*) into nr from x;
  select coalesce(sum(least(a.n, c.n)), 0) into np from (select (x.created_at at time zone 'Europe/Berlin')::date d, count(*)::int n from public.posts x join public.profiles p on p.id = x.author_id where p.is_admin and x.created_at < t0 group by 1) a join public.stat_count c on c.day = a.d and c.k = 'post';
  update public.stat_count c set n = greatest(c.n - a.n, 0) from (select (x.created_at at time zone 'Europe/Berlin')::date d, count(*)::int n from public.posts x join public.profiles p on p.id = x.author_id where p.is_admin and x.created_at < t0 group by 1) a where c.day = a.d and c.k = 'post';
  select coalesce(sum(least(a.n, c.n)), 0) into nc from (select (x.created_at at time zone 'Europe/Berlin')::date d, count(*)::int n from public.comments x join public.profiles p on p.id = x.author_id where p.is_admin and x.created_at < t0 group by 1) a join public.stat_count c on c.day = a.d and c.k = 'comment';
  update public.stat_count c set n = greatest(c.n - a.n, 0) from (select (x.created_at at time zone 'Europe/Berlin')::date d, count(*)::int n from public.comments x join public.profiles p on p.id = x.author_id where p.is_admin and x.created_at < t0 group by 1) a where c.day = a.d and c.k = 'comment';
  select coalesce(sum(least(a.n, c.n)), 0) into nf from (select (x.created_at at time zone 'Europe/Berlin')::date d, count(*)::int n from public.forecasts x join public.profiles p on p.id = x.user_id where p.is_admin and x.created_at < t0 group by 1) a join public.stat_count c on c.day = a.d and c.k = 'fc';
  update public.stat_count c set n = greatest(c.n - a.n, 0) from (select (x.created_at at time zone 'Europe/Berlin')::date d, count(*)::int n from public.forecasts x join public.profiles p on p.id = x.user_id where p.is_admin and x.created_at < t0 group by 1) a where c.day = a.d and c.k = 'fc';
  insert into public.stat_cleanup (id, devs, rows, post, comment, fc, since) values (1, nd, nr, np, nc, nf, t0);
end $$;

-- gezählte Tageseinträge: ohne Admin-Konto und ohne Gast-Einträge von Admin-Geräten (auch Einträge von vor dem Markieren)
create or replace function public._stat_act() returns setof public.stat_active
language sql stable security definer set search_path = public as $$
  select s.* from public.stat_active s
  where not (s.acct is not null and coalesce((select p.is_admin from public.profiles p where p.id = s.acct), false))
    and not (not s.konto and exists (select 1 from public.stat_skip k where k.kind = 'dev' and k.id = s.dev))
$$;

-- Alles für die Seite „Statistik“ (nur Admin). Nie stable: _admin() schreibt (Profil), stat_rollup löscht, _stat_cleanup räumt einmal auf.
-- p_day (18.12.2026) = gewählter Tag für Runden je Modus und Geräte (Tag, 7 und 30 Tage bis einschließlich p_day; höchstens 89 Tage zurück).
-- days = 90 Tage bis heute mit aktiven Nutzern (n, a angemeldet, g Gäste) und Runden je Modus (r). Admin-Konto und Admin-Geräte zählen nie.
drop function if exists public.admin_stats();
create or replace function public.admin_stats(p_day date default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  d date := public._stat_day();
  sel date := least(greatest(coalesce(p_day, d), d - 89), d);
  per jsonb; days jsonb; rounds jsonb; devs jsonb; weeks jsonb; cl jsonb; fv jsonb; vn jsonb;
begin
  perform public._admin();
  perform public.stat_rollup();
  perform public._stat_cleanup();
  -- Aktive: gesamt (Personen = Konto bzw. Gerät), davon angemeldet / Gäste (Gast = Gerät ohne Anmeldung an diesem Zeitraum)
  select jsonb_object_agg(x.k, x.v) into per from (
    select z.k, jsonb_build_object('all', count(distinct coalesce(s.acct::text, s.dev)),
      'acct', count(distinct coalesce(s.acct::text, s.dev)) filter (where s.konto),
      'guest', count(distinct s.dev) filter (where not s.konto)) v
    from (values ('d1', 1), ('d7', 7), ('d30', 30)) z(k, n)
    left join public._stat_act() s on s.day > d - z.n and s.day <= d
    group by z.k) x;
  -- je Tag der letzten 90 Tage: aktive Nutzer (ältere aus stat_daily) und Runden je Modus
  -- seit 20.12.2026 auch: gr = Gäste mit mindestens einer Runde, e = Einstufungen (ein:a …, q = Frage angezeigt), vg/va = Verweildauer je Besuch (Gäste/angemeldet: n, med, avg in s)
  select coalesce(jsonb_agg(jsonb_build_object('d', g.day, 'n', coalesce(a.n, sd.users, 0), 'a', coalesce(a.a, sd.accts, 0), 'g', coalesce(a.g, sd.guests, 0),
      'r', coalesce(r.r, '{}'::jsonb), 'gr', coalesce(a.gr, 0), 'e', coalesce(e.e, '{}'::jsonb),
      'vg', jsonb_build_object('n', coalesce(v.gn, 0), 'med', v.gm, 'avg', v.ga), 'va', jsonb_build_object('n', coalesce(v.kn, 0), 'med', v.km, 'avg', v.ka)) order by g.day), '[]')
    into days
  from generate_series(d - 89, d, interval '1 day') g0(t)
  cross join lateral (select g0.t::date as day) g
  left join (select day, count(distinct coalesce(acct::text, dev)) n, count(distinct coalesce(acct::text, dev)) filter (where konto) a,
               count(*) filter (where not konto) g, count(*) filter (where not konto and runde) gr from public._stat_act() group by day) a on a.day = g.day
  left join (select day, jsonb_object_agg(substr(k, 3), n) r from public.stat_count where k like 'r:%' and n > 0 group by day) r on r.day = g.day
  left join (select day, jsonb_object_agg(substr(k, 5), n) e from public.stat_count where k like 'ein:%' and n > 0 group by day) e on e.day = g.day
  left join (select day, count(*) filter (where not konto) gn, round(percentile_cont(0.5) within group (order by secs) filter (where not konto)) gm,
               round(avg(secs) filter (where not konto)) ga, count(*) filter (where konto) kn,
               round(percentile_cont(0.5) within group (order by secs) filter (where konto)) km, round(avg(secs) filter (where konto)) ka
             from public.stat_visit where secs > 0 group by day) v on v.day = g.day
  left join public.stat_daily sd on sd.day = g.day;
  -- Erster Besuch und Verweildauer (20.12.2026): 7 Tage bis zum gewählten Tag. g/gr = Gast-Geräte gesamt bzw. mit mindestens einer Runde,
  -- vg/va = Verweildauer je Besuch (Gäste/angemeldet), ein = Einstufungen, areas = je Bereich bzw. Lernseite Sekunden (s) und Besuche mit Zeit dort (n)
  select jsonb_build_object(
    'g', (select count(distinct s.dev) from public._stat_act() s where not s.konto and s.day > sel - 7 and s.day <= sel),
    'gr', (select count(distinct s.dev) from public._stat_act() s where not s.konto and s.runde and s.day > sel - 7 and s.day <= sel),
    'vg', (select jsonb_build_object('n', count(*), 'med', round(percentile_cont(0.5) within group (order by x.secs)), 'avg', round(avg(x.secs)))
           from public.stat_visit x where not x.konto and x.secs > 0 and x.day > sel - 7 and x.day <= sel),
    'va', (select jsonb_build_object('n', count(*), 'med', round(percentile_cont(0.5) within group (order by x.secs)), 'avg', round(avg(x.secs)))
           from public.stat_visit x where x.konto and x.secs > 0 and x.day > sel - 7 and x.day <= sel),
    'ein', coalesce((select jsonb_object_agg(substr(c.k, 5), c.s) from (select k, sum(n) s from public.stat_count where k like 'ein:%' and day > sel - 7 and day <= sel group by k) c), '{}'::jsonb),
    'areas', coalesce((select jsonb_object_agg(z.k, jsonb_build_object('s', z.s, 'n', z.n)) from (select e.key k, sum((e.value #>> '{}')::numeric) s, count(*) n
           from public.stat_visit x, jsonb_each(x.areas) e where x.day > sel - 7 and x.day <= sel and jsonb_typeof(e.value) = 'number' and (e.value #>> '{}')::numeric > 0
           group by e.key) z), '{}'::jsonb))
    into fv;
  -- Runden je Modus und Gerätetypen (Geräte je Typ) für den gewählten Tag, 7 und 30 Tage bis dahin
  select jsonb_object_agg(z.k, coalesce((select jsonb_object_agg(substr(c.k, 3), c.s) from (select k, sum(n) s from public.stat_count
           where k like 'r:%' and day > sel - z.n and day <= sel group by k) c), '{}')),
         jsonb_object_agg(z.k, coalesce((select jsonb_object_agg(c.typ, c.c) from (select typ, count(distinct dev) c from public._stat_act()
           where day > sel - z.n and day <= sel group by typ) c), '{}'))
    into rounds, devs
  from (values ('d1', 1), ('d7', 7), ('d30', 30)) z(k, n);
  -- Herkunft (24.12.2026): je Link Besuche (b) und Besuche mit mindestens einer Runde (r) für den gewählten Tag, 7 und 30 Tage bis dahin
  select jsonb_object_agg(z.k, (select jsonb_object_agg(l.v, jsonb_build_object(
      'b', coalesce((select sum(c.n) from public.stat_count c where c.k = 'von:' || l.v and c.day > sel - z.n and c.day <= sel), 0),
      'r', coalesce((select sum(c.n) from public.stat_count c where c.k = 'vonr:' || l.v and c.day > sel - z.n and c.day <= sel), 0)))
      from unnest(public._stat_von()) l(v))) into vn
  from (values ('d1', 1), ('d7', 7), ('d30', 30)) z(k, n);
  -- je Woche (Montag) der letzten 12 Wochen: neue Konten, Beiträge, Kommentare, Prognosen, geprüfte Charts
  select coalesce(jsonb_agg(jsonb_build_object('w', w.wk, 'konto', coalesce(c.konto, 0), 'post', coalesce(c.post, 0), 'comment', coalesce(c.comment, 0),
      'fc', coalesce(c.fc, 0), 'chart', coalesce(c.chart, 0)) order by w.wk desc), '[]') into weeks
  from (select (date_trunc('week', d::timestamp) - (i || ' weeks')::interval)::date wk from generate_series(0, 11) i) w
  left join (select date_trunc('week', day::timestamp)::date wk, sum(n) filter (where k = 'konto') konto, sum(n) filter (where k = 'post') post,
               sum(n) filter (where k = 'comment') comment, sum(n) filter (where k = 'fc') fc, sum(n) filter (where k = 'chart') chart
             from public.stat_count group by 1) c on c.wk = w.wk;
  select to_jsonb(c) - 'id' into cl from public.stat_cleanup c where c.id = 1;
  return jsonb_build_object('today', d, 'day', sel, 'active', per, 'days', days, 'rounds', rounds, 'devices', devs, 'weeks', weeks, 'clean', cl, 'first', fv, 'von', vn);
end $$;

revoke all on function public._stat_von(), public._stat_day(), public._stat_add(text, int), public._stat_trg(), public.stat_rollup(), public.stat_ping(text, text, jsonb, boolean),
  public.admin_stats(date), public._stat_nostat(uuid), public._stat_cleanup(), public._stat_act(), public.stat_skip_off(text), public.stat_visit(text, text, int, jsonb) from public, anon, authenticated;
grant execute on function public._stat_day(), public._stat_day_at(timestamptz) to anon, authenticated;
grant execute on function public.stat_ping(text, text, jsonb, boolean), public.stat_visit(text, text, int, jsonb) to anon, authenticated;
grant execute on function public.admin_stats(date), public.stat_skip_off(text) to authenticated;

do $$ begin
  perform cron.schedule('statistik-verdichten', '40 2 * * *', 'select public.stat_rollup()');
exception when others then raise notice 'Zeitplan für die Statistik nicht angelegt: %', sqlerrm;
end $$;

-- =====================================================================================================================
-- Mein Lernstand (05.12.2026, Lenny): Übungsergebnisse je Runde für die persönliche Statistik (js/lernstand/, js/community/lernstand-konto.js).
-- Nur Konten; Gäste speichern im Browser. Sichtbar ausschließlich für den Nutzer selbst (RLS: nur eigene Zeilen lesen, schreiben nur über
-- die Funktionen). Ein Eintrag = JSON wie im Browser ({i, t, m, p, w, r, x, g, c, k}), Schlüssel (Nutzer, ID); erneutes Speichern ersetzt ihn.
-- Mit dem Konto gelöscht (on delete cascade). Höchstens 5000 Einträge je Konto (die ältesten fallen weg).
-- Funktionen rufen _me() auf (kann das Profil anlegen) und sind deshalb nie stable.
-- =====================================================================================================================
create table if not exists public.learn_results (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  id         text not null,
  at         timestamptz not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists learn_results_upd on public.learn_results (user_id, updated_at);
alter table public.learn_results enable row level security;
drop policy if exists learn_results_own on public.learn_results;
create policy learn_results_own on public.learn_results for select to authenticated using (user_id = auth.uid());

create or replace function public.learn_save(p_rows jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me(); r jsonb; n int := 0; t timestamptz;
begin
  if me.id is null or me.is_anon then raise exception 'need_account'; end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then raise exception 'bad_data'; end if;
  for r in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(r) <> 'object' or coalesce(r ->> 'i', '') !~ '^[A-Za-z0-9-]{4,60}$' or char_length(r::text) > 6000
       or coalesce(r ->> 'p', '') !~ '^[a-z]{2,4}$' or coalesce(r ->> 'r', '') not in ('e','t','f') then continue; end if;
    t := least(now(), to_timestamp(coalesce((r ->> 't')::numeric, extract(epoch from now()) * 1000) / 1000));
    insert into public.learn_results (user_id, id, at, data, updated_at) values (me.id, r ->> 'i', t, r, now())
    on conflict (user_id, id) do update set data = excluded.data, at = excluded.at, updated_at = now();
    n := n + 1;
  end loop;
  delete from public.learn_results where user_id = me.id and id in
    (select id from public.learn_results where user_id = me.id order by at desc offset 5000);
  return n;
end $$;

-- Eigene Einträge, die sich seit p_since geändert haben (null = alle); liefert {rows, now}
create or replace function public.learn_list(p_since timestamptz default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if me.id is null or me.is_anon then raise exception 'need_account'; end if;
  return jsonb_build_object('now', now(), 'rows', coalesce((select jsonb_agg(data order by at) from (select data, at from public.learn_results
    where user_id = me.id and (p_since is null or updated_at > p_since) order by at desc limit 5000) q), '[]'::jsonb));
end $$;

create or replace function public.learn_reset() returns void
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._me();
begin
  if me.id is null or me.is_anon then raise exception 'need_account'; end if;
  delete from public.learn_results where user_id = me.id;
end $$;

revoke all on function public.learn_save(jsonb), public.learn_list(timestamptz), public.learn_reset() from public, anon;
grant execute on function public.learn_save(jsonb), public.learn_list(timestamptz), public.learn_reset() to authenticated;
revoke all on public.learn_results from anon;
grant select on public.learn_results to authenticated;

-- Wochenrückblick (Teil 2, 05.12.2026): sonntags 18 Uhr UTC (19 Uhr MEZ, 20 Uhr MESZ) je Konto mit Schalter „Wochenrückblick“ (push_prefs.wk, anfangs aus),
-- Push-Abo und mindestens einem Eintrag im Lernstand eine Zeile 'wk' in push_queue, dann einmal die Edge Function push-senden anstoßen.
-- wk_at verhindert einen zweiten Versand in derselben Woche (z. B. Zeitplan doppelt oder Funktion von Hand aufgerufen). Text: push-senden (message, kind 'wk').
create or replace function public.learn_week_kick() returns int
language plpgsql security definer set search_path = public as $$
declare n int; cfg public.push_cfg;
begin
  with u as (
    update public.push_prefs pr set wk_at = now()
    where pr.wk and (pr.wk_at is null or pr.wk_at < now() - interval '6 days')
      and exists (select 1 from public.push_subs s where s.user_id = pr.user_id)
      and exists (select 1 from public.learn_results l where l.user_id = pr.user_id)
    returning pr.user_id)
  insert into public.push_queue (user_id, kind) select user_id, 'wk' from u;
  get diagnostics n = row_count;
  if n > 0 then
    select * into cfg from public.push_cfg where id = 1;
    begin
      perform net.http_post(url := cfg.url, body := '{}'::jsonb,
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-key', cfg.key), timeout_milliseconds := 3000);
    exception when others then null;
    end;
  end if;
  return n;
end $$;
revoke all on function public.learn_week_kick() from public, anon, authenticated;

do $$ begin
  perform cron.schedule('lernstand-woche', '0 18 * * 0', 'select public.learn_week_kick()');
exception when others then raise notice 'Zeitplan für den Wochenrückblick nicht angelegt: %', sqlerrm;
end $$;

-- =====================================================================================================================
-- „Wertung falsch?“ in „Fehler finden“ Schwer (07.12.2026, Lenny): Wer meint, die Freitext-Prüfung habe falsch gewertet, schickt mit einem Tipp
-- seine Antwort, die erwartete Regel, die gewählte Welle, die Wertung der App und den Chart-Code (wie ?chart=) an diese Tabelle. Damit verbessert
-- Lenny später fehler-schluesselwoerter.json. Schreiben nur über ff_report (auch ohne Anmeldung, Grenzen siehe unten), lesen und löschen nur
-- der Admin (admin_ff_reports, admin_ff_report_del). Anonym: keine Konto-ID, keine Geräte-Kennung.
-- =====================================================================================================================
create table if not exists public.ff_reports (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  rule      text not null,
  wave      text not null default '',
  chosen    text not null default '',
  verdict   text not null,
  answer    text not null,
  pattern   text not null default '',
  code      text not null default ''
);
alter table public.ff_reports enable row level security;
revoke all on public.ff_reports from anon, authenticated;
create index if not exists ff_reports_at on public.ff_reports (at desc);

-- Seit 08.12.2026 (Lenny: „die Meldungen werden gespeichert, aber ich bekomme nichts mit“): Meldungen tragen das Konto bzw. den Gast (user_id,
-- für den Admin als @Name bzw. „Gast“), Spamschutz höchstens 10 je Nutzer und Tag (Konto bzw. Gast-Anmeldung, ohne Anmeldung die zufällige
-- Geräte-Kennung als Hash, Spalte src), Status erledigt (done_at) statt nur Löschen, Push-Mitteilung an jeden Admin (Art ff, _push_add).
alter table public.ff_reports add column if not exists user_id uuid references public.profiles (id) on delete set null;
alter table public.ff_reports add column if not exists src text not null default '';
alter table public.ff_reports add column if not exists done_at timestamptz;
create index if not exists ff_reports_src on public.ff_reports (src, at);
create index if not exists ff_reports_open on public.ff_reports (at) where done_at is null;

drop function if exists public.ff_report(text, text, text, text, text, text, text);
create or replace function public.ff_report(p_rule text, p_wave text, p_chosen text, p_verdict text, p_answer text, p_pattern text, p_code text,
  p_dev text default null) returns bigint
language plpgsql security definer set search_path = public as $$
declare n bigint; a text := btrim(coalesce(p_answer, '')); uid uuid := auth.uid(); s text; ad record;
begin
  if p_rule is null or p_rule !~ '^[A-Za-z0-9:-]{1,20}$' then raise exception 'bad_rule'; end if;
  if p_verdict is null or p_verdict not in ('ok', 'offen', 'meinte', 'daneben', 'welle') then raise exception 'bad_verdict'; end if;
  if length(a) < 1 or length(a) > 280 then raise exception 'bad_answer'; end if;
  if coalesce(p_wave, '') !~ '^[A-Za-z0-9]{0,4}$' or coalesce(p_chosen, '') !~ '^[A-Za-z0-9]{0,4}$' or coalesce(p_pattern, '') !~ '^[a-z]{0,6}$'
     or coalesce(p_code, '') !~ '^[A-Za-z0-9_-]*$' or length(coalesce(p_code, '')) > 1200 or coalesce(p_dev, '') !~ '^[a-z0-9-]{0,40}$' then raise exception 'bad_args'; end if;
  if uid is not null and not exists (select 1 from public.profiles where id = uid) then uid := null; end if; -- angemeldet, aber noch nie in der Community
  if uid is not null and exists (select 1 from public.profiles where id = uid and banned) then raise exception 'banned'; end if;
  -- Spamschutz je Nutzer: Konto bzw. Gast-Anmeldung, sonst die Geräte-Kennung (nur als Hash gespeichert)
  s := case when uid is not null then 'u:' || uid::text else 'd:' || md5(coalesce(p_dev, '')) end;
  if (select count(*) from public.ff_reports where src = s and at > now() - interval '1 day') >= 10 then raise exception 'limit_user'; end if;
  -- gegen Massen-Einträge: höchstens 30 Meldungen in 10 Minuten (alle zusammen) und 500 je Tag
  if (select count(*) from public.ff_reports where at > now() - interval '10 minutes') >= 30
     or (select count(*) from public.ff_reports where at > now() - interval '1 day') >= 500 then raise exception 'limit'; end if;
  insert into public.ff_reports (rule, wave, chosen, verdict, answer, pattern, code, user_id, src)
    values (p_rule, coalesce(p_wave, ''), coalesce(p_chosen, ''), p_verdict, a, coalesce(p_pattern, ''), coalesce(p_code, ''), uid, s)
    returning id into n;
  -- Push nur an Admins (profiles.is_admin), nie an andere; ohne Abo legt _push_add nichts an
  for ad in select id from public.profiles where is_admin and not banned loop
    begin perform public._push_add(ad.id, 'ff', n, null, n); exception when others then null; end;
  end loop;
  return n;
end $$;

drop function if exists public.admin_ff_reports(int);
create or replace function public.admin_ff_reports(p_limit int default 200, p_done boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.at desc) from (
    select f.id, f.at, f.rule, f.wave, f.chosen, f.verdict, f.answer, f.pattern, f.code, f.done_at is not null done,
      case when p.id is null or p.is_anon then 'Gast' else coalesce('@' || p.handle, p.name, 'Konto') end who
    from public.ff_reports f left join public.profiles p on p.id = f.user_id
    where (f.done_at is not null) = coalesce(p_done, false)
    order by f.at desc limit least(greatest(coalesce(p_limit, 200), 1), 1000)) r), '[]'::jsonb);
end $$;

-- offene (ungelesene) Meldungen für den Zähler in der Moderation
create or replace function public.admin_ff_open() returns int
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return (select count(*) from public.ff_reports where done_at is null);
end $$;

-- „Erledigt“ (bzw. wieder offen); liefert die neue Zahl offener Meldungen
create or replace function public.admin_ff_done(p_id bigint, p_done boolean default true) returns int
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.ff_reports set done_at = case when coalesce(p_done, true) then coalesce(done_at, now()) end where id = p_id;
  return (select count(*) from public.ff_reports where done_at is null);
end $$;

create or replace function public.admin_ff_report_del(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  delete from public.ff_reports where id = p_id;
end $$;

revoke all on function public.ff_report(text, text, text, text, text, text, text, text), public.admin_ff_reports(int, boolean), public.admin_ff_open(),
  public.admin_ff_done(bigint, boolean), public.admin_ff_report_del(bigint) from public, anon, authenticated;
grant execute on function public.ff_report(text, text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_ff_reports(int, boolean), public.admin_ff_open(), public.admin_ff_done(bigint, boolean), public.admin_ff_report_del(bigint) to authenticated;

-- =====================================================================================================================
-- Emoji-Reaktionen (07.12.2026, Lenny) auf Beiträge, Kommentare (Antworten) und Privatnachrichten. Feste Auswahl von 6 Emojis, gespeichert als Schlüssel
-- (like 👍, heart ❤️, lol 😂, fire 🔥, target 🎯, think 🤔; Zuordnung in js/community/reaktionen.js). Je Person und Emoji höchstens eine Reaktion, mehrere
-- verschiedene Emojis je Nachricht erlaubt. Nur Konten reagieren (Gäste lesen). Lesen darf nur, wer auch den Inhalt lesen darf (Privatnachrichten: nur die
-- zwei Teilnehmer, auch nicht der Admin). Geschrieben wird wie überall nur über react_toggle (setzt bzw. nimmt nur die eigene Reaktion zurück); direkt
-- einfügen/löschen über die API ist verboten. Gelöschte Beiträge, Kommentare, Nachrichten und Konten nehmen ihre Reaktionen mit (on delete cascade).
-- Echtzeit: Tabelle in supabase_realtime (Supabase liefert INSERT nur an Leser laut RLS; bei DELETE nur die id, die App lädt dann neu).
-- Keine Push-Mitteilung (bewusst kein Trigger).
-- =====================================================================================================================
create table if not exists public.reactions (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  post_id    bigint references public.posts(id) on delete cascade,
  comment_id bigint references public.comments(id) on delete cascade,
  msg_id     bigint references public.dm_messages(id) on delete cascade,
  emoji      text not null check (emoji in ('like','heart','lol','fire','target','think')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(post_id, comment_id, msg_id) = 1)
);
create unique index if not exists reactions_post_uniq on public.reactions (post_id, user_id, emoji) where post_id is not null;
create unique index if not exists reactions_comment_uniq on public.reactions (comment_id, user_id, emoji) where comment_id is not null;
create unique index if not exists reactions_msg_uniq on public.reactions (msg_id, user_id, emoji) where msg_id is not null;
create index if not exists reactions_user_idx on public.reactions (user_id, created_at desc);

alter table public.reactions enable row level security;
revoke all on public.reactions from anon, authenticated;
grant select on public.reactions to anon, authenticated;

-- Darf der aktuelle Nutzer den Inhalt lesen? (security definer: Gäste ohne Anmeldung dürfen dm_messages gar nicht abfragen)
create or replace function public._rx_can(p_post bigint, p_comment bigint, p_msg bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when p_post is not null then exists (select 1 from public.posts p where p.id = p_post
           and (not p.hidden or p.author_id = auth.uid() or public.is_admin()))
    when p_comment is not null then exists (select 1 from public.comments c join public.posts p on p.id = c.post_id where c.id = p_comment
           and (not c.hidden or c.author_id = auth.uid() or public.is_admin()) and (not p.hidden or p.author_id = auth.uid() or public.is_admin()))
    when p_msg is not null then auth.uid() is not null and exists (select 1 from public.dm_messages m join public.dm_chats c on c.id = m.chat_id
           where m.id = p_msg and (c.a = auth.uid() or c.b = auth.uid()))
    else false end
$$;

drop policy if exists reactions_read on public.reactions;
create policy reactions_read on public.reactions for select using (public._rx_can(post_id, comment_id, msg_id));

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reactions') then
    alter publication supabase_realtime add table public.reactions;
  end if;
end $$;

-- Reaktionen je Inhalt: {"<id>": {"<emoji>": {"n": Anzahl, "me": true/false, "who": ["@Name", …]}}} (who höchstens 30, älteste zuerst)
create or replace function public._rx_json(p_type text, p_ids bigint[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(t.tid::text, t.e), '{}'::jsonb) from (
    select g.tid, jsonb_object_agg(g.emoji, jsonb_build_object('n', g.n, 'me', g.me, 'who', g.who)) e from (
      select x.tid, x.emoji, count(*) n, bool_or(x.user_id = auth.uid()) me,
             (array_agg(x.nm order by x.created_at, x.id))[1:30] who
      from (select case p_type when 'post' then r.post_id when 'comment' then r.comment_id else r.msg_id end tid, r.emoji, r.user_id, r.created_at, r.id,
                   case when pr.handle is not null then '@' || pr.handle else coalesce(pr.name, 'Mitglied') end nm
            from public.reactions r join public.profiles pr on pr.id = r.user_id
            where (p_type = 'post' and r.post_id = any(p_ids)) or (p_type = 'comment' and r.comment_id = any(p_ids)) or (p_type = 'msg' and r.msg_id = any(p_ids))) x
      group by x.tid, x.emoji) g
    group by g.tid) t
$$;

-- Lesen (auch Gäste ohne Anmeldung): nur Inhalte, die der Nutzer lesen darf, höchstens 200 auf einmal
create or replace function public.react_list(p_type text, p_ids bigint[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ok bigint[];
begin
  if p_type is null or p_type not in ('post','comment','msg') then raise exception 'bad_args'; end if;
  if p_ids is null or cardinality(p_ids) = 0 then return '{}'::jsonb; end if;
  if cardinality(p_ids) > 200 then raise exception 'bad_args'; end if;
  select array_agg(i) into ok from unnest(p_ids) i
    where public._rx_can(case when p_type = 'post' then i end, case when p_type = 'comment' then i end, case when p_type = 'msg' then i end);
  if ok is null then return '{}'::jsonb; end if;
  return public._rx_json(p_type, ok);
end $$;

-- Eigene Reaktion setzen bzw. zurücknehmen. Nur Konten, nicht gesperrt, nur sichtbare Inhalte (nicht ausgeblendet), Privatnachricht nur unter Freunden
-- ohne Blockierung; höchstens 60 neue Reaktionen je Minute. Antwort: {r: Reaktionen dieses Inhalts wie ein Eintrag von react_list, on: jetzt gesetzt?}.
create or replace function public.react_toggle(p_type text, p_id bigint, p_emoji text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles := public._acct(); pid bigint; cid bigint; mid bigint; c public.dm_chats; other uuid; n int; nowon boolean;
begin
  if p_type is null or p_type not in ('post','comment','msg') or p_id is null then raise exception 'bad_args'; end if;
  if p_emoji is null or p_emoji not in ('like','heart','lol','fire','target','think') then raise exception 'bad_emoji'; end if;
  pid := case when p_type = 'post' then p_id end; cid := case when p_type = 'comment' then p_id end; mid := case when p_type = 'msg' then p_id end;
  if not public._rx_can(pid, cid, mid) then raise exception 'no_target'; end if;
  if pid is not null and exists (select 1 from public.posts where id = pid and hidden) then raise exception 'no_target'; end if;
  if cid is not null and exists (select 1 from public.comments k join public.posts p on p.id = k.post_id where k.id = cid and (k.hidden or p.hidden)) then raise exception 'no_target'; end if;
  if mid is not null then
    select ch.* into c from public.dm_messages m join public.dm_chats ch on ch.id = m.chat_id where m.id = mid;
    other := case when c.a = me.id then c.b else c.a end;
    if public._blocked(me.id, other) then raise exception 'blocked'; end if;
    if not public._friends(me.id, other) then raise exception 'not_friends'; end if;
  end if;
  delete from public.reactions where user_id = me.id and emoji = p_emoji
    and post_id is not distinct from pid and comment_id is not distinct from cid and msg_id is not distinct from mid;
  get diagnostics n = row_count;
  nowon := n = 0;
  if nowon then
    if (select count(*) from public.reactions where user_id = me.id and created_at > now() - interval '1 minute') >= 60 then raise exception 'limit_react'; end if;
    insert into public.reactions (user_id, post_id, comment_id, msg_id, emoji) values (me.id, pid, cid, mid, p_emoji) on conflict do nothing;
  end if;
  return jsonb_build_object('r', coalesce(public._rx_json(p_type, array[p_id])->(p_id::text), '{}'::jsonb), 'on', nowon);
end $$;

revoke all on function public._rx_can(bigint, bigint, bigint), public._rx_json(text, bigint[]), public.react_list(text, bigint[]),
  public.react_toggle(text, bigint, text) from public, anon, authenticated;
grant execute on function public._rx_can(bigint, bigint, bigint) to anon, authenticated; -- in der Lese-Regel benutzt
grant execute on function public.react_list(text, bigint[]) to anon, authenticated;
grant execute on function public.react_toggle(text, bigint, text) to authenticated;

-- =====================================================================================================================
-- Übersetzen mit DeepL (09.12.2026, Lenny). Beiträge, Kommentare und Privatnachrichten speichern beim Absenden ihre Sprache (Spalte lang, Trigger
-- _lang_trg: einfache Erkennung über häufige Wörter, sonst die Sprache des Verfassers). Ist ein Text in einer anderen Sprache als der des Lesers,
-- zeigt die App „Übersetzen“. Übersetzt wird nur auf Knopfdruck, nur für Konten, über die Edge Function uebersetzen (DeepL API Free, Secret
-- DEEPL_KEY). Jede Übersetzung wird je Text und Sprache einmal gespeichert (translations) und gilt dann für alle Leser; neue Übersetzungen
-- zählen je Nutzer, höchstens 50 am Tag (translate_log). Beide Tabellen ohne Lese-Regeln: nur über tr_source/tr_save (Service-Rolle).
-- =====================================================================================================================
-- Sprache eines Textes: Wörter, die es nur im Deutschen bzw. nur im Englischen häufig gibt (mehrdeutige wie „was“, „in“, „an“ fehlen bewusst).
-- Ohne Treffer bzw. Gleichstand: Sprache des Verfassers (_user_lang), ohne Text null.
create or replace function public._text_lang(p_text text, p_user uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare t text := ' ' || lower(regexp_replace(coalesce(p_text, ''), '[^[:alpha:]äöüßÄÖÜ'']+', ' ', 'g')) || ' '; de int := 0; en int := 0; w text;
begin
  if btrim(t) = '' then return null; end if;
  if t ~ '[äöüß]' then de := de + 2; end if;
  foreach w in array array['der','die','das','und','ist','nicht','ich','du','ein','eine','einen','mit','auf','für','von','zu','den','dem','wie','auch',
    'sich','noch','welle','wellen','aber','oder','hier','wird','sind','bei','nach','schon','mal','kann','muss','dass','jetzt','meine','deine','hat',
    'habe','gibt','sehe','siehst','zählung','kurs','danke','oben','unten','warum','weil','keine','kein','sehr','gut'] loop
    if position(' ' || w || ' ' in t) > 0 then de := de + 1; end if;
  end loop;
  foreach w in array array['the','and','is','not','you','with','on','for','of','to','this','that','what','it','are','be','have','has','wave','waves',
    'but','or','here','can','must','my','your','i','i''m','just','very','why','because','no','see','count','price','thanks','think','looks','would',
    'should','there','they','we','good','up','down'] loop
    if position(' ' || w || ' ' in t) > 0 then en := en + 1; end if;
  end loop;
  if de > en then return 'de'; elsif en > de then return 'en'; end if;
  return public._user_lang(p_user);
end $$;
revoke all on function public._text_lang(text, uuid) from public, anon, authenticated;

-- Spalten lang: bei den Tabellen posts, comments, dm_messages oben

-- Beim Absenden setzen (alle Wege: Konten, Gäste über gast-schreiben, Prognosen); to_jsonb, weil die drei Tabellen verschiedene Spalten haben
create or replace function public._lang_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare j jsonb := to_jsonb(new);
begin
  if new.lang is null then
    new.lang := public._text_lang(btrim(coalesce(j->>'title', '') || ' ' || coalesce(j->>'body', '')), coalesce(j->>'author_id', j->>'sender_id')::uuid);
  end if;
  return new;
end $$;
revoke all on function public._lang_trg() from public, anon, authenticated;
drop trigger if exists posts_lang on public.posts;
create trigger posts_lang before insert on public.posts for each row execute function public._lang_trg();
drop trigger if exists comments_lang on public.comments;
create trigger comments_lang before insert on public.comments for each row execute function public._lang_trg();
drop trigger if exists dm_messages_lang on public.dm_messages;
create trigger dm_messages_lang before insert on public.dm_messages for each row execute function public._lang_trg();
-- Bestehende Einträge (einmalig, mehrfach ausführbar): Sprache nachtragen
update public.posts set lang = public._text_lang(btrim(title || ' ' || body), author_id) where lang is null;
update public.comments set lang = public._text_lang(body, author_id) where lang is null;
update public.dm_messages set lang = public._text_lang(body, sender_id) where lang is null and body <> '';

create table if not exists public.translations (
  kind       text not null check (kind in ('post','comment','dm')),
  item_id    bigint not null,
  lang       text not null check (lang in ('de','en')),     -- Zielsprache
  src_hash   text not null,                                 -- md5 des Originals (geänderter Text → neu übersetzen)
  title      text,
  body       text not null default '',
  created_at timestamptz not null default now(),
  primary key (kind, item_id, lang)
);
alter table public.translations enable row level security; -- keine Regeln: nur über tr_source/tr_save
create table if not exists public.translate_log (
  id      bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind    text not null, item_id bigint not null, chars int not null default 0,
  at      timestamptz not null default now()
);
create index if not exists translate_log_user_idx on public.translate_log (user_id, at desc);
alter table public.translate_log enable row level security;

-- Gelöschter Text → seine Übersetzungen auch
create or replace function public._tr_gone() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.translations where kind = case tg_table_name when 'posts' then 'post' when 'comments' then 'comment' else 'dm' end and item_id = old.id;
  return old;
end $$;
revoke all on function public._tr_gone() from public, anon, authenticated;
drop trigger if exists posts_tr_gone on public.posts;
create trigger posts_tr_gone after delete on public.posts for each row execute function public._tr_gone();
drop trigger if exists comments_tr_gone on public.comments;
create trigger comments_tr_gone after delete on public.comments for each row execute function public._tr_gone();
drop trigger if exists dm_messages_tr_gone on public.dm_messages;
create trigger dm_messages_tr_gone after delete on public.dm_messages for each row execute function public._tr_gone();

-- Text holen, den p_uid lesen darf: {cached, title, body, src}. Fehler: need_account, no_target, same_lang, limit_translate (50 neue am Tag, Berlin)
create or replace function public.tr_source(p_uid uuid, p_kind text, p_id bigint, p_lang text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me public.profiles; ti text; bo text; la text; h text; tr public.translations; c public.dm_chats;
begin
  select * into me from public.profiles where id = p_uid;
  if not found or me.is_anon then raise exception 'need_account'; end if;
  if p_lang not in ('de','en') then raise exception 'bad_request'; end if;
  if p_kind = 'post' then
    select p.title, p.body, p.lang into ti, bo, la from public.posts p where p.id = p_id and (not p.hidden or p.author_id = me.id or me.is_admin);
  elsif p_kind = 'comment' then
    select null, k.body, k.lang into ti, bo, la from public.comments k join public.posts p on p.id = k.post_id
      where k.id = p_id and ((not k.hidden and not p.hidden) or k.author_id = me.id or me.is_admin);
  elsif p_kind = 'dm' then
    select null, m.body, m.lang into ti, bo, la from public.dm_messages m join public.dm_chats ch on ch.id = m.chat_id
      where m.id = p_id and (ch.a = me.id or ch.b = me.id);
  else raise exception 'bad_request';
  end if;
  if not found or coalesce(btrim(coalesce(ti, '') || bo), '') = '' then raise exception 'no_target'; end if;
  if la = p_lang then raise exception 'same_lang'; end if;
  h := md5(coalesce(ti, '') || chr(1) || bo);
  select * into tr from public.translations where kind = p_kind and item_id = p_id and lang = p_lang and src_hash = h;
  if found then return jsonb_build_object('cached', true, 'title', tr.title, 'body', tr.body); end if;
  if (select count(*) from public.translate_log where user_id = me.id
        and at >= (date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin')) >= 50 then raise exception 'limit_translate'; end if;
  return jsonb_build_object('cached', false, 'title', ti, 'body', bo, 'src', la);
end $$;

-- Übersetzung speichern (für alle Leser) und für den Nutzer zählen
create or replace function public.tr_save(p_uid uuid, p_kind text, p_id bigint, p_lang text, p_title text, p_body text, p_chars int default 0) returns jsonb
language plpgsql security definer set search_path = public as $$
declare ti text; bo text;
begin
  if p_kind = 'post' then select title, body into ti, bo from public.posts where id = p_id;
  elsif p_kind = 'comment' then select null, body into ti, bo from public.comments where id = p_id;
  elsif p_kind = 'dm' then select null, body into ti, bo from public.dm_messages where id = p_id;
  else raise exception 'bad_request'; end if;
  if not found then raise exception 'no_target'; end if;
  insert into public.translations (kind, item_id, lang, src_hash, title, body)
  values (p_kind, p_id, p_lang, md5(coalesce(ti, '') || chr(1) || bo), left(p_title, 400), left(coalesce(p_body, ''), 12000))
  on conflict (kind, item_id, lang) do update set src_hash = excluded.src_hash, title = excluded.title, body = excluded.body, created_at = now();
  insert into public.translate_log (user_id, kind, item_id, chars) values (p_uid, p_kind, p_id, greatest(coalesce(p_chars, 0), 0));
  return jsonb_build_object('title', left(p_title, 400), 'body', coalesce(p_body, ''));
end $$;
revoke all on function public.tr_source(uuid, text, bigint, text), public.tr_save(uuid, text, bigint, text, text, text, int) from public, anon, authenticated;
grant execute on function public.tr_source(uuid, text, bigint, text), public.tr_save(uuid, text, bigint, text, text, text, int) to service_role;

-- =====================================================================================================================
-- EW-Marathon (09.12.2026, Lenny): wöchentlicher Wettbewerb mit Rangliste. Details: docs/marathon.md.
-- Läufe und Ergebnisse schreibt nur die Edge Function „marathon“ (Service-Rolle). Sie erzeugt die Runden aus dem Wochen-Seed und prüft die
-- Antworten selbst (supabase/functions/marathon/logik.js = Code der App); der Browser schickt nur Antworten, nie Punkte.
-- Lesen darf jeder: Rangliste (marathon_board), Archiv (marathon_weeks), Abzeichen (marathon_badges).
-- Woche = ISO-Kalenderwoche nach deutscher Zeit ('2026-W50'), Wechsel Montag 0 Uhr. Zum Testen verschieben: select public.marathon_shift(7);
-- (alle Zeiten 7 Tage später, also nächste Woche), zurück mit select public.marathon_shift(0);
create table if not exists public.marathon_runs (
  id          uuid primary key default gen_random_uuid(),
  week        text not null check (week ~ '^\d{4}-W\d{2}$'),
  user_id     uuid not null references auth.users(id) on delete cascade,
  guest       boolean not null default false,
  state       text not null default 'run' check (state in ('run', 'done', 'quit')),
  stage       int not null default 0,         -- Etappe, die läuft bzw. als nächste kommt (0–3; 4 = fertig)
  ready       boolean not null default false, -- „Ich bin bereit“ für diese Etappe gedrückt
  rounds      jsonb not null default '[]',    -- je Runde {o: geöffnet, d: fertig (ms), r: ok|half|f, p: Punkte, n: Fehlversuche, tp: Tipps, a: ask}
  points      int not null default 0,
  time_ms     bigint not null default 0,
  claim       uuid not null default gen_random_uuid(), -- Gast: Schlüssel zum Eintragen nach der Anmeldung (nur der Gast kennt ihn)
  claimed_by  uuid references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  finished_at timestamptz,
  unique (week, user_id)
);
create table if not exists public.marathon_results (
  week        text not null,
  user_id     uuid not null references auth.users(id) on delete cascade,
  run_id      uuid references public.marathon_runs(id) on delete set null,
  points      int not null,
  time_ms     bigint not null,
  finished_at timestamptz not null,
  primary key (week, user_id)
);
create index if not exists marathon_results_rank on public.marathon_results (week, points desc, time_ms);
create table if not exists public.marathon_cfg (
  id int primary key default 1 check (id = 1),
  shift_days int not null default 0 -- nur zum Testen: so viele Tage in die Zukunft (Wochenwechsel)
);
insert into public.marathon_cfg (id) values (1) on conflict do nothing;
alter table public.marathon_runs enable row level security;
alter table public.marathon_results enable row level security;
alter table public.marathon_cfg enable row level security;
drop policy if exists marathon_results_read on public.marathon_results;
create policy marathon_results_read on public.marathon_results for select using (true);
revoke all on public.marathon_runs, public.marathon_cfg from anon, authenticated;
revoke insert, update, delete, truncate on public.marathon_results from anon, authenticated;
grant select on public.marathon_results to anon, authenticated;

-- aktuelle Woche nach deutscher Zeit (mit Test-Verschiebung)
create or replace function public._mt_week() returns text
language sql stable security definer set search_path = public as $$
  select to_char((now() + make_interval(days => coalesce((select shift_days from public.marathon_cfg where id = 1), 0))) at time zone 'Europe/Berlin', 'IYYY"-W"IW')
$$;
-- Wochenwechsel zum Testen (nur im SQL Editor bzw. als Service-Rolle)
create or replace function public.marathon_shift(p_days int) returns text
language plpgsql security definer set search_path = public as $$
begin
  update public.marathon_cfg set shift_days = coalesce(p_days, 0) where id = 1;
  return public._mt_week();
end $$;

-- Name für die Rangliste: @Name, sonst Anzeigename
create or replace function public._mt_name(p_user uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce('@' || (to_jsonb(p) ->> 'handle'), p.name, 'Mitglied') from public.profiles p where p.id = p_user
$$;

-- Rangliste einer Woche (Standard: aktuelle). Platz nach Punkten, bei Gleichstand kürzere Gesamtzeit. n = Teilnehmer,
-- rows = die ersten p_limit, me = eigene Zeile (auch außerhalb der ersten), live = Woche läuft noch
create or replace function public.marathon_board(p_week text default null, p_limit int default 100) returns jsonb
language sql stable security definer set search_path = public as $$
  with w as (select coalesce(p_week, public._mt_week()) as week),
  r as (select m.user_id, m.points, m.time_ms, rank() over (order by m.points desc, m.time_ms asc) as place
        from public.marathon_results m, w where m.week = w.week)
  select jsonb_build_object('week', (select week from w), 'live', (select week from w) = public._mt_week(), 'n', (select count(*) from r),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('place', x.place, 'user', x.user_id, 'name', public._mt_name(x.user_id), 'points', x.points, 'time', x.time_ms)
                       order by x.place, x.time_ms) from (select * from r order by place, time_ms limit greatest(1, least(coalesce(p_limit, 100), 500))) x), '[]'::jsonb),
    'me', (select jsonb_build_object('place', r.place, 'user', r.user_id, 'name', public._mt_name(r.user_id), 'points', r.points, 'time', r.time_ms)
           from r where r.user_id = auth.uid()))
$$;

-- Archiv: vergangene Wochen mit Teilnehmerzahl und den ersten drei (neueste zuerst)
create or replace function public.marathon_weeks(p_limit int default 20) returns jsonb
language sql stable security definer set search_path = public as $$
  with r as (select m.week, m.user_id, m.points, m.time_ms, rank() over (partition by m.week order by m.points desc, m.time_ms asc) as place,
                    count(*) over (partition by m.week) as n
             from public.marathon_results m where m.week < public._mt_week())
  select coalesce(jsonb_agg(jsonb_build_object('week', w.week, 'n', w.n, 'top', w.top) order by w.week desc), '[]'::jsonb)
  from (select week, max(n) as n, jsonb_agg(jsonb_build_object('place', place, 'user', user_id, 'name', public._mt_name(user_id), 'points', points)
               order by place, time_ms) filter (where place <= 3) as top
        from r group by week order by week desc limit greatest(1, least(coalesce(p_limit, 20), 100))) w
$$;

-- Abzeichen eines Kontos: Platz 1–3 in abgeschlossenen Wochen (Gold, Silber, Bronze plus KW)
create or replace function public.marathon_badges(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('week', x.week, 'place', x.place) order by x.week desc), '[]'::jsonb)
  from (select m.week, m.user_id, rank() over (partition by m.week order by m.points desc, m.time_ms asc) as place
        from public.marathon_results m where m.week < public._mt_week()) x
  where x.user_id = p_user and x.place <= 3
$$;

-- ---- Anonyme Zähler je Woche für die Admin-Seite „Statistik“ (11.12.2026, Lenny): nur Woche, Gast ja/nein, Art und Anzahl (bei beendeten
-- Läufen und Eintragungen zusätzlich die Summe der Punkte für den Durchschnitt). Keine Kennung, keine IP, kein Bezug zum Lauf; bleiben nach dem Löschen
-- eines Kontos stehen. Läufe von Admin-Konten zählen nicht, seit 18.12.2026 auch keine Gast-Läufe auf Admin-Geräten (_stat_nostat, stat_skip).
-- k: start = gestartet, e1–e4 = Etappe abgeschlossen, done = komplett beendet, quit = vorzeitig beendet, claim = Gast hat sich danach angemeldet und eingetragen
create table if not exists public.marathon_stats (
  week  text not null check (week ~ '^\d{4}-W\d{2}$'),
  guest boolean not null,
  k     text not null check (k in ('start', 'e1', 'e2', 'e3', 'e4', 'done', 'quit', 'claim')),
  n     int not null default 0,
  pts   bigint not null default 0,
  primary key (week, guest, k)
);
alter table public.marathon_stats enable row level security;
revoke all on public.marathon_stats from anon, authenticated;
create or replace function public._mt_stat(p_week text, p_guest boolean, p_k text, p_pts int default 0) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.marathon_stats (week, guest, k, n, pts) values (p_week, coalesce(p_guest, false), p_k, 1, coalesce(p_pts, 0))
  on conflict (week, guest, k) do update set n = public.marathon_stats.n + 1, pts = public.marathon_stats.pts + excluded.pts;
exception when others then null; -- die Statistik hält den Marathon nie auf
end $$;
create or replace function public._mt_adm(p_uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = p_uid), false)
$$;

-- ---- nur für die Edge Function (Service-Rolle)
-- Stand: aktuelle Woche, Verschiebung, Lauf des Nutzers (oder null), eingetragenes Ergebnis des Nutzers (Konto, auch über einen Gast-Lauf)
create or replace function public.mt_srv_get(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('week', public._mt_week(), 'shift', (select shift_days from public.marathon_cfg where id = 1),
    'run', (select to_jsonb(r) from public.marathon_runs r where r.user_id = p_uid and r.week = public._mt_week()),
    'result', (select to_jsonb(m) from public.marathon_results m where m.user_id = p_uid and m.week = public._mt_week()),
    'adm', public._mt_adm(p_uid))
$$;
-- Lauf anlegen: ein Versuch pro Woche (auch nicht, wenn das Konto schon über einen Gast-Lauf eingetragen ist).
-- Admins (17.12.2026, Lenny) dürfen beliebig oft spielen: ein beendeter Lauf dieser Woche wird ersetzt (gelöscht), das Ergebnis in der Rangliste
-- bleibt das des ersten Durchgangs (_mt_result übernimmt nur ein früher beendetes; run_id wird beim Löschen null). Ein laufender Lauf bleibt gesperrt.
create or replace function public.mt_srv_start(p_uid uuid, p_week text, p_guest boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.marathon_runs;
begin
  if p_week is distinct from public._mt_week() then raise exception 'mt_week'; end if;
  if public._mt_adm(p_uid) then
    if exists (select 1 from public.marathon_runs where user_id = p_uid and week = p_week and state = 'run') then raise exception 'mt_used'; end if;
    delete from public.marathon_runs where user_id = p_uid and week = p_week;
  elsif exists (select 1 from public.marathon_runs where user_id = p_uid and week = p_week)
     or exists (select 1 from public.marathon_results where user_id = p_uid and week = p_week) then raise exception 'mt_used'; end if;
  insert into public.marathon_runs (week, user_id, guest) values (p_week, p_uid, coalesce(p_guest, false)) returning * into r;
  if not public._stat_nostat(p_uid) then perform public._mt_stat(r.week, r.guest, 'start'); end if; -- anonymer Zähler (11.12.2026)
  return to_jsonb(r);
end $$;
-- Ergebnis eintragen: hat das Konto schon eins in dieser Woche, zählt das zuerst beendete
create or replace function public._mt_result(p_week text, p_uid uuid, p_run uuid, p_points int, p_time bigint, p_at timestamptz) returns void
language sql security definer set search_path = public as $$
  insert into public.marathon_results (week, user_id, run_id, points, time_ms, finished_at) values (p_week, p_uid, p_run, p_points, p_time, p_at)
  on conflict (week, user_id) do update set run_id = excluded.run_id, points = excluded.points, time_ms = excluded.time_ms, finished_at = excluded.finished_at
  where excluded.finished_at < public.marathon_results.finished_at
$$;
-- Lauf speichern; am Ende (done/quit) bei Konten das Ergebnis eintragen
create or replace function public.mt_srv_save(p_id uuid, p_stage int, p_ready boolean, p_rounds jsonb, p_state text, p_points int, p_time bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.marathon_runs; o int; s int;
begin
  select stage into o from public.marathon_runs where id = p_id and state = 'run';
  update public.marathon_runs set stage = p_stage, ready = p_ready, rounds = p_rounds, state = p_state, points = p_points, time_ms = p_time,
    finished_at = case when p_state <> 'run' and finished_at is null then now() else finished_at end
  where id = p_id and state = 'run' returning * into r;
  if not found then raise exception 'mt_closed'; end if;
  -- anonyme Zähler (11.12.2026): jede neu abgeschlossene Etappe, am Ende komplett bzw. vorzeitig mit Punkten
  if not public._stat_nostat(r.user_id) then
    for s in (coalesce(o, 0) + 1) .. least(r.stage, 4) loop perform public._mt_stat(r.week, r.guest, 'e' || s); end loop;
    if r.state <> 'run' then perform public._mt_stat(r.week, r.guest, r.state, r.points); end if;
  end if;
  if r.state <> 'run' and not r.guest and r.week = public._mt_week() then perform public._mt_result(r.week, r.user_id, r.id, r.points, r.time_ms, r.finished_at); end if;
  return to_jsonb(r);
end $$;
-- Gast-Lauf nach der Anmeldung eintragen (nur in derselben Woche, nur beendete Läufe, nur einmal)
create or replace function public.mt_srv_claim(p_uid uuid, p_claim uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.marathon_runs;
begin
  select * into r from public.marathon_runs where claim = p_claim and guest for update;
  if not found then raise exception 'mt_claim'; end if;
  if exists (select 1 from public.test_guests g where g.uid = r.user_id) then raise exception 'mt_claim'; end if; -- Lauf aus dem Testmodus: nie in die Rangliste (21.12.2026)
  if r.week <> public._mt_week() then raise exception 'mt_week'; end if;
  if r.state = 'run' then raise exception 'mt_running'; end if;
  if r.claimed_by is not null and r.claimed_by <> p_uid then raise exception 'mt_claim'; end if;
  update public.marathon_runs set claimed_by = p_uid where id = r.id;
  perform public._mt_result(r.week, p_uid, r.id, r.points, r.time_ms, r.finished_at);
  -- anonymer Zähler (11.12.2026): nur beim ersten Eintragen und nur, wenn dieser Lauf jetzt das Ergebnis des Kontos ist (hat das Konto schon ein früheres, zählt es nicht)
  if r.claimed_by is null and not public._stat_nostat(p_uid) and exists (select 1 from public.marathon_results m where m.week = r.week and m.user_id = p_uid and m.run_id = r.id)
  then perform public._mt_stat(r.week, true, 'claim', r.points); end if;
  return (select to_jsonb(m) from public.marathon_results m where m.week = r.week and m.user_id = p_uid);
end $$;

revoke all on function public._mt_week(), public.marathon_shift(int), public._mt_name(uuid), public.mt_srv_get(uuid), public.mt_srv_start(uuid, text, boolean),
  public._mt_result(text, uuid, uuid, int, bigint, timestamptz), public.mt_srv_save(uuid, int, boolean, jsonb, text, int, bigint), public.mt_srv_claim(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public._mt_week(), public._mt_name(uuid) to anon, authenticated; -- werden in den Lese-Funktionen (security definer) aufgerufen
grant execute on function public.marathon_board(text, int), public.marathon_weeks(int), public.marathon_badges(uuid) to anon, authenticated;
revoke all on function public._mt_stat(text, boolean, text, int), public._mt_adm(uuid) from public, anon, authenticated;

-- Admin-Seite „Statistik“, Bereich „Marathon“: aktuelle Woche und Vorwochen (neueste zuerst), je Gast (g) und angemeldet (a) die Zähler
-- {start, e1–e4, done, quit, claim, pts = Summe der Punkte beendeter Läufe}. Nur Admin; nie stable (_admin schreibt).
create or replace function public.admin_marathon_stats(p_weeks int default 12) returns jsonb
language plpgsql security definer set search_path = public as $$
declare w text := public._mt_week(); res jsonb;
begin
  perform public._admin();
  select coalesce(jsonb_agg(jsonb_build_object('week', x.week,
      'g', coalesce((select jsonb_object_agg(m.k, m.n) || jsonb_build_object('pts', coalesce(sum(m.pts) filter (where m.k in ('done', 'quit')), 0))
                     from public.marathon_stats m where m.week = x.week and m.guest), jsonb_build_object('pts', 0)),
      'a', coalesce((select jsonb_object_agg(m.k, m.n) || jsonb_build_object('pts', coalesce(sum(m.pts) filter (where m.k in ('done', 'quit')), 0))
                     from public.marathon_stats m where m.week = x.week and not m.guest), jsonb_build_object('pts', 0)))
    order by x.week desc), '[]'::jsonb) into res
  from (select week from (select w as week union select distinct week from public.marathon_stats where week <= w) q
        order by week desc limit greatest(1, least(coalesce(p_weeks, 12), 104))) x;
  return jsonb_build_object('week', w, 'weeks', res);
end $$;
revoke all on function public.admin_marathon_stats(int) from public, anon;
grant execute on function public.admin_marathon_stats(int) to authenticated;
grant execute on function public.marathon_shift(int), public.mt_srv_get(uuid), public.mt_srv_start(uuid, text, boolean),
  public.mt_srv_save(uuid, int, boolean, jsonb, text, int, bigint), public.mt_srv_claim(uuid, uuid) to service_role;

-- Mitteilung „Neuer EW-Marathon ist live“ (09.12.2026): montags ab 8 Uhr deutscher Zeit je Konto mit Push-Abo und Schalter „Neuer EW-Marathon“
-- (push_prefs.mt, anfangs an) eine Zeile 'mt' in push_queue, dann push-senden anstoßen. mt_at verhindert einen zweiten Versand in derselben Woche.
-- Text: push-senden (message, kind 'mt'), Ziel /?marathon=1.
create or replace function public.marathon_week_kick() returns int
language plpgsql security definer set search_path = public as $$
declare n int; cfg public.push_cfg;
begin
  insert into public.push_prefs (user_id) select distinct s.user_id from public.push_subs s on conflict (user_id) do nothing; -- Standard: an
  with u as (
    update public.push_prefs pr set mt_at = now()
    where pr.mt and (pr.mt_at is null or pr.mt_at < now() - interval '6 days')
      and exists (select 1 from public.push_subs s where s.user_id = pr.user_id)
    returning pr.user_id)
  insert into public.push_queue (user_id, kind) select user_id, 'mt' from u;
  get diagnostics n = row_count;
  if n > 0 then
    select * into cfg from public.push_cfg where id = 1;
    begin
      perform net.http_post(url := cfg.url, body := '{}'::jsonb,
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-key', cfg.key), timeout_milliseconds := 3000);
    exception when others then null;
    end;
  end if;
  return n;
end $$;
revoke all on function public.marathon_week_kick() from public, anon, authenticated;

-- Zeitplan: montags 6 und 7 Uhr UTC; gesendet wird, sobald es in Deutschland 8 Uhr ist (Sommer 6 Uhr UTC, Winter 7 Uhr UTC), einmal je Woche
do $$ begin
  perform cron.schedule('marathon-montag', '0 6,7 * * 1',
    $c$select public.marathon_week_kick() where extract(hour from now() at time zone 'Europe/Berlin') >= 8$c$);
exception when others then raise notice 'Zeitplan für den EW-Marathon nicht angelegt: %', sqlerrm;
end $$;

-- =====================================================================================================================
-- Admin-Testmodus (21.12.2026, Lenny). Details: docs/testmodus.md. Browser: js/testmodus.js.
-- Im Testmodus schickt der Browser JEDEN Funktionsaufruf über test_rpc: Die Funktion läuft echt (gleiche Rechte, gleiche Antwort), danach wird
-- alles, was sie geschrieben hat, zurückgenommen. Darum zählt nichts und nichts ändert sich, auch bei künftigen Funktionen, ohne Eintrag hier.
-- Schlüssel (token) gibt es nur für das Admin-Konto (test_start), gültig 24 Stunden, auch wenn man im Test abgemeldet ist.
create or replace function public._test_ok(p_token uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.test_sessions s join public.profiles p on p.id = s.user_id
                 where s.token = p_token and s.until > now() and p.is_admin)
$$;
-- Testsitzung samt Wegwerf-Gästen löschen (mit dem Nutzer verschwinden seine Marathon-Läufe)
create or replace function public._test_drop(p_token uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  delete from auth.users u using public.test_guests g where g.token = p_token and u.id = g.uid and u.is_anonymous;
  delete from public.test_sessions where token = p_token;
end $$;
-- Testmodus starten (nur Admin); räumt abgelaufene Sitzungen weg (Tab ohne „Beenden“ geschlossen)
create or replace function public.test_start() returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.test_sessions;
begin
  perform public._admin();
  perform public._test_drop(s.token) from public.test_sessions s where s.until < now();
  insert into public.test_sessions (user_id) values (auth.uid()) returning * into r;
  return jsonb_build_object('token', r.token, 'user', r.user_id);
end $$;
-- Wegwerf-Gast der Testsitzung anmelden (Aufruf mit der Anmeldung des Gasts): zählt nie, kommt nie in die Rangliste
create or replace function public.test_guest(p_token uuid) returns boolean
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public._test_ok(p_token) then raise exception 'test_expired'; end if;
  if not coalesce((select u.is_anonymous from auth.users u where u.id = auth.uid()), false) then raise exception 'not_guest'; end if;
  insert into public.test_guests (uid, token) values (auth.uid(), p_token) on conflict (uid) do nothing;
  return true;
end $$;
create or replace function public.test_end(p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  perform public._test_drop(p_token); return true;
end $$;
-- Funktion ausführen, Antwort merken, alles zurücknehmen. Bewusst KEIN security definer: Es gelten genau die Rechte des Aufrufers.
create or replace function public.test_rpc(p_token uuid, p_fn text, p_args jsonb default '{}') returns jsonb
language plpgsql set search_path = public as $$
declare f record; a jsonb := coalesce(p_args, '{}'::jsonb); names text := ''; cols text := ''; q text; r jsonb; i int; nm text;
begin
  if not public._test_ok(p_token) then raise exception 'test_expired'; end if;
  -- passende Funktion wie bei PostgREST: alle geschickten Parameter bekannt, alle ohne Standardwert geschickt
  select p.* into f from pg_catalog.pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname = p_fn and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
    and not exists (select 1 from jsonb_object_keys(a) k where k <> all (coalesce(p.proargnames[1:p.pronargs], '{}'::text[])))
    and not exists (select 1 from generate_series(1, p.pronargs - p.pronargdefaults) j where not a ? p.proargnames[j])
  order by p.pronargs limit 1;
  if not found then raise exception 'Could not find the function public.% in the schema cache', p_fn; end if;
  for i in 1 .. f.pronargs loop
    nm := f.proargnames[i];
    if a ? nm then
      names := names || case when names = '' then '' else ', ' end || format('%I => _.%I', nm, nm);
      cols := cols || case when cols = '' then '' else ', ' end || format('%I %s', nm, format_type(f.proargtypes[i - 1], null));
    end if;
  end loop;
  q := format('public.%I(%s)', p_fn, names);
  q := case when f.proretset then
         'select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from ' || case when cols = '' then '' else 'jsonb_to_record($1) as _(' || cols || '), lateral ' end || q || ' x'
       else 'select ' || case when f.prorettype = 'void'::regtype then 'null::jsonb from (select ' || q || case when cols = '' then '' else ' from jsonb_to_record($1) as _(' || cols || ')' end || ') x'
                              else 'to_jsonb(' || q || ')' || case when cols = '' then '' else ' from jsonb_to_record($1) as _(' || cols || ')' end end end;
  begin
    execute q into r using a;
    raise exception 'zurücknehmen' using errcode = 'WCTST'; -- nimmt alles seit „begin“ zurück, die Antwort in r bleibt
  exception when sqlstate 'WCTST' then null;
  end;
  return r;
end $$;
revoke all on function public._test_ok(uuid), public._test_drop(uuid), public.test_start(), public.test_guest(uuid), public.test_end(uuid),
  public.test_rpc(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.test_start(), public.test_guest(uuid) to authenticated;
grant execute on function public._test_ok(uuid), public.test_end(uuid), public.test_rpc(uuid, text, jsonb) to anon, authenticated;

-- =====================================================================================================================
-- Dich als Admin markieren (einmalig, NACHDEM du dich in der App per E-Mail-Link angemeldet hast).
-- Zeile ohne die zwei Striche am Anfang ausführen und deine E-Mail-Adresse einsetzen:
-- update public.profiles set is_admin = true where id = (select id from auth.users where email = 'DEINE@EMAIL.DE');
-- =====================================================================================================================
