import test from 'node:test';
import assert from 'node:assert/strict';
import { isNativeCapacitorApp, isNativeIosApp } from '@/lib/nativePlatform.js';

function withWindow(mock, run) {
  const previous = globalThis.window;
  globalThis.window = mock;
  try {
    return run();
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
}

test('web y Safari iPhone no cuentan como app nativa', () => {
  withWindow(
    {
      navigator: {
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      },
      Capacitor: undefined,
    },
    () => {
      assert.equal(isNativeCapacitorApp(), false);
      assert.equal(isNativeIosApp(), false);
    },
  );
});

test('app iOS Capacitor muestra Apple', () => {
  withWindow(
    {
      navigator: { userAgent: 'DraloApp Mozilla/5.0 (iPhone)' },
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        nativePromise: async () => ({}),
      },
    },
    () => {
      assert.equal(isNativeCapacitorApp(), true);
      assert.equal(isNativeIosApp(), true);
    },
  );
});

test('iPad nativo también cuenta como iOS', () => {
  withWindow(
    {
      navigator: { userAgent: 'DraloApp Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)' },
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'ios',
        nativePromise: async () => ({}),
      },
    },
    () => {
      assert.equal(isNativeIosApp(), true);
    },
  );
});

test('app Android no muestra Apple', () => {
  withWindow(
    {
      navigator: { userAgent: 'DraloApp Mozilla/5.0 (Linux; Android 14)' },
      Capacitor: {
        isNativePlatform: () => true,
        getPlatform: () => 'android',
        nativePromise: async () => ({}),
      },
    },
    () => {
      assert.equal(isNativeCapacitorApp(), true);
      assert.equal(isNativeIosApp(), false);
    },
  );
});
