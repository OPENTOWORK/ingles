/** Destino de vuelta tras el login, fuera de la URL para que Google no lea /login/?next=... */

export const LOGIN_NEXT_COOKIE = 'dralo_login_next';
export const LOGIN_NEXT_STORAGE = 'dralo_login_next';

export function sanitizeLoginNext(value) {
  const next = String(value || '').trim();
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\') || /[\r\n]/.test(next)) {
    return '';
  }
  if (next.length > 500) return '';
  const path = next.split('?')[0].replace(/\/+$/, '') || '/';
  if (
    path === '/login'
    || path === '/registro'
    || path.startsWith('/auth')
    || path.startsWith('/reset-password')
    || path.startsWith('/update-password')
  ) {
    return '';
  }
  return next;
}

export function rememberLoginNext(value) {
  const safe = sanitizeLoginNext(value);
  if (!safe || typeof window === 'undefined') return safe;
  try {
    sessionStorage.setItem(LOGIN_NEXT_STORAGE, safe);
  } catch {
    /* el login sigue pudiendo leer la cookie */
  }
  return safe;
}

export function clearRememberedLoginNext() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(LOGIN_NEXT_STORAGE);
  } catch {
    /* sessionStorage no disponible */
  }
  document.cookie = `${LOGIN_NEXT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function readRememberedLoginNext() {
  if (typeof window === 'undefined') return '';
  try {
    const stored = sanitizeLoginNext(sessionStorage.getItem(LOGIN_NEXT_STORAGE));
    if (stored) return stored;
  } catch {
    /* sessionStorage no disponible */
  }
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOGIN_NEXT_COOKIE}=([^;]*)`));
  if (!match) return '';
  try {
    return sanitizeLoginNext(decodeURIComponent(match[1]));
  } catch {
    return '';
  }
}
