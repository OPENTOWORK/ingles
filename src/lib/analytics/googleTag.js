import { hasAnalyticsConsent, hasMarketingConsent } from '@/lib/analytics/consent';
import { isIosNativeAppClient } from '@/lib/iosNativeApp';

export const GA_MEASUREMENT_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-ELSL12SBGQ';
export const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || 'AW-18408143082';

const GA_SCRIPT_ATTR = 'data-google-analytics-gtag';
const configuredTags = new Set();
let lastPagePath = '';

export function gaClientIdFromCookie(cookieValue) {
  const parts = String(cookieValue || '').split('.').filter(Boolean);
  if (parts.length < 4) return '';
  const clientId = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  return /^\d+\.\d+$/.test(clientId) ? clientId : '';
}

export function normalizePagePath(path) {
  const raw = String(path || '/').split('?')[0].split('#')[0] || '/';
  if (raw === '/') return '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/** Una página vista por ruta real. Un cambio de query o un re-render no cuentan. */
export function claimPageView(path) {
  const next = normalizePagePath(path);
  if (!next || next === lastPagePath) return false;
  lastPagePath = next;
  return true;
}

export function resetPageViewMemory() {
  lastPagePath = '';
}

function ensureGtag(id) {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
  }
  if (!document.head.querySelector(`script[${GA_SCRIPT_ATTR}]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    script.setAttribute(GA_SCRIPT_ATTR, id);
    document.head.appendChild(script);
  }
}

function configTag(id, params) {
  if (!id || configuredTags.has(id)) return;
  ensureGtag(id);
  configuredTags.add(id);
  window.gtag('config', id, params || {});
}

export function configGoogleTags({ analytics = false, marketing = false } = {}) {
  if (typeof window === 'undefined' || isIosNativeAppClient()) return;
  if (analytics) configTag(GA_MEASUREMENT_ID, { send_page_view: false });
  if (marketing) configTag(GOOGLE_ADS_ID, { send_page_view: false });
}

/** Evento solo hacia GA4. Hace falta consentimiento de analítica. */
export function sendGaEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || isIosNativeAppClient()) return false;
  if (!eventName || !hasAnalyticsConsent(window.localStorage)) return false;
  configTag(GA_MEASUREMENT_ID, { send_page_view: false });
  window.gtag('event', eventName, { ...params, send_to: GA_MEASUREMENT_ID });
  return true;
}

/** Evento solo hacia Google Ads. Hace falta consentimiento de marketing. */
export function sendAdsEvent(eventName, params = {}) {
  if (typeof window === 'undefined' || isIosNativeAppClient()) return false;
  if (!eventName || !hasMarketingConsent(window.localStorage)) return false;
  configTag(GOOGLE_ADS_ID, { send_page_view: false });
  window.gtag('event', eventName, { ...params, send_to: GOOGLE_ADS_ID });
  return true;
}
