import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isMarketingMeasurementHost, isMarketingMeasurementUrl } from '@/lib/marketingHost.js';
import {
  buildPaidCampaignUrl,
  campaignAdLine,
  mergeAttributionCapture,
  organicOrDirectLabel,
} from '@/lib/attributionCapture.js';
import {
  attributionAdminFields,
  fbcFromClick,
  normalizeSignupAttribution,
  persistSignupAttribution,
} from '@/lib/signupAttribution.js';
import { googleAdsOfflineReady } from '@/lib/google/offlineConversions.js';

function mockAttributionDb({ fail = false } = {}) {
  const rows = [];
  return {
    rows,
    from(table) {
      assert.equal(table, 'user_signup_attribution');
      return {
        upsert(row) {
          if (fail) return Promise.resolve({ error: { message: 'db down' } });
          rows.push(row);
          return Promise.resolve({ error: null });
        },
      };
    },
  };
}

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

  it('saves campaign and ad on email signup when UTMs are present', async () => {
    const db = mockAttributionDb();
    const saved = await persistSignupAttribution(db, {
      userId: 'user-utm',
      visitorId: '11111111-1111-4111-8111-111111111111',
      body: {
        marketingConsent: true,
        attribution: {
          utm_source: 'meta',
          utm_medium: 'paid_social',
          utm_campaign: 'lanzamiento_dralo_2026',
          utm_content: 'video_a',
          fbclid: 'fb-1',
          landing: '/?utm_campaign=lanzamiento_dralo_2026&utm_content=video_a',
        },
      },
    });
    assert.equal(saved.ok, true);
    assert.equal(db.rows[0].utm_campaign, 'lanzamiento_dralo_2026');
    assert.equal(db.rows[0].utm_content, 'video_a');
    assert.equal(db.rows[0].first_utm_campaign, 'lanzamiento_dralo_2026');
    assert.equal(campaignAdLine(db.rows[0]), 'Campaña: lanzamiento_dralo_2026 · Anuncio: video_a');
  });

  it('does not fail signup persistence when UTMs are missing', async () => {
    const db = mockAttributionDb();
    const saved = await persistSignupAttribution(db, {
      userId: 'user-direct',
      body: { attribution: {}, marketingConsent: false },
    });
    assert.equal(saved.ok, true);
    assert.equal(db.rows[0].utm_campaign, null);
    assert.equal(db.rows[0].source_label, 'directo');

    const organic = await persistSignupAttribution(mockAttributionDb(), {
      userId: 'user-organic',
      body: {
        marketingConsent: false,
        attribution: { referrer: 'https://www.google.com/' },
      },
    });
    assert.equal(organic.ok, true);
    assert.equal(organic.attribution.source_label, 'orgánico');
  });

  it('saves origin for Google and Apple signup payloads', async () => {
    const db = mockAttributionDb();
    const saved = await persistSignupAttribution(db, {
      userId: 'user-oauth',
      body: {
        marketingConsent: true,
        consentMode: 'all',
        attribution: {
          utm_source: 'google',
          utm_medium: 'cpc',
          utm_campaign: 'search_b2',
          utm_content: 'anuncio_rsa_1',
          gclid: 'g-1',
        },
      },
    });
    assert.equal(saved.ok, true);
    assert.equal(db.rows[0].utm_source, 'google');
    assert.equal(db.rows[0].utm_campaign, 'search_b2');
    assert.equal(db.rows[0].utm_content, 'anuncio_rsa_1');
    assert.equal(db.rows[0].gclid, 'g-1');
  });

  it('strips UTMs and click ids when marketing consent is missing', async () => {
    const db = mockAttributionDb();
    const saved = await persistSignupAttribution(db, {
      userId: 'user-noconsent',
      body: {
        marketingConsent: false,
        attribution: {
          utm_campaign: 'secret',
          utm_content: 'ad',
          fbclid: 'fb',
          gclid: 'g',
          referrer: 'https://l.instagram.com/',
        },
      },
    });
    assert.equal(saved.ok, true);
    assert.equal(db.rows[0].utm_campaign, null);
    assert.equal(db.rows[0].fbclid, null);
    assert.equal(db.rows[0].gclid, null);
    assert.equal(db.rows[0].source_label, 'orgánico');
  });

  it('never throws if the attribution table write fails', async () => {
    const saved = await persistSignupAttribution(mockAttributionDb({ fail: true }), {
      userId: 'user-fail',
      body: { attribution: { utm_campaign: 'x' }, marketingConsent: true },
    });
    assert.equal(saved.ok, false);
  });

  it('keeps first touch and replaces last paid click', () => {
    const first = mergeAttributionCapture(
      {},
      {
        utm_source: 'meta',
        utm_campaign: 'camp_a',
        utm_content: 'ad_a',
        fbclid: 'fb-a',
        landing: '/?utm_campaign=camp_a',
      },
      1000,
    );
    const same = mergeAttributionCapture(
      first,
      { utm_source: 'meta', utm_campaign: 'camp_a', utm_content: 'ad_b', landing: '/precios/' },
      2000,
    );
    assert.equal(same.utm_content, 'ad_a');
    const last = mergeAttributionCapture(
      first,
      {
        utm_source: 'google',
        utm_campaign: 'camp_b',
        utm_content: 'ad_b',
        gclid: 'g-b',
        landing: '/?utm_campaign=camp_b',
      },
      3000,
    );
    assert.equal(last.utm_campaign, 'camp_b');
    assert.equal(last.first_utm_campaign, 'camp_a');
    assert.equal(last.gclid, 'g-b');
    assert.equal(last.fbclid, undefined);
  });

  it('builds paid campaign destination urls with campaign and ad', () => {
    const meta = buildPaidCampaignUrl({
      source: 'meta',
      medium: 'paid_social',
      campaign: 'lanzamiento_dralo_2026',
      content: 'video_a',
    });
    assert.equal(
      meta,
      'https://www.dralo.es/?utm_source=meta&utm_medium=paid_social&utm_campaign=lanzamiento_dralo_2026&utm_content=video_a',
    );
    const google = buildPaidCampaignUrl({
      source: 'google',
      medium: 'cpc',
      campaign: 'search_b2',
      content: 'anuncio_rsa_1',
    });
    assert.match(google, /utm_campaign=search_b2/);
    assert.match(google, /utm_content=anuncio_rsa_1/);
    assert.equal(organicOrDirectLabel(''), 'directo');
    assert.equal(attributionAdminFields({ utm_source: 'meta', utm_campaign: 'c', utm_content: 'a' }).attributionAd, 'a');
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
