-- First/last paid-click attribution for deterministic signup origin.
-- Tracking ids are stored only when the user granted marketing consent.

alter table public.user_signup_attribution
  add column if not exists source_label text,
  add column if not exists first_utm_source text,
  add column if not exists first_utm_medium text,
  add column if not exists first_utm_campaign text,
  add column if not exists first_utm_content text,
  add column if not exists first_utm_term text,
  add column if not exists first_fbclid text,
  add column if not exists first_gclid text,
  add column if not exists first_landing_page text,
  add column if not exists first_referrer text,
  add column if not exists first_captured_at timestamptz;

create index if not exists user_signup_attribution_utm_campaign_idx
  on public.user_signup_attribution (utm_campaign)
  where utm_campaign is not null;
