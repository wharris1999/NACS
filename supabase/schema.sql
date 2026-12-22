-- NACS initial Supabase schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text unique not null check (char_length(username) between 3 and 24),
 display_name text, country_code text check (country_code in ('CA','US','MX')),
 faceit_nickname text, created_at timestamptz not null default now()
);
create table if not exists public.comments (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 body text not null check (char_length(body) between 1 and 2000),
 created_at timestamptz not null default now(), hidden boolean not null default false
);
create table if not exists public.teams (
 id uuid primary key default gen_random_uuid(), name text not null unique,
 country_code text check (country_code in ('CA','US','MX')),
 region text not null default 'North America', website text,
 active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.players (
 id uuid primary key default gen_random_uuid(), nickname text not null unique,
 full_name text, nationality text,
 residence_country text check (residence_country in ('CA','US','MX')),
 faceit_player_id text unique, faceit_nickname text,
 hltv_player_id bigint, hltv_profile_url text,
 current_team_id uuid references public.teams(id) on delete set null,
 eligible_for_nacs boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.vrs_snapshots (
 id bigint generated always as identity primary key, team_name text not null,
 region text not null default 'North America', rank integer not null,
 points numeric not null, as_of date not null, source_url text,
 imported_at timestamptz not null default now(), unique(team_name, as_of)
);
create table if not exists public.matches (
 id uuid primary key default gen_random_uuid(), event_name text not null,
 team1 text not null, team2 text not null, starts_at timestamptz,
 status text not null default 'upcoming' check (status in ('upcoming','live','final')),
 score1 integer, score2 integer, source_url text, created_at timestamptz not null default now()
);
create table if not exists public.tournaments (
 id uuid primary key default gen_random_uuid(), name text not null, organizer text,
 starts_at timestamptz, ends_at timestamptz, region text not null default 'North America',
 country_code text check (country_code in ('CA','US','MX')), prize_pool text,
 source_url text, created_at timestamptz not null default now()
);
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
 insert into public.profiles (id, username, display_name)
 values (new.id, coalesce(new.raw_user_meta_data->>'username', 'user_' || substr(new.id::text,1,8)), coalesce(new.raw_user_meta_data->>'display_name', new.email));
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
alter table public.profiles enable row level security;
alter table public.comments enable row level security;
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.vrs_snapshots enable row level security;
alter table public.matches enable row level security;
alter table public.tournaments enable row level security;
create policy "Profiles are publicly readable" on public.profiles for select using (true);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Visible comments are public" on public.comments for select using (hidden = false);
create policy "Authenticated users can comment as themselves" on public.comments for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can delete own comments" on public.comments for delete to authenticated using (auth.uid() = user_id);
create policy "Teams public read" on public.teams for select using (true);
create policy "Players public read" on public.players for select using (true);
create policy "VRS public read" on public.vrs_snapshots for select using (true);
create policy "Matches public read" on public.matches for select using (true);
create policy "Tournaments public read" on public.tournaments for select using (true);
