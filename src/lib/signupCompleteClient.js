import { readStoredConsent } from '@/lib/analytics/consent';
import { readSignupAttributionPayload } from '@/lib/attributionStore';
import { readMetaBrowserContext } from '@/lib/meta/browser';
import { readStoredVisitorId } from '@/lib/visitorPresence';

export function buildSignupCompleteBody({ userId, email } = {}) {
  const consent = typeof window === 'undefined' ? null : readStoredConsent(window.localStorage);
  const payload = {
    visitorId: readStoredVisitorId() || undefined,
    attribution: readSignupAttributionPayload(),
    analyticsConsent: consent?.preferences?.analytics === true || consent?.mode === 'all',
    marketingConsent: readMetaBrowserContext().consent === true,
    consentMode: consent?.mode || 'unknown',
    meta: readMetaBrowserContext(),
  };
  if (userId) payload.userId = userId;
  if (email) payload.email = email;
  return payload;
}

export async function reportSignupComplete({ userId, email, accessToken } = {}) {
  if (typeof window === 'undefined' || !userId) return { ok: false };
  try {
    const response = await fetch('/api/auth/signup-complete/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify(buildSignupCompleteBody({ userId, email })),
      keepalive: true,
    });
    return response.json().catch(() => ({ ok: false }));
  } catch {
    return { ok: false };
  }
}
