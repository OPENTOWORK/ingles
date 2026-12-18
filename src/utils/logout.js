import { supabase } from '@/utils/supabaseClient';
import { clearAllRoleCaches } from '@/utils/authRoles';
import { clearSupabaseAuthStorage } from '@/utils/clearSupabaseAuthStorage';

export const LOGOUT_PENDING_KEY = 'dralo_logout_pending';
const JUST_LOGGED_IN_KEY = 'dralo_just_logged_in_at';
const JUST_LOGGED_IN_MS = 8000;

/** El login acaba de crear la sesión. Un Logout en esos segundos no debe borrarla. */
export function markJustLoggedIn() {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(JUST_LOGGED_IN_KEY, String(Date.now()));
  } catch {
    /* modo privado */
  }
}

function justLoggedInRecently() {
  if (typeof window === 'undefined') return false;
  const at = Number(sessionStorage.getItem(JUST_LOGGED_IN_KEY) || 0);
  return Number.isFinite(at) && Date.now() - at < JUST_LOGGED_IN_MS;
}

export function isLogoutPending() {
  if (typeof window === 'undefined') return false;
  const raw = sessionStorage.getItem(LOGOUT_PENDING_KEY);
  if (!raw) return false;
  const ts = Number(raw);
  if (!Number.isFinite(ts) || Date.now() - ts > 60_000) {
    sessionStorage.removeItem(LOGOUT_PENDING_KEY);
    return false;
  }
  return true;
}

export function clearLogoutPending() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(LOGOUT_PENDING_KEY);
}

function isEmbeddedPreviewFrame() {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Cierra sesión solo dentro del iframe de visualización.
 * No llama al logout de cookies: eso invalidaría también la sesión de la ventana principal.
 */
async function performPreviewFrameLogout() {
  sessionStorage.setItem(LOGOUT_PENDING_KEY, String(Date.now()));
  clearAllRoleCaches();

  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch (error) {
    console.error('Error during preview logout:', error?.message || error);
  }

  try {
    localStorage.removeItem('dralo-it-preview-auth-jar');
  } catch {
    /* private mode */
  }

  const current = new URLSearchParams(window.location.search);
  const next = new URLSearchParams();
  const role = current.get('itPreviewRole');
  const reload = current.get('_itPreview');
  const app = current.get('itPreviewApp');
  const platform = current.get('itPreviewPlatform');
  const plan = current.get('itPreviewPlan');
  if (role) next.set('itPreviewRole', role);
  if (reload) next.set('_itPreview', reload);
  if (app) next.set('itPreviewApp', app);
  if (platform) next.set('itPreviewPlatform', platform);
  if (plan) next.set('itPreviewPlan', plan);
  const qs = next.toString();
  window.location.assign(qs ? `/login?${qs}` : '/login');
}

/** Cierra sesión en Supabase, limpia almacenamiento local y recarga en /login. */
export async function performLogout() {
  if (typeof window === 'undefined') return;

  if (isEmbeddedPreviewFrame()) {
    await performPreviewFrameLogout();
    return;
  }

  if (justLoggedInRecently()) return;

  const { data: before } = await supabase.auth.getSession();
  const tokenAtClick = before.session?.access_token || '';

  sessionStorage.setItem(LOGOUT_PENDING_KEY, String(Date.now()));
  clearAllRoleCaches();

  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: tokenAtClick ? { Authorization: `Bearer ${tokenAtClick}` } : {},
    });
  } catch {
    /* sin red */
  }

  const { data: after } = await supabase.auth.getSession();
  const tokenNow = after.session?.access_token || '';
  if (tokenNow && tokenNow !== tokenAtClick) return;

  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch (error) {
    console.error('Error during logout:', error?.message || error);
  }

  clearSupabaseAuthStorage();

  window.location.assign('/login');
}

/** @deprecated Usa performLogout() */
export const handleLogout = async () => {
  await performLogout();
};
