/**
 * Offline Google Ads upload is prepared here. It stays idle until the Ads API
 * credentials exist. The gclid is stored on user_signup_attribution at signup.
 */
export function googleAdsOfflineReady() {
  return Boolean(
    String(process.env.GOOGLE_ADS_DEVELOPER_TOKEN || '').trim() &&
      String(process.env.GOOGLE_ADS_CUSTOMER_ID || '').trim() &&
      String(process.env.GOOGLE_ADS_REFRESH_TOKEN || '').trim() &&
      String(process.env.GOOGLE_ADS_CLIENT_ID || '').trim() &&
      String(process.env.GOOGLE_ADS_CLIENT_SECRET || '').trim() &&
      String(process.env.GOOGLE_ADS_SIGNUP_CONVERSION_ACTION || '').trim(),
  );
}

export async function queueGoogleOfflineSignup({ gclid, marketingConsent }) {
  if (!gclid) return { ok: false, skipped: true, reason: 'no-gclid' };
  if (!marketingConsent) return { ok: false, skipped: true, reason: 'no-consent' };
  if (!googleAdsOfflineReady()) {
    return { ok: false, skipped: true, reason: 'offline-upload-not-configured' };
  }
  return { ok: false, skipped: true, reason: 'offline-upload-ready-not-sent' };
}
