-- Vínculo — schema Supabase/Postgres para MVP com usuários reais de teste.
-- Execute em um projeto Supabase novo pelo SQL Editor.
-- Revise com especialista de segurança e privacidade antes de produção.
-- Nenhum segredo deve ser colocado neste arquivo.
--
-- Princípios:
-- 1. O app usa somente URL + anon/publishable key; RLS limita cada usuário.
-- 2. Descoberta, swipe/match e leitura de mensagens passam por RPCs validadas.
-- 3. Cliente não altera verificação adulta, assinatura ou status de denúncia.
-- 4. Coordenadas aproximadas nunca são retornadas para outros usuários.
-- 5. Login/cadastro é por Supabase Auth (e-mail ou telefone + OTP/link).
--    E-mail/telefone únicos no Auth evitam conta duplicada; este schema não
--    guarda código OTP, senha ou segredo de SMS. Configure templates,
--    redirect vinculo://auth/callback e provedor SMS no painel do Supabase.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  birth_date date not null,
  bio text not null default '' check (char_length(bio) <= 500),
  occupation text not null default '' check (char_length(occupation) <= 80),
  intention text not null default 'relacionamento-serio'
    check (intention in ('relacionamento-serio', 'conhecer-com-calma', 'amizade-primeiro')),
  interests text[] not null default '{}' check (cardinality(interests) <= 30),
  values text[] not null default '{}' check (cardinality(values) <= 30),
  prompts text[] not null default '{}' check (cardinality(prompts) <= 10),
  city text not null default '' check (char_length(city) <= 80),
  state text not null default '' check (char_length(state) <= 80),
  country text not null default '' check (char_length(country) <= 80),
  latitude_approx numeric(8, 3) check (latitude_approx between -90 and 90),
  longitude_approx numeric(8, 3) check (longitude_approx between -180 and 180),
  is_adult_verified boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (birth_date <= (current_date - interval '18 years'))
);

alter table public.profiles add column if not exists prompts text[] not null default '{}';
alter table public.profiles add column if not exists photo_url text;
-- Galeria ordenada com até 10 fotos; photo_urls[1] é a única foto principal e
-- photo_url é mantido sincronizado para compatibilidade.
alter table public.profiles add column if not exists photo_urls text[] not null default '{}';
update public.profiles set photo_urls=array[photo_url] where photo_url is not null and cardinality(photo_urls)=0;
update public.profiles set photo_url=photo_urls[1] where cardinality(photo_urls)>0;
do $$ begin
  alter table public.profiles add constraint profiles_photo_urls_max_10 check (cardinality(photo_urls)<=10);
exception when duplicate_object then null; end $$;

create table if not exists public.preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  min_age integer not null default 18 check (min_age >= 18 and min_age <= 99),
  max_age integer not null default 99 check (max_age >= min_age and max_age <= 120),
  max_distance_km integer not null default 50 check (max_distance_km > 0 and max_distance_km <= 25000),
  intention text not null default 'todas'
    check (intention in ('todas', 'relacionamento-serio', 'conhecer-com-calma', 'amizade-primeiro')),
  interest text not null default '' check (char_length(interest) <= 60),
  discovery_city text not null default '' check (char_length(discovery_city) <= 80),
  discovery_state text not null default '' check (char_length(discovery_state) <= 80),
  discovery_country text not null default '' check (char_length(discovery_country) <= 80),
  updated_at timestamptz not null default now()
);

alter table public.preferences add column if not exists discovery_city text not null default '';
alter table public.preferences add column if not exists discovery_state text not null default '';
alter table public.preferences add column if not exists discovery_country text not null default '';

create table if not exists public.swipes (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid not null references public.profiles(id) on delete cascade,
  to_user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null check (action in ('like', 'pass', 'super')),
  created_at timestamptz not null default now(),
  unique (from_user_id, to_user_id),
  check (from_user_id <> to_user_id)
);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a_id uuid not null references public.profiles(id) on delete cascade,
  user_b_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'blocked', 'closed')),
  created_at timestamptz not null default now(),
  unique (user_a_id, user_b_id),
  check (user_a_id < user_b_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.subscriptions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  plan text not null check (plan in ('free', 'daily', 'monthly', 'annual')),
  status text not null default 'inactive' check (status in ('active', 'inactive', 'expired', 'cancelled')),
  store text check (store is null or store in ('google_play', 'app_store', 'manual_test')),
  store_transaction_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create unique index if not exists subscriptions_store_transaction_uidx
  on public.subscriptions (store, store_transaction_id)
  where store is not null and store_transaction_id is not null;

create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reported_user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 120),
  details text not null default '' check (char_length(details) <= 2000),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_user_id)
);

