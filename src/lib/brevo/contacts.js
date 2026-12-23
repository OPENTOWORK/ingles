/**
 * Sincroniza contactos de marketing con Brevo.
 * Solo servidor. Nunca importar desde el cliente.
 */

export const BREVO_REGISTERED_LIST_ID = 3;
export const BREVO_CONTACTS_URL = 'https://api.brevo.com/v3/contacts';
export const BREVO_SYNC_TIMEOUT_MS = 8000;

const USERS_TABLE = 'Usuarios_y_Perfil_users';
const ATTRIBUTION_TABLE = 'user_signup_attribution';
const CUSTOM_ATTRIBUTES = [
  { name: 'DRALO_REGISTERED_AT', type: 'date' },
  { name: 'DRALO_PLAN', type: 'text' },
  { name: 'DRALO_SIGNUP_SOURCE', type: 'text' },
];

let attributesReady = false;

export function getBrevoApiKey() {
  return String(process.env.BREVO_API_KEY || '').trim();
}

export function hasCommercialConsent(row) {
  return row?.consentimiento_comercial === true;
}

export function isUnsubscribedFromRegisteredList(contact, listId = BREVO_REGISTERED_LIST_ID) {
  if (!contact || typeof contact !== 'object') return false;
  if (contact.emailBlacklisted === true) return true;
  const unsubscribed = Array.isArray(contact.listUnsubscribed) ? contact.listUnsubscribed : [];
  return unsubscribed.map(Number).includes(Number(listId));
}

export function signupSourceFromAttribution(row) {
  if (!row || typeof row !== 'object') return '';
  const source = String(row.utm_source || '').trim();
  const medium = String(row.utm_medium || '').trim();
  if (source && medium) return `${source} / ${medium}`.slice(0, 180);
  if (source) return source.slice(0, 180);
  const landing = String(row.landing_page || '').trim();
  if (landing) return landing.slice(0, 180);
  const referrer = String(row.referrer || '').trim();
  if (referrer) return referrer.slice(0, 180);
  return '';
}

export function registeredAtDate(value) {
  const time = new Date(value || 0).getTime();
  if (!Number.isFinite(time) || time <= 0) return '';
  return new Date(time).toISOString().slice(0, 10);
}

function logSkip(userId, reason) {
  console.info('[brevo] skip', { userId: userId || null, reason });
}

function logFailure(userId, reason, status) {
  console.error('[brevo] sync failed', {
    userId: userId || null,
    reason,
    status: status || null,
  });
}

