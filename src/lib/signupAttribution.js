import { isValidVisitorId } from '@/lib/marketing/crm/constants';
import { registrationEventId } from '@/lib/meta/events';

const CLICK_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'];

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

export function normalizeSignupAttribution(body = {}) {
  const source = body?.attribution && typeof body.attribution === 'object' ? body.attribution : body;
  const attribution = {};
  attribution.utm_source = clip(source?.utm_source || source?.utmSource, 120);
  attribution.utm_medium = clip(source?.utm_medium || source?.utmMedium, 120);
  attribution.utm_campaign = clip(source?.utm_campaign || source?.utmCampaign, 180);
  attribution.utm_content = clip(source?.utm_content || source?.utmContent, 180);
  attribution.utm_term = clip(source?.utm_term || source?.utmTerm, 180);
  for (const key of CLICK_KEYS) attribution[key] = clip(source?.[key], 256);
  attribution.landing = clip(source?.landing || source?.landingPage, 500);
  attribution.referrer = clip(source?.referrer, 500);
  const captured = Number(source?.capturedAt || source?.t);
  attribution.capturedAt = Number.isFinite(captured) && captured > 0 ? captured : Date.now();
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

export async function persistSignupAttribution(db, { userId, visitorId, body }) {
  if (!db || !userId) return { ok: false, reason: 'missing-user' };
  const attribution = normalizeSignupAttribution(body);
  const consent = consentSnapshot(body);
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
}
