import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { webcrypto } from 'node:crypto';
import { getGoogleClientId, createGoogleIdTokenNonce } from '@/lib/googleIdentity.js';
import { nativeAppReturnLinks, nativeAuthCallbackTarget } from '@/lib/nativeGoogleAuth.js';
import {
  googleSignInUrlWithoutAppRedirect,
  isSupabaseGoogleAuthorizeUrl,
} from '@/lib/googleOAuthUrl.js';

if (!globalThis.crypto) {
  globalThis.crypto = webcrypto;
}

describe('googleIdentity', () => {
  it('rejects a missing or malformed Google client id', () => {
    assert.equal(getGoogleClientId(), '');
  });

  it('builds a raw nonce and a sha-256 hex hash', async () => {
    const { nonce, hashedNonce } = await createGoogleIdTokenNonce();
    assert.equal(typeof nonce, 'string');
    assert.ok(nonce.length > 20);
    assert.match(hashedNonce, /^[a-f0-9]{64}$/);
    assert.notEqual(nonce, hashedNonce);
  });
});

describe('google authorize url', () => {
  const supabaseUrl = 'https://qnazrzvwvkwhkfbqsbmr.supabase.co';

  it('accepts the project authorize url and drops redirect_to before Google sees it', () => {
    const authorize =
      `${supabaseUrl}/auth/v1/authorize?provider=google&redirect_to=` +
      encodeURIComponent('dralo://auth/callback');
    assert.equal(isSupabaseGoogleAuthorizeUrl(authorize, supabaseUrl), true);
    assert.equal(
      isSupabaseGoogleAuthorizeUrl(`${supabaseUrl}/auth/v1/authorize?provider=github`, supabaseUrl),
      false,
    );

    const dirty = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    dirty.searchParams.set('client_id', 'abc');
    dirty.searchParams.set('redirect_uri', `${supabaseUrl}/auth/v1/callback`);
    dirty.searchParams.set('redirect_to', 'dralo://auth/callback');
    dirty.searchParams.set('state', 'flow');
    const clean = new URL(googleSignInUrlWithoutAppRedirect(dirty.toString()));
    assert.equal(clean.searchParams.get('redirect_to'), null);
    assert.equal(clean.searchParams.get('redirect_uri'), `${supabaseUrl}/auth/v1/callback`);
    assert.equal(clean.searchParams.get('state'), 'flow');
    assert.throws(() => googleSignInUrlWithoutAppRedirect('https://evil.example/o/oauth2/v2/auth'));
  });
});

describe('native google return', () => {
  it('sends the code from the https bridge back into the app', () => {
    const links = nativeAppReturnLinks('?code=abc%2F123');
    assert.equal(links.appUrl, 'dralo://auth/callback?code=abc%2F123');
    assert.equal(
      links.intentUrl,
      'intent://auth/callback?code=abc%2F123#Intent;scheme=dralo;package=es.dralo.academy;end',
    );
    assert.equal(nativeAuthCallbackTarget(links.appUrl), '/auth/callback/?code=abc%2F123');
  });

  it('keeps the code and the hash when Google returns to the app', () => {
    assert.equal(
      nativeAuthCallbackTarget('dralo://auth/callback?code=abc'),
      '/auth/callback/?code=abc',
    );
    assert.equal(
      nativeAuthCallbackTarget('dralo://auth/callback?error=access_denied#error'),
      '/auth/callback/?error=access_denied#error',
    );
    assert.equal(nativeAuthCallbackTarget('https://www.dralo.es/auth/callback/?code=abc'), null);
    assert.equal(nativeAuthCallbackTarget('dralo://billing/callback?code=abc'), null);
  });
});
