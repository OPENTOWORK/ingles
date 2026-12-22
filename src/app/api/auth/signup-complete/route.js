import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { persistSignupAttribution, fbcFromClick } from '@/lib/signupAttribution';
import { queueGoogleOfflineSignup } from '@/lib/google/offlineConversions';
import { registrationEventId } from '@/lib/meta/events';
import { sendMetaConversion } from '@/lib/meta/conversionsApi';
import { isIosNativeAppUserAgent } from '@/lib/iosNativeApp';
import { isMarketingMeasurementHost, requestHostname } from '@/lib/marketingHost';
import {
  getSupabaseAnonKey,
  getSupabaseServiceRoleKey,
  getSupabaseUrl,
} from '@/lib/supabaseEnv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const RECENT_SIGNUP_MS = 10 * 60 * 1000;

function clientIp(req) {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64);
  return req.headers.get('x-real-ip')?.trim().slice(0, 64) || '';
}

async function resolveSignupUser(req, body, adminClient) {
  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) {
    const authClient = createClient(getSupabaseUrl(), getSupabaseAnonKey());
    const { data, error } = await authClient.auth.getUser(token);
    if (!error && data?.user?.id) return data.user;
  }

  const userId = String(body?.userId || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  if (!userId || !email) return null;
  const { data, error } = await adminClient.auth.admin.getUserById(userId);
  if (error || !data?.user?.id) return null;
  if (String(data.user.email || '').trim().toLowerCase() !== email) return null;
  const created = Date.parse(data.user.created_at || '');
  if (!Number.isFinite(created) || Date.now() - created > RECENT_SIGNUP_MS) return null;
  return data.user;
}

/** Saves internal attribution and, with marketing consent, sends the server registration conversion. */
export async function POST(req) {
  try {
    const supabaseUrl = getSupabaseUrl();
    const serviceKey = getSupabaseServiceRoleKey();
    if (!supabaseUrl || !serviceKey || !getSupabaseAnonKey()) {
      return NextResponse.json({ error: 'Servidor no configurado.' }, { status: 503 });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Cuerpo inválido' }, { status: 400 });
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const user = await resolveSignupUser(req, body, adminClient);
    if (!user?.id) {
      return NextResponse.json({ error: 'Registro no válido.' }, { status: 401 });
    }

    const saved = await persistSignupAttribution(adminClient, {
      userId: user.id,
      visitorId: body?.visitorId,
      body,
    });

    const userAgent = req.headers.get('user-agent') || '';
    const iosApp = body?.meta?.iosApp === true || isIosNativeAppUserAgent(userAgent);
    const marketingConsent = !iosApp && (body?.marketingConsent === true || body?.meta?.consent === true);
    const hostOk = isMarketingMeasurementHost(requestHostname(req));
    const eventId = registrationEventId(user.id);
    let metaSent = false;

    if (marketingConsent && hostOk && eventId) {
      const attribution = saved.attribution || {};
      const metaResult = await sendMetaConversion({
        eventName: 'CompleteRegistration',
        eventId,
        customData: {},
        email: user.email || body?.email || '',
        phone: body?.phone || '',
        fbp: body?.meta?.fbp,
        fbc: fbcFromClick({
          fbc: body?.meta?.fbc,
          fbclid: attribution.fbclid,
          capturedAt: attribution.capturedAt,
        }),
        clientIpAddress: clientIp(req),
        clientUserAgent: userAgent,
        eventSourceUrl: 'https://www.dralo.es/registro/',
        consent: true,
      }).catch(() => ({ ok: false }));
      metaSent = Boolean(metaResult?.ok);
    }

    await queueGoogleOfflineSignup({
      gclid: saved.attribution?.gclid,
      marketingConsent,
    });

    return NextResponse.json({
      ok: true,
      userId: user.id,
      metaEventId: marketingConsent ? eventId : '',
      metaSent,
      attributionSaved: Boolean(saved.ok),
    });
  } catch (err) {
    console.error('[api/auth/signup-complete]', err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}