async function brevoFetch(url, { apiKey, method = 'GET', body, fetchImpl, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      method,
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function readJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function ensureCustomAttributes({ apiKey, fetchImpl, timeoutMs }) {
  if (attributesReady) return true;
  for (const attribute of CUSTOM_ATTRIBUTES) {
    try {
      const response = await brevoFetch(
        `https://api.brevo.com/v3/contacts/attributes/normal/${attribute.name}`,
        {
          apiKey,
          method: 'POST',
          body: { type: attribute.type },
          fetchImpl,
          timeoutMs,
        },
      );
      if (!(response.ok || response.status === 400 || response.status === 405)) {
        return false;
      }
    } catch {
      return false;
    }
  }
  attributesReady = true;
  return true;
}

async function loadUserForBrevo(adminClient, userId) {
  const { data, error } = await adminClient
    .from(USERS_TABLE)
    .select('id, email, nombre, plan_id, creado_en, consentimiento_comercial')
    .eq('id', userId)
    .maybeSingle();
  if (error) return { user: null, error };
  return { user: data || null, error: null };
}

async function loadSignupAttribution(adminClient, userId) {
  try {
    const { data, error } = await adminClient
      .from(ATTRIBUTION_TABLE)
      .select('utm_source, utm_medium, landing_page, referrer')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) return null;
    return data || null;
  } catch {
    return null;
  }
}

export async function getBrevoContactByEmail({
  email,
  apiKey = getBrevoApiKey(),
  fetchImpl = fetch,
  timeoutMs = BREVO_SYNC_TIMEOUT_MS,
} = {}) {
  const identifier = encodeURIComponent(String(email || '').trim().toLowerCase());
  if (!identifier || !apiKey) return { ok: false, status: 0, contact: null };
  const response = await brevoFetch(`${BREVO_CONTACTS_URL}/${identifier}`, {
    apiKey,
    fetchImpl,
    timeoutMs,
  });
  if (response.status === 404) return { ok: true, status: 404, contact: null };
  if (!response.ok) return { ok: false, status: response.status, contact: null };
  return { ok: true, status: response.status, contact: await readJsonSafe(response) };
}

export function buildBrevoContactPayload(user, attribution, { includeCustomAttributes = true } = {}) {
  const email = String(user?.email || '').trim().toLowerCase();
  const attributes = {};
  const nombre = String(user?.nombre || '').trim();
  if (nombre) attributes.FIRSTNAME = nombre.slice(0, 120);

  if (includeCustomAttributes) {
    const registeredAt = registeredAtDate(user?.creado_en);
    if (registeredAt) attributes.DRALO_REGISTERED_AT = registeredAt;
    const plan = String(user?.plan_id || '').trim();
    if (plan) attributes.DRALO_PLAN = plan.slice(0, 80);
    const source = signupSourceFromAttribution(attribution);
    if (source) attributes.DRALO_SIGNUP_SOURCE = source;
  }

  return {
    email,
    attributes,
    listIds: [BREVO_REGISTERED_LIST_ID],
    updateEnabled: true,
  };
}

/**
 * Decide si un usuario puede subirse a Brevo. No llama a la API.
 */
export function evaluateBrevoSyncEligibility(user) {
  if (!user?.id) return { ok: false, reason: 'missing-user' };
  const email = String(user.email || '').trim().toLowerCase();
  if (!email) return { ok: false, reason: 'missing-email' };
  if (!hasCommercialConsent(user)) return { ok: false, reason: 'no-consent' };
  return { ok: true, email };
}

/**
 * Crea o actualiza el contacto en la lista Registrados DRALO.
 * Nunca relanza: un fallo de Brevo no debe tumbar el registro.
 */
export async function syncRegisteredUserToBrevo(adminClient, { userId } = {}, options = {}) {
  const apiKey = options.apiKey !== undefined ? String(options.apiKey || '').trim() : getBrevoApiKey();
  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = options.timeoutMs || BREVO_SYNC_TIMEOUT_MS;

  try {
    if (!apiKey) {
      logSkip(userId, 'missing-api-key');
      return { ok: true, skipped: true, reason: 'missing-api-key' };
    }
    if (!adminClient || !userId) {
      logSkip(userId, 'missing-user');
      return { ok: true, skipped: true, reason: 'missing-user' };
    }

    const { user, error } = await loadUserForBrevo(adminClient, userId);
    if (error) {
      logFailure(userId, 'user-lookup', null);
      return { ok: false, skipped: true, reason: 'user-lookup' };
    }

    const eligibility = evaluateBrevoSyncEligibility(user);
    if (!eligibility.ok) {
      logSkip(userId, eligibility.reason);
      return { ok: true, skipped: true, reason: eligibility.reason };
    }

    const existing = await getBrevoContactByEmail({
      email: eligibility.email,
      apiKey,
      fetchImpl,
      timeoutMs,
    });
    if (!existing.ok) {
      logFailure(userId, 'contact-lookup', existing.status);
      return { ok: false, skipped: true, reason: 'contact-lookup' };
    }
    if (existing.contact && isUnsubscribedFromRegisteredList(existing.contact)) {
      logSkip(userId, 'unsubscribed');
      return { ok: true, skipped: true, reason: 'unsubscribed' };
    }

    const attribution = await loadSignupAttribution(adminClient, userId);
    const customOk = await ensureCustomAttributes({ apiKey, fetchImpl, timeoutMs });
    let payload = buildBrevoContactPayload(user, attribution, {
      includeCustomAttributes: customOk,
    });

    let response = await brevoFetch(BREVO_CONTACTS_URL, {
      apiKey,
      method: 'POST',
      body: payload,
      fetchImpl,
      timeoutMs,
    });

    if (!response.ok && customOk) {
      payload = buildBrevoContactPayload(user, attribution, { includeCustomAttributes: false });
      response = await brevoFetch(BREVO_CONTACTS_URL, {
        apiKey,
        method: 'POST',
        body: payload,
        fetchImpl,
        timeoutMs,
      });
    }

    if (!response.ok && response.status !== 204) {
      logFailure(userId, 'contact-upsert', response.status);
      return { ok: false, skipped: false, reason: 'contact-upsert', status: response.status };
    }

    return { ok: true, skipped: false, reason: existing.contact ? 'updated' : 'created' };
  } catch (err) {
    const aborted = err?.name === 'AbortError';
    logFailure(userId, aborted ? 'timeout' : 'exception', null);
    return { ok: false, skipped: false, reason: aborted ? 'timeout' : 'exception' };
  }
}

export async function syncRegisteredUserToBrevoSafe(adminClient, params, options) {
  try {
    return await syncRegisteredUserToBrevo(adminClient, params, options);
  } catch {
    logFailure(params?.userId, 'exception', null);
    return { ok: false, skipped: false, reason: 'exception' };
  }
}

export function resetBrevoAttributeCacheForTests() {
  attributesReady = false;
}
