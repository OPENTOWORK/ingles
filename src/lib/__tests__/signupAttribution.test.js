import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isMarketingMeasurementHost, isMarketingMeasurementUrl } from '@/lib/marketingHost.js';
import { fbcFromClick, normalizeSignupAttribution } from '@/lib/signupAttribution.js';
import { googleAdsOfflineReady } from '@/lib/google/offlineConversions.js';

describe('signup attribution', () => {
  it('keeps click ids and builds fbc from fbclid', () => {
    const attribution = normalizeSignupAttribution({
      attribution: {
        fbclid: 'TEST',
        gclid: 'TEST',
        utm_source: 'meta',
        utm_medium: 'paid',
        landing: '/?fbclid=TEST',
        referrer: 'https://l.instagram.com/',
      },
    });
    assert.equal(attribution.fbclid, 'TEST');
    assert.equal(attribution.gclid, 'TEST');
    assert.equal(attribution.utm_source, 'meta');
    assert.match(fbcFromClick({ fbclid: 'TEST', capturedAt: 1700000000000 }), /^fb\.1\.1700000000000\.TEST$/);
    assert.equal(fbcFromClick({ fbc: 'fb.1.1.kept', fbclid: 'TEST' }), 'fb.1.1.kept');
  });

  it('allows measurement on dralo.es and localhost, not on Vercel previews', () => {
    assert.equal(isMarketingMeasurementHost('www.dralo.es'), true);
    assert.equal(isMarketingMeasurementHost('dralo.es'), true);
    assert.equal(isMarketingMeasurementHost('localhost'), true);
    assert.equal(isMarketingMeasurementHost('english-practice-git-preview.vercel.app'), false);
    assert.equal(isMarketingMeasurementUrl('https://www.dralo.es/registro/'), true);
    assert.equal(isMarketingMeasurementUrl('https://english-practice.vercel.app/'), false);
  });

  it('leaves offline Google Ads upload idle until the API credentials exist', () => {
    assert.equal(googleAdsOfflineReady(), false);
  });
});
