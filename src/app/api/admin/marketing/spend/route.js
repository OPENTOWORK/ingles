import { NextResponse } from 'next/server';
import { authenticateMarketingPlanAdminRequest } from '@/lib/adminAccess';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
};

function monthStart(month) {
  return /^\d{4}-\d{2}$/.test(month) ? `${month}-01` : '';
}

export async function POST(req) {
  try {
    const auth = await authenticateMarketingPlanAdminRequest(req);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_STORE });
    }

    const body = await req.json().catch(() => ({}));
    const month = String(body.month || '').trim();
    const platform = String(body.platform || '').trim().toLowerCase();
    const campaign = String(body.campaign || '').trim().slice(0, 180);
    const spend = Number(body.spend);
    const date = monthStart(month);
    if (!date) {
      return NextResponse.json({ error: 'Indica el mes como AAAA-MM.' }, { status: 400, headers: NO_STORE });
    }
    if (platform !== 'meta' && platform !== 'google') {
      return NextResponse.json({ error: 'La plataforma tiene que ser Meta o Google.' }, { status: 400, headers: NO_STORE });
    }
    if (!Number.isFinite(spend) || spend < 0) {
      return NextResponse.json({ error: 'La inversión tiene que ser un importe en euros.' }, { status: 400, headers: NO_STORE });
    }

    const identifier = campaign || `month:${month}:${platform}`;
    const db = auth.db;
    let campaignId = null;
    const existing = await db
      .from('marketing_campaigns')
      .select('id')
      .eq('campaign_identifier', identifier)
      .eq('platform', platform)
      .maybeSingle();
    if (existing.error) throw existing.error;
    if (existing.data?.id) {
      campaignId = existing.data.id;
    } else {
      const inserted = await db
        .from('marketing_campaigns')
        .insert({
          name: campaign || `Inversión ${platform} ${month}`,
          platform,
          campaign_identifier: identifier,
          status: 'active',
          spend,
          currency: 'EUR',
        })
        .select('id')
        .single();
      if (inserted.error) throw inserted.error;
      campaignId = inserted.data.id;
    }

    const current = await db
      .from('marketing_campaign_costs')
      .select('id')
      .eq('campaign_id', campaignId)
      .eq('date', date)
      .eq('platform', platform)
      .maybeSingle();
    if (current.error) throw current.error;
    const payload = {
      campaign_id: campaignId,
      date,
      spend,
      currency: 'EUR',
      platform,
      metadata: { month, campaign: campaign || null, source: 'manual' },
    };
    const saved = current.data?.id
      ? await db.from('marketing_campaign_costs').update(payload).eq('id', current.data.id)
      : await db.from('marketing_campaign_costs').insert(payload);
    if (saved.error) throw saved.error;

    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/admin/marketing/spend] POST', err);
    return NextResponse.json(
      { error: err?.message || 'No se pudo guardar la inversión.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
