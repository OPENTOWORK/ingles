import { currentTrainingAttemptId, postTrainingItemResult } from '@/lib/learningItemResults/client';
import { isCanonicalRuoeSkillId } from '@/lib/ruoeErrorAnalytics/taxonomy';

const LEVEL_PATH = /(?:^|\/)level-\d+|\/training\/level-/i;

function formatAnswer(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value !== 'object') return String(value);
  return Object.keys(value)
    .sort()
    .map((key) => String(value[key] ?? '').trim())
    .filter(Boolean)
    .join(' | ');
}

/**
 * The server resolves skillId from the item index.
 * A caller may pass the evaluated item's skillId. A level path or the skill that opened
 * the page is not a source, and a missing item skill is not invented here.
 */
export function approvedTrainingSkillId(skillId) {
  const value = String(skillId || '').trim();
  if (!value || LEVEL_PATH.test(value)) return null;
  return isCanonicalRuoeSkillId(value) ? value : null;
}

export async function recordTrainingItemResult({
  userId = null,
  skillId = null,
  journeySkill = null,
  exerciseId = null,
  setId = null,
  itemKey = null,
  studentAnswer = '',
  acceptedAnswer = null,
  pointsAwarded,
  pointsMax,
  attemptId = null,
}) {
  if (!userId) return { ok: true, skipped: true, reason: 'guest' };
  if (!itemKey) return { ok: true, skipped: true, reason: 'missing-item' };
  const resolvedAttempt = attemptId || currentTrainingAttemptId({ userId, exerciseId, skillId: journeySkill });
  if (!resolvedAttempt) return { ok: true, skipped: true, reason: 'no-attempt' };
  const hintedSkill = approvedTrainingSkillId(skillId);
  const hintedJourney = approvedTrainingSkillId(journeySkill);

  try {
    return await postTrainingItemResult({
      source: 'training',
      practiceMode: 'training',
      attemptId: resolvedAttempt,
      skillId: hintedSkill,
      exerciseId,
      setId: setId || exerciseId,
      journeySkill: hintedJourney,
      itemKey,
      studentAnswer: formatAnswer(studentAnswer),
      acceptedAnswer,
      pointsAwarded,
      pointsMax,
    });
  } catch {
    return { ok: false, error: 'request-failed' };
  }
}
