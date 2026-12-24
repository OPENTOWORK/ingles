export const ATTRIBUTION_UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
];
export const ATTRIBUTION_CLICK_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'];
export const ATTRIBUTION_TRACKING_KEYS = [...ATTRIBUTION_UTM_KEYS, ...ATTRIBUTION_CLICK_KEYS];

const FIRST_TOUCH_KEYS = [
  ...ATTRIBUTION_TRACKING_KEYS,
  'landing',
  'referrer',
];

export function clipAttr(value, max) {
  return String(value || '').trim().slice(0, max);
}

export function hasAcquisitionParams(source = {}) {
  return ATTRIBUTION_TRACKING_KEYS.some((key) => clipAttr(source?.[key], 256));
}

export function hasStoredOrigin(stored = {}) {
  return hasAcquisitionParams(stored) || Boolean(clipAttr(stored?.first_utm_campaign || stored?.first_t, 256));
}

export function organicOrDirectLabel(referrer) {
  const raw = clipAttr(referrer, 500);
  if (!raw) return 'directo';
  try {
    const host = new URL(raw).hostname.replace(/^www\./, '').toLowerCase();
    if (!host || host === 'localhost' || host === 'dralo.es' || host.endsWith('.dralo.es')) {
      return 'directo';
    }
  } catch {
    return 'orgánico';
  }
  return 'orgánico';
}

export function campaignAdLine(attribution = {}) {
  const campaign = clipAttr(attribution.utm_campaign || attribution.utmCampaign, 180);
  const ad = clipAttr(attribution.utm_content || attribution.utmContent, 180);
  if (!campaign && !ad) return '';
  return `Campaña: ${campaign || '—'} · Anuncio: ${ad || '—'}`;
}

export function sourceDisplayLabel(attribution = {}) {
  return (
    clipAttr(attribution.utm_source || attribution.utmSource, 120) ||
    clipAttr(attribution.source_label || attribution.sourceLabel, 40) ||
    organicOrDirectLabel(attribution.referrer)
  );
}

function copyFirstTouch(target) {
  if (target.first_t) return target;
  for (const key of FIRST_TOUCH_KEYS) {
    const value = target[key];
    if (value) target[`first_${key}`] = value;
  }
  target.first_t = target.t || Date.now();
  return target;
}

export function shouldReplaceLastTouch(previous = {}, incoming = {}) {
  if (!hasStoredOrigin(previous)) return hasAcquisitionParams(incoming);
  const newFbclid = clipAttr(incoming.fbclid, 256) && clipAttr(incoming.fbclid, 256) !== clipAttr(previous.fbclid, 256);
  const newGclid = clipAttr(incoming.gclid, 256) && clipAttr(incoming.gclid, 256) !== clipAttr(previous.gclid, 256);
  const incomingCampaign = clipAttr(incoming.utm_campaign, 180);
  const newCampaign = incomingCampaign && incomingCampaign !== clipAttr(previous.utm_campaign, 180);
  return Boolean(newFbclid || newGclid || newCampaign);
}

export function incomingAttributionFromSearch({
  search = '',
  pathname = '/',
  referrer = '',
  ios = false,
} = {}) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const incoming = {};
  for (const key of ATTRIBUTION_TRACKING_KEYS) {
    if (ios && ATTRIBUTION_CLICK_KEYS.includes(key)) continue;
    const value = clipAttr(params.get(key), 256);
    if (value) incoming[key] = value;
  }
  let landingSearch = String(search || '');
  if (ios) {
    const clean = new URLSearchParams(String(search || '').replace(/^\?/, ''));
    for (const key of ATTRIBUTION_CLICK_KEYS) clean.delete(key);
    const query = clean.toString();
    landingSearch = query ? `?${query}` : '';
  }
  incoming.landing = clipAttr(`${pathname || '/'}${landingSearch}`, 500);
  incoming.referrer = clipAttr(referrer, 500);
  return incoming;
}

export function mergeAttributionCapture(previous, incoming, now = Date.now()) {
  const prev = previous && typeof previous === 'object' ? { ...previous } : {};
  const next = incoming && typeof incoming === 'object' ? incoming : {};
  if (!hasStoredOrigin(prev)) {
    if (!hasAcquisitionParams(next)) return prev;
    const created = { ...next, t: now };
    return copyFirstTouch(created);
  }
  if (!hasAcquisitionParams(next) || !shouldReplaceLastTouch(prev, next)) {
    return copyFirstTouch(prev);
  }
  const updated = { ...prev };
  for (const key of ATTRIBUTION_TRACKING_KEYS) {
    if (next[key]) updated[key] = next[key];
    else delete updated[key];
  }
  if (next.landing) updated.landing = next.landing;
  if (next.referrer) updated.referrer = next.referrer;
  updated.t = now;
  return copyFirstTouch(updated);
}

export function stripTrackingWithoutConsent(attribution = {}) {
  const next = { ...attribution };
  for (const key of ATTRIBUTION_TRACKING_KEYS) {
    delete next[key];
    delete next[`first_${key}`];
  }
  if (next.landing) {
    try {
      const url = new URL(next.landing, 'https://www.dralo.es');
      for (const key of ATTRIBUTION_TRACKING_KEYS) url.searchParams.delete(key);
      next.landing = `${url.pathname}${url.search}`.slice(0, 500);
    } catch {
      next.landing = String(next.landing).split('?')[0].slice(0, 500);
    }
  }
  return next;
}

export function buildPaidCampaignUrl({
  origin = 'https://www.dralo.es',
  path = '/',
  source,
  medium,
  campaign,
  content,
  term,
} = {}) {
  const url = new URL(path || '/', origin);
  if (source) url.searchParams.set('utm_source', source);
  if (medium) url.searchParams.set('utm_medium', medium);
  if (campaign) url.searchParams.set('utm_campaign', campaign);
  if (content) url.searchParams.set('utm_content', content);
  if (term) url.searchParams.set('utm_term', term);
  return url.toString();
}
