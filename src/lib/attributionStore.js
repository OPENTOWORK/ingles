import { hasMarketingConsent } from '@/lib/analytics/consent';
import {
  ATTRIBUTION_CLICK_KEYS,
  ATTRIBUTION_TRACKING_KEYS,
  ATTRIBUTION_UTM_KEYS,
  clipAttr,
  incomingAttributionFromSearch,
  mergeAttributionCapture,
  stripTrackingWithoutConsent,
} from '@/lib/attributionCapture';
import { isIosNativeAppClient } from '@/lib/iosNativeApp';

export const ATTRIBUTION_STORAGE_KEY = 'dralo_attribution_v1';
export const ATTRIBUTION_COOKIE = 'dralo_attr';
export const ATTRIBUTION_MAX_AGE_SEC = 90 * 24 * 60 * 60;

function readCookie(name) {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

function parseAttribution(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function cookieSecureSuffix() {
  return typeof location !== 'undefined' && location.protocol === 'https:' ? ';secure' : '';
}

/** First-party attribution kept in localStorage and a 90-day cookie after marketing consent. */
export function readStoredAttribution() {
  if (typeof window === 'undefined') return {};
  if (!hasMarketingConsent(window.localStorage)) return {};
  let stored = null;
  try {
    stored = parseAttribution(window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY));
  } catch {
    stored = null;
  }
  if (!stored) stored = parseAttribution(readCookie(ATTRIBUTION_COOKIE));
  if (!stored) {
    try {
      stored = parseAttribution(window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY));
    } catch {
      stored = null;
    }
  }
  return stored && typeof stored === 'object' ? stored : {};
}

export function persistStoredAttribution(next) {
  if (typeof window === 'undefined' || !next || typeof next !== 'object') return next;
  if (!hasMarketingConsent(window.localStorage)) return next;
  const payload = JSON.stringify(next);
  try {
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, payload);
  } catch {
    /* private mode can block localStorage */
  }
  try {
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, payload);
  } catch {
    /* private mode can block sessionStorage */
  }
  try {
    document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(payload)};path=/;max-age=${ATTRIBUTION_MAX_AGE_SEC};samesite=lax${cookieSecureSuffix()}`;
  } catch {
    /* ignore cookie write failures */
  }
  return next;
}

export function clearStoredAttribution() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  try {
    window.sessionStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  try {
    document.cookie = `${ATTRIBUTION_COOKIE}=;path=/;max-age=0;samesite=lax${cookieSecureSuffix()}`;
  } catch {
    /* ignore */
  }
}

export function captureAttributionFromLocation() {
  if (typeof window === 'undefined') return {};
  if (!hasMarketingConsent(window.localStorage)) {
    clearStoredAttribution();
    return {};
  }
  const incoming = incomingAttributionFromSearch({
    search: window.location.search,
    pathname: window.location.pathname,
    referrer: document.referrer,
    ios: isIosNativeAppClient(),
  });
  const merged = mergeAttributionCapture(readStoredAttribution(), incoming);
  if (!merged || typeof merged !== 'object' || !Object.keys(merged).length) return {};
  return persistStoredAttribution(merged);
}

export function attributionValue(key) {
  const stored = readStoredAttribution();
  return clipAttr(stored?.[key], 256);
}

/**
 * Writes Meta/Google click cookies only after marketing consent.
 * The first-party dralo_attr cookie is also created only after that consent.
 */
export function activateAdClickCookies() {
  if (typeof window === 'undefined' || isIosNativeAppClient()) return false;
  if (!hasMarketingConsent(window.localStorage)) return false;
  captureAttributionFromLocation();
  const stored = readStoredAttribution();
  const nowMs = Date.now();
  if (stored.fbclid && !readCookie('_fbc')) {
    document.cookie = `_fbc=fb.1.${nowMs}.${clipAttr(stored.fbclid, 200)};path=/;max-age=${ATTRIBUTION_MAX_AGE_SEC};samesite=lax`;
  }
  if (stored.gclid && !readCookie('_gcl_aw')) {
    const stamp = Math.floor(nowMs / 1000);
    document.cookie = `_gcl_aw=GCL.${stamp}.${clipAttr(stored.gclid, 200)};path=/;max-age=${ATTRIBUTION_MAX_AGE_SEC};samesite=lax`;
  }
  return true;
}

export function readSignupAttributionPayload() {
  if (typeof window === 'undefined') return {};
  const marketing = hasMarketingConsent(window.localStorage);
  if (!marketing) {
    return {
      referrer: clipAttr(document.referrer, 500) || undefined,
      landing: clipAttr(window.location.pathname, 500) || undefined,
      capturedAt: Date.now(),
    };
  }
  captureAttributionFromLocation();
  const stored = readStoredAttribution();
  const attribution = {};
  for (const key of [...ATTRIBUTION_UTM_KEYS, ...ATTRIBUTION_CLICK_KEYS, 'landing', 'referrer']) {
    const value = clipAttr(stored[key], key === 'landing' || key === 'referrer' ? 500 : 256);
    if (value) attribution[key] = value;
  }
  for (const key of ATTRIBUTION_TRACKING_KEYS) {
    const first = clipAttr(stored[`first_${key}`], 256);
    if (first) attribution[`first_${key}`] = first;
  }
  if (stored.first_landing) attribution.first_landing = clipAttr(stored.first_landing, 500);
  if (stored.first_referrer) attribution.first_referrer = clipAttr(stored.first_referrer, 500);
  if (stored.t) attribution.capturedAt = stored.t;
  if (stored.first_t) attribution.firstCapturedAt = stored.first_t;
  if (!attribution.referrer) {
    const referrer = clipAttr(document.referrer, 500);
    if (referrer) attribution.referrer = referrer;
  }
  if (!attribution.landing) {
    attribution.landing = clipAttr(`${window.location.pathname}${window.location.search}`, 500);
  }
  return attribution;
}

export function buildFbcFromStoredClick(existingFbc = '') {
  const current = clipAttr(existingFbc, 200);
  if (current) return current;
  if (typeof window !== 'undefined' && !hasMarketingConsent(window.localStorage)) return '';
  const stored = readStoredAttribution();
  if (stored.fbc) return clipAttr(stored.fbc, 200);
  const fbclid = clipAttr(stored.fbclid, 200);
  if (!fbclid) return '';
  const fbc = `fb.1.${stored.t || Date.now()}.${fbclid}`;
  persistStoredAttribution({ ...stored, fbc });
  try {
    window.sessionStorage.setItem('dralo_fbc', fbc);
  } catch {
    /* ignore */
  }
  return fbc;
}

export { stripTrackingWithoutConsent };
