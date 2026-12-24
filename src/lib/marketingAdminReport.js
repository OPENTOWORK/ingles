import { trafficSourceLabel, utmFromLandingPage } from '@/lib/trafficSource';
import { isStudentRole } from '@/utils/authRoles';
import { normalizeUserPlanSlug } from '@/data/financialPlanConfig';
import { parseStoredUtc } from '@/lib/marketingMetrics';
import { visitMonthKey } from '@/lib/marketingOperations';

export const WELCOME_FORM_ID = '2e304526-6cc1-4ddc-900f-2ab557545033';
export const DECLARED_SOURCE_QUESTION = '¿Cómo conociste Dralo?';

const TEST_EMAIL = /(^|[+._-])(test|prueba|example)([+._-]|@)|@example\.|@test\./i;
const META_CAMPAIGN_ID = /^\d{10,}$/;

export function ratePercent(part, total) {
  if (!total) return 0;
  return Math.round((Number(part) / Number(total)) * 1000) / 10;
}

export function formatRate(part, total) {
  return `${ratePercent(part, total).toLocaleString('es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function isTestAccountEmail(email) {
  return TEST_EMAIL.test(String(email || '').trim());
}

export function isInternalMarketingAccount(user = {}) {
  if (user.destacado_equipo) return true;
  if (user.roleName && !isStudentRole(user.roleName)) return true;
  if (isTestAccountEmail(user.email)) return true;
  return false;
}

export function declaredSourceFromAnswers(respuestas) {
  const rows = Array.isArray(respuestas) ? respuestas : [];
  const answer = rows.find((row) => String(row?.pregunta || '').trim() === DECLARED_SOURCE_QUESTION);
  const text = String(answer?.texto || '').trim();
  if (!text) return '';
  const parts = text.split(',').map((item) => item.trim()).filter(Boolean);
  if (parts.length >= 6) return 'Varias respuestas';
  return parts.join(', ');
}

export function campaignDisplayName(campaign, content = '') {
  const raw = String(campaign || '').trim();
  const ad = String(content || '').trim();
  if (!raw && !ad) return '';
  const campaignLabel = META_CAMPAIGN_ID.test(raw) ? `Campaña Meta ${raw}` : raw.replace(/[_-]+/g, ' ');
  if (campaignLabel && ad) return `${campaignLabel} · ${ad.replace(/[_-]+/g, ' ')}`;
  return campaignLabel || ad.replace(/[_-]+/g, ' ');
}

export function attributedChannelLabel({ attribution, visitor, acquisition } = {}) {
  if (attribution?.utm_source || attribution?.source_label || attribution?.utm_campaign) {
    const labeled = trafficSourceLabel(attribution.utm_source);
    const source = attribution.source_label
      || (labeled && labeled !== '—' ? labeled : attribution.utm_source);
    const detail = campaignDisplayName(attribution.utm_campaign, attribution.utm_content);
    return {
      kind: 'atribuida',
      source: source || 'Campaña',
      campaign: attribution.utm_campaign || '',
      ad: attribution.utm_content || '',
      label: detail ? `${source} · ${detail}` : (source || 'Campaña'),
    };
  }
  const landing = acquisition?.first_landing_page || visitor?.first_landing_page || '';
  const utm = utmFromLandingPage(landing);
  const sourceKey = visitor?.first_source || acquisition?.first_source || '';
  const source = sourceKey ? trafficSourceLabel(sourceKey) : '';
  const campaign = acquisition?.first_utm_campaign || utm.campaign || '';
  const ad = acquisition?.first_utm_content || utm.content || '';
  if (source || campaign || ad) {
    const detail = campaignDisplayName(campaign, ad);
    return {
      kind: 'atribuida',
      source: source || 'Campaña',
      campaign,
      ad,
      label: detail ? `${source || 'Campaña'} · ${detail}` : (source || 'Campaña'),
    };
  }
  return {
    kind: 'sin_atribuir',
    source: 'Sin atribuir',
    campaign: '',
    ad: '',
    label: 'Sin atribuir',
  };
}

export function classifyPaidAccess({ planId, founding, proLaunch, subscription } = {}) {
  const plan = normalizeUserPlanSlug(planId);
  const live = Boolean(subscription?.grantsAccess);
  const store = String(subscription?.store || '').toLowerCase();
  if (live && (store === 'stripe' || store === 'apple' || subscription?.stripeSubscriptionId)) {
    return {
      origin: store === 'apple' ? 'apple' : 'stripe',
      label: store === 'apple' ? 'Pago Apple' : 'Pago Stripe',
      paid: true,
    };
  }
  if (founding) return { origin: 'founding', label: 'Founding (Plus gratuito)', paid: false };
  if (proLaunch) return { origin: 'pro_launch', label: 'Oferta lanzamiento (gratuito)', paid: false };
  if (plan === 'friendly_plus' || plan === 'friendly_premium') {
    return { origin: 'friendly', label: 'Concesión gratuita', paid: false };
  }
  if (plan === 'premium' || plan === 'pro') {
    return { origin: 'manual', label: 'Plus/Premium sin pago activo', paid: false };
  }
  return { origin: 'free', label: 'Plan FREE', paid: false };
}

export function subscriptionMonthlyRevenueEur(subscription) {
  if (!subscription?.grantsAccess) return 0;
  const store = String(subscription.store || '').toLowerCase();
  if (store !== 'stripe' && store !== 'apple' && !subscription.stripeSubscriptionId) return 0;
  const amount = Number(subscription.amountEur);
  if (Number.isFinite(amount) && amount > 0) {
    return String(subscription.interval || '').toLowerCase() === 'year'
      ? Math.round((amount / 12) * 100) / 100
      : amount;
  }
  return 0;
}

function inMonth(iso, month) {
  if (!month || month === 'all') return true;
  return visitMonthKey(iso) === month;
}

function previousMonthKey(month) {
  if (!month || month === 'all') return '';
  const [year, mon] = month.split('-').map(Number);
  if (!year || !mon) return '';
  const date = new Date(Date.UTC(year, mon - 2, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function bump(map, key, fields) {
  const row = map.get(key) || { key, ...fields, count: 0 };
  row.count += 1;
  map.set(key, row);
  return row;
}

export function dedupeJourneyVisits(visits = []) {
  const seen = new Set();
  const kept = [];
  for (const visit of visits) {
    const minute = String(visit.createdAt || '').slice(0, 16);
    const stamp = `${visit.userId || visit.id}|${visit.landing || ''}|${minute}`;
    if (seen.has(stamp)) continue;
    seen.add(stamp);
    kept.push(visit);
  }
  return kept;
}

export function buildMarketingAdminReport({
  month = 'all',
  users = [],
  attributions = new Map(),
  declaredByUser = new Map(),
  visitors = [],
  acquisitions = new Map(),
  pagesByVisitor = new Map(),
  subscriptions = [],
  foundingIds = new Set(),
  proLaunchIds = new Set(),
  costs = [],
} = {}) {
  const roleUsers = users.map((user) => ({
    ...user,
    createdAt: parseStoredUtc(user.creado_en) || user.creado_en,
    internal: isInternalMarketingAccount(user),
  }));
  const directoryTotal = roleUsers.length;
  const internalUsers = roleUsers.filter((user) => user.internal);
  const marketingUsers = roleUsers.filter((user) => !user.internal);
  const periodUsers = marketingUsers.filter((user) => inMonth(user.createdAt, month));
  const commercialYes = marketingUsers.filter((user) => user.consentimiento_comercial).length;
  const withCampaign = marketingUsers.filter((user) => {
    const attr = attributions.get(user.id);
    return Boolean(attr?.utm_campaign);
  }).length;

  const visitorsByUser = new Map();
  for (const visitor of visitors) {
    if (!visitor?.user_id) continue;
    const list = visitorsByUser.get(visitor.user_id) || [];
    list.push(visitor);
    visitorsByUser.set(visitor.user_id, list);
  }

  const subByUser = new Map(subscriptions.map((row) => [row.userId, row]));
  const attributedRows = [];
  const declaredRows = new Map();
  const campaignMap = new Map();
  const conversionByChannel = new Map();

  for (const user of periodUsers) {
    const linked = (visitorsByUser.get(user.id) || [])
      .slice()
      .sort((a, b) => String(a.created_at || '').localeCompare(String(b.created_at || '')));
    const visitor = linked[0] || null;
    const acquisition = visitor ? acquisitions.get(visitor.visitor_id) : null;
    const attributed = attributedChannelLabel({
      attribution: attributions.get(user.id),
      visitor,
      acquisition,
    });
    const declared = declaredByUser.get(user.id) || '';
    const access = classifyPaidAccess({
      planId: user.plan_id,
      founding: foundingIds.has(user.id),
      proLaunch: proLaunchIds.has(user.id),
      subscription: subByUser.get(user.id),
    });
    attributedRows.push({
      userId: user.id,
      email: user.email,
      createdAt: user.createdAt,
      attributed,
      declared,
      planId: normalizeUserPlanSlug(user.plan_id),
      access,
    });
    const channelRow = conversionByChannel.get(attributed.label) || {
      channel: attributed.label,
      accounts: 0,
      plus: 0,
      paid: 0,
    };
    channelRow.accounts += 1;
    if (access.origin !== 'free') channelRow.plus += 1;
    if (access.paid) channelRow.paid += 1;
    conversionByChannel.set(attributed.label, channelRow);

    if (declared) {
      bump(declaredRows, declared, { source: declared, declared: true });
    } else {
      bump(declaredRows, 'Sin respuesta', { source: 'Sin respuesta', declared: true });
    }

    const campaignKey = attributed.campaign || '(sin campaña)';
    const adKey = attributed.ad || '(sin anuncio)';
    const mapKey = `${campaignKey}||${adKey}`;
    const campaignRow = campaignMap.get(mapKey) || {
      campaign: campaignKey,
      ad: adKey,
      campaignLabel: campaignDisplayName(campaignKey === '(sin campaña)' ? '' : campaignKey) || 'Sin campaña',
      adLabel: adKey === '(sin anuncio)' ? 'Sin anuncio' : campaignDisplayName('', adKey),
      signups: 0,
      paid: 0,
      spendEur: null,
    };
    campaignRow.signups += 1;
    if (access.paid) campaignRow.paid += 1;
    campaignMap.set(mapKey, campaignRow);
  }

  const attributedSummary = new Map();
  for (const row of attributedRows) {
    const current = attributedSummary.get(row.attributed.label) || {
      source: row.attributed.label,
      accounts: 0,
      paying: 0,
      kind: row.attributed.kind,
    };
    current.accounts += 1;
    if (row.access.paid) current.paying += 1;
    attributedSummary.set(row.attributed.label, current);
  }

  const spendByCampaign = new Map();
  let spendTotal = 0;
  let hasSpend = false;
  for (const cost of costs) {
    if (month !== 'all' && String(cost.month || '') !== month) continue;
    const amount = Number(cost.spend) || 0;
    if (amount <= 0) continue;
    hasSpend = true;
    spendTotal += amount;
    const key = cost.campaign || '(sin campaña)';
    spendByCampaign.set(key, (spendByCampaign.get(key) || 0) + amount);
  }
  for (const row of campaignMap.values()) {
    if (spendByCampaign.has(row.campaign)) row.spendEur = spendByCampaign.get(row.campaign);
  }

  const paidSubs = subscriptions.filter((row) => {
    const user = roleUsers.find((item) => item.id === row.userId);
    if (user?.internal) return false;
    return classifyPaidAccess({
      planId: user?.plan_id,
      founding: foundingIds.has(row.userId),
      proLaunch: proLaunchIds.has(row.userId),
      subscription: row,
    }).paid;
  });
  const monthlyRevenueEur = Math.round(
    paidSubs.reduce((sum, row) => sum + subscriptionMonthlyRevenueEur(row), 0) * 100,
  ) / 100;

  const plusUsers = marketingUsers.filter((user) => {
    const plan = normalizeUserPlanSlug(user.plan_id);
    return plan === 'premium' || plan === 'pro' || plan === 'friendly_plus' || plan === 'friendly_premium'
      || foundingIds.has(user.id) || proLaunchIds.has(user.id);
  });
  const plusBreakdown = {
    stripe: 0,
    apple: 0,
    founding: 0,
    proLaunch: 0,
    friendly: 0,
    manual: 0,
  };
  for (const user of plusUsers) {
    const access = classifyPaidAccess({
      planId: user.plan_id,
      founding: foundingIds.has(user.id),
      proLaunch: proLaunchIds.has(user.id),
      subscription: subByUser.get(user.id),
    });
    if (access.origin === 'stripe') plusBreakdown.stripe += 1;
    else if (access.origin === 'apple') plusBreakdown.apple += 1;
    else if (access.origin === 'founding') plusBreakdown.founding += 1;
    else if (access.origin === 'pro_launch') plusBreakdown.proLaunch += 1;
    else if (access.origin === 'friendly') plusBreakdown.friendly += 1;
    else plusBreakdown.manual += 1;
  }

  const periodVisitors = visitors.filter((visitor) => {
    if (visitor.user_id) {
      const user = roleUsers.find((item) => item.id === visitor.user_id);
      if (user?.internal) return false;
    }
    return inMonth(visitor.created_at, month);
  });

  const journeySource = dedupeJourneyVisits(
    periodVisitors.map((visitor) => {
      const acquisition = acquisitions.get(visitor.visitor_id);
      const attributed = attributedChannelLabel({ visitor, acquisition });
      const pages = pagesByVisitor.get(visitor.visitor_id) || [];
      return {
        id: visitor.visitor_id,
        userId: visitor.user_id || null,
        createdAt: visitor.created_at,
        landing: visitor.first_landing_page || '',
        source: attributed.label,
        campaign: attributed.campaign,
        ad: attributed.ad,
        steps: pages.map((page) => page.page_title || page.path).filter(Boolean).slice(0, 8),
        account: Boolean(visitor.user_id),
      };
    }),
  );

  const journeysByUser = new Map();
  for (const visit of journeySource) {
    const key = visit.userId || visit.id;
    const current = journeysByUser.get(key) || {
      id: key,
      userId: visit.userId,
      when: visit.createdAt,
      source: visit.source,
      visits: 0,
      steps: visit.steps,
      account: visit.account,
    };
    current.visits += 1;
    if (String(visit.createdAt || '') > String(current.when || '')) {
      current.when = visit.createdAt;
      current.steps = visit.steps.length ? visit.steps : current.steps;
      current.source = visit.source;
    }
    current.account = current.account || visit.account;
    journeysByUser.set(key, current);
  }

  const prevMonth = month === 'all' ? previousMonthKey(visitMonthKey(new Date().toISOString())) : previousMonthKey(month);
  const currentCompareMonth = month === 'all' ? visitMonthKey(new Date().toISOString()) : month;
  const currentMonthUsers = marketingUsers.filter((user) => inMonth(user.createdAt, currentCompareMonth)).length;
  const previousMonthUsers = marketingUsers.filter((user) => inMonth(user.createdAt, prevMonth)).length;
  const currentMonthVisits = visitors.filter((visitor) => inMonth(visitor.created_at, currentCompareMonth)).length;
  const previousMonthVisits = visitors.filter((visitor) => inMonth(visitor.created_at, prevMonth)).length;

  const campaigns = [...campaignMap.values()].sort(
    (a, b) => b.signups - a.signups || a.campaignLabel.localeCompare(b.campaignLabel, 'es'),
  );
  if (!campaigns.length) {
    campaigns.push({
      campaign: '(sin campaña)',
      ad: '(sin anuncio)',
      campaignLabel: 'Sin campaña',
      adLabel: 'Sin anuncio',
      signups: 0,
      paid: 0,
      spendEur: hasSpend ? 0 : null,
    });
  }

  return {
    month,
    definitions: {
      directoryTotal: {
        value: directoryTotal,
        label: 'Cuentas en Gestión de usuarios',
        detail: 'Todas las fichas, incluido el equipo.',
      },
      internalExcluded: {
        value: internalUsers.length,
        label: 'Cuentas internas o de prueba excluidas',
        detail: 'Equipo, roles que no son alumno y correos de prueba.',
      },
      marketingAccounts: {
        value: marketingUsers.length,
        label: 'Cuentas de marketing',
        detail: 'Alumnos, sin equipo ni cuentas de prueba.',
      },
      periodAccounts: {
        value: periodUsers.length,
        label: 'Registros del periodo',
        detail: 'Cuentas de marketing creadas en el periodo seleccionado.',
      },
      withCampaign: {
        value: withCampaign,
        label: 'Cuentas con campaña guardada',
        detail: 'Tienen utm_campaign en la atribución del registro.',
      },
      commercialYes: {
        value: commercialYes,
        label: 'Aceptan comunicaciones comerciales',
        detail: 'Cuentas de marketing con consentimiento comercial. Gestión de usuarios puede mostrar más si incluye al equipo.',
      },
      declaredAnswers: {
        value: [...declaredByUser.keys()].filter((id) => marketingUsers.some((user) => user.id === id)).length,
        label: 'Respuestas a «¿Cómo conociste Dralo?»',
        detail: 'Origen declarado en el formulario de bienvenida. No se mezcla con la atribución UTM.',
      },
    },
    dashboard: {
      visits: periodVisitors.length,
      accounts: periodUsers.length,
      paying: attributedRows.filter((row) => row.access.paid).length,
      visitToAccount: ratePercent(periodUsers.length, periodVisitors.length),
      accountToPaying: ratePercent(
        attributedRows.filter((row) => row.access.paid).length,
        periodUsers.length,
      ),
      monthlyRevenueEur,
      comparison: {
        month: currentCompareMonth,
        previousMonth: prevMonth,
        accounts: currentMonthUsers,
        previousAccounts: previousMonthUsers,
        visits: currentMonthVisits,
        previousVisits: previousMonthVisits,
      },
    },
    acquisition: [...attributedSummary.values()].sort(
      (a, b) => b.accounts - a.accounts || a.source.localeCompare(b.source, 'es'),
    ),
    declaredAcquisition: [...declaredRows.values()].sort(
      (a, b) => b.count - a.count || a.source.localeCompare(b.source, 'es'),
    ),
    registrations: attributedRows.sort(
      (a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
    ),
    campaigns,
    journeys: [...journeysByUser.values()].sort(
      (a, b) => String(b.when || '').localeCompare(String(a.when || '')),
    ),
    conversions: {
      byChannel: [...conversionByChannel.values()].sort((a, b) => b.accounts - a.accounts),
      free: periodUsers.filter((user) => normalizeUserPlanSlug(user.plan_id) === 'free').length,
      plus: periodUsers.filter((user) => normalizeUserPlanSlug(user.plan_id) !== 'free').length,
      paid: attributedRows.filter((row) => row.access.paid).length,
    },
    roi: {
      monthlyRevenueEur,
      payingCustomers: paidSubs.length,
      plusBreakdown,
      adSpendEur: hasSpend ? Math.round(spendTotal * 100) / 100 : null,
      costPerSignup: hasSpend && periodUsers.length
        ? Math.round((spendTotal / periodUsers.length) * 100) / 100
        : null,
      roi: hasSpend && spendTotal > 0
        ? Math.round((monthlyRevenueEur / spendTotal) * 1000) / 10
        : null,
      spendMissingLabel: hasSpend ? '' : 'sin datos de inversión',
    },
    funnel: [
      { key: 'visits', label: 'Visitas', count: periodVisitors.length },
      { key: 'accounts', label: 'Registros de marketing', count: periodUsers.length },
      { key: 'plus', label: 'Pasaron a PLUS u otro plan', count: periodUsers.filter((user) => normalizeUserPlanSlug(user.plan_id) !== 'free').length },
      { key: 'paying', label: 'Pago real', count: attributedRows.filter((row) => row.access.paid).length },
    ].map((step, index, all) => ({
      ...step,
      rateFromStart: ratePercent(step.count, all[0].count),
    })),
  };
}
