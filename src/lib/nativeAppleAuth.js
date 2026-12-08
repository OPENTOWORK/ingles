import { createGoogleIdTokenNonce } from '@/lib/googleIdentity';
import { isNativeIosApp, nativeCapacitorBridge } from '@/lib/nativePlatform';

export { isNativeIosApp };

/**
 * Abre la hoja nativa de Sign in with Apple y devuelve identityToken + nonce
 * crudo para `supabase.auth.signInWithIdToken({ provider: 'apple' })`.
 *
 * Apple recibe el nonce hasheado (SHA-256 hex); Supabase el nonce crudo.
 * Con «Ocultar mi correo» el email es un relay de Apple; el `sub` del token
 * identifica la misma cuenta en el segundo acceso.
 */
export async function startNativeAppleSignIn() {
  if (!isNativeIosApp()) {
    throw new Error('Continuar con Apple solo está disponible en la app de iOS.');
  }

  const bridge = nativeCapacitorBridge();
  if (!bridge) {
    throw new Error('Actualiza la app para entrar con Apple.');
  }

  const { nonce, hashedNonce } = await createGoogleIdTokenNonce();
  const result = await bridge.nativePromise('DraloAppleAuth', 'authorize', {
    nonce: hashedNonce,
  });

  const identityToken = result?.identityToken;
  if (!identityToken) {
    throw new Error('Apple no devolvió el token de identidad.');
  }

  return {
    identityToken,
    nonce,
    email: result.email || null,
    givenName: result.givenName || null,
    familyName: result.familyName || null,
    appleUser: result.user || null,
  };
}

export function appleSignInFullName({ givenName, familyName } = {}) {
  return [givenName, familyName].filter(Boolean).join(' ').trim();
}
