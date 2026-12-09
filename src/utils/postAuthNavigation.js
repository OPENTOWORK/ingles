import { APP_ROUTES } from '@/config/appRoutes';

const OPEN_MAIN_MENU_KEY = 'dralo_open_main_menu';
const PHONE_MEDIA = '(max-width: 639px)';

/** Misma anchura que el menú lateral de la home en el móvil. */
export function isPhoneViewport() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(PHONE_MEDIA).matches;
}

/** La home debe abrir el menú lateral al llegar desde el login del móvil. */
export function markOpenMainMenuAfterLogin() {
  try {
    sessionStorage.setItem(OPEN_MAIN_MENU_KEY, '1');
  } catch {
    /* modo privado */
  }
}

export function peekOpenMainMenuAfterLogin() {
  try {
    return sessionStorage.getItem(OPEN_MAIN_MENU_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearOpenMainMenuAfterLogin() {
  try {
    sessionStorage.removeItem(OPEN_MAIN_MENU_KEY);
  } catch {
    /* modo privado */
  }
}

/** La página de reseñas no es el destino de un alumno al entrar. */
export function isSiteReviewNext(path = '') {
  const raw = String(path || '').trim();
  if (!raw) return false;
  const queryIndex = raw.indexOf('?');
  const pathname = (queryIndex >= 0 ? raw.slice(0, queryIndex) : raw).replace(/\/+$/, '') || '/';
  return pathname === '/resena';
}

/**
 * Destino tras login. Con `next` se respeta la página pedida, salvo que sea
 * la de reseñas y el rol sea el de alumno: en ese caso entra en Reading and
 * Use of English. Un estudiante va ahí en cualquier tamaño de pantalla. En
 * la app, el administrador entra en su panel. En el móvil web, el resto de
 * roles sigue entrando por la home.
 */
export function destinationAfterLogin({ nextPath, rolePath, phone, app = false }) {
  const studentEntry = normalizePostAuthPath(APP_ROUTES.examPracticeStudentEntry);
  const resolvedRole = rolePath ? normalizePostAuthPath(rolePath) : '';
  const skipReviewNext = resolvedRole === studentEntry && isSiteReviewNext(nextPath);
  if (nextPath && !skipReviewNext) return normalizePostAuthPath(nextPath);
  const resolved = normalizePostAuthPath(rolePath || '/perfil/');
  if (resolved === studentEntry) return studentEntry;
  // En la app, el administrador entra en su panel. En el móvil web, el resto sigue por la home.
  if (app && resolved.startsWith('/admin')) return resolved;
  if (phone) return '/';
  return resolved;
}

/**
 * Normaliza rutas tras login/registro para evitar recargas en /profile
 * (rewrite que puede romper el SSR de Next.js). Prefiere /perfil.
 */
export function normalizePostAuthPath(path) {
  if (!path || typeof path !== 'string') return '/perfil/';

  const trimmed = path.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/perfil/';

  const qIndex = trimmed.indexOf('?');
  const pathname = qIndex >= 0 ? trimmed.slice(0, qIndex) : trimmed;
  const query = qIndex >= 0 ? trimmed.slice(qIndex) : '';

  let normalized = pathname.replace(/\/profile\/?$/i, '/perfil');
  if (normalized !== '/' && !normalized.endsWith('/')) {
    normalized = `${normalized}/`;
  }

  return `${normalized}${query}`;
}
