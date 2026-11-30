import { supabase } from '@/utils/supabaseClient';

/**
 * Supabase vuelve a esta página https, que abre la app con el código y ofrece
 * un botón si Chrome no la abre solo. El verificador se queda en la app.
 */
export const NATIVE_GOOGLE_CALLBACK = 'https://www.dralo.es/auth/app-return';
const ANDROID_PACKAGE = 'es.dralo.academy';
const RETURN_QUERY_KEYS = ['code', 'error', 'error_code', 'error_description'];

/** Direcciones que abren la app con el código que devolvió Google. */
export function nativeAppReturnLinks(search = '') {
  const incoming = new URLSearchParams(String(search).replace(/^\?/, ''));
  const params = new URLSearchParams();
  for (const key of RETURN_QUERY_KEYS) {
    const value = incoming.get(key);
    if (value) params.set(key, value);
  }
  const tail = params.toString();
  const path = `auth/callback${tail ? `?${tail}` : ''}`;
  return {
    appUrl: `dralo://${path}`,
    intentUrl: `intent://${path}#Intent;scheme=dralo;package=${ANDROID_PACKAGE};end`,
  };
}

export function isNativeCapacitorApp() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.Capacitor?.isNativePlatform?.() === true) return true;
  } catch {
    /* sin puente nativo */
  }
  return String(window.navigator?.userAgent || '').includes('DraloApp');
}

/** Puente que inyecta la app. No trae `registerPlugin`, solo `nativePromise` y `addListener`. */
function nativeBridge() {
  if (typeof window === 'undefined' || !isNativeCapacitorApp()) return null;
  const cap = window.Capacitor;
  return cap?.nativePromise ? cap : null;
}

/**
 * Parte de `dralo://auth/callback` que hay que llevar a `/auth/callback/`.
 * Devuelve null si la dirección no es la vuelta del acceso.
 */
export function nativeAuthCallbackTarget(url) {
  let parsed;
  try {
    parsed = new URL(String(url || ''));
  } catch {
    return null;
  }
  if (parsed.protocol !== 'dralo:' || parsed.hostname !== 'auth') return null;
  const path = parsed.pathname.replace(/\/+$/, '') || '/';
  if (path !== '/callback') return null;
  return `/auth/callback/${parsed.search}${parsed.hash}`;
}

/**
 * Prepara el acceso y devuelve la dirección de Google ya limpia.
 * `redirect_to` se queda en Supabase, no en la petición que ve Google.
 */
export async function prepareGoogleOAuthUrl(redirectTo) {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
  const authorizeUrl = data?.url;
  if (!authorizeUrl) throw new Error('Google no devolvió la dirección de acceso.');

  const response = await fetch('/api/auth/google-authorize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: authorizeUrl }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.url) {
    throw new Error(payload?.error || 'No se pudo abrir Google.');
  }
  return payload.url;
}

async function openInSystemBrowser(url) {
  const cap = nativeBridge();
  if (!cap) {
    throw new Error('Actualiza la app para entrar con Google.');
  }
  await cap.nativePromise('Browser', 'open', { url });
}

/** Abre Google en Chrome. El WebView de Android no puede hacer este acceso. */
export async function startNativeGoogleOAuth() {
  const url = await prepareGoogleOAuthUrl(NATIVE_GOOGLE_CALLBACK);
  await openInSystemBrowser(url);
}

/**
 * En Android la vuelta `dralo://` ya pone la app delante de Chrome, y cerrar
 * la pestaña mientras se destruye puede volver a abrirla. Solo iOS la cierra.
 */
async function closeAuthBrowser(cap) {
  if (cap.getPlatform?.() !== 'ios') return;
  try {
    await cap.nativePromise('Browser', 'close', {});
  } catch {
    /* la pestaña ya se cerró al volver a la app */
  }
}

const LAUNCH_RETURN_KEY = 'dralo_native_google_launch';

/** La dirección que arrancó la app se repite en cada carga: solo vale la primera vez. */
function isNewLaunchUrl(url) {
  try {
    if (window.sessionStorage.getItem(LAUNCH_RETURN_KEY) === url) return false;
    window.sessionStorage.setItem(LAUNCH_RETURN_KEY, url);
    return true;
  } catch {
    return false;
  }
}

/** Escucha la vuelta `dralo://` y completa el acceso en la misma sesión de la app. */
export function listenForNativeGoogleReturn() {
  const cap = nativeBridge();
  if (!cap?.addListener) return () => {};

  let stopped = false;
  let opened = '';

  const handle = (url) => {
    const target = nativeAuthCallbackTarget(url);
    if (!target || stopped || target === opened) return;
    opened = target;
    void closeAuthBrowser(cap).finally(() => {
      if (!stopped) window.location.replace(target);
    });
  };

  const listener = cap.addListener('App', 'appUrlOpen', (event) => {
    if (event?.url) handle(event.url);
  });

  cap.nativePromise('App', 'getLaunchUrl', {})
    .then((launch) => {
      if (launch?.url && nativeAuthCallbackTarget(launch.url) && isNewLaunchUrl(launch.url)) {
        handle(launch.url);
      }
    })
    .catch(() => {});

  return () => {
    stopped = true;
    Promise.resolve(listener)
      .then((subscription) => subscription?.remove?.())
      .catch(() => {});
  };
}
