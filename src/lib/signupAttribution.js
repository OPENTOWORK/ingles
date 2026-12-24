import { isValidVisitorId } from '@/lib/marketing/crm/constants';
import { registrationEventId } from '@/lib/meta/events';
import {
  ATTRIBUTION_CLICK_KEYS,
  ATTRIBUTION_TRACKING_KEYS,
  campaignAdLine,
  organicOrDirectLabel,
  sourceDisplayLabel,
  stripTrackingWithoutConsent,
} from '@/lib/attributionCapture';

function clip(value, max) {
  const text = String(value || '').trim();
  return text ? text.slice(0, max) : null;
}

export function fbcFromClick({ fbc, fbclid, capturedAt } = {}) {
  const existing = clip(fbc, 200);
  if (existing) return existing;
  const click = clip(fbclid, 200);
  if (!click) return '';
  const stamp = Number(capturedAt) > 0 ? Number(capturedAt) : Date.now();
  return `fb.1.${stamp}.${click}`;
}

function readField(source, snake, camel, max) {
  return clip(source?.[snake] || source?.[camel], max);
}

export function normalizeSignupAttribution(body = {}) {
  const source = body?.attribution && typeof body.attribution === 'object' ? body.attribution : body;
  const attribution = {};
  attribution.utm_source = readField(source, 'utm_source', 'utmSource', 120);
  attribution.utm_medium = readField(source, 'utm_medium', 'utmMedium', 120);
  attribution.utm_campaign = readField(source, 'utm_campaign', 'utmCampaign', 180);
  attribution.utm_content = readField(source, 'utm_content', 'utmContent', 180);
  attribution.utm_term = readField(source, 'utm_term', 'utmTerm', 180);
  for (const key of ATTRIBUTION_CLICK_KEYS) attribution[key] = clip(source?.[key], 256);
  attribution.landing = clip(source?.landing || source?.landingPage || source?.landing_page, 500);
  attribution.referrer = clip(source?.referrer, 500);
  const captured = Number(source?.capturedAt || source?.t);
  attribution.capturedAt = Number.isFinite(captured) && captured > 0 ? captured : Date.now();
  attribution.first_utm_source = readField(source, 'first_utm_source', 'firstUtmSource', 120);
  attribution.first_utm_medium = readField(source, 'first_utm_medium', 'firstUtmMedium', 120);
  attribution.first_utm_campaign = readField(source, 'first_utm_campaign', 'firstUtmCampaign', 180);
  attribution.first_utm_content = readField(source, 'first_utm_content', 'firstUtmContent', 180);
  attribution.first_utm_term = readField(source, 'first_utm_term', 'firstUtmTerm', 180);
  attribution.first_fbclid = clip(source?.first_fbclid, 256);
  attribution.first_gclid = clip(source?.first_gclid, 256);
  attribution.first_landing = clip(source?.first_landing || source?.first_landing_page, 500);
  attribution.first_referrer = clip(source?.first_referrer, 500);
  const firstCaptured = Number(source?.firstCapturedAt || source?.first_t || source?.first_captured_at);
  attribution.firstCapturedAt =
    Number.isFinite(firstCaptured) && firstCaptured > 0 ? firstCaptured : attribution.capturedAt;
  return attribution;
}

export function consentSnapshot(body = {}) {
  const analytics = body?.analyticsConsent === true || body?.meta?.analyticsConsent === true;
  const marketing = body?.marketingConsent === true || body?.meta?.consent === true;
  const mode = clip(body?.consentMode, 40) || (marketing ? 'all' : analytics ? 'custom' : 'unknown');
  return {
    analyticsConsent: analytics,
    marketingConsent: marketing,
    consentMode: mode,
    consentedAt: new Date().toISOString(),
  };
}

function applyConsentAndFallback(attribution, marketingConsent) {
  const next = marketingConsent ? { ...attribution } : stripTrackingWithoutConsent(attribution);
  for (const key of ATTRIBUTION_TRACKING_KEYS) {
    next[key] = next[key] || null;
    next[`first_${key}`] = next[`first_${key}`] || null;
  }
  const hasTracking = ATTRIBUTION_TRACKING_KEYS.some((key) => next[key]);
  next.source_label = hasTracking
    ? sourceDisplayLabel(next)
    : organicOrDirectLabel(next.referrer);
  if (!next.first_utm_source) next.first_utm_source = next.utm_source;
  if (!next.first_utm_medium) next.first_utm_medium = next.utm_medium;
  if (!next.first_utm_campaign) next.first_utm_campaign = next.utm_campaign;
  if (!next.first_utm_content) next.first_utm_content = next.utm_content;
  if (!next.first_utm_term) next.first_utm_term = next.utm_term;
  if (!next.first_fbclid) next.first_fbclid = next.fbclid;
  if (!next.first_gclid) next.first_gclid = next.gclid;
  if (!next.first_landing) next.first_landing = next.landing;
  if (!next.first_referrer) next.first_referrer = next.referrer;
  return next;
}