create index if not exists profiles_discovery_idx
  on public.profiles (country, state, city)
  where is_active and is_adult_verified;
create index if not exists swipes_from_created_idx on public.swipes (from_user_id, created_at desc);
create index if not exists swipes_to_action_idx on public.swipes (to_user_id, action);
create index if not exists matches_user_b_idx on public.matches (user_b_id, created_at desc);
create index if not exists messages_match_created_idx on public.messages (match_id, created_at);
create index if not exists messages_unread_idx on public.messages (match_id, sender_id) where read_at is null;
create index if not exists blocks_blocked_idx on public.blocks (blocked_id);
create index if not exists reports_status_created_idx on public.reports (status, created_at desc);

-- updated_at automático.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists preferences_set_updated_at on public.preferences;
create trigger preferences_set_updated_at
before update on public.preferences
for each row execute function public.set_updated_at();

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
before update on public.subscriptions
for each row execute function public.set_updated_at();

-- Bloquear encerra imediatamente qualquer match entre as contas.
create or replace function public.close_match_on_block()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.matches
     set status = 'blocked'
   where status = 'active'
     and user_a_id = least(new.blocker_id, new.blocked_id)
     and user_b_id = greatest(new.blocker_id, new.blocked_id);
  return new;
end;
$$;

drop trigger if exists blocks_close_match on public.blocks;
create trigger blocks_close_match
after insert on public.blocks
for each row execute function public.close_match_on_block();

alter table public.profiles enable row level security;
alter table public.preferences enable row level security;
alter table public.swipes enable row level security;
alter table public.matches enable row level security;
alter table public.messages enable row level security;
alter table public.subscriptions enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

-- Grants mínimos. RLS continua sendo a barreira por linha.
revoke all on public.profiles, public.preferences, public.swipes, public.matches,
  public.messages, public.subscriptions, public.blocks, public.reports from anon;
revoke all on public.profiles, public.preferences, public.swipes, public.matches,
  public.messages, public.subscriptions, public.blocks, public.reports from authenticated;

grant select on public.profiles to authenticated;
grant insert (
  id, display_name, birth_date, bio, occupation, intention, interests, values,
  prompts, city, state, country, latitude_approx, longitude_approx, photo_url, photo_urls
) on public.profiles to authenticated;
grant update (
  display_name, birth_date, bio, occupation, intention, interests, values,
  prompts, city, state, country, latitude_approx, longitude_approx, photo_url, photo_urls, is_active
) on public.profiles to authenticated;

grant select, insert, update on public.preferences to authenticated;
grant select on public.swipes to authenticated;
grant select on public.matches to authenticated;
grant select on public.messages to authenticated;
grant insert (match_id, sender_id, body) on public.messages to authenticated;
grant select on public.subscriptions to authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant select on public.reports to authenticated;
grant insert (reporter_id, reported_user_id, reason, details) on public.reports to authenticated;

-- Recria políticas de forma idempotente.
drop policy if exists "usuário lê e edita o próprio perfil" on public.profiles;
drop policy if exists "profiles_select_own" on public.profiles;
drop policy if exists "profiles_insert_own" on public.profiles;
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "usuário gerencia as próprias preferências" on public.preferences;
drop policy if exists "preferences_select_own" on public.preferences;
drop policy if exists "preferences_insert_own" on public.preferences;
drop policy if exists "preferences_update_own" on public.preferences;
create policy "preferences_select_own" on public.preferences
  for select using (auth.uid() = user_id);
create policy "preferences_insert_own" on public.preferences
  for insert with check (auth.uid() = user_id);
