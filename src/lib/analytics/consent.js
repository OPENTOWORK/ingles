const CONSENT_KEY = 'dralo_cookie_consent';

export function readStoredConsent(storage) {
  try {
    const raw = storage?.getItem?.(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Consentimiento guardado en el banner.
 * Quien aceptó todas las cookies antes de existir la categoría de marketing
 * sigue con el marketing activo: el botón era «aceptar todas».
 * Una configuración a medida sin esa clave no concede marketing.
 */
export function normalizeStoredConsent(parsed) {
  const prefs = parsed?.preferences || {};
  const marketing =
    typeof prefs.marketing === 'boolean' ? prefs.marketing : parsed?.mode === 'all';
  return {
    necessary: true,
    analytics: Boolean(prefs.analytics),
    personalization: Boolean(prefs.personalization),
    marketing: Boolean(marketing),
  };
}

export function hasAnalyticsConsent(storage) {
  const parsed = readStoredConsent(storage);
  if (!parsed) return false;
  return normalizeStoredConsent(parsed).analytics;
}

export function hasMarketingConsent(storage) {
  const parsed = readStoredConsent(storage);
  if (!parsed) return false;
  return normalizeStoredConsent(parsed).marketing;
}
