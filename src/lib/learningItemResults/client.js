import { buildLearningAnalyticsContract } from '@/lib/learningItemResults/readContract';
import { normalizeLearningRead } from '@/lib/learningItemResults/readScope';
import {
  examModeAttemptScope,
  learningAttemptStorageKey,
  resolveLearningAttemptId,
  skillPracticeAttemptScope,
  startNewLearningAttempt,
  trainingAttemptScope,
} from '@/lib/learningItemResults/attemptId';
import { expectedExamPartItems } from '@/lib/learningItemResults/examPartSize';
import { examModeAttemptIdForPart } from '@/utils/examModeSession';
import { supabase } from '@/utils/supabaseClient';
import { getSessionUserId } from '@/utils/levelsEstadisticas';

const sentKeys = new Set();
const acceptedCompletions = new Set();
let examItemTail = Promise.resolve();
let trainingItemTail = Promise.resolve();

function trackTail(current, promise) {
  return current.then(() => promise.catch(() => null));
}

/** Run the next step only after the item write has settled, including a slow response. */
export function settleBefore(pending, next) {
  return Promise.resolve(pending).then(() => next(), () => next());
}

function completionKey(body) {
  return [
    body.source,
    body.attemptId,
    body.part || '',
    body.exerciseId || '',
    body.skillId || '',
  ].join(':');
}

function browserStorage() {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage;
}

function claimSend(key) {
  if (sentKeys.has(key)) return false;
  sentKeys.add(key);
  return true;
}

function releaseSend(key) {
  sentKeys.delete(key);
}

export async function completeLearningResultRequest(request) {
  try {
    return await request();
  } catch {
    return { ok: false, error: 'request-failed' };
  }
}

async function postItems(items) {
  return completeLearningResultRequest(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) return { ok: true, skipped: true, reason: 'guest' };
    const response = await fetch('/api/learning/item-results', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(items.length === 1 ? items[0] : { items }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.warn('learning_item_results:', payload.error || response.status);
      return { ok: false, error: payload.error || 'request-failed' };
    }
    return { ok: true, ...payload };
  });
}

function attemptForExam({ userId, practiceMode, examNumber, part, session, section }) {
  const storage = browserStorage();
  if (!storage || !userId) return null;
  const associatedId = practiceMode === 'exam_mode'
    ? examModeAttemptIdForPart(session, section, part)
    : null;
  return resolveLearningAttemptId({
    storage,
    storageKey: learningAttemptStorageKey({
      userId,
      source: 'exam_practice',
      practiceMode,
      scope: practiceMode === 'exam_mode'
        ? examModeAttemptScope('b2', examNumber, part)
        : skillPracticeAttemptScope(examNumber, part),
    }),
    associatedId,
  });
}

/**
 * Record one evaluated RUOE item. Guests are skipped.
 * The server resolves tag_id and skillId. The client does not send user_id.
 */
export function recordExamPracticeItem(args) {
  const run = sendExamPracticeItem(args);
  examItemTail = trackTail(examItemTail, run);
  return run;
}

async function sendExamPracticeItem({
  practiceMode,
  examId = null,
  examNumber,
  part,
  questionNumber,
  studentAnswer = '',
  pointsAwarded,
  pointsMax,
  session = null,
  section = null,
}) {
  if (part < 1 || part > 4) return { ok: true, skipped: true, reason: 'outside-ruoe' };
  const userId = await getSessionUserId();
  if (!userId) return { ok: true, skipped: true, reason: 'guest' };
  const attemptId = attemptForExam({ userId, practiceMode, examNumber, part, session, section });
  if (!attemptId) return { ok: true, skipped: true, reason: 'no-attempt' };
  const dedupe = `${attemptId}:exam:${examNumber}:${part}:${questionNumber}`;
  if (!claimSend(dedupe)) return { ok: true, duplicate: true };
  const result = await postItems([{
    source: 'exam_practice',
    practiceMode,
    attemptId,
    examId,
    examNumber,
    part,
    questionNumber,
    studentAnswer,
    pointsAwarded,
    pointsMax,
  }]);
  if (!result.ok) releaseSend(dedupe);
  return result;
}