create policy "preferences_update_own" on public.preferences
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "usuário cria e lê os próprios swipes" on public.swipes;
drop policy if exists "swipes_select_own" on public.swipes;
create policy "swipes_select_own" on public.swipes
  for select using (auth.uid() = from_user_id);

drop policy if exists "participantes leem o match" on public.matches;
drop policy if exists "matches_select_participant" on public.matches;
create policy "matches_select_participant" on public.matches
  for select using (auth.uid() in (user_a_id, user_b_id));

drop policy if exists "participantes leem mensagens do match ativo" on public.messages;
drop policy if exists "participante envia mensagem no match ativo" on public.messages;
drop policy if exists "messages_select_participant" on public.messages;
drop policy if exists "messages_insert_participant" on public.messages;
create policy "messages_select_participant" on public.messages
  for select using (
    exists (
      select 1 from public.matches m
       where m.id = match_id
         and m.status = 'active'
         and auth.uid() in (m.user_a_id, m.user_b_id)
    )
  );
create policy "messages_insert_participant" on public.messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.matches m
       where m.id = match_id
         and m.status = 'active'
         and auth.uid() in (m.user_a_id, m.user_b_id)
         and not exists (
           select 1 from public.blocks b
            where (b.blocker_id = m.user_a_id and b.blocked_id = m.user_b_id)
               or (b.blocker_id = m.user_b_id and b.blocked_id = m.user_a_id)
         )
    )
  );

drop policy if exists "usuário lê a própria assinatura" on public.subscriptions;
drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own" on public.subscriptions
  for select using (auth.uid() = user_id);

drop policy if exists "usuário gerencia os próprios bloqueios" on public.blocks;
drop policy if exists "blocks_select_own" on public.blocks;
drop policy if exists "blocks_insert_own" on public.blocks;
drop policy if exists "blocks_delete_own" on public.blocks;
create policy "blocks_select_own" on public.blocks
  for select using (auth.uid() = blocker_id);
create policy "blocks_insert_own" on public.blocks
  for insert with check (auth.uid() = blocker_id);
create policy "blocks_delete_own" on public.blocks
  for delete using (auth.uid() = blocker_id);

drop policy if exists "usuário cria e lê as próprias denúncias" on public.reports;
drop policy if exists "reports_select_own" on public.reports;
drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_select_own" on public.reports
  for select using (auth.uid() = reporter_id);
create policy "reports_insert_own" on public.reports
  for insert with check (auth.uid() = reporter_id);

