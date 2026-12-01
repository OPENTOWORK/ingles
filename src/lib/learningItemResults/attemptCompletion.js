import { GAP_FILL_EXERCISES } from '@/data/trainingGapFillContent';
import { TRAINING_PDF_JOURNEYS } from '@/data/trainingPdfItemIndex';
import { pilotJourneyKeys } from '@/data/trainingPilotSets';
import { expectedExamPartItems } from '@/lib/learningItemResults/examPartSize';
import { filterItemsForTrainingSkill } from '@/lib/trainingItemSkills';

const SAMPLED_SESSION_SIZES = new Set([10, 20]);

export function trainingJourneyPool(exerciseId, skillId = '') {
  const pilot = pilotJourneyKeys(exerciseId, skillId);
  if (pilot !== null) return pilot;
  const pdf = TRAINING_PDF_JOURNEYS[exerciseId];
  if (pdf) return skillId && skillId !== pdf.skillId ? [] : pdf.itemKeys;
  const exercise = Object.values(GAP_FILL_EXERCISES).find((entry) => entry?.exerciseId === exerciseId);
  if (!exercise) return [];
  return filterItemsForTrainingSkill(exercise.items, skillId || '', { exerciseId })
    .map((item) => item.itemId || item.id)
    .filter(Boolean);
}

/** Exam Mode can store several parts under one attempt id. Count only the requested part. */
export function rowsForAttemptCompletion(rows, { source, part } = {}) {
  const list = Array.isArray(rows) ? rows : [];
  if (source !== 'exam_practice') return list;
  return list.filter((row) => Number(row.part) === Number(part));
}

function uniqueKeys(values) {
  return [...new Set((Array.isArray(values) ? values : []).map((value) => String(value || '')).filter(Boolean))];
}

function assessTrainingJourney({ exerciseId, skillId, sessionSize, itemKeys, recordedKeys }) {
  const pool = trainingJourneyPool(exerciseId, skillId);
  const allowed = new Set(pool);
  const declared = uniqueKeys(itemKeys);
  const recorded = uniqueKeys(recordedKeys);
  const size = Number(sessionSize);
  const inPool = declared.length > 0 && declared.every((key) => allowed.has(key));
  const fullJourney = declared.length === pool.length;
  const sampledJourney = SAMPLED_SESSION_SIZES.has(size)
    && declared.length === Math.min(size, pool.length);
  if (!inPool || (!fullJourney && !sampledJourney)) {
    return { ok: false, reason: 'incomplete-attempt', expected: pool.length };
  }
  const same = recorded.length === declared.length && declared.every((key) => recorded.includes(key));
  if (!same) return { ok: false, reason: 'incomplete-attempt', expected: declared.length };
  return { ok: true, expected: declared.length };
}

/**
 * A single evaluated item is not a completed attempt.
 * Exam Practice must cover the whole part.
 * Training must cover exactly the questions shown on that journey.
 */
export function assessAttemptCompletion({
  source,
  part = null,
  exerciseId = null,
  skillId = '',
  sessionSize = null,
  itemKeys = null,
  recordedKeys = null,
  evaluatedItemCount = 0,
} = {}) {
  if (source === 'training') {
    return assessTrainingJourney({ exerciseId, skillId, sessionSize, itemKeys, recordedKeys });
  }
  if (source !== 'exam_practice') {
    return { ok: false, reason: 'incomplete-attempt', expected: null };
  }
  const expected = expectedExamPartItems(part);
  const count = Math.max(0, Number(evaluatedItemCount) || 0);
  if (!expected || count < expected) {
    return { ok: false, reason: 'incomplete-attempt', expected };
  }
  return { ok: true, expected };
}
