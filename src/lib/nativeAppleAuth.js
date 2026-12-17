import { createGoogleIdTokenNonce } from '@/lib/googleIdentity';
import { isNativeCapacitorApp } from '@/lib/nativeGoogleAuth';
import { supabase } from '@/utils/supabaseClient';

/**
 * El botón solo aparece si la app de iOS inyecta el plugin nativo.
 * El puente antiguo, Android y la web no lo tienen, así que aquí no se muestra.
 */
export function canUseNativeAppleSignIn() {
  if (typeof window === 'undefined' || !isNativeCapacitorApp()) return false;
  const cap = window.Capacitor;
  if (cap?.getPlatform?.() !== 'ios') return false;
  if (typeof cap.isPluginAvailable !== 'function') return false;
  return cap.isPluginAvailable('DraloAppleAuth') === true;
}

export function isAppleSignInCancelled(error) {
  const code = String(error?.code || '');
  const message = String(error?.message || error?.errorMessage || '');
  return code === 'cancelled' || /cancel/i.test(message);
}

/** Pide la hoja de Apple. El hash va al sistema; el nonce crudo se queda en la web. */
export async function requestNativeAppleCredential() {
  if (!canUseNativeAppleSignIn()) {
    const error = new Error('Sign in with Apple no está disponible.');
    error.code = 'unavailable';
    throw error;
  }

  const { nonce, hashedNonce } = await createGoogleIdTokenNonce();
  const credential = await window.Capacitor.nativePromise('DraloAppleAuth', 'signIn', {
    nonce: hashedNonce,
  });
  const identityToken = credential?.identityToken;
  if (!identityToken) {
    const error = new Error('Apple no devolvió la identidad.');
    error.code = 'missing_token';
    throw error;
  }

  return {
    identityToken,
    nonce,
    email: credential.email || '',
    givenName: credential.givenName || '',
    familyName: credential.familyName || '',
  };
}

/**
 * Cierra la sesión de Supabase dentro de la misma web que carga la app.
 * El token no se pone en la dirección ni en un registro.
 */
export async function signInWithNativeApple() {
  const credential = await requestNativeAppleCredential();
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
    nonce: credential.nonce,
  });
  if (error) throw error;

  const name = [credential.givenName, credential.familyName].filter(Boolean).join(' ').trim();
  if (name) {
    await supabase.auth.updateUser({ data: { name, full_name: name } });
  }

  return data;
}
