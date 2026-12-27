-- MUSENZY database foundation.
-- Review and run in Supabase SQL Editor after confirming the target project.
-- All user-owned tables use RLS. Public catalogue reads are intentionally public.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  image_url text,
  external_ids jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist_id uuid references public.artists(id) on delete set null,
  artwork_url text,
  release_date date,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  artist_id uuid references public.artists(id) on delete set null,
  album_id uuid references public.albums(id) on delete set null,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  artwork_url text,
  is_explicit boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.track_sources (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references public.tracks(id) on delete cascade,
  provider text not null,
  provider_track_id text,
  playback_url text,
  is_available boolean not null default true,
  expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(provider, provider_track_id)
);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  artwork_url text,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.playlist_tracks (
  playlist_id uuid not null references public.playlists(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now(),
  primary key (playlist_id, track_id)
);

create table if not exists public.liked_tracks (
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table if not exists public.listening_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  played_at timestamptz not null default now(),
  listened_seconds integer not null default 0 check (listened_seconds >= 0)
);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  audio_quality text not null default 'high' check (audio_quality in ('low','normal','high','lossless')),
  crossfade_seconds integer not null default 0 check (crossfade_seconds between 0 and 12),
  autoplay boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.shared_sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Listening together',
  current_track_id uuid references public.tracks(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.shared_session_members (
  session_id uuid not null references public.shared_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (session_id, user_id)
);

create index if not exists tracks_title_search_idx on public.tracks using gin (to_tsvector('simple', title));
create index if not exists history_user_played_idx on public.listening_history(user_id, played_at desc);
create index if not exists playlist_owner_idx on public.playlists(owner_id, updated_at desc);
create index if not exists track_sources_track_idx on public.track_sources(track_id, is_available);

alter table public.profiles enable row level security;
alter table public.artists enable row level security;
alter table public.albums enable row level security;
alter table public.tracks enable row level security;
alter table public.track_sources enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_tracks enable row level security;
alter table public.liked_tracks enable row level security;
alter table public.listening_history enable row level security;
alter table public.user_settings enable row level security;
alter table public.shared_sessions enable row level security;
alter table public.shared_session_members enable row level security;

drop policy if exists "Profiles readable by everyone" on public.profiles;
create policy "Profiles readable by everyone" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "Public catalogue read" on public.artists;
create policy "Public catalogue read" on public.artists for select to anon, authenticated using (true);
drop policy if exists "Public catalogue read" on public.albums;
create policy "Public catalogue read" on public.albums for select to anon, authenticated using (true);
drop policy if exists "Public catalogue read" on public.tracks;
create policy "Public catalogue read" on public.tracks for select to anon, authenticated using (true);
drop policy if exists "Public source metadata read" on public.track_sources;
create policy "Public source metadata read" on public.track_sources for select to anon, authenticated using (is_available = true);

drop policy if exists "Public playlists readable" on public.playlists;
create policy "Public playlists readable" on public.playlists for select to anon, authenticated using (is_public = true or (select auth.uid()) = owner_id);
drop policy if exists "Owners create playlists" on public.playlists;
create policy "Owners create playlists" on public.playlists for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "Owners update playlists" on public.playlists;
create policy "Owners update playlists" on public.playlists for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
drop policy if exists "Owners delete playlists" on public.playlists;
create policy "Owners delete playlists" on public.playlists for delete to authenticated using ((select auth.uid()) = owner_id);

drop policy if exists "Playlist tracks visible with playlist" on public.playlist_tracks;
create policy "Playlist tracks visible with playlist" on public.playlist_tracks for select to anon, authenticated using (exists (select 1 from public.playlists p where p.id = playlist_id and (p.is_public or p.owner_id = (select auth.uid()))));
drop policy if exists "Playlist owners manage tracks" on public.playlist_tracks;
create policy "Playlist owners manage tracks" on public.playlist_tracks for all to authenticated using (exists (select 1 from public.playlists p where p.id = playlist_id and p.owner_id = (select auth.uid()))) with check (exists (select 1 from public.playlists p where p.id = playlist_id and p.owner_id = (select auth.uid())));

drop policy if exists "Users manage own likes" on public.liked_tracks;
create policy "Users manage own likes" on public.liked_tracks for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users manage own history" on public.listening_history;
create policy "Users manage own history" on public.listening_history for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users manage own settings" on public.user_settings;
create policy "Users manage own settings" on public.user_settings for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Session members read sessions" on public.shared_sessions;
drop policy if exists "Hosts read own sessions" on public.shared_sessions;
create policy "Hosts read own sessions" on public.shared_sessions for select to authenticated using (host_id = (select auth.uid()));
drop policy if exists "Hosts create sessions" on public.shared_sessions;
create policy "Hosts create sessions" on public.shared_sessions for insert to authenticated with check (host_id = (select auth.uid()));
drop policy if exists "Hosts update sessions" on public.shared_sessions;
create policy "Hosts update sessions" on public.shared_sessions for update to authenticated using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));

