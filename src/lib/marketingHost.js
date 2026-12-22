/** Hosts where Meta and Google Ads tags may load. Preview URLs stay silent. */
export function isMarketingMeasurementHost(hostname = '') {
  const host = String(hostname || '')
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '');
  return host === 'www.dralo.es' || host === 'dralo.es' || host === 'localhost' || host === '127.0.0.1';
}

export function hostnameFromUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    return new URL(raw).hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function isMarketingMeasurementUrl(value) {
  const host = hostnameFromUrl(value);
  return host ? isMarketingMeasurementHost(host) : false;
}

export function requestHostname(req) {
  const forwarded = req?.headers?.get?.('x-forwarded-host') || req?.headers?.get?.('host') || '';
  return String(forwarded).split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
}
