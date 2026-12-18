import { sendGaEvent } from '@/lib/analytics/googleTag';

const recent = new Map();

/** Un disparo por acción. La recarga crea un contexto nuevo y vuelve a contar. */
export function pushExerciseEvent(name, params = {}, layer) {
  const eventName = String(name || '').trim();
  if (!eventName) return false;
  const safe = {};
  for (const [key, value] of Object.entries(params || {})) {
    if (value == null || value === '') continue;
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      safe[key] = value;
    }
  }
  const dedupeKey = `${eventName}:${JSON.stringify(safe)}`;
  const now = Date.now();
  const previous = recent.get(dedupeKey) || 0;
  if (now - previous < 800) return false;
  recent.set(dedupeKey, now);

  const payload = { event: eventName, ...safe };
  const target = layer || (typeof window !== 'undefined' ? (window.dataLayer = window.dataLayer || []) : null);
  if (target && typeof target.push === 'function') target.push(payload);
  if (!layer) sendGaEvent(eventName, safe);
  return true;
}

export function resetExerciseEventDedupe() {
  recent.clear();
}