/** Record every item evaluated when an exam-mode section finishes. */
export async function recordExamModeEvaluations({
  examId = null,
  examNumber,
  evaluations,
  session = null,
  section = null,
}) {
  const userId = await getSessionUserId();
  if (!userId) return { ok: true, skipped: true, reason: 'guest' };
  const items = [];
  for (const evaluation of evaluations || []) {
    if (evaluation.part < 1 || evaluation.part > 4) continue;
    const attemptId = attemptForExam({
      userId,
      practiceMode: 'exam_mode',
      examNumber,
      part: evaluation.part,
      session,
      section,
    });
    if (!attemptId) continue;
    const dedupe = `${attemptId}:exam:${examNumber}:${evaluation.part}:${evaluation.questionNumber}`;
    if (!claimSend(dedupe)) continue;
    items.push({
      source: 'exam_practice',
      practiceMode: 'exam_mode',
      attemptId,
      examId,
      examNumber,
      part: evaluation.part,
      questionNumber: evaluation.questionNumber,
      studentAnswer: evaluation.studentAnswer,
      pointsAwarded: evaluation.pointsAwarded,
      pointsMax: evaluation.pointsMax,
    });
  }
  if (!items.length) return { ok: true, skipped: true, reason: 'empty' };
  const pending = postItems(items);
  examItemTail = trackTail(examItemTail, pending);
  const result = await pending;
  if (!result.ok) {
    for (const item of items) {
      releaseSend(`${item.attemptId}:exam:${item.examNumber}:${item.part}:${item.questionNumber}`);
    }
    return result;
  }

  const byPart = new Map();
  for (const item of items) {
    if (!byPart.has(item.part)) byPart.set(item.part, []);
    byPart.get(item.part).push(item);
  }
  for (const [part, partItems] of byPart) {
    const questions = new Set(partItems.map((item) => item.questionNumber));
    const expected = expectedExamPartItems(part);
    if (!expected || questions.size < expected) continue;
    await postCompletion({
      source: 'exam_practice',
      attemptId: partItems[0].attemptId,
      examNumber,
      part,
    });
  }
  return result;
}

export function startNewSkillPracticeAttempt({ userId, examNumber, part }) {
  const storage = browserStorage();
  if (!storage || !userId) return null;
  return startNewLearningAttempt({
    storage,
    storageKey: learningAttemptStorageKey({
      userId,
      source: 'exam_practice',
      practiceMode: 'skill_practice',
      scope: skillPracticeAttemptScope(examNumber, part),
    }),
  });
}

export function startNewTrainingAttempt({ userId, exerciseId, skillId = '' }) {
  const storage = browserStorage();
  if (!storage || !userId || !exerciseId) return null;
  return startNewLearningAttempt({
    storage,
    storageKey: learningAttemptStorageKey({
      userId,
      source: 'training',
      practiceMode: 'training',
      scope: trainingAttemptScope(exerciseId, skillId),
    }),
  });
}

export function currentTrainingAttemptId({ userId, exerciseId, skillId = '' }) {
  const storage = browserStorage();
  if (!storage || !userId || !exerciseId) return null;
  return resolveLearningAttemptId({
    storage,
    storageKey: learningAttemptStorageKey({
      userId,
      source: 'training',
      practiceMode: 'training',
      scope: trainingAttemptScope(exerciseId, skillId),
    }),
  });
}

/** Authenticated read of the signed-in student's own rows. No user id is sent. */
export async function readLearningPilotAccess(accessToken) {
  if (!accessToken) return 'disabled';
  try {
    const response = await fetch('/api/learning/pilot-access', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload || typeof payload.enabled !== 'boolean') return 'failed';
    return payload.enabled ? 'enabled' : 'disabled';
  } catch {
    return 'failed';
  }
}

export async function loadLearningPilotAccess(accessToken) {
  return (await readLearningPilotAccess(accessToken)) === 'enabled';
}

