import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { webcrypto } from 'node:crypto';
import {
  canUseNativeAppleSignIn,
  isAppleSignInCancelled,
  requestNativeAppleCredential,
} from '@/lib/nativeAppleAuth.js';

if (!globalThis.crypto) {
  globalThis.crypto = webcrypto;
}

function installWindow(capacitor) {
  globalThis.window = {
    navigator: { userAgent: 'Mozilla/5.0 DraloApp' },
    Capacitor: capacitor,
    location: { href: 'https://www.dralo.es/login/' },
  };
}

describe('native apple sign-in availability', () => {
  it('stays hidden without the iOS plugin', () => {
    installWindow({
      isNativePlatform: () => true,
      getPlatform: () => 'ios',
      nativePromise: async () => ({}),
    });
    try {
      assert.equal(canUseNativeAppleSignIn(), false);
    } finally {
      delete globalThis.window;
    }
  });

  it('stays hidden on Android even if a plugin name exists', () => {
    installWindow({
      isNativePlatform: () => true,
      getPlatform: () => 'android',
      isPluginAvailable: (name) => name === 'DraloAppleAuth',
    });
    try {
      assert.equal(canUseNativeAppleSignIn(), false);
    } finally {
      delete globalThis.window;
    }
  });

  it('appears only when the iOS bridge offers DraloAppleAuth', () => {
    installWindow({
      isNativePlatform: () => true,
      getPlatform: () => 'ios',
      isPluginAvailable: (name) => name === 'DraloAppleAuth',
    });
    try {
      assert.equal(canUseNativeAppleSignIn(), true);
    } finally {
      delete globalThis.window;
    }
  });
});

describe('native apple credential', () => {
  it('sends the hash to Apple and keeps the token out of the address', async () => {
    const calls = [];
    installWindow({
      isNativePlatform: () => true,
      getPlatform: () => 'ios',
      isPluginAvailable: () => true,
      nativePromise: async (plugin, method, options) => {
        calls.push({ plugin, method, options });
        return {
          identityToken: 'identity-token-de-prueba',
          givenName: 'Ana',
          familyName: 'Ruiz',
          email: 'ana@privaterelay.appleid.com',
        };
      },
    });
    try {
      const credential = await requestNativeAppleCredential();
      assert.equal(calls.length, 1);
      assert.equal(calls[0].plugin, 'DraloAppleAuth');
      assert.equal(calls[0].method, 'signIn');
      assert.match(calls[0].options.nonce, /^[a-f0-9]{64}$/);
      assert.notEqual(calls[0].options.nonce, credential.nonce);
      assert.equal(credential.identityToken, 'identity-token-de-prueba');
      assert.equal(globalThis.window.location.href.includes('identity-token'), false);
      assert.equal(JSON.stringify(calls).includes('identity-token-de-prueba'), false);
    } finally {
      delete globalThis.window;
    }
  });

  it('treats a voluntary cancel as a cancel', () => {
    assert.equal(isAppleSignInCancelled({ code: 'cancelled', message: 'Inicio cancelado.' }), true);
    assert.equal(isAppleSignInCancelled({ code: 'apple_failed', message: 'No se pudo' }), false);
  });
});
