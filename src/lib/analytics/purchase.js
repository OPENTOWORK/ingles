import { isIosNativeAppUserAgent } from '@/lib/iosNativeApp';

export const PLAN_PLUS_ITEM_ID = 'plan_plus';
export const PLAN_PLUS_ITEM_NAME = 'Plan Plus';

const RENEWAL_REASONS = new Set(['subscription_cycle', 'subscription_update']);

export function eurosFromMinor(amount) {
  const cents = Number(amount);
  if (!Number.isFinite(cents)) return null;
  return Math.round(cents) / 100;
}

export function purchaseEventId(transactionId) {
  const id = String(transactionId || '').trim();
  return id ? `dralo-purchase-${id}` : '';
}

export function fallbackGaClientId(customerId) {
  const id = String(customerId || '').replace(/^cus_/, '').replace(/[^A-Za-z0-9]/g, '');
  return id ? `stripe.${id}` : '';
}

function blockedNativeApp(metadata) {
  if (metadata?.meta_ios_app === '1') return true;
  return isIosNativeAppUserAgent(metadata?.meta_ua || '');
}

function customerIdOf(value) {
  if (typeof value === 'string') return value;
  return value?.id || '';
}

/**
 * Compra lista para GA4 y Meta. El importe es el cobrado, en euros.
 * Sin consentimiento de analítica o de marketing, el canal correspondiente no se envía.
 */
export function shapePurchase(metadata, fields) {
  const transactionId = String(fields.transactionId || '').trim();
  const eventId = purchaseEventId(transactionId);
  const value = fields.value;
  if (!transactionId || !eventId || value == null || value <= 0) return null;
  const meta = metadata || {};
  return {
    transactionId,
    eventId,
    value,
    currency: 'EUR',
    itemId: PLAN_PLUS_ITEM_ID,
    itemName: PLAN_PLUS_ITEM_NAME,
    quantity: 1,
    analyticsConsent: meta.analytics_consent === '1',
    marketingConsent: meta.meta_consent === '1',
    clientId: String(meta.ga_client_id || '').trim() || fallbackGaClientId(fields.customerId),
    userId: String(fields.userId || meta.supabase_user_id || '').trim(),
    email: String(fields.email || '').trim(),
    phone: String(fields.phone || '').trim(),
    fbp: meta.meta_fbp || '',
    fbc: meta.meta_fbc || '',
    clientIpAddress: meta.meta_ip || '',
    clientUserAgent: meta.meta_ua || '',
    eventSourceUrl: 'https://www.dralo.es/precios/',
  };
}

function eurValue(amount, currency) {
  if (String(currency || '').toUpperCase() !== 'EUR') return null;
  return eurosFromMinor(amount);
}

/** Alta inicial: la sesión de Checkout ya está pagada. */
export function buildCheckoutPurchase(session) {
  if (!session || session.mode !== 'subscription') return null;
  if (String(session.metadata?.plan_slug || '') !== 'premium') return null;
  if (blockedNativeApp(session.metadata)) return null;
  if (String(session.payment_status || '') !== 'paid') return null;
  const invoiceId = typeof session.invoice === 'string' ? session.invoice : session.invoice?.id;
  const transactionId = String(invoiceId || session.id || '').trim();
  if (!transactionId || session.metadata?.analytics_purchase_sent === transactionId) return null;
  const value = eurValue(session.amount_total, session.currency);
  return shapePurchase(session.metadata, {
    transactionId,
    value,
    email: session.customer_details?.email || session.customer_email || '',
    phone: session.customer_details?.phone || '',
    userId: session.client_reference_id || session.metadata?.supabase_user_id || '',
    customerId: customerIdOf(session.customer),
  });
}

/**
 * Cobro de una factura ya pagada que no es el alta.
 * El alta sale de checkout.session.completed. La renovación y un cambio de plan
 * con importe usan el id de la factura, así no se cuenta dos veces el primer pago.
 */
export function buildInvoicePurchase(invoice, subscription) {
  if (!invoice) return null;
  const reason = String(invoice.billing_reason || '');
  if (reason === 'subscription_create') return null;
  if (!RENEWAL_REASONS.has(reason)) return null;
  const meta = subscription?.metadata || {};
  if (String(meta.plan_slug || '') !== 'premium') return null;
  if (blockedNativeApp(meta)) return null;
  const paid = invoice.paid === true || invoice.status === 'paid';
  if (!paid) return null;
  const transactionId = String(invoice.id || '').trim();
  if (invoice.metadata?.analytics_purchase_sent === transactionId) return null;
  const value = eurValue(invoice.amount_paid, invoice.currency);
  return shapePurchase(meta, {
    transactionId,
    value,
    email: invoice.customer_email || '',
    phone: '',
    userId: meta.supabase_user_id || '',
    customerId: customerIdOf(invoice.customer),
  });
}

export function ga4PurchaseBody(purchase, { debug = false } = {}) {
  if (!purchase?.clientId || !purchase.transactionId) return null;
  const params = {
    transaction_id: purchase.transactionId,
    value: purchase.value,
    currency: 'EUR',
    engagement_time_msec: 1,
    items: [
      {
        item_id: purchase.itemId,
        item_name: purchase.itemName,
        price: purchase.value,
        quantity: purchase.quantity,
      },
    ],
  };
  if (debug) params.debug_mode = 1;
  const body = {
    client_id: purchase.clientId,
    events: [{ name: 'purchase', params }],
  };
  if (purchase.userId) body.user_id = purchase.userId;
  return body;
}

const claimed = new Set();

export function claimServerPurchase(transactionId) {
  const id = String(transactionId || '').trim();
  if (!id || claimed.has(id)) return false;
  claimed.add(id);
  return true;
}

export function releaseServerPurchase(transactionId) {
  claimed.delete(String(transactionId || '').trim());
}

export function resetServerPurchaseClaims() {
  claimed.clear();
}

export function claimClientPurchase(storage, transactionId) {
  const id = String(transactionId || '').trim();
  if (!id) return false;
  const key = `dralo_purchase:${id}`;
  try {
    if (storage?.getItem(key) === '1') return false;
    storage?.setItem(key, '1');
    return true;
  } catch {
    return false;
  }
}
