-- MUSENZY canonical catalogue + rights-aware multi-source storage.
-- Apply in the linked Supabase project's SQL Editor before enabling catalog env vars.

alter table public.tracks
  add column if not exists identity_key text,
  add column if not exists audio_fingerprint text,
  add column if not exists normalized_title text,
  add column if not exists normalized_artist text;

alter table public.track_sources
  add column if not exists storage_path text,
  add column if not exists license_name text,
  add column if not exists license_url text,
  add column if not exists redistribution_allowed boolean not null default false,
  add column if not exists download_allowed boolean not null default false,
  add column if not exists source_priority integer not null default 100,
  add column if not exists is_primary boolean not null default false;

create unique index if not exists tracks_audio_fingerprint_unique
  on public.tracks(audio_fingerprint)
  where audio_fingerprint is not null and audio_fingerprint <> '';

create unique index if not exists tracks_identity_key_unique
  on public.tracks(identity_key)
  where identity_key is not null and identity_key <> '';

create index if not exists tracks_normalized_title_idx
  on public.tracks(normalized_title);

create unique index if not exists track_sources_provider_identity_unique
  on public.track_sources(track_id, provider, provider_track_id)
  where provider_track_id is not null and provider_track_id <> '';

create index if not exists track_sources_eligible_idx
  on public.track_sources(track_id, source_priority, is_available)
  where redistribution_allowed = true;

-- A canonical recording may have at most two authorized source variants.
-- Serialize concurrent inserts per track to prevent race-condition duplicates.
create or replace function public.enforce_max_two_authorized_track_sources()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $
declare
  existing_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(new.track_id::text, 0));

  select count(*) into existing_count
  from public.track_sources
  where track_id = new.track_id
    and (tg_op = 'INSERT' or id <> new.id);

  if existing_count >= 2 then
    raise exception 'A canonical MUSENZY track can have at most two source records'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists track_sources_max_two_authorized on public.track_sources;
create trigger track_sources_max_two_authorized
before insert or update of track_id
on public.track_sources
for each row execute function public.enforce_max_two_authorized_track_sources();

-- Public clients may read only sources that are available and explicitly
-- authorized for redistribution. Writes remain service-role-only.
drop policy if exists "Public source metadata read" on public.track_sources;
create policy "Public source metadata read" on public.track_sources
  for select to anon, authenticated
  using (is_available = true and redistribution_allowed = true);

comment on column public.tracks.identity_key is
  'Normalized recording identity; use fingerprint plus metadata/version checks, not title alone.';
comment on column public.tracks.audio_fingerprint is
  'Perceptual audio fingerprint used to detect duplicate recordings.';
comment on column public.track_sources.redistribution_allowed is
  'Must be true only when provider terms/licence explicitly permit MUSENZY storage and redistribution.';
comment on column public.track_sources.storage_path is
  'Object storage path for the authorized audio asset; never store expiring provider URLs here.';
