import { NextResponse } from 'next/server';
import { buildPlusSubscribeEvent } from '@/lib/meta/events';
import { getStripe, isStripeConfigured } from '@/lib/stripe/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Datos del Subscribe ya confirmado, para que el píxel use el mismo event_id que el webhook. */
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
    const event = buildPlusSubscribeEvent(session);
    if (!event) return NextResponse.json({ skipped: true });
    return NextResponse.json({
      eventId: event.eventId,
      value: event.customData.value,
      currency: event.customData.currency,
    });
  } catch (err) {
    console.error('[meta/subscribe]', err?.message);
    return NextResponse.json({ skipped: true }, { status: 404 });
  }
}
