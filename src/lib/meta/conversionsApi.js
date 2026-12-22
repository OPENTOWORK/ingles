import { hashMetaEmail, hashMetaPhone } from '@/lib/meta/hash';
import { META_PIXEL_ID } from '@/lib/meta/events';
import { isIosNativeAppUserAgent } from '@/lib/iosNativeApp';
import { isMarketingMeasurementUrl } from '@/lib/marketingHost';

function pixelId() {
  return String(process.env.NEXT_PUBLIC_META_PIXEL_ID || META_PIXEL_ID).trim();
}

function accessToken() {
  return String(process.env.META_CAPI_ACCESS_TOKEN || '').trim();
}

/**
 * Graph API de conversiones. Sin token no envía nada: el píxel sigue pudiendo dispararse.
 * test_event_code solo si está en el entorno, para "Probar eventos".
 */
export async function sendMetaConversion({
  eventName,
  eventId,
  customData,
  email,
  phone,
  fbp,
  fbc,
  clientIpAddress,
  clientUserAgent,
  eventSourceUrl,
  consent,
  iosApp = false,
}) {
  if (iosApp === true || isIosNativeAppUserAgent(clientUserAgent)) {
    return { ok: false, skipped: true, reason: 'ios-app' };
  }
  if (!consent) return { ok: false, skipped: true, reason: 'no-consent' };
  if (!eventName || !eventId) return { ok: false, skipped: true, reason: 'missing-event' };
  if (eventSourceUrl && !isMarketingMeasurementUrl(eventSourceUrl)) {
    return { ok: false, skipped: true, reason: 'preview-host' };
  }
  const token = accessToken();
  if (!token) return { ok: false, skipped: true, reason: 'no-token' };

  const userData = {};
  const em = hashMetaEmail(email);
  const ph = hashMetaPhone(phone);
  if (em) userData.em = [em];
  if (ph) userData.ph = [ph];
  if (fbp) userData.fbp = String(fbp).slice(0, 200);
  if (fbc) userData.fbc = String(fbc).slice(0, 200);
  if (clientIpAddress) userData.client_ip_address = String(clientIpAddress).slice(0, 64);
  if (clientUserAgent) userData.client_user_agent = String(clientUserAgent).slice(0, 480);

  const body = {
    data: [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: eventSourceUrl || 'https://www.dralo.es/',
        user_data: userData,
        custom_data: customData || {},
      },
    ],
  };
  const testCode = String(process.env.META_TEST_EVENT_CODE || '').trim();
  if (testCode) body.test_event_code = testCode;

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(pixelId())}/events?access_token=${encodeURIComponent(token)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('[meta/capi]', eventName, payload?.error?.message || response.status);
    return { ok: false, status: response.status };
  }
  return { ok: true, eventsReceived: payload.events_received ?? null };
}
