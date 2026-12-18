import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hasAnalyticsConsent, hasMarketingConsent, normalizeStoredConsent } from '@/lib/analytics/consent.js';
import {
  claimPageView,
  gaClientIdFromCookie,
  normalizePagePath,
  resetPageViewMemory,
} from '@/lib/analytics/googleTag.js';
import {
  buildCheckoutPurchase,
  buildInvoicePurchase,
  claimClientPurchase,
  claimServerPurchase,
  ga4PurchaseBody,
  resetServerPurchaseClaims,
} from '@/lib/analytics/purchase.js';

const paidSession = {
  id: 'cs_test_plus',
  mode: 'subscription',
  payment_status: 'paid',
  amount_total: 399,
  currency: 'eur',
  invoice: 'in_initial',
  client_reference_id: 'user-1',
  customer: 'cus_123',
  customer_details: { email: 'a@dralo.es' },
  metadata: {
    plan_slug: 'premium',
    analytics_consent: '1',
    meta_consent: '1',
    ga_client_id: '123.456',
  },
};

describe('consent', () => {
  it('keeps marketing off until that category is accepted', () => {
    assert.equal(normalizeStoredConsent({ mode: 'custom', preferences: { analytics: true } }).marketing, false);
    assert.equal(normalizeStoredConsent({ mode: 'all', preferences: { analytics: true } }).marketing, true);
    assert.equal(
      normalizeStoredConsent({ mode: 'custom', preferences: { marketing: false, analytics: true } }).marketing,
      false,
    );
    const storage = {
      getItem: () => JSON.stringify({ mode: 'necessary_only', preferences: { analytics: false, marketing: false } }),
    };
    assert.equal(hasAnalyticsConsent(storage), false);
    assert.equal(hasMarketingConsent(storage), false);
    assert.equal(hasMarketingConsent({ getItem: () => '' }), false);
  });
});

describe('page view', () => {
  it('counts one view per real path and ignores a query-only return to login', () => {
    resetPageViewMemory();
    assert.equal(normalizePagePath('/login'), '/login/');
    assert.equal(claimPageView('/login'), true);
    assert.equal(claimPageView('/login/'), false);
    assert.equal(claimPageView('/login/?next=/precios'), false);
    assert.equal(claimPageView('/registro/'), true);
    assert.equal(claimPageView('/login/'), true);
  });
});

describe('purchase', () => {
  it('reads the GA4 client id from the _ga cookie', () => {
    assert.equal(gaClientIdFromCookie('GA1.1.111.222'), '111.222');
    assert.equal(gaClientIdFromCookie('nope'), '');
  });

  it('builds one Plan Plus purchase after a paid checkout and ignores the button click', () => {
    const purchase = buildCheckoutPurchase(paidSession);
    assert.equal(purchase.transactionId, 'in_initial');
    assert.equal(purchase.eventId, 'dralo-purchase-in_initial');
    assert.equal(purchase.value, 3.99);
    assert.equal(purchase.currency, 'EUR');
    assert.equal(purchase.itemName, 'Plan Plus');
    assert.equal(purchase.analyticsConsent, true);
    assert.equal(purchase.marketingConsent, true);
    assert.equal(buildCheckoutPurchase({ ...paidSession, payment_status: 'unpaid' }), null);
    assert.equal(buildCheckoutPurchase({ ...paidSession, metadata: { ...paidSession.metadata, meta_ios_app: '1' } }), null);
    assert.equal(
      buildCheckoutPurchase({ ...paidSession, metadata: { ...paidSession.metadata, analytics_purchase_sent: 'in_initial' } }),
      null,
    );

    const body = ga4PurchaseBody(purchase, { debug: true });
    assert.equal(body.client_id, '123.456');
    assert.equal(body.user_id, 'user-1');
    assert.equal(body.events[0].name, 'purchase');
    assert.equal(body.events[0].params.transaction_id, 'in_initial');
    assert.equal(body.events[0].params.currency, 'EUR');
    assert.equal(body.events[0].params.value, 3.99);
    assert.equal(body.events[0].params.debug_mode, 1);
    assert.deepEqual(body.events[0].params.items, [
      { item_id: 'plan_plus', item_name: 'Plan Plus', price: 3.99, quantity: 1 },
    ]);
  });

  it('counts a renewal once and does not count the first invoice again', () => {
    const subscription = {
      metadata: {
        plan_slug: 'premium',
        analytics_consent: '1',
        meta_consent: '1',
        ga_client_id: '123.456',
        supabase_user_id: 'user-1',
      },
    };
    assert.equal(
      buildInvoicePurchase(
        { id: 'in_initial', billing_reason: 'subscription_create', paid: true, amount_paid: 399, currency: 'eur' },
        subscription,
      ),
      null,
    );
    const renewal = buildInvoicePurchase(
      {
        id: 'in_renewal',
        billing_reason: 'subscription_cycle',
        paid: true,
        amount_paid: 399,
        currency: 'eur',
        customer_email: 'a@dralo.es',
      },
      subscription,
    );
    assert.equal(renewal.transactionId, 'in_renewal');
    assert.equal(renewal.value, 3.99);
    assert.notEqual(renewal.transactionId, 'in_initial');
    assert.equal(
      buildInvoicePurchase(
        { id: 'in_renewal', billing_reason: 'subscription_cycle', paid: true, amount_paid: 399, currency: 'eur', metadata: { analytics_purchase_sent: 'in_renewal' } },
        subscription,
      ),
      null,
    );
    assert.equal(
      buildInvoicePurchase(
        { id: 'in_zero', billing_reason: 'subscription_cycle', paid: true, amount_paid: 0, currency: 'eur' },
        subscription,
      ),
      null,
    );
  });

  it('does not send the same purchase twice from the server or after a reload', () => {
    resetServerPurchaseClaims();
    assert.equal(claimServerPurchase('in_initial'), true);
    assert.equal(claimServerPurchase('in_initial'), false);
    const storage = new Map();
    const memory = {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, value),
    };
    assert.equal(claimClientPurchase(memory, 'in_initial'), true);
    assert.equal(claimClientPurchase(memory, 'in_initial'), false);
  });
});
