import { NextResponse } from 'next/server';
import { authenticateMarketingPlanAdminRequest } from '@/lib/adminAccess';
import { isSchemaNotReadyError } from '@/lib/teacherAccess';
import { readAllMarketingRows, readMarketingRowsByIds } from '@/lib/marketingMetrics';
import { monthBoundsIso, monthsSpanning, visitMonthKey } from '@/lib/marketingOperations';
import {
  WELCOME_FORM_ID,
  buildMarketingAdminReport,
  declaredSourceFromAnswers,
} from '@/lib/marketingAdminReport';
import { subscriptionGrantsAccess } from '@/lib/stripe/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const NO_STORE = {
  'Cache-Control': 'private, no-store, max-age=0, must-revalidate',
  'CDN-Cache-Control': 'no-store',
  'Vercel-CDN-Cache-Control': 'no-store',
};

function isLocalAdminIp(ip) {
  const value = String(ip || '').trim().toLowerCase().replace(/^::ffff:/, '');
  return value === '::1' || value === '127.0.0.1' || value === 'localhost';
}

async function loadUsers(db) {
  const users = await readAllMarketingRows(() => db
    .from('Usuarios_y_Perfil_users')
    .select('id, email, rol_id, plan_id, creado_en, destacado_equipo, consentimiento_comercial')
    .order('creado_en', { ascending: false })
    .order('id'));
  const roleIds = [...new Set(users.map((row) => row.rol_id).filter(Boolean))];
  const roleNameById = new Map();
  if (roleIds.length) {
    const { data: roles } = await db.from('Usuarios_y_Perfil_roles').select('id, nombre').in('id', roleIds);
    for (const role of roles || []) roleNameById.set(String(role.id), role.nombre || '');
  }
  return users.map((row) => ({
    ...row,
    roleName: roleNameById.get(String(row.rol_id)) || '',
  }));
}

async function loadDeclaredSources(db) {
  const declared = new Map();
  try {
    const rows = await readAllMarketingRows(() => db
      .from('formulario_respuestas')
      .select('user_id, respuestas')
      .eq('formulario_id', WELCOME_FORM_ID)
      .order('user_id'));
    for (const row of rows) {
      const source = declaredSourceFromAnswers(row.respuestas);
      if (row.user_id && source) declared.set(row.user_id, source);
    }
  } catch (error) {
    if (!isSchemaNotReadyError(error)) throw error;
  }
  return declared;
}

async function loadAttributions(db, userIds) {
  const byUser = new Map();
  if (!userIds.length) return byUser;
  try {
    const rows = await readMarketingRowsByIds(userIds, (ids) => db
      .from('user_signup_attribution')
      .select('user_id, utm_source, utm_campaign, utm_content, source_label, first_utm_campaign, first_utm_content')
      .in('user_id', ids)
      .order('user_id'));
    for (const row of rows) byUser.set(row.user_id, row);
  } catch (error) {
    if (!isSchemaNotReadyError(error)) throw error;
  }
  return byUser;
}

async function loadPagesForMonth(db, bounds) {
  const rows = [];
  try {
    const pages = await readAllMarketingRows(() => {
      let query = db
        .from('marketing_visitor_pages')
        .select('visitor_id, path, page_title, visited_at')
        .order('visited_at', { ascending: true })
        .order('visitor_id');
      if (bounds) query = query.gte('visited_at', bounds.start).lt('visited_at', bounds.end);
      return query;
    }, 1000);
    rows.push(...pages);
  } catch (error) {
    if (!isSchemaNotReadyError(error)) throw error;
  }
  const pagesByVisitor = new Map();
  for (const page of rows) {
    const list = pagesByVisitor.get(page.visitor_id) || [];
    list.push(page);
    pagesByVisitor.set(page.visitor_id, list);
  }
  return pagesByVisitor;
}

async function loadCosts(db) {
  try {
    const { data: campaigns, error: campaignError } = await db
      .from('marketing_campaigns')
      .select('id, campaign_identifier, name, platform');
    if (campaignError) {
      if (isSchemaNotReadyError(campaignError)) return [];
      throw campaignError;
    }
    const { data: costs, error: costError } = await db
      .from('marketing_campaign_costs')
      .select('campaign_id, date, spend, platform');
    if (costError) {
      if (isSchemaNotReadyError(costError)) return [];
      throw costError;
    }
    const campaignById = new Map((campaigns || []).map((row) => [row.id, row]));
    return (costs || []).map((row) => {
      const campaign = campaignById.get(row.campaign_id);
      const identifier = campaign?.campaign_identifier || campaign?.name || '';
      const month = String(row.date || '').slice(0, 7);
      const named = identifier.startsWith('month:') ? '' : identifier;
      return {
        month,
        campaign: named,
        platform: row.platform || campaign?.platform || '',
        spend: Number(row.spend) || 0,
      };
    });
  } catch (error) {
    if (isSchemaNotReadyError(error)) return [];
    throw error;
  }
}