drop function if exists public.get_discovery_profiles(integer, integer, integer, text, text, text, text, text, integer);
-- Descoberta segura: não retorna coordenadas, e-mail, nascimento ou quem curtiu você.
create or replace function public.get_discovery_profiles(
  p_min_age integer default 18,
  p_max_age integer default 99,
  p_max_distance_km integer default 130,
  p_intention text default 'todas',
  p_interest text default '',
  p_city text default null,
  p_state text default null,
  p_country text default null,
  p_limit integer default 50
)
returns table (
  id uuid,
  display_name text,
  age integer,
  bio text,
  occupation text,
  intention text,
  interests text[],
  "values" text[],
  prompts text[],
  city text,
  state text,
  country text,
  distance_km numeric,
  is_adult_verified boolean,
  photo_url text,
  photo_urls text[]
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_lat numeric;
  v_lon numeric;
  v_is_premium boolean := false;
  v_has_manual_location boolean := coalesce(nullif(trim(p_city), ''), nullif(trim(p_state), ''), nullif(trim(p_country), '')) is not null;
begin
  if v_user_id is null then
    raise exception 'auth_required';
  end if;

  select p.latitude_approx, p.longitude_approx
    into v_lat, v_lon
    from public.profiles p
   where p.id = v_user_id and p.is_active and p.is_adult_verified;

  if not found then
    raise exception 'profile_not_ready';
  end if;

  select exists (
    select 1 from public.subscriptions s
     where s.user_id = v_user_id
       and s.status = 'active'
       and s.plan <> 'free'
       and (s.current_period_end is null or s.current_period_end > now())
  ) into v_is_premium;

  if v_has_manual_location and not v_is_premium then
    raise exception 'premium_required';
  end if;
  -- Grátis até 130 km; mundo todo só Plus/Premium.
  if not v_is_premium then p_max_distance_km := least(coalesce(p_max_distance_km,130),130); end if;

  return query
  select
    candidate.id,
    candidate.display_name,
    extract(year from age(current_date, candidate.birth_date))::integer as age,
    candidate.bio,
    candidate.occupation,
    candidate.intention,
    candidate.interests,
    candidate.values,
    candidate.prompts,
    candidate.city,
    candidate.state,
    candidate.country,
    case
      when v_lat is null or v_lon is null
        or candidate.latitude_approx is null or candidate.longitude_approx is null
      then null
      else round((6371 * 2 * asin(sqrt(
        power(sin(radians(candidate.latitude_approx - v_lat) / 2), 2) +
        cos(radians(v_lat)) * cos(radians(candidate.latitude_approx)) *
        power(sin(radians(candidate.longitude_approx - v_lon) / 2), 2)
      )))::numeric, 1)
    end as distance_km,
    candidate.is_adult_verified,
    coalesce(candidate.photo_urls[1],candidate.photo_url),
    case when cardinality(candidate.photo_urls)>0 then candidate.photo_urls[1:10] when candidate.photo_url is not null then array[candidate.photo_url] else '{}'::text[] end
  from public.profiles candidate
  where candidate.id <> v_user_id
    and candidate.is_active
    and candidate.is_adult_verified
    and extract(year from age(current_date, candidate.birth_date)) between greatest(p_min_age, 18) and p_max_age
    and (coalesce(p_intention, 'todas') = 'todas' or candidate.intention = p_intention)
    and (
      coalesce(trim(p_interest), '') = ''
      or exists (
        select 1 from unnest(candidate.interests) as item(interest)
         where lower(item.interest) like '%' || lower(trim(p_interest)) || '%'
      )
    )
    and (nullif(trim(p_city), '') is null or lower(candidate.city) = lower(trim(p_city)))
    and (nullif(trim(p_state), '') is null or lower(candidate.state) = lower(trim(p_state)))
    and (nullif(trim(p_country), '') is null or lower(candidate.country) = lower(trim(p_country)))
    and not exists (
      select 1 from public.swipes s
       where s.from_user_id = v_user_id and s.to_user_id = candidate.id
    )
    and not exists (
      select 1 from public.blocks b
       where (b.blocker_id = v_user_id and b.blocked_id = candidate.id)
          or (b.blocker_id = candidate.id and b.blocked_id = v_user_id)
    )
    and (
      v_has_manual_location
      or v_lat is null or v_lon is null
      or candidate.latitude_approx is null or candidate.longitude_approx is null
      or (6371 * 2 * asin(sqrt(
        power(sin(radians(candidate.latitude_approx - v_lat) / 2), 2) +
        cos(radians(v_lat)) * cos(radians(candidate.latitude_approx)) *
        power(sin(radians(candidate.longitude_approx - v_lon) / 2), 2)
      ))) <= greatest(p_max_distance_km, 1)
    )
  order by 13 nulls last, candidate.created_at
  limit least(greatest(coalesce(p_limit, 50), 1), 100);
end;
$$;

-- Swipe validado no servidor: limite gratuito, bloqueio, Premium e match mútuo.
create or replace function public.record_swipe(
  p_to_user_id uuid,
  p_action text
)
returns table (
  matched boolean,
  match_id uuid,
  remaining_likes integer,
  already_recorded boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_is_premium boolean := false;
  v_used_today integer := 0;
  v_existing_action text;
  v_match_id uuid;
  v_inserted boolean := false;
begin
  if v_user_id is null then
    raise exception 'auth_required';
  end if;
  if p_action not in ('like', 'pass', 'super') then
    raise exception 'invalid_swipe_action';
  end if;
  if p_to_user_id = v_user_id then
    raise exception 'invalid_swipe_target';
  end if;

  if not exists (
    select 1 from public.profiles
     where id = v_user_id and is_active and is_adult_verified
  ) then
    raise exception 'profile_not_ready';
  end if;

  if not exists (
    select 1 from public.profiles
     where id = p_to_user_id and is_active and is_adult_verified
  ) then
    raise exception 'profile_not_available';
  end if;

  if exists (
    select 1 from public.blocks b
     where (b.blocker_id = v_user_id and b.blocked_id = p_to_user_id)
        or (b.blocker_id = p_to_user_id and b.blocked_id = v_user_id)
  ) then
    raise exception 'profile_blocked';
  end if;

  select exists (
    select 1 from public.subscriptions s
     where s.user_id = v_user_id
       and s.status = 'active'
       and s.plan <> 'free'
       and (s.current_period_end is null or s.current_period_end > now())
  ) into v_is_premium;

  select s.action into v_existing_action
    from public.swipes s
   where s.from_user_id = v_user_id and s.to_user_id = p_to_user_id;

  if v_existing_action is not null then
    select m.id into v_match_id
      from public.matches m
     where m.user_a_id = least(v_user_id, p_to_user_id)
       and m.user_b_id = greatest(v_user_id, p_to_user_id)
       and m.status = 'active';

    select count(*)::integer into v_used_today
      from public.swipes s
     where s.from_user_id = v_user_id
       and s.action <> 'pass'
       and s.created_at >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC');

    return query select
      v_match_id is not null,
      v_match_id,
      case when v_is_premium then null else greatest(30 - v_used_today, 0) end,
      true;
    return;
  end if;

  select count(*)::integer into v_used_today
    from public.swipes s
   where s.from_user_id = v_user_id
     and s.action <> 'pass'
     and s.created_at >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC');

  if p_action <> 'pass' and not v_is_premium and v_used_today >= 30 then
    raise exception 'daily_like_limit';
  end if;

  insert into public.swipes (from_user_id, to_user_id, action)
  values (v_user_id, p_to_user_id, p_action)
  on conflict (from_user_id, to_user_id) do nothing
  returning true into v_inserted;

  if coalesce(v_inserted, false) and p_action <> 'pass' then
    v_used_today := v_used_today + 1;
  end if;

  if p_action <> 'pass' and exists (
    select 1 from public.swipes s
     where s.from_user_id = p_to_user_id
       and s.to_user_id = v_user_id
       and s.action <> 'pass'
  ) then
    insert into public.matches (user_a_id, user_b_id, status)
    values (least(v_user_id, p_to_user_id), greatest(v_user_id, p_to_user_id), 'active')
    on conflict (user_a_id, user_b_id) do update set status = 'active'
    returning id into v_match_id;
  end if;

  return query select
    v_match_id is not null,
    v_match_id,
    case when v_is_premium then null else greatest(30 - v_used_today, 0) end,
    not coalesce(v_inserted, false);
end;
$$;

drop function if exists public.get_my_matches();
-- Lista matches sem abrir leitura geral da tabela profiles.
create or replace function public.get_my_matches()
returns table (
  match_id uuid,
  status text,
  created_at timestamptz,
  unread_count bigint,
  other_user_id uuid,
  display_name text,
  age integer,
  bio text,
  occupation text,
  intention text,
  interests text[],
  "values" text[],
  prompts text[],
  city text,
  state text,
  country text,
  is_adult_verified boolean,
  photo_url text,
  photo_urls text[]
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'auth_required';
  end if;

  return query
  select
    m.id,
    m.status,
    m.created_at,
    (
      select count(*) from public.messages msg
       where msg.match_id = m.id and msg.sender_id <> v_user_id and msg.read_at is null
    ) as unread_count,
    other.id,
    other.display_name,
    extract(year from age(current_date, other.birth_date))::integer,
    other.bio,
    other.occupation,
    other.intention,
    other.interests,
    other.values,
    other.prompts,
    other.city,
    other.state,
    other.country,
    other.is_adult_verified,
    coalesce(other.photo_urls[1],other.photo_url),
    case when cardinality(other.photo_urls)>0 then other.photo_urls[1:10] when other.photo_url is not null then array[other.photo_url] else '{}'::text[] end
  from public.matches m
  join public.profiles other
    on other.id = case when m.user_a_id = v_user_id then m.user_b_id else m.user_a_id end
  where v_user_id in (m.user_a_id, m.user_b_id)
    and m.status = 'active'
  order by m.created_at desc;
end;
$$;

create or replace function public.mark_messages_read(p_match_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_count integer := 0;
begin
  if v_user_id is null then
    raise exception 'auth_required';
  end if;

  update public.messages msg
     set read_at = now()
   where msg.match_id = p_match_id
     and msg.sender_id <> v_user_id
     and msg.read_at is null
     and exists (
       select 1 from public.matches m
        where m.id = msg.match_id
          and m.status = 'active'
          and v_user_id in (m.user_a_id, m.user_b_id)
     );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;


drop function if exists public.get_who_liked_me();
-- Quem curtiu você: somente assinante Plus/Premium ativo.
create or replace function public.get_who_liked_me()
returns table (id uuid,display_name text,age integer,bio text,occupation text,intention text,interests text[],"values" text[],prompts text[],city text,state text,country text,distance_km numeric,is_adult_verified boolean,photo_url text,photo_urls text[])
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user_id uuid:=auth.uid(); v_is_premium boolean:=false;
begin
 if v_user_id is null then raise exception 'auth_required'; end if;
 select exists(select 1 from public.subscriptions s where s.user_id=v_user_id and s.status='active' and s.plan<>'free' and (s.current_period_end is null or s.current_period_end>now())) into v_is_premium;
 if not v_is_premium then raise exception 'premium_required'; end if;
 return query select p.id,p.display_name,extract(year from age(current_date,p.birth_date))::integer,p.bio,p.occupation,p.intention,p.interests,p.values,p.prompts,p.city,p.state,p.country,null::numeric,p.is_adult_verified,coalesce(p.photo_urls[1],p.photo_url),case when cardinality(p.photo_urls)>0 then p.photo_urls[1:10] when p.photo_url is not null then array[p.photo_url] else '{}'::text[] end
 from public.swipes sw join public.profiles p on p.id=sw.from_user_id
 where sw.to_user_id=v_user_id and sw.action<>'pass' and p.is_active and p.is_adult_verified
 and not exists(select 1 from public.matches m where m.user_a_id=least(v_user_id,p.id) and m.user_b_id=greatest(v_user_id,p.id) and m.status='active')
 and not exists(select 1 from public.blocks b where (b.blocker_id=v_user_id and b.blocked_id=p.id) or (b.blocker_id=p.id and b.blocked_id=v_user_id))
 order by sw.created_at desc limit 100;
end; $$;

revoke all on function public.get_who_liked_me() from public, anon;
grant execute on function public.get_who_liked_me() to authenticated;
revoke all on function public.get_discovery_profiles(integer, integer, integer, text, text, text, text, text, integer) from public, anon;
revoke all on function public.record_swipe(uuid, text) from public, anon;
revoke all on function public.get_my_matches() from public, anon;
revoke all on function public.mark_messages_read(uuid) from public, anon;
grant execute on function public.get_discovery_profiles(integer, integer, integer, text, text, text, text, text, integer) to authenticated;
grant execute on function public.record_swipe(uuid, text) to authenticated;
grant execute on function public.get_my_matches() to authenticated;
grant execute on function public.mark_messages_read(uuid) to authenticated;

-- Realtime das mensagens. Se a publicação não existir no ambiente, o schema
-- continua válido e o Realtime pode ser habilitado pelo painel.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'messages'
     ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
exception
  when undefined_object then null;
end;
$$;


-- Bucket privado de fotos do perfil (upload preparado; moderação antes de produção).
insert into storage.buckets (id,name,public) values ('profile-photos','profile-photos',false) on conflict (id) do nothing;
drop policy if exists "profile photos own read" on storage.objects;
drop policy if exists "profile photos own write" on storage.objects;
drop policy if exists "profile photos own update" on storage.objects;
drop policy if exists "profile photos own delete" on storage.objects;
create policy "profile photos own read" on storage.objects for select to authenticated using (bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "profile photos own write" on storage.objects for insert to authenticated with check (bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "profile photos own update" on storage.objects for update to authenticated using (bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "profile photos own delete" on storage.objects for delete to authenticated using (bucket_id='profile-photos' and (storage.foldername(name))[1]=auth.uid()::text);

