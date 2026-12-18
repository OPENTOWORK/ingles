import { isIosNativeAppUserAgent } from '@/lib/iosNativeApp';

export const META_PIXEL_ID = '1072019078553453';

/** Eventos que el píxel puede enviar. El resto (scroll, click, gtag.config…) se queda en GA4. */
export const META_PIXEL_EVENTS = new Set([
  'PageView',
  'CompleteRegistration',
  'Subscribe',
  'Purchase',
  'ExerciseStarted',
  'ExerciseCompleted',
]);

export const META_EVENT_ID_PREFIX = 'dralo-';

export function registrationEventId(userId) {
  const id = String(userId || '').trim();
  return id ? `${META_EVENT_ID_PREFIX}reg-${id}` : '';
}

export function subscribeEventId(checkoutSessionId) {
  const id = String(checkoutSessionId || '').trim();
  return id ? `${META_EVENT_ID_PREFIX}sub-${id}` : '';
}

export function createMetaEventId(kind) {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${META_EVENT_ID_PREFIX}${kind}-${Date.now().toString(36)}-${rand}`;
}

/**
 * El píxel de GTM reenvía cualquier evento de la capa de datos.
 * Solo pasan PageView y los eventos nuestros, estos con event_id propio para deduplicar.
 */
export function metaPixelCallAllowed({ command, eventName, eventId, consent }) {
  if (!consent) return false;
  if (command !== 'track' && command !== 'trackCustom' && command !== 'trackSingle' && command !== 'trackSingleCustom') {
    return true;
  }
  if (!META_PIXEL_EVENTS.has(eventName)) return false;
  if (eventName === 'PageView') return true;
  return String(eventId || '').startsWith(META_EVENT_ID_PREFIX);
}

export function exerciseScorePercent(progress) {
  const total = Number(progress?.questionTotal ?? progress?.itemTotal ?? progress?.total);
  const correct = Number(progress?.correct ?? progress?.correctItems);
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(correct)) return null;
  return Math.max(0, Math.min(100, Math.round((correct / total) * 100)));
}

export function metaCheckoutMetadata({
  consent,
  analyticsConsent = false,
  gaClientId = '',
  fbp,
  fbc,
  ip,
  userAgent,
  billingCycle,
  iosApp = false,
}) {
  const annual = billingCycle === 'annual' || billingCycle === 'year';
  const nativeIos = iosApp === true || isIosNativeAppUserAgent(userAgent);
  const metadata = {
    meta_consent: consent && !nativeIos ? '1' : '0',
    analytics_consent: analyticsConsent && !nativeIos ? '1' : '0',
    ga_client_id: nativeIos ? '' : String(gaClientId || '').slice(0, 64),
    meta_ios_app: nativeIos ? '1' : '0',
    meta_fbp: nativeIos ? '' : String(fbp || '').slice(0, 200),
    meta_fbc: nativeIos ? '' : String(fbc || '').slice(0, 200),
    meta_ip: String(ip || '').slice(0, 64),
    meta_ua: String(userAgent || '').slice(0, 480),
    billing_cycle: annual ? 'annual' : 'monthly',
  };
  if (!metadata.ga_client_id) delete metadata.ga_client_id;
  return metadata;
}

function requestClientIp(req) {
  const forwarded = req?.headers?.get?.('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req?.headers?.get?.('x-real-ip')?.trim() || '';
}

export function metaCheckoutMetadataFromRequest(req, meta, billingCycle) {
  return metaCheckoutMetadata({
    consent: meta?.consent === true,
    analyticsConsent: meta?.analyticsConsent === true,
    gaClientId: meta?.gaClientId,
    iosApp: meta?.iosApp === true,
    fbp: meta?.fbp,
    fbc: meta?.fbc,
    ip: requestClientIp(req),
    userAgent: req?.headers?.get?.('user-agent') || '',
    billingCycle,
  });
}

export function examLabel(level, examSlot) {
  const paper = String(examSlot || '').trim();
  const lvl = String(level || 'b2').trim().toUpperCase();
  return paper ? `${lvl}-${paper}` : lvl;
}

/**
 * Subscribe solo tras un Checkout de Plan Plus (premium) mensual o anual.
 * No se dispara al pulsar el botón: el webhook ya confirmó el pago.
 */
export function buildPlusSubscribeEvent(session) {
  if (!session || session.mode !== 'subscription') return null;
  if (String(session.metadata?.plan_slug || '') !== 'premium') return null;
  if (session.metadata?.meta_ios_app === '1') return null;
  if (isIosNativeAppUserAgent(session.metadata?.meta_ua || '')) return null;
  if (session.metadata?.meta_consent !== '1') return null;
  const status = String(session.payment_status || '');
  if (status && status !== 'paid' && status !== 'no_payment_required') return null;
  const cycle = String(session.metadata?.billing_cycle || '');
  if (cycle && cycle !== 'monthly' && cycle !== 'annual') return null;
  const cents = Number(session.amount_total);
  const value = Number.isFinite(cents) ? Math.round(cents) / 100 : 0;
  const currency = String(session.currency || 'eur').toUpperCase();
  if (currency !== 'EUR') return null;
  const eventId = subscribeEventId(session.id);
  if (!eventId) return null;
  return {
    eventName: 'Subscribe',
    eventId,
    customData: { value, currency: 'EUR' },
    email: session.customer_details?.email || session.customer_email || '',
    phone: session.customer_details?.phone || '',
    fbp: session.metadata?.meta_fbp || '',
    fbc: session.metadata?.meta_fbc || '',
    clientIpAddress: session.metadata?.meta_ip || '',
    clientUserAgent: session.metadata?.meta_ua || '',
    eventSourceUrl: 'https://www.dralo.es/precios/',
  };
}
