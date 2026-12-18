import { sendMetaConversion } from '@/lib/meta/conversionsApi';
import { ga4PurchaseBody, claimServerPurchase, releaseServerPurchase } from '@/lib/analytics/purchase';

export function gaMeasurementId() {
  return String(process.env.GA_MEASUREMENT_ID || process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-ELSL12SBGQ').trim();
}

export function gaMeasurementSecret() {
  return String(process.env.GA_MEASUREMENT_API_SECRET || process.env.GA_API_SECRET || '').trim();
}

export async function sendGa4Purchase(purchase, { debug = false } = {}) {
  if (!purchase?.analyticsConsent) return { ok: false, skipped: true, reason: 'no-consent' };
  const body = ga4PurchaseBody(purchase, { debug });
  if (!body) return { ok: false, skipped: true, reason: 'invalid-purchase' };
  const secret = gaMeasurementSecret();
  if (!secret) {
    console.error('[ga4/purchase] Falta GA_MEASUREMENT_API_SECRET');
    return { ok: false, skipped: true, reason: 'no-secret' };
  }
  const url =
    `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(gaMeasurementId())}` +
    `&api_secret=${encodeURIComponent(secret)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    console.error('[ga4/purchase]', response.status);
    return { ok: false, status: response.status };
  }
  return { ok: true };
}

export async function sendMetaPurchase(purchase) {
  if (!purchase?.marketingConsent) return { ok: false, skipped: true, reason: 'no-consent' };
  return sendMetaConversion({
    eventName: 'Purchase',
    eventId: purchase.eventId,
    customData: {
      value: purchase.value,
      currency: 'EUR',
      content_ids: [purchase.itemId],
      content_name: purchase.itemName,
      content_type: 'product',
      num_items: purchase.quantity,
    },
    email: purchase.email,
    phone: purchase.phone,
    fbp: purchase.fbp,
    fbc: purchase.fbc,
    clientIpAddress: purchase.clientIpAddress,
    clientUserAgent: purchase.clientUserAgent,
    eventSourceUrl: purchase.eventSourceUrl,
    consent: true,
  });
}

/**
 * Un purchase por transaction_id en este proceso.
 * GA4 deduplica por transaction_id y Meta por event_id si Stripe reintenta el webhook.
 */
export async function deliverPurchase(purchase, { debug = false } = {}) {
  if (!purchase?.transactionId) return { skipped: true, reason: 'empty' };
  if (!claimServerPurchase(purchase.transactionId)) {
    return { skipped: true, reason: 'duplicate' };
  }
  try {
    const [ga, meta] = await Promise.all([
      sendGa4Purchase(purchase, { debug }).catch((err) => {
        console.error('[ga4/purchase]', err?.message);
        return { ok: false, error: true };
      }),
      sendMetaPurchase(purchase).catch((err) => {
        console.error('[meta/purchase]', err?.message);
        return { ok: false, error: true };
      }),
    ]);
    return { ga, meta };
  } catch (err) {
    releaseServerPurchase(purchase.transactionId);
    throw err;
  }
}
