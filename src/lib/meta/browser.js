'use client';

import {
  createMetaEventId,
  examLabel,
  exerciseScorePercent,
  registrationEventId,
} from '@/lib/meta/events';
import { hasAnalyticsConsent, hasMarketingConsent } from '@/lib/analytics/consent';
import { gaClientIdFromCookie } from '@/lib/analytics/googleTag';
import { claimClientPurchase } from '@/lib/analytics/purchase';
import { isIosNativeAppClient } from '@/lib/iosNativeApp';
import { activateAdClickCookies, buildFbcFromStoredClick, readStoredAttribution } from '@/lib/attributionStore';
import { isMarketingMeasurementHost } from '@/lib/marketingHost';

const REGISTRATION_MARK = 'dralo_meta_registration';
const EXERCISE_MARK = 'dralo_meta_exercise';

export function metaAdsConsentGranted() {
  if (typeof window === 'undefined' || isIosNativeAppClient()) return false;
  if (!isMarketingMeasurementHost(window.location.hostname)) return false;
  return hasMarketingConsent(window.localStorage);
}

function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

function rememberFacebookClick() {
  try {
    activateAdClickCookies();
    const fbclid =
      new URLSearchParams(window.location.search).get('fbclid') || readStoredAttribution().fbclid || '';
    const existing = readCookie('_fbc') || window.sessionStorage.getItem('dralo_fbc') || '';
    if (!fbclid) return existing || buildFbcFromStoredClick('');
    if (existing.includes(fbclid)) return existing;
    const fbc = `fb.1.${Date.now()}.${fbclid}`;
    window.sessionStorage.setItem('dralo_fbc', fbc);
    return fbc;
  } catch {
    return '';
  }
}

export function readMetaBrowserContext() {
  if (typeof window === 'undefined') {
    return { consent: false, analyticsConsent: false, gaClientId: '', iosApp: false, fbp: '', fbc: '', eventSourceUrl: '' };
  }
  if (isIosNativeAppClient()) {
    return {
      consent: false,
      analyticsConsent: false,
      gaClientId: '',
      iosApp: true,
      fbp: '',
      fbc: '',
      eventSourceUrl: window.location.href.split('#')[0],
    };
  }
  return {
    consent: metaAdsConsentGranted(),
    analyticsConsent: hasAnalyticsConsent(window.localStorage),
    gaClientId: gaClientIdFromCookie(readCookie('_ga')),
    iosApp: false,
    fbp: readCookie('_fbp'),
    fbc: rememberFacebookClick(),
    eventSourceUrl: window.location.href.split('#')[0],
  };
}

function firePixel(eventName, customData, eventId, standard) {
  const payload = customData && Object.keys(customData).length ? customData : {};
  const send = () => {
    if (typeof window.fbq !== 'function') return false;
    window.fbq(standard ? 'track' : 'trackCustom', eventName, payload, { eventID: eventId });
    return true;
  };
  if (send()) return;
  let tries = 0;
  const timer = window.setInterval(() => {
    tries += 1;
    if (send() || tries >= 20) window.clearInterval(timer);
  }, 250);
}

async function postConversion(body) {
  try {
    await fetch('/api/meta/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    });
  } catch {
    /* el píxel ya salió con el mismo event_id */
  }
}

function sessionHas(key) {
  try {
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function sessionMark(key) {
  try {
    window.sessionStorage.setItem(key, '1');
  } catch {
    /* deduplicamos igual en memoria de esta carga */
  }
}

export function trackExerciseStarted({ level, examSlot, part }) {
  if (!metaAdsConsentGranted()) return false;
  const partNumber = Number(part);
  if (!partNumber) return false;
  const exam = examLabel(level, examSlot);
  const key = `${EXERCISE_MARK}:start:${exam}:${partNumber}`;
  if (sessionHas(key)) return false;
  sessionMark(key);
  const eventId = createMetaEventId('ex-start');
  const customData = { exam, part: partNumber };
  const ctx = readMetaBrowserContext();
  firePixel('ExerciseStarted', customData, eventId, false);
  void postConversion({
    eventName: 'ExerciseStarted',
    eventId,
    customData,
    ...ctx,
  });
  return true;
}

export function trackExerciseCompleted({ level, examSlot, part, progress }) {
  if (!progress?.complete) return false;
  if (!metaAdsConsentGranted()) return false;
  const partNumber = Number(part);
  const score = exerciseScorePercent(progress);
  if (!partNumber || score == null) return false;
  const exam = examLabel(level, examSlot);
  const key = `${EXERCISE_MARK}:done:${exam}:${partNumber}:${score}`;
  if (sessionHas(key)) return false;
  sessionMark(key);
  const eventId = createMetaEventId('ex-done');
  const customData = { exam, part: partNumber, score };
  const ctx = readMetaBrowserContext();
  firePixel('ExerciseCompleted', customData, eventId, false);
  void postConversion({
    eventName: 'ExerciseCompleted',
    eventId,
    customData,
    ...ctx,
  });
  return true;
}

export function trackExamPartSnapshots({ level, examSlot, partSnapshots }) {
  if (!partSnapshots) return;
  for (const [part, snapshot] of Object.entries(partSnapshots)) {
    trackExerciseCompleted({
      level,
      examSlot,
      part,
      progress: snapshot?.progress,
    });
  }
}

/**
 * Un CompleteRegistration por cuenta. La recarga y el botón atrás no lo repiten:
 * la marca vive en localStorage, no solo en la página.
 */
export function trackCompleteRegistration({ userId, email, phone, serverSent = false }) {
  const eventId = registrationEventId(userId);
  if (!eventId || !metaAdsConsentGranted()) return false;
  try {
    if (window.localStorage.getItem(REGISTRATION_MARK) === eventId) return false;
    window.localStorage.setItem(REGISTRATION_MARK, eventId);
  } catch {
    return false;
  }
  const ctx = readMetaBrowserContext();
  firePixel('CompleteRegistration', {}, eventId, true);
  if (!serverSent) {
    void postConversion({
      eventName: 'CompleteRegistration',
      eventId,
      customData: {},
      email: email || '',
      phone: phone || '',
      ...ctx,
    });
  }
  return true;
}

export async function firePurchasePixel(sessionId) {
  if (!sessionId || !metaAdsConsentGranted()) return false;
  let payload;
  try {
    const response = await fetch(`/api/meta/purchase?session_id=${encodeURIComponent(sessionId)}`);
    payload = await response.json().catch(() => null);
  } catch {
    return false;
  }
  if (!payload?.eventId || payload.skipped) return false;
  if (!claimClientPurchase(window.sessionStorage, payload.transactionId || sessionId)) return false;
  firePixel(
    'Purchase',
    {
      value: payload.value,
      currency: payload.currency || 'EUR',
      content_ids: payload.contentIds || ['plan_plus'],
      content_name: 'Plan Plus',
      content_type: 'product',
    },
    payload.eventId,
    true,
  );
  return true;
}

export async function fireSubscribePixel(sessionId) {
  if (!sessionId || !metaAdsConsentGranted()) return false;
  const mark = `dralo_meta_sub:${sessionId}`;
  if (sessionHas(mark)) return false;
  let payload;
  try {
    const response = await fetch(`/api/meta/subscribe?session_id=${encodeURIComponent(sessionId)}`);
    payload = await response.json().catch(() => null);
  } catch {
    return false;
  }
  if (!payload?.eventId || payload.skipped) return false;
  sessionMark(mark);
  firePixel(
    'Subscribe',
    { value: payload.value, currency: payload.currency || 'EUR' },
    payload.eventId,
    true,
  );
  return true;
}