drop policy if exists "Members see own membership" on public.shared_session_members;
create policy "Members see own membership" on public.shared_session_members for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users join as themselves" on public.shared_session_members;
create policy "Users join as themselves" on public.shared_session_members for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users leave own session" on public.shared_session_members;
create policy "Users leave own session" on public.shared_session_members for delete to authenticated using (user_id = (select auth.uid()));


-- User-owned saved catalogue entries can preserve external provider IDs without
-- requiring every search result to be inserted into the canonical tracks table.
create table if not exists public.user_library_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider_track_id text not null,
  track_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, provider_track_id)
);
alter table public.user_library_items enable row level security;
drop policy if exists "Users manage own library items" on public.user_library_items;
create policy "Users manage own library items" on public.user_library_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Data API grants are explicit for newly-created tables.
grant select on public.artists, public.albums, public.tracks, public.track_sources, public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_library_items to authenticated;
grant select, insert, update, delete on public.playlists, public.playlist_tracks, public.liked_tracks, public.listening_history, public.user_settings, public.shared_sessions, public.shared_session_members to authenticated;


-- Keep playlist-track SELECT under the dedicated public/owner read policy.
-- Restrict the owner management policy to write operations to avoid duplicate
-- permissive SELECT policies for authenticated users.
drop policy if exists "Playlist owners manage tracks" on public.playlist_tracks;
create policy "Playlist owners insert tracks" on public.playlist_tracks
  for insert to authenticated
  with check (exists (
    select 1 from public.playlists p
    where p.id = playlist_id and p.owner_id = (select auth.uid())
  ));
create policy "Playlist owners update tracks" on public.playlist_tracks
  for update to authenticated
  using (exists (
    select 1 from public.playlists p
    where p.id = playlist_id and p.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.playlists p
    where p.id = playlist_id and p.owner_id = (select auth.uid())
  ));
create policy "Playlist owners delete tracks" on public.playlist_tracks
  for delete to authenticated
  using (exists (
    select 1 from public.playlists p
    where p.id = playlist_id and p.owner_id = (select auth.uid())
  ));

create index if not exists albums_artist_id_idx on public.albums(artist_id);
create index if not exists liked_tracks_track_id_idx on public.liked_tracks(track_id);
create index if not exists listening_history_track_id_idx on public.listening_history(track_id);
create index if not exists playlist_tracks_track_id_idx on public.playlist_tracks(track_id);
create index if not exists shared_session_members_user_id_idx on public.shared_session_members(user_id);
create index if not exists shared_sessions_current_track_id_idx on public.shared_sessions(current_track_id);
create index if not exists shared_sessions_host_id_idx on public.shared_sessions(host_id);
create index if not exists tracks_album_id_idx on public.tracks(album_id);
create index if not exists tracks_artist_id_idx on public.tracks(artist_id);
