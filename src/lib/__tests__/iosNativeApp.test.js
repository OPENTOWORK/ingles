import assert from 'node:assert/strict';
import vm from 'node:vm';
import { describe, it } from 'node:test';
import { ATTRIBUTION_BOOT_SCRIPT } from '@/lib/attributionBoot.js';
import {
  IOS_NATIVE_APP_BOOT_SCRIPT,
  isIosNativeAppUserAgent,
  omitAdClicksFromIosVisit,
  stripAdClickParams,
} from '@/lib/iosNativeApp.js';
import { metaCheckoutMetadata } from '@/lib/meta/events.js';
import { sendMetaConversion } from '@/lib/meta/conversionsApi.js';

const IPHONE_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit DraloApp';
const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Version/17.0 Mobile/15E148 Safari/604.1';
const IPAD_DESKTOP_APP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 DraloApp';
const ANDROID_APP = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit Chrome/120 Mobile DraloApp';

function runBoot(userAgent, capacitor) {
  const context = {
    navigator: { userAgent },
    document: {
      createElement(tag) {
        const el = {
          tag,
          attrs: {},
          setAttribute(name, value) {
            this.attrs[name] = value;
          },
        };
        return el;
      },
    },
    HTMLScriptElement: { prototype: {} },
  };
  context.window = context;
  context.document.createElement = context.document.createElement.bind(context.document);
  if (capacitor) context.Capacitor = capacitor;
  vm.createContext(context);
  vm.runInContext(IOS_NATIVE_APP_BOOT_SCRIPT, context);
  return context;
}

function runAttribution(iosApp, search, { marketing = true } = {}) {
  const stored = {};
  const local = {};
  if (marketing) {
    local.dralo_cookie_consent = JSON.stringify({
      mode: 'all',
      preferences: { marketing: true, analytics: true },
    });
  }
  const context = {
    URLSearchParams,
    location: { pathname: '/precios/', search, protocol: 'https:' },
    document: { cookie: '', referrer: 'https://l.instagram.com/' },
    localStorage: {
      getItem(key) {
        return local[key] || null;
      },
      setItem(key, value) {
        local[key] = value;
      },
    },
    sessionStorage: {
      getItem(key) {
        return stored[key] || null;
      },
      setItem(key, value) {
        stored[key] = value;
      },
    },
    window: { __DRALO_IOS_NATIVE_APP: iosApp },
  };
  context.window.localStorage = context.localStorage;
  vm.createContext(context);
  vm.runInContext(ATTRIBUTION_BOOT_SCRIPT, context);
  const raw = local.dralo_attribution_v1 || stored.dralo_attribution_v1;
  return {
    attribution: raw ? JSON.parse(raw) : null,
    cookie: context.document.cookie,
    local,
  };
}

