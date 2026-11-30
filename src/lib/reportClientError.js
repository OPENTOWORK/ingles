/** Evento client_error sin datos de cuenta: mensaje, ruta y navegador. */

const reported = new Set();

export function reportClientError(error, path) {
  if (typeof window === 'undefined') return;
  const message = String(error?.message || error || 'Error desconocido').slice(0, 500);
  const route = String(path || window.location?.pathname || '').slice(0, 300);
  const key = `${route}:${message}`;
  if (reported.has(key)) return;
  reported.add(key);

  const payload = {
    message,
    path: route,
    userAgent: String(navigator?.userAgent || '').slice(0, 240),
  };

  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'client_error', ...payload });
    if (typeof window.gtag === 'function') window.gtag('event', 'client_error', payload);
  } catch {
    /* la analítica no debe tumbar la página */
  }

  try {
    const body = JSON.stringify(payload);
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/telemetry/client-error/', new Blob([body], { type: 'application/json' }));
      return;
    }
    fetch('/api/telemetry/client-error/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* ignore */
  }
}
