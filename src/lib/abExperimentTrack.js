import { hasAnalyticsConsent } from '@/lib/analytics/consent';
import { sendGaEvent } from '@/lib/analytics/googleTag';
import { AB_EVENTS, readAttributionFromSearch } from '@/lib/abExperiment';

const STORAGE_KEY = 'dralo_ab_attribution';

export function rememberAbAttribution(attribution) {
  if (typeof window === 'undefined' || !attribution?.variant || !attribution?.pageType) return;
  try {
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        pageType: attribution.pageType,
        variant: attribution.variant,
        source: attribution.source === 'b2-guide' ? 'b2-guide' : 'direct',
      }),
    );
  } catch {
    /* almacenamiento no disponible */
  }
}

export function readRememberedAttribution() {
  if (typeof window === 'undefined') return null;
  const fromUrl = readAttributionFromSearch(window.location.search);
  if (fromUrl) return fromUrl;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.variant !== 'a' && parsed?.variant !== 'b') return null;
    if (parsed?.pageType !== 'guide' && parsed?.pageType !== 'campaign') return null;
    return {
      pageType: parsed.pageType,
      variant: parsed.variant,
      source: parsed.source === 'b2-guide' ? 'b2-guide' : 'direct',
    };
  } catch {
    return null;
  }
}

const recentEvents = new Map();

/**
 * Evento del experimento, solo con consentimiento de analítica.
 * La visita no se manda como page_view: esa la envía la etiqueta una vez por ruta.
 */
export function trackAbEvent(eventName, attribution) {
  if (typeof window === 'undefined' || !attribution?.variant || !attribution?.pageType) return;
  if (!Object.values(AB_EVENTS).includes(eventName)) return;
  if (!hasAnalyticsConsent(window.localStorage)) return;

  const outbound = eventName === AB_EVENTS.pageView ? 'ab_exposure' : eventName;
  const params = {
    page_type: attribution.pageType,
    variant: String(attribution.variant).toUpperCase(),
    ab_source: attribution.source === 'b2-guide' ? 'b2-guide' : 'direct',
    ab_experiment: true,
  };

  const dedupeKey = `${outbound}|${params.page_type}|${params.variant}|${params.ab_source}`;
  const now = Date.now();
  const previous = recentEvents.get(dedupeKey) || 0;
  if (outbound === 'ab_exposure' && now - previous < 1500) return;
  recentEvents.set(dedupeKey, now);
  sendGaEvent(outbound, params);
}