export async function loadOwnLearningItemResults(accessToken) {
  if (!accessToken) return { rows: [], completions: [], tableMissing: false, pilotDisabled: false, failed: false };
  const result = await completeLearningResultRequest(async () => {
    const response = await fetch('/api/learning/item-results', {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    });
    const payload = await response.json().catch(() => null);
    return normalizeLearningRead(response.status, payload);
  });
  if (!result || !Array.isArray(result.rows)) {
    return { rows: [], completions: [], tableMissing: false, pilotDisabled: false, failed: true };
  }
  return result;
}

/** Same missions and Mastery Score for Training and Error Analytics. */
export async function loadLearningProgress(accessToken) {
  const empty = { missions: null, mastery: null, diagnosis: null };
  if (!accessToken) return { access: 'failed', ...empty };
  const read = await loadOwnLearningItemResults(accessToken);
  if (read.failed || read.tableMissing || read.pilotDisabled) return { access: 'failed', ...empty };
  const contract = buildLearningAnalyticsContract(read.rows || [], {
    completions: read.completions || [],
    tableMissing: false,
  });
  return {
    access: 'ready',
    missions: contract.missionsForTheWeek,
    mastery: contract.mastery,
    diagnosis: contract.diagnosis,
  };
}

async function postCompletion(body) {
  const key = completionKey(body);
  if (acceptedCompletions.has(key)) return { ok: true, duplicate: true };
  const result = await completeLearningResultRequest(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) return { ok: true, skipped: true, reason: 'guest' };
    const response = await fetch('/api/learning/attempt-completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return { ok: false, error: payload.error || 'request-failed' };
    return { ok: true, ...payload };
  });
  if (result?.ok) acceptedCompletions.add(key);
  return result || { ok: false, error: 'request-failed' };
}

/** Record a finished Exam Practice part. Item writes already in flight are awaited first. */
export async function recordExamPartCompletion({
  practiceMode,
  examNumber,
  part,
  session = null,
  section = null,
}) {
  return settleBefore(examItemTail, async () => {
    const userId = await getSessionUserId();
    if (!userId) return { ok: true, skipped: true, reason: 'guest' };
    const attemptId = attemptForExam({ userId, practiceMode, examNumber, part, session, section });
    if (!attemptId) return { ok: true, skipped: true, reason: 'no-attempt' };
    return postCompletion({
      source: 'exam_practice',
      attemptId,
      examNumber,
      part,
    });
  });
}

/** Record a finished Training set. Item writes already in flight are awaited first. */
export async function recordTrainingSetCompletion({
  userId,
  exerciseId,
  skillId = '',
  sessionSize = null,
  itemKeys = [],
}) {
  if (!userId || !exerciseId) return { ok: true, skipped: true, reason: 'guest' };
  return settleBefore(trainingItemTail, async () => {
    const attemptId = currentTrainingAttemptId({ userId, exerciseId, skillId });
    if (!attemptId) return { ok: true, skipped: true, reason: 'no-attempt' };
    const result = await postCompletion({
      source: 'training',
      attemptId,
      exerciseId,
      skillId,
      sessionSize,
      itemKeys,
    });
    if (result?.ok) {
      try {
        const { recordTrainingActivityAttempt } = await import('@/utils/recordLearnerActivityAttempt');
        await recordTrainingActivityAttempt({
          attemptId,
          exerciseId,
          skillId,
          title: exerciseId,
        });
      } catch {
        /* Profile history can still read the completion row. */
      }
    }
    return result;
  });
}

/** Send one Training item that already has an approved skillId. */
export function postTrainingItemResult(fields) {
  const run = sendTrainingItemResult(fields);
  trainingItemTail = trackTail(trainingItemTail, run);
  return run;
}

async function sendTrainingItemResult(fields) {
  const dedupe = `${fields.attemptId}:training:${fields.itemKey}`;
  if (!claimSend(dedupe)) return { ok: true, duplicate: true };
  const result = await postItems([fields]);
  if (!result.ok) releaseSend(dedupe);
  return result;
}
