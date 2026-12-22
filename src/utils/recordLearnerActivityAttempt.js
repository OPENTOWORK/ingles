import { supabase } from '@/utils/supabaseClient';
import {
  createLearningAttemptId,
  isLearningAttemptId,
  learningAttemptStorageKey,
  resolveLearningAttemptId,
  skillPracticeAttemptScope,
  startNewLearningAttempt,
} from '@/lib/learningItemResults/attemptId';
import { LEVELS_SCORE_SOURCE } from '@/utils/levelsScoreSource';
import {
  ACTIVITY_TYPES,
  SCORE_STATUS,
  examSlotFromName,
  resourceKeyForPaper,
  resourceKeyForPart,
  skillForPart,
} from '@/lib/learnerActivityResults';

function browserStorage() {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage;
}

export function resolveSkillPracticeAttemptId({ userId, examSlot, partNumber, startNew = false }) {
  const storage = browserStorage();
  if (!storage || !userId || !examSlot || !partNumber) {
    return createLearningAttemptId();
  }
  const storageKey = learningAttemptStorageKey({
    userId,
    source: 'exam_practice',
    practiceMode: 'skill_practice',
    scope: skillPracticeAttemptScope(examSlot, partNumber),
  });
  if (startNew) return startNewLearningAttempt({ storage, storageKey });
  return resolveLearningAttemptId({ storage, storageKey });
}

export async function preservePreviousPartAttempt({
  examId,
  examSlot = null,
  partNumber,
  levelSlug = 'b2',
  scoreSource = LEVELS_SCORE_SOURCE.SKILL_PRACTICE,
}) {
  if (!examId || !partNumber) return { ok: true, skipped: true };
  const section = skillForPart(partNumber, levelSlug);
  return postAttempt({
    preservePrevious: true,
    resourceKey: resourceKeyForPart({ examId, partNumber, scoreSource }),
    activityType: scoreSource === LEVELS_SCORE_SOURCE.EXAM_MODE
      ? ACTIVITY_TYPES.PAPER_PART
      : ACTIVITY_TYPES.STANDALONE_PART,
    levelSlug,
    section,
    examId,
    examSlot,
    partNumber,
    scoreSource,
  });
}

async function postAttempt(body) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData?.session?.access_token;
  if (!token) return { ok: true, skipped: true, reason: 'guest' };
  try {
    const response = await fetch('/api/profile/activity-attempts', {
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
  } catch (error) {
    return { ok: false, error: error?.message || 'request-failed' };
  }
}

function scoreStatusFromPoints(awarded, max) {
  if (awarded == null || max == null || !(Number(max) > 0)) return SCORE_STATUS.MISSING;
  return SCORE_STATUS.FINAL;
}

export async function recordStandalonePartAttempt({
  userId,
  attemptId,
  examId,
  examName = '',
  examSlot = null,
  partNumber,
  levelSlug = 'b2',
  pointsAwarded,
  pointsMax,
  completedAt = new Date().toISOString(),
}) {
  const resolvedAttempt = isLearningAttemptId(attemptId)
    ? attemptId
    : resolveSkillPracticeAttemptId({ userId, examSlot, partNumber });
  const section = skillForPart(partNumber, levelSlug);
  return postAttempt({
    attemptId: resolvedAttempt,
    activityType: ACTIVITY_TYPES.STANDALONE_PART,
    resourceKey: resourceKeyForPart({
      examId,
      partNumber,
      scoreSource: LEVELS_SCORE_SOURCE.SKILL_PRACTICE,
    }),
    levelSlug,
    section,
    examId,
    examSlot: examSlot || examSlotFromName(examName),
    partNumber,
    scoreSource: LEVELS_SCORE_SOURCE.SKILL_PRACTICE,
    pointsAwarded,
    pointsMax,
    scoreStatus: scoreStatusFromPoints(pointsAwarded, pointsMax),
    completedAt,
  });
}

export async function recordPaperPartAttempt({
  attemptId,
  parentAttemptId,
  examId,
  examName = '',
  examSlot = null,
  partNumber,
  levelSlug = 'b2',
  pointsAwarded,
  pointsMax,
  completedAt = new Date().toISOString(),
}) {
  if (!isLearningAttemptId(attemptId)) return { ok: true, skipped: true, reason: 'no-attempt' };
  const section = skillForPart(partNumber, levelSlug);
  return postAttempt({
    attemptId,
    parentAttemptId,
    activityType: ACTIVITY_TYPES.PAPER_PART,
    resourceKey: resourceKeyForPart({
      examId,
      partNumber,
      scoreSource: LEVELS_SCORE_SOURCE.EXAM_MODE,
    }),
    levelSlug,
    section,
    examId,
    examSlot: examSlot || examSlotFromName(examName),
    partNumber,
    scoreSource: LEVELS_SCORE_SOURCE.EXAM_MODE,
    pointsAwarded,
    pointsMax,
    scoreStatus: scoreStatusFromPoints(pointsAwarded, pointsMax),
    completedAt,
  });
}

export async function recordFullPaperAttempt({
  attemptId,
  examId,
  examName = '',
  examSlot = null,
  section,
  levelSlug = 'b2',
  pointsAwarded,
  pointsMax,
  completedAt = new Date().toISOString(),
}) {
  if (!isLearningAttemptId(attemptId) || !section) {
    return { ok: true, skipped: true, reason: 'no-attempt' };
  }
  return postAttempt({
    attemptId,
    activityType: ACTIVITY_TYPES.FULL_PAPER,
    resourceKey: resourceKeyForPaper({
      examId,
      section,
      scoreSource: LEVELS_SCORE_SOURCE.EXAM_MODE,
    }),
    levelSlug,
    section,
    examId,
    examSlot: examSlot || examSlotFromName(examName),
    scoreSource: LEVELS_SCORE_SOURCE.EXAM_MODE,
    pointsAwarded,
    pointsMax,
    scoreStatus: scoreStatusFromPoints(pointsAwarded, pointsMax),
    completedAt,
  });
}

export async function recordTrainingActivityAttempt({
  attemptId,
  exerciseId,
  skillId = '',
  title = '',
  pointsAwarded,
  pointsMax,
  completedAt = new Date().toISOString(),
}) {
  if (!isLearningAttemptId(attemptId) || !exerciseId) {
    return { ok: true, skipped: true, reason: 'no-attempt' };
  }
  const skill = String(skillId || '').trim();
  return postAttempt({
    attemptId,
    activityType: ACTIVITY_TYPES.TRAINING,
    resourceKey: skill ? `exercise:${exerciseId}:skill:${skill}` : `exercise:${exerciseId}`,
    scoreSource: 'training',
    pointsAwarded,
    pointsMax,
    scoreStatus: scoreStatusFromPoints(pointsAwarded, pointsMax),
    title: title || exerciseId,
    completedAt,
  });
}
