import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BREVO_REGISTERED_LIST_ID,
  buildBrevoContactPayload,
  evaluateBrevoSyncEligibility,
  isUnsubscribedFromRegisteredList,
  resetBrevoAttributeCacheForTests,
  signupSourceFromAttribution,
  syncRegisteredUserToBrevo,
} from '@/lib/brevo/contacts';

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

function createAdminClient({ user, attribution = null } = {}) {
  return {
    from(table) {
      const row = table === 'user_signup_attribution' ? attribution : user;
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle: async () => ({ data: row, error: null }),
      };
    },
  };
}

const consentingUser = {
  id: 'user-1',
  email: 'alumno@example.com',
  nombre: 'Ana',
  plan_id: 'free',
  creado_en: '2026-12-01T10:00:00.000Z',
  consentimiento_comercial: true,
};

test('evaluateBrevoSyncEligibility only accepts recorded commercial consent', () => {
  assert.equal(evaluateBrevoSyncEligibility(consentingUser).ok, true);
  assert.equal(
    evaluateBrevoSyncEligibility({ ...consentingUser, consentimiento_comercial: false }).reason,
    'no-consent',
  );
  assert.equal(
    evaluateBrevoSyncEligibility({ ...consentingUser, consentimiento_comercial: null }).reason,
    'no-consent',
  );
  assert.equal(evaluateBrevoSyncEligibility({ ...consentingUser, email: '' }).reason, 'missing-email');
});

test('unsubscribe detection covers blacklist and list 3 opt-out', () => {
  assert.equal(isUnsubscribedFromRegisteredList({ emailBlacklisted: true }), true);
  assert.equal(isUnsubscribedFromRegisteredList({ listUnsubscribed: [3] }), true);
  assert.equal(isUnsubscribedFromRegisteredList({ listUnsubscribed: [9] }), false);
  assert.equal(isUnsubscribedFromRegisteredList({ emailBlacklisted: false, listIds: [3] }), false);
});

test('payload uses list 3, updateEnabled and optional attributes', () => {
  const payload = buildBrevoContactPayload(consentingUser, {
    utm_source: 'google',
    utm_medium: 'cpc',
  });
  assert.equal(payload.email, 'alumno@example.com');
  assert.deepEqual(payload.listIds, [BREVO_REGISTERED_LIST_ID]);
  assert.equal(payload.updateEnabled, true);
  assert.equal(payload.attributes.FIRSTNAME, 'Ana');
  assert.equal(payload.attributes.DRALO_PLAN, 'free');
  assert.equal(payload.attributes.DRALO_REGISTERED_AT, '2026-12-01');
  assert.equal(payload.attributes.DRALO_SIGNUP_SOURCE, 'google / cpc');
  assert.equal(payload.emailBlacklisted, undefined);
  assert.equal(signupSourceFromAttribution({ landing_page: '/registro/' }), '/registro/');
});

test('missing API key skips sync without throwing', async () => {
  const result = await syncRegisteredUserToBrevo(
    createAdminClient({ user: consentingUser }),
    { userId: 'user-1' },
    { apiKey: '', fetchImpl: async () => jsonResponse(500, {}) },
  );
  assert.equal(result.skipped, true);
  assert.equal(result.reason, 'missing-api-key');
});

test('users without commercial consent are not sent to Brevo', async () => {
  let called = 0;
  const result = await syncRegisteredUserToBrevo(
    createAdminClient({ user: { ...consentingUser, consentimiento_comercial: false } }),
    { userId: 'user-1' },
    {
      apiKey: 'test-key',
      fetchImpl: async () => {
        called += 1;
        return jsonResponse(201, {});
      },
    },
  );
  assert.equal(result.reason, 'no-consent');
  assert.equal(called, 0);
});

test('unsubscribed Brevo contacts are not re-added', async () => {
  resetBrevoAttributeCacheForTests();
  const calls = [];
  const result = await syncRegisteredUserToBrevo(
    createAdminClient({ user: consentingUser }),
    { userId: 'user-1' },
    {
      apiKey: 'test-key',
      fetchImpl: async (url, init) => {
        calls.push({ url, method: init.method });
        if (String(url).includes('/contacts/')) {
          return jsonResponse(200, { emailBlacklisted: false, listUnsubscribed: [3] });
        }
        return jsonResponse(201, {});
      },
    },
  );
  assert.equal(result.reason, 'unsubscribed');
  assert.equal(calls.some((call) => call.method === 'POST' && call.url.endsWith('/contacts')), false);
});

test('successful sync posts the contact to list 3', async () => {
  resetBrevoAttributeCacheForTests();
  const posts = [];
  const result = await syncRegisteredUserToBrevo(
    createAdminClient({
      user: consentingUser,
      attribution: { utm_source: 'newsletter', utm_medium: 'email' },
    }),
    { userId: 'user-1' },
    {
      apiKey: 'test-key',
      fetchImpl: async (url, init) => {
        if (init.method === 'POST') posts.push({ url, body: init.body ? JSON.parse(init.body) : null });
        if (String(url).includes('/attributes/')) return jsonResponse(201, {});
        if (String(url).includes('/contacts/')) return jsonResponse(404, { code: 'document_not_found' });
        return jsonResponse(201, { id: 12 });
      },
    },
  );
  assert.equal(result.ok, true);
  assert.equal(result.skipped, false);
  const contactPost = posts.find((item) => item.url === 'https://api.brevo.com/v3/contacts');
  assert.ok(contactPost);
  assert.deepEqual(contactPost.body.listIds, [3]);
  assert.equal(contactPost.body.updateEnabled, true);
  assert.equal(contactPost.body.email, 'alumno@example.com');
  assert.equal(contactPost.body.attributes.FIRSTNAME, 'Ana');
});

test('Brevo failure does not throw and leaves the caller free to finish signup', async () => {
  resetBrevoAttributeCacheForTests();
  const result = await syncRegisteredUserToBrevo(
    createAdminClient({ user: consentingUser }),
    { userId: 'user-1' },
    {
      apiKey: 'test-key',
      fetchImpl: async (url) => {
        if (String(url).includes('/contacts/')) return jsonResponse(404, {});
        if (String(url).includes('/attributes/')) return jsonResponse(201, {});
        return jsonResponse(500, { message: 'unavailable' });
      },
    },
  );
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'contact-upsert');
});
