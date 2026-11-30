/**
 * GoTrue reenvía `redirect_to` a Google. Esa clave no es de OAuth y Google
 * corta el acceso con un 400 en /signin/oauth. El destino real ya queda
 * guardado en el estado del flujo; aquí solo se limpia la dirección que ve Google.
 */

export function isSupabaseGoogleAuthorizeUrl(value, supabaseUrl) {
  let url;
  let allowed;
  try {
    url = new URL(String(value || ''));
    allowed = new URL(String(supabaseUrl || ''));
  } catch {
    return false;
  }
  if (url.protocol !== 'https:' || url.hostname !== allowed.hostname) return false;
  if (url.pathname !== '/auth/v1/authorize') return false;
  if (url.searchParams.get('provider') !== 'google') return false;
  return isAppGoogleRedirect(url.searchParams.get('redirect_to'));
}

export function isAppGoogleRedirect(value) {
  const target = String(value || '');
  if (target === 'dralo://auth/callback') return true;
  let url;
  try {
    url = new URL(target);
  } catch {
    return false;
  }
  if (url.protocol === 'https:' && (url.hostname === 'www.dralo.es' || url.hostname === 'dralo.es')) {
    return true;
  }
  return url.protocol === 'http:' && url.hostname === 'localhost';
}

export function googleSignInUrlWithoutAppRedirect(location) {
  const url = new URL(String(location || ''));
  if (url.protocol !== 'https:' || url.hostname !== 'accounts.google.com') {
    throw new Error('Google no devolvió la pantalla de acceso.');
  }
  url.searchParams.delete('redirect_to');
  return url.toString();
}
