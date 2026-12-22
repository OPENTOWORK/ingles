import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { isValidVisitorId } from '@/lib/marketing/crm/constants';
import { upsertMarketingConsent } from '@/lib/marketing/crm/eventsServer';
import {
  getClientIpFromRequest,
  tryConsumeMarketingIngestRate,
} from '@/lib/marketing/crm/rateLimit';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '@/lib/supabaseEnv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getServiceClient() {
  const serviceKey = getSupabaseServiceRoleKey()?.trim();
  if (!serviceKey) return null;
  return createClient(getSupabaseUrl(), serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Records the cookie banner choice so we can measure the acceptance rate. */
export async function POST(req) {
  try {
    const ip = getClientIpFromRequest(req);
    if (!tryConsumeMarketingIngestRate(ip, 'analytics:consent')) {
      return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
    }

    const body = await req.json().catch(() => null);
    const visitorId = String(body?.visitorId || body?.visitor_id || '').trim();
    if (!isValidVisitorId(visitorId)) {
      return NextResponse.json({ error: 'Visitante no válido.' }, { status: 400 });
    }

    const db = getServiceClient();
    if (!db) {
      return NextResponse.json({ error: 'Servidor sin configurar.' }, { status: 503 });
    }

    const analytics = body?.analytics === true;
    const marketing = body?.marketing === true;
    await upsertMarketingConsent(
      {
        visitor_id: visitorId,
        user_id: null,
        analytics_consent: analytics,
        ads_consent: marketing,
        marketing_consent: marketing,
        consent_timestamp: new Date().toISOString(),
        consent_source: String(body?.mode || 'banner').slice(0, 120),
      },
      { db },
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/analytics/consent]', err);
    return NextResponse.json({ error: 'No se pudo guardar el consentimiento.' }, { status: 500 });
  }
}
