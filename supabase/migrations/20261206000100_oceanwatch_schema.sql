-- OceanWatch tables (prefixed ow_ so they can share a project with other apps).
-- All access goes through the `api` Edge Function using the service role, so RLS is
-- enabled with no policies: anon/authenticated clients cannot read or write directly.

create table public.ow_profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null,
  email       text not null unique,
  role        text not null default 'citizen' check (role in ('citizen','official','analyst','admin')),
  credibility real not null default 0.5 check (credibility between 0 and 1),
  created_at  timestamptz not null default now()
);

create table public.ow_reports (
  id              bigint generated always as identity primary key,
  user_id         uuid references public.ow_profiles(id) on delete set null,
  client_id       text unique,
  hazard_type     text not null,
  severity        int  not null check (severity between 1 and 5),
  description     text not null default '',
  lat             double precision not null,
  lon             double precision not null,
  place           text,
  media_url       text,
  media_type      text,
  language        text,
  nlp_hazard_type text,
  nlp_confidence  real,
  status          text not null default 'pending' check (status in ('pending','verified','rejected')),
  review_note     text,
  verified_by     uuid references public.ow_profiles(id) on delete set null,
  verified_at     timestamptz,
  observed_at     timestamptz not null default now(),
  created_at      timestamptz not null default now()
);
create index ow_reports_observed_idx on public.ow_reports (observed_at desc);
create index ow_reports_user_idx on public.ow_reports (user_id);

create table public.ow_social_posts (
  id            bigint generated always as identity primary key,
  platform      text not null,
  external_id   text,
  author        text,
  text          text not null,
  language      text,
  hazard_type   text,
  relevance     real,
  sentiment     real,
  urgency       real,
  misinfo_score real,
  place         text,
  lat           double precision,
  lon           double precision,
  likes         int not null default 0,
  shares        int not null default 0,
  keywords      text,
  posted_at     timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  unique (platform, external_id)
);
create index ow_posts_posted_idx on public.ow_social_posts (posted_at desc);

create table public.ow_alerts (
  id          bigint generated always as identity primary key,
  hazard_type text not null,
  level       text not null check (level in ('watch','warning','alert')),
  title       text not null,
  message     text not null,
  lat         double precision not null,
  lon         double precision not null,
  radius_km   real not null,
  status      text not null default 'draft' check (status in ('draft','active','cancelled','expired')),
  source      text not null default 'manual' check (source in ('manual','auto')),
  score       real,
  created_by  uuid references public.ow_profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  issued_at   timestamptz,
  expires_at  timestamptz
);
create index ow_alerts_status_idx on public.ow_alerts (status, created_at desc);

create table public.ow_meta (
  key   text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.ow_profiles     enable row level security;
alter table public.ow_reports      enable row level security;
alter table public.ow_social_posts enable row level security;
alter table public.ow_alerts       enable row level security;
alter table public.ow_meta         enable row level security;

-- Public bucket for report photos/videos (writes only via the Edge Function's service role).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ow-media', 'ow-media', true, 8388608, array['image/*','video/*'])
on conflict (id) do nothing;