describe('iOS app advertising cutoff', () => {
  it('recognises both app builds and leaves Safari and Android alone', () => {
    assert.equal(isIosNativeAppUserAgent(IPHONE_APP), true);
    assert.equal(isIosNativeAppUserAgent(IPAD_DESKTOP_APP), true);
    assert.equal(isIosNativeAppUserAgent('Mozilla/5.0 DraloApp'), true);
    assert.equal(isIosNativeAppUserAgent(IPHONE_SAFARI), false);
    assert.equal(isIosNativeAppUserAgent(ANDROID_APP), false);
    assert.equal(isIosNativeAppUserAgent('Mozilla/5.0'), false);

    assert.equal(runBoot(IPHONE_APP).__DRALO_IOS_NATIVE_APP, true);
    assert.equal(runBoot(IPAD_DESKTOP_APP).__DRALO_IOS_NATIVE_APP, true);
    assert.equal(runBoot(IPHONE_SAFARI).__DRALO_IOS_NATIVE_APP, undefined);
    assert.equal(runBoot(ANDROID_APP).__DRALO_IOS_NATIVE_APP, undefined);
    assert.equal(
      runBoot(IPHONE_SAFARI, { isNativePlatform: () => true, getPlatform: () => 'ios' }).__DRALO_IOS_NATIVE_APP,
      true,
    );
    assert.equal(
      runBoot(ANDROID_APP, { isNativePlatform: () => true, getPlatform: () => 'android' }).__DRALO_IOS_NATIVE_APP,
      undefined,
    );
  });

  it('blocks advertising script urls before they can load and keeps first-party urls', () => {
    const app = runBoot(IPHONE_APP);
    const blocked = app.document.createElement('script');
    blocked.setAttribute('src', 'https://www.googletagmanager.com/gtm.js?id=GTM-1');
    assert.equal(blocked.attrs.src, undefined);
    const allowed = app.document.createElement('script');
    allowed.setAttribute('src', 'https://qnazrzvwvkwhkfbqsbmr.supabase.co/rest/v1/');
    assert.match(allowed.attrs.src, /supabase\.co/);

    const web = runBoot(IPHONE_SAFARI);
    const gtm = web.document.createElement('script');
    gtm.setAttribute('src', 'https://www.googletagmanager.com/gtag/js?id=G-1');
    assert.match(gtm.attrs.src, /googletagmanager\.com/);
  });

  it('does not store ad click ids from the iOS app and still stores them on the web', () => {
    const search = '?utm_source=google&utm_medium=cpc&gclid=abc&fbclid=fb&ttclid=tt';
    const ios = runAttribution(true, search).attribution;
    assert.equal(ios.gclid, undefined);
    assert.equal(ios.fbclid, undefined);
    assert.equal(ios.ttclid, undefined);
    assert.equal(ios.utm_source, 'google');
    assert.equal(ios.landing.includes('gclid'), false);
    assert.equal(ios.landing.includes('fbclid'), false);

    const web = runAttribution(false, search).attribution;
    assert.equal(web.gclid, 'abc');
    assert.equal(web.fbclid, 'fb');
    assert.equal(web.ttclid, 'tt');
    const iosFbOnly = runAttribution(true, '?fbclid=only').attribution;
    assert.equal(iosFbOnly, null);
  });

  it('does not create the attribution cookie without marketing consent', () => {
    const denied = runAttribution(false, '?utm_source=meta&utm_campaign=camp&fbclid=fb', {
      marketing: false,
    });
    assert.equal(denied.attribution, null);
    assert.equal(denied.cookie.includes('dralo_attr'), false);
    assert.equal(denied.local.dralo_attribution_v1, undefined);
  });

  it('drops click ids from an iOS visit before they can be saved', () => {
    const visit = omitAdClicksFromIosVisit(
      { gclid: 'abc', landingPage: '/precios/?gclid=abc&fbclid=fb&utm_source=google' },
      IPHONE_APP,
    );
    assert.equal(visit.gclid, '');
    assert.equal(visit.landingPage, '/precios/?utm_source=google');
    assert.equal(
      omitAdClicksFromIosVisit({ gclid: 'abc', landingPage: '/?gclid=abc' }, IPHONE_SAFARI).gclid,
      'abc',
    );
    assert.equal(stripAdClickParams('/registro/?ttclid=tt&src=hero'), '/registro/?src=hero');
  });

  it('does not send a server conversion for the iOS app, including a consented checkout', async () => {
    const original = global.fetch;
    let called = false;
    global.fetch = () => {
      called = true;
      throw new Error('network');
    };
    try {
      const blocked = await sendMetaConversion({
        eventName: 'Subscribe',
        eventId: 'dralo-sub-ios',
        consent: true,
        iosApp: true,
        clientUserAgent: IPHONE_SAFARI,
      });
      assert.equal(blocked.reason, 'ios-app');
      assert.equal(called, false);

      const fromUa = await sendMetaConversion({
        eventName: 'CompleteRegistration',
        eventId: 'dralo-reg-ios',
        consent: true,
        clientUserAgent: IPHONE_APP,
      });
      assert.equal(fromUa.reason, 'ios-app');

      const web = await sendMetaConversion({
        eventName: 'Subscribe',
        eventId: 'dralo-sub-web',
        consent: true,
        clientUserAgent: IPHONE_SAFARI,
      });
      assert.equal(web.reason, 'no-token');
    } finally {
      global.fetch = original;
    }

    const iosCheckout = metaCheckoutMetadata({
      consent: true,
      fbp: 'fb.1.1',
      fbc: 'fb.1.click',
      userAgent: IPHONE_APP,
      billingCycle: 'monthly',
    });
    assert.equal(iosCheckout.meta_ios_app, '1');
    assert.equal(iosCheckout.meta_consent, '0');
    assert.equal(iosCheckout.meta_fbp, '');
    assert.equal(iosCheckout.meta_fbc, '');

    const webCheckout = metaCheckoutMetadata({
      consent: true,
      fbp: 'fb.1.1',
      fbc: 'fb.1.click',
      userAgent: IPHONE_SAFARI,
      billingCycle: 'monthly',
    });
    assert.equal(webCheckout.meta_ios_app, '0');
    assert.equal(webCheckout.meta_consent, '1');
    assert.equal(webCheckout.meta_fbp, 'fb.1.1');
  });
});
