import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attributedChannelLabel,
  buildMarketingAdminReport,
  campaignDisplayName,
  classifyPaidAccess,
  declaredSourceFromAnswers,
  dedupeJourneyVisits,
  isInternalMarketingAccount,
  ratePercent,
  subscriptionMonthlyRevenueEur,
} from '../marketingAdminReport.js';

test('rates keep one decimal so 1 percent is not rounded away', () => {
  assert.equal(ratePercent(138, 10194), 1.4);
  assert.equal(ratePercent(1, 3), 33.3);
});

test('internal and test accounts stay out of marketing counts', () => {
  assert.equal(isInternalMarketingAccount({ roleName: 'admin', email: 'a@dralo.es' }), true);
  assert.equal(isInternalMarketingAccount({ roleName: 'student', destacado_equipo: true }), true);
  assert.equal(isInternalMarketingAccount({ roleName: 'student', email: 'qa+test@dralo.es' }), true);
  assert.equal(isInternalMarketingAccount({ roleName: 'student', email: 'ana@correo.es' }), false);
});

test('declared welcome answers stay separate from UTM attribution', () => {
  assert.equal(
    declaredSourceFromAnswers([{ pregunta: '¿Cómo conociste Dralo?', texto: 'Instagram' }]),
    'Instagram',
  );
  assert.equal(
    declaredSourceFromAnswers([{
      pregunta: '¿Cómo conociste Dralo?',
      texto: 'Instagram, Facebook, Un anuncio, Un amigo, A través de la IA, Por Google',
    }]),
    'Varias respuestas',
  );
  const attributed = attributedChannelLabel({
    attribution: { utm_source: 'meta', utm_campaign: 'registro_b2', utm_content: 'video_a', source_label: 'Meta' },
  });
  assert.equal(attributed.kind, 'atribuida');
  assert.match(attributed.label, /registro b2/);
});

test('numeric Meta campaign ids get a readable label', () => {
  assert.equal(campaignDisplayName('120250308251620691', 'video_a'), 'Campaña Meta 120250308251620691 · video a');
});

test('PLUS origin distinguishes Stripe, founding and grants', () => {
  assert.equal(classifyPaidAccess({
    planId: 'premium',
    subscription: { grantsAccess: true, store: 'stripe', stripeSubscriptionId: 'sub_1' },
  }).origin, 'stripe');
  assert.equal(classifyPaidAccess({ planId: 'premium', founding: true }).origin, 'founding');
  assert.equal(classifyPaidAccess({ planId: 'premium', proLaunch: true }).label, 'Oferta lanzamiento (gratuito)');
  assert.equal(subscriptionMonthlyRevenueEur({
    grantsAccess: true,
    store: 'apple',
    interval: 'year',
    amountEur: 23.88,
  }), 1.99);
  assert.equal(subscriptionMonthlyRevenueEur({
    grantsAccess: true,
    store: 'founding',
    amountEur: 3.99,
  }), 0);
});

test('identical visits in the same minute collapse to one journey row', () => {
  const visits = dedupeJourneyVisits([
    { id: 'a', userId: 'u1', landing: '/', createdAt: '2026-12-01T10:00:01Z' },
    { id: 'b', userId: 'u1', landing: '/', createdAt: '2026-12-01T10:00:40Z' },
    { id: 'c', userId: 'u1', landing: '/precios', createdAt: '2026-12-01T10:00:50Z' },
  ]);
  assert.equal(visits.length, 2);
});

test('admin report excludes staff, keeps declared and attributed apart, and hides fake ROI', () => {
  const report = buildMarketingAdminReport({
    month: 'all',
    users: [
      { id: 's1', email: 'ana@correo.es', roleName: 'student', plan_id: 'free', creado_en: '2026-12-02T10:00:00Z', consentimiento_comercial: true },
      { id: 's2', email: 'luis@correo.es', roleName: 'student', plan_id: 'premium', creado_en: '2026-12-03T10:00:00Z' },
      { id: 'staff', email: 'admin@dralo.es', roleName: 'admin', plan_id: 'premium', creado_en: '2026-12-03T10:00:00Z', destacado_equipo: true },
    ],
    attributions: new Map([
      ['s1', { utm_source: 'meta', utm_campaign: 'registro_b2', utm_content: 'video_a', source_label: 'Meta' }],
    ]),
    declaredByUser: new Map([['s1', 'Instagram'], ['s2', 'Por Google']]),
    visitors: [
      { visitor_id: 'v1', user_id: 's1', created_at: '2026-12-02T10:00:00Z', first_source: 'meta_ads', first_landing_page: '/' },
      { visitor_id: 'v2', user_id: null, created_at: '2026-12-02T11:00:00Z', first_source: 'direct', first_landing_page: '/' },
    ],
    foundingIds: new Set(['s2']),
    subscriptions: [],
    costs: [],
  });

  assert.equal(report.definitions.directoryTotal.value, 3);
  assert.equal(report.definitions.marketingAccounts.value, 2);
  assert.equal(report.definitions.internalExcluded.value, 1);
  assert.equal(report.dashboard.accounts, 2);
  assert.equal(report.acquisition.some((row) => /registro b2/.test(row.source)), true);
  assert.equal(report.declaredAcquisition.find((row) => row.source === 'Instagram').count, 1);
  assert.equal(report.campaigns[0].signups >= 1, true);
  assert.equal(report.roi.adSpendEur, null);
  assert.equal(report.roi.spendMissingLabel, 'sin datos de inversión');
  assert.equal(report.roi.plusBreakdown.founding, 1);
  assert.equal(report.conversions.free, 1);
});
