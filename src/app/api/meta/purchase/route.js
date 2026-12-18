import { NextResponse } from 'next/server';
import { buildCheckoutPurchase } from '@/lib/analytics/purchase';
import { getStripe, isStripeConfigured } from '@/lib/stripe/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Datos del Purchase ya cobrado, para que el píxel use el mismo event_id que el webhook.
 * No envía el evento: el webhook ya lo hizo. Recargar la página no vuelve a servirlo
 * como compra nueva; el navegador además recuerda el transaction_id.
 */
export async function GET(req) {
  if (!isStripeConfigured()) {
    return NextResponse.json({ skipped: true, reason: 'stripe' });
  }
  const sessionId = new URL(req.url).searchParams.get('session_id') || '';
  if (!sessionId.startsWith('cs_')) {
    return NextResponse.json({ skipped: true, reason: 'session' }, { status: 400 });
  }
  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    const purchase = buildCheckoutPurchase(session);
    if (!purchase?.marketingConsent) return NextResponse.json({ skipped: true });
    return NextResponse.json({
      eventId: purchase.eventId,
      transactionId: purchase.transactionId,
      value: purchase.value,
      currency: purchase.currency,
      contentIds: [purchase.itemId],
    });
  } catch (err) {
    console.error('[meta/purchase]', err?.message);
    return NextResponse.json({ skipped: true }, { status: 404 });
  }
}
