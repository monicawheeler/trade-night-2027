create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'event_status') then
    create type public.event_status as enum ('upcoming', 'active', 'archived');
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) > 0),
  contact_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  status public.event_status not null default 'upcoming',
  event_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete restrict,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  image_url text not null,
  thumb_url text not null,
  title text,
  tags text[] not null default '{}',
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cards_event_created
  on public.cards (event_id, created_at desc);

create index if not exists idx_cards_event_owner
  on public.cards (event_id, owner_id);

create index if not exists idx_events_status
  on public.events (status);

create index if not exists idx_cards_tags_gin
  on public.cards using gin (tags);

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists set_cards_updated_at on public.cards;
create trigger set_cards_updated_at
  before update on public.cards
  for each row execute function public.handle_updated_at();

create or replace function public.normalize_card_tags()
returns trigger
language plpgsql
as $$
begin
  if new.tags is not null then
    select coalesce(array_agg(distinct normalized_tag), '{}')
      into new.tags
    from (
      select lower(trim(t)) as normalized_tag
      from unnest(new.tags) as t
      where trim(t) <> ''
    ) sub;
  else
    new.tags := '{}';
  end if;
  return new;
end;
$$;

drop trigger if exists normalize_cards_tags_before_write on public.cards;
create trigger normalize_cards_tags_before_write
  before insert or update of tags on public.cards
  for each row execute function public.normalize_card_tags();

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.cards enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Events are viewable by everyone" on public.events;
create policy "Events are viewable by everyone"
  on public.events for select using (true);

drop policy if exists "Cards are viewable by everyone" on public.cards;
create policy "Cards are viewable by everyone"
  on public.cards for select using (true);

drop policy if exists "Users can insert their own cards" on public.cards;
create policy "Users can insert their own cards"
  on public.cards for insert to authenticated with check (auth.uid() = owner_id);

drop policy if exists "Users can update their own cards" on public.cards;
create policy "Users can update their own cards"
  on public.cards for update to authenticated
  using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

drop policy if exists "Users can delete their own cards" on public.cards;
create policy "Users can delete their own cards"
  on public.cards for delete to authenticated using (auth.uid() = owner_id);

insert into public.events (slug, name, status, event_date)
values ('2027-trade-night', '2027 Trade Night', 'active', '2027-07-01')
on conflict (slug) do nothing;