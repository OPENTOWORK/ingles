-- Internal signup attribution. Written only by the service role.
-- Click ids stay available even when the user rejects marketing cookies.

alter table public.marketing_acquisition_profiles
  add column if not exists first_fbclid text,
  add column if not exists last_fbclid text,
  add column if not exists first_referrer text,
  add column if not exists last_referrer text;

create table if not exists public.user_signup_attribution (
  user_id uuid primary key,
  visitor_id text,
  event_id text,
  fbclid text,
  gclid text,
  gbraid text,
  wbraid text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  referrer text,
  landing_page text,
  analytics_consent boolean not null default false,
  marketing_consent boolean not null default false,
  consent_mode text,
  consented_at timestamptz,
  captured_at timestamptz,
  google_offline_status text not null default 'not_applicable',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists user_signup_attribution_created_at_idx
  on public.user_signup_attribution (created_at desc);

create index if not exists user_signup_attribution_gclid_idx
  on public.user_signup_attribution (gclid)
  where gclid is not null;

alter table public.user_signup_attribution enable row level security;
alter table public.user_signup_attribution force row level security;

revoke all on table public.user_signup_attribution from public, anon, authenticated;
grant select, insert, update, delete on table public.user_signup_attribution to service_role;
