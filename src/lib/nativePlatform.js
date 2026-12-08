/**
 * Detección de la app Capacitor (iOS / Android).
 * Safari en iPhone no cuenta: no lleva el UA `DraloApp` ni el puente nativo.
 */

export function isNativeCapacitorApp() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.Capacitor?.isNativePlatform?.() === true) return true;
  } catch {
    /* sin puente */
  }
  return String(window.navigator?.userAgent || '').includes('DraloApp');
}

/** Solo app iOS empaquetada. Android y web (incluido Safari) → false. */
export function isNativeIosApp() {
  if (!isNativeCapacitorApp()) return false;
  try {
    const platform = window.Capacitor?.getPlatform?.();
    if (platform === 'ios') return true;
    if (platform === 'android' || platform === 'web') return false;
  } catch {
    /* seguir con UA */
  }
  const ua = String(window.navigator?.userAgent || '');
  if (/\bAndroid\b/i.test(ua)) return false;
  return /\biPhone\b|\biPad\b|\biPod\b/i.test(ua) || /Macintosh.*Mobile/i.test(ua);
}

export function nativeCapacitorBridge() {
  if (typeof window === 'undefined' || !isNativeCapacitorApp()) return null;
  const cap = window.Capacitor;
  return cap?.nativePromise ? cap : null;
}
