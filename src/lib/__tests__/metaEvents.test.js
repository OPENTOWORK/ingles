import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildPlusSubscribeEvent,
  exerciseScorePercent,
  metaPixelCallAllowed,
  registrationEventId,
} from '@/lib/meta/events.js';
import { hashMetaEmail, hashMetaPhone } from '@/lib/meta/hash.js';
import { META_PIXEL_GUARD_SCRIPT } from '@/lib/meta/pixelGuard.js';

const blocked = ['gtag.config', 'scroll', 'hero_video_play', 'hero_video_pause', 'click', 'form_start', 'sign_up'];

describe('meta measurement', () => {
  it('keeps ad events and drops analytics events that GTM forwards', () => {
    for (const eventName of blocked) {
      assert.equal(
        metaPixelCallAllowed({ command: 'trackCustom', eventName, eventId: 'dralo-x', consent: true }),
        false,
        eventName,
      );
    }
    assert.equal(
      metaPixelCallAllowed({
        command: 'track',
        eventName: 'CompleteRegistration',
        eventId: 'ecf91fcf-gtm',
        consent: true,
      }),
      false,
    );
    assert.equal(
      metaPixelCallAllowed({
        command: 'track',
        eventName: 'CompleteRegistration',
        eventId: registrationEventId('user-1'),
        consent: true,
      }),
      true,
    );
    assert.equal(registrationEventId('user-1'), 'dralo-reg-user-1');
    assert.equal(
      metaPixelCallAllowed({
        command: 'trackCustom',
        eventName: 'ExerciseStarted',
        eventId: 'dralo-ex-start-1',
        consent: true,
      }),
      true,
    );
    assert.equal(
      metaPixelCallAllowed({
        command: 'track',
        eventName: 'Subscribe',
        eventId: 'dralo-sub-cs_test',
        consent: false,
      }),
      false,
    );
    assert.equal(
      metaPixelCallAllowed({
        command: 'track',
        eventName: 'Purchase',
        eventId: 'dralo-purchase-in_123',
        consent: true,
      }),
      true,
    );
    assert.match(META_PIXEL_GUARD_SCRIPT, /CompleteRegistration/);
    assert.match(META_PIXEL_GUARD_SCRIPT, /Purchase/);
    assert.match(META_PIXEL_GUARD_SCRIPT, /marketing/);
    assert.match(META_PIXEL_GUARD_SCRIPT, /ExerciseStarted/);
    assert.match(META_PIXEL_GUARD_SCRIPT, /dralo_cookie_consent/);
    assert.doesNotMatch(META_PIXEL_GUARD_SCRIPT, /hero_video_play/);
  });

  it('hashes email and phone the way Meta matches them', () => {
    assert.equal(
      hashMetaEmail('  Test@Example.com '),
      '973dfe463ec85785f5f95af5ba3906eedb2d931c24e69824a89ea65dba4e813b',
    );
    assert.equal(hashMetaPhone('+34 612 000 000'), hashMetaPhone('34612000000'));
    assert.equal(hashMetaEmail(''), '');
    assert.equal(hashMetaPhone(''), '');
  });

  it('scores a finished part from 0 to 100', () => {
    assert.equal(exerciseScorePercent({ complete: true, correct: 6, questionTotal: 8 }), 75);
    assert.equal(exerciseScorePercent({ complete: true, correct: 5, total: 20 }), 25);
    assert.equal(exerciseScorePercent({ complete: true, correct: 1, total: 0 }), null);
  });

  it('builds Subscribe only after a confirmed Plan Plus payment', () => {
    const paid = {
      id: 'cs_test_plus',
      mode: 'subscription',
      payment_status: 'paid',
      amount_total: 399,
      currency: 'eur',
      customer_details: { email: 'a@dralo.es', phone: '+34612000000' },
      metadata: {
        plan_slug: 'premium',
        billing_cycle: 'monthly',
        meta_consent: '1',
        meta_fbp: 'fb.1.1.1',
        meta_fbc: 'fb.1.1.click',
      },
    };
    const monthly = buildPlusSubscribeEvent(paid);
    assert.equal(monthly.eventId, 'dralo-sub-cs_test_plus');
    assert.deepEqual(monthly.customData, { value: 3.99, currency: 'EUR' });
    assert.equal(monthly.email, 'a@dralo.es');

    const annual = buildPlusSubscribeEvent({
      ...paid,
      amount_total: 3499,
      metadata: { ...paid.metadata, billing_cycle: 'annual' },
    });
    assert.equal(annual.customData.value, 34.99);

    assert.equal(buildPlusSubscribeEvent({ ...paid, metadata: { ...paid.metadata, meta_consent: '0' } }), null);
    assert.equal(buildPlusSubscribeEvent({ ...paid, metadata: { ...paid.metadata, meta_ios_app: '1' } }), null);
    assert.equal(
      buildPlusSubscribeEvent({
        ...paid,
        metadata: {
          ...paid.metadata,
          meta_ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) DraloApp',
        },
      }),
      null,
    );
    assert.equal(buildPlusSubscribeEvent({ ...paid, metadata: { ...paid.metadata, plan_slug: 'pro' } }), null);
    assert.equal(buildPlusSubscribeEvent({ ...paid, payment_status: 'unpaid' }), null);
    assert.equal(buildPlusSubscribeEvent({ ...paid, mode: 'payment' }), null);
  });
});
