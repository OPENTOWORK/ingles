import { hasMarketingConsent } from '@/lib/analytics/consent';
import { isIosNativeAppClient } from '@/lib/iosNativeApp';

export const ATTRIBUTION_STORAGE_KEY = 'dralo_attribution_v1';
export const ATTRIBUTION_COOKIE = 'dralo_attr';
export const ATTRIBUTION_MAX_AGE_SEC = 90 * 24 * 60 * 60;

const CLICK_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'];
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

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

function clip(value, max) {
  return String(value || '').trim().slice(0, max);
}

/** First-party attribution kept in sessionStorage and a 90-day cookie. */
export function readStoredAttribution() {
  if (typeof window === 'undefined') return {};
  let stored = null;
  try {
    stored = parseAttribution(window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY));
  } catch {
    stored = null;
  }
  if (!stored) stored = parseAttribution(readCookie(ATTRIBUTION_COOKIE));
  return stored && typeof stored === 'object' ? stored : {};
}

export function persistStoredAttribution(next) {
  if (typeof window === 'undefined' || !next || typeof next !== 'object') return next;
  const payload = JSON.stringify(next);
  try {
    window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, payload);
  } catch {
    /* private mode can block sessionStorage */
  }
  try {
    document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(payload)};path=/;max-age=${ATTRIBUTION_MAX_AGE_SEC};samesite=lax`;
  } catch {
    /* ignore cookie write failures */
  }
  return next;
}

export function attributionValue(key) {
  const stored = readStoredAttribution();
  return clip(stored?.[key], 256);
}

/**
 * Writes Meta/Google click cookies only after marketing consent.
 * Internal attribution stays in dralo_attr even if the user rejects ads cookies.
 */
export function activateAdClickCookies() {
  if (typeof window === 'undefined' || isIosNativeAppClient()) return false;
  if (!hasMarketingConsent(window.localStorage)) return false;
  const stored = readStoredAttribution();
  const nowMs = Date.now();
  if (stored.fbclid && !readCookie('_fbc')) {
    document.cookie = `_fbc=fb.1.${nowMs}.${clip(stored.fbclid, 200)};path=/;max-age=${ATTRIBUTION_MAX_AGE_SEC};samesite=lax`;
  }
  if (stored.gclid && !readCookie('_gcl_aw')) {
    const stamp = Math.floor(nowMs / 1000);
    document.cookie = `_gcl_aw=GCL.${stamp}.${clip(stored.gclid, 200)};path=/;max-age=${ATTRIBUTION_MAX_AGE_SEC};samesite=lax`;
  }
  return true;
}

export function readSignupAttributionPayload() {
  const stored = readStoredAttribution();
  const attribution = {};
  for (const key of [...UTM_KEYS, ...CLICK_KEYS, 'landing', 'referrer']) {
    const value = clip(stored[key], key === 'landing' || key === 'referrer' ? 500 : 256);
    if (value) attribution[key] = value;
  }
  if (stored.t) attribution.capturedAt = stored.t;
  return attribution;
}

export function buildFbcFromStoredClick(existingFbc = '') {
  const current = clip(existingFbc, 200);
  if (current) return current;
  const stored = readStoredAttribution();
  if (stored.fbc) return clip(stored.fbc, 200);
  const fbclid = clip(stored.fbclid, 200);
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