export async function GET(req) {
  try {
    const auth = await authenticateMarketingPlanAdminRequest(req);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_STORE });
    }

    const db = auth.db;
    const url = new URL(req.url);
    const section = url.searchParams.get('section') || 'dashboard';
    const requestedMonth = url.searchParams.get('month') || 'all';

    const [oldestResult, newestResult] = await Promise.all([
      db.from('marketing_visitors').select('created_at').order('created_at', { ascending: true }).limit(1),
      db.from('marketing_visitors').select('created_at').order('created_at', { ascending: false }).limit(1),
    ]);
    if (oldestResult.error) throw oldestResult.error;
    if (newestResult.error) throw newestResult.error;
    const months = monthsSpanning(
      oldestResult.data?.[0]?.created_at,
      newestResult.data?.[0]?.created_at,
    );
    const month = requestedMonth === 'latest' ? (months[0] || visitMonthKey(new Date().toISOString()) || 'all') : requestedMonth;
    const bounds = month === 'all' ? null : monthBoundsIso(month);

    const users = await loadUsers(db);
    const [
      visitors,
      attributions,
      declaredByUser,
      subscriptionsResult,
      foundingResult,
      proLaunchResult,
      costs,
    ] = await Promise.all([
      readAllMarketingRows(() => {
        let query = db
          .from('marketing_visitors')
          .select('visitor_id, user_id, created_at, last_ip, first_source, first_landing_page')
          .order('created_at', { ascending: false })
          .order('visitor_id');
        return query;
      }, 1000),
      loadAttributions(db, users.map((row) => row.id)),
      loadDeclaredSources(db),
      db.from('suscripciones').select('user_id, plan_id, status, interval, store, stripe_subscription_id'),
      db.from('founding_member_grants').select('user_id'),
      db.from('pro_launch_grants').select('user_id'),
      loadCosts(db),
    ]);

    const visibleVisitors = visitors.filter((row) => row.visitor_id && !isLocalAdminIp(row.last_ip));
    const linkedVisitorIds = [...new Set(visibleVisitors.filter((row) => row.user_id).map((row) => row.visitor_id))];
    const acquisitions = new Map();
    if (linkedVisitorIds.length) {
      try {
        const profiles = await readMarketingRowsByIds(linkedVisitorIds, (ids) => db
          .from('marketing_acquisition_profiles')
          .select('visitor_id, first_source, first_landing_page, first_utm_campaign, first_utm_content')
          .in('visitor_id', ids)
          .order('visitor_id'));
        for (const row of profiles) acquisitions.set(row.visitor_id, row);
      } catch (error) {
        if (!isSchemaNotReadyError(error)) throw error;
      }
    }

    const pagesByVisitor = section === 'journey'
      ? await loadPagesForMonth(db, bounds)
      : new Map();

    const subscriptions = (subscriptionsResult.data || []).map((row) => ({
      userId: row.user_id,
      planId: row.plan_id,
      interval: row.interval,
      store: row.store,
      stripeSubscriptionId: row.stripe_subscription_id,
      status: row.status,
      grantsAccess: subscriptionGrantsAccess(row.status),
      amountEur: subscriptionAmountEur(row),
    }));

    const report = buildMarketingAdminReport({
      month,
      users,
      attributions,
      declaredByUser,
      visitors: visibleVisitors,
      acquisitions,
      pagesByVisitor,
      subscriptions,
      foundingIds: new Set((foundingResult.data || []).map((row) => row.user_id)),
      proLaunchIds: new Set((proLaunchResult.data || []).map((row) => row.user_id)),
      costs,
    });

    return NextResponse.json({
      ...report,
      section,
      months,
      generatedAt: new Date().toISOString(),
    }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/admin/marketing/operations] GET', err);
    return NextResponse.json(
      { error: err?.message || 'No se pudieron cargar las métricas de marketing.' },
      { status: 500, headers: NO_STORE },
    );
  }
}

function subscriptionAmountEur(row) {
  if (!subscriptionGrantsAccess(row.status)) return 0;
  const interval = String(row.interval || '').toLowerCase();
  const plan = String(row.plan_id || '').toLowerCase();
  if (plan !== 'premium' && plan !== 'pro') return 0;
  if (interval === 'year') return plan === 'pro' ? 59.88 : 23.88;
  return plan === 'pro' ? 8.99 : 3.99;
}