export async function persistSignupAttribution(db, { userId, visitorId, body } = {}) {
  try {
    if (!db || !userId) return { ok: false, reason: 'missing-user' };
    const consent = consentSnapshot(body || {});
    const attribution = applyConsentAndFallback(normalizeSignupAttribution(body || {}), consent.marketingConsent);
    const eventId = registrationEventId(userId);
    const row = {
      user_id: userId,
      visitor_id: isValidVisitorId(visitorId) ? visitorId : null,
      event_id: eventId,
      fbclid: attribution.fbclid,
      gclid: attribution.gclid,
      gbraid: attribution.gbraid,
      wbraid: attribution.wbraid,
      utm_source: attribution.utm_source,
      utm_medium: attribution.utm_medium,
      utm_campaign: attribution.utm_campaign,
      utm_content: attribution.utm_content,
      utm_term: attribution.utm_term,
      referrer: attribution.referrer,
      landing_page: attribution.landing,
      source_label: attribution.source_label,
      first_utm_source: attribution.first_utm_source,
      first_utm_medium: attribution.first_utm_medium,
      first_utm_campaign: attribution.first_utm_campaign,
      first_utm_content: attribution.first_utm_content,
      first_utm_term: attribution.first_utm_term,
      first_fbclid: attribution.first_fbclid,
      first_gclid: attribution.first_gclid,
      first_landing_page: attribution.first_landing,
      first_referrer: attribution.first_referrer,
      first_captured_at: new Date(attribution.firstCapturedAt).toISOString(),
      analytics_consent: consent.analyticsConsent,
      marketing_consent: consent.marketingConsent,
      consent_mode: consent.consentMode,
      consented_at: consent.consentedAt,
      captured_at: new Date(attribution.capturedAt).toISOString(),
      google_offline_status: attribution.gclid ? 'pending' : 'not_applicable',
      updated_at: new Date().toISOString(),
    };

    const { error } = await db.from('user_signup_attribution').upsert(row, { onConflict: 'user_id' });
    if (error) {
      console.error('[signup-attribution] persist', error);
      return { ok: false, reason: error.message, attribution, consent, eventId };
    }
    return { ok: true, attribution, consent, eventId };
  } catch (err) {
    console.error('[signup-attribution] persist', err);
    return { ok: false, reason: err?.message || 'persist-failed' };
  }
}

export async function loadSignupAttribution(db, userId) {
  if (!db || !userId) return null;
  try {
    const { data, error } = await db
      .from('user_signup_attribution')
      .select(
        'user_id, utm_source, utm_medium, utm_campaign, utm_content, utm_term, fbclid, gclid, landing_page, referrer, source_label, captured_at, first_utm_source, first_utm_campaign, first_utm_content, first_landing_page, first_referrer, first_captured_at',
      )
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch {
    return null;
  }
}

export async function loadSignupAttributionsByUserIds(db, userIds = []) {
  const ids = [...new Set((userIds || []).filter(Boolean))];
  const byUser = new Map();
  if (!db || !ids.length) return byUser;
  try {
    for (let i = 0; i < ids.length; i += 200) {
      const chunk = ids.slice(i, i + 200);
      const { data, error } = await db
        .from('user_signup_attribution')
        .select('user_id, utm_source, utm_campaign, utm_content, source_label, referrer')
        .in('user_id', chunk);
      if (error) return byUser;
      for (const row of data || []) byUser.set(row.user_id, row);
    }
  } catch {
    return byUser;
  }
  return byUser;
}

export function attributionAdminFields(row) {
  if (!row) {
    return {
      attributionSource: '—',
      attributionCampaign: '—',
      attributionAd: '—',
      utmCampaign: '',
    };
  }
  return {
    attributionSource: sourceDisplayLabel(row),
    attributionCampaign: clip(row.utm_campaign, 180) || '—',
    attributionAd: clip(row.utm_content, 180) || '—',
    utmCampaign: clip(row.utm_campaign, 180) || '',
    campaignAdLine: campaignAdLine(row),
  };
}

export { campaignAdLine };
