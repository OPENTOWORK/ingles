import { NextResponse } from 'next/server';
import { sendMetaConversion } from '@/lib/meta/conversionsApi';
import { META_PIXEL_EVENTS } from '@/lib/meta/events';
import { isIosNativeAppUserAgent } from '@/lib/iosNativeApp';
import { isMarketingMeasurementHost, requestHostname } from '@/lib/marketingHost';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function clientIp(req) {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64);
  return req.headers.get('x-real-ip')?.trim().slice(0, 64) || '';
}

export async function POST(req) {
  const body = await req.json().catch(() => null);
  const eventName = String(body?.eventName || '');
  const eventId = String(body?.eventId || '');
  const userAgent = req.headers.get('user-agent') || '';
  if (body?.iosApp === true || isIosNativeAppUserAgent(userAgent)) {
    return NextResponse.json({ ok: false, skipped: true, reason: 'ios-app' });
  }
  if (!isMarketingMeasurementHost(requestHostname(req))) {
    return NextResponse.json({ ok: false, skipped: true, reason: 'preview-host' });
  }
  const consent = body?.consent === true;
  if (!META_PIXEL_EVENTS.has(eventName) || eventName === 'PageView' || !eventId.startsWith('dralo-')) {
    return NextResponse.json({ ok: false, error: 'event-not-allowed' }, { status: 400 });
  }
  if (!consent) {
    return NextResponse.json({ ok: false, skipped: true, reason: 'no-consent' });
  }

  const includeMatch = eventName === 'CompleteRegistration' || eventName === 'Subscribe' || eventName === 'Purchase';
  const result = await sendMetaConversion({
    eventName,
    eventId,
    customData: body?.customData && typeof body.customData === 'object' ? body.customData : {},
    email: includeMatch ? body?.email : '',
    phone: includeMatch ? body?.phone : '',
    fbp: body?.fbp,
    fbc: body?.fbc,
    clientIpAddress: clientIp(req),
    clientUserAgent: userAgent,
    eventSourceUrl: body?.eventSourceUrl,
    consent: true,
  });
  return NextResponse.json(result);
}
