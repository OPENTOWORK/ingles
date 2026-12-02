import { lookupTrainingItem as lookupIndexedTrainingItem } from '@/data/trainingItemSkillIndex';
import { TRAINING_PDF_ITEMS } from '@/data/trainingPdfItemIndex';
import { lookupPilotTrainingItem } from '@/data/trainingPilotSets';

function lookupTrainingItem(itemKey) {
  const key = String(itemKey || '').trim();
  return lookupPilotTrainingItem(key) || TRAINING_PDF_ITEMS[key] || lookupIndexedTrainingItem(key);
}
import { isLearningAttemptId } from '@/lib/learningItemResults/attemptId';
import {
  getRuoeAnalyticalItem,
  getRuoeAnalyticalItemByQuestion,
} from '@/lib/ruoeErrorAnalytics/reader';
import { isCanonicalRuoeSkillId } from '@/lib/ruoeErrorAnalytics/taxonomy';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cleanText(value, max = 2000) {
  const text = String(value ?? '').trim();
  if (!text) return null;
  return text.slice(0, max);
}

function optionalUuid(value) {
  const text = String(value || '').trim();
  if (!text) return null;
  return UUID_PATTERN.test(text) ? text : null;
}

function wholeNumber(value) {
  const number = Number(value);
  return Number.isInteger(number) ? number : null;
}

/**
 * Part 4 keeps 0, 1 or 2 out of 2.
 * Only 2/2 is a correct item. 1/2 stays an incorrect partial.
 */
export function interpretItemPoints(part, pointsAwarded, pointsMax) {
  const awarded = wholeNumber(pointsAwarded);
  const max = wholeNumber(pointsMax);
  if (awarded == null || max == null) return null;
  if (Number(part) === 4) {
    if (max !== 2 || awarded < 0 || awarded > 2) return null;
    return { pointsAwarded: awarded, pointsMax: 2, isCorrect: awarded === 2 };
  }
  if (max !== 1 || (awarded !== 0 && awarded !== 1)) return null;
  return { pointsAwarded: awarded, pointsMax: 1, isCorrect: awarded === 1 };
}

export function interpretTrainingPoints(pointsAwarded, pointsMax) {
  const awarded = wholeNumber(pointsAwarded);
  const max = wholeNumber(pointsMax);
  if (awarded == null || max == null || max < 1 || awarded < 0 || awarded > max) return null;
  return { pointsAwarded: awarded, pointsMax: max, isCorrect: awarded === max };
}

function fail(error) {
  return { ok: false, error };
}

function examItemFromBody(body) {
  const byQuestion = getRuoeAnalyticalItemByQuestion(body.examNumber, body.part, body.questionNumber);
  const byTag = body.tagId ? getRuoeAnalyticalItem(body.tagId) : null;
  if (body.tagId && !byTag) return null;
  if (byTag && byQuestion && byTag.tagId !== byQuestion.tagId) return null;
  return byTag || byQuestion;
}

function prepareExamPractice(userId, body) {
  if (body.practiceMode !== 'skill_practice' && body.practiceMode !== 'exam_mode') {
    return fail('invalid-practice-mode');
  }
  if (!isLearningAttemptId(body.attemptId)) return fail('invalid-attempt');
  const part = wholeNumber(body.part);
  const questionNumber = wholeNumber(body.questionNumber);
  const examNumber = wholeNumber(body.examNumber);
  if (!part || part < 1 || part > 4) return fail('invalid-part');
  if (!questionNumber || !examNumber || examNumber < 1 || examNumber > 20) return fail('invalid-question');

  const item = examItemFromBody({ ...body, part, questionNumber, examNumber });
  if (!item?.tagId || !item.training?.skillId || !item.training?.examTag) return fail('unknown-tag');
  if (item.part !== part || item.item !== questionNumber || item.exam !== examNumber) {
    return fail('unknown-tag');
  }

  const points = interpretItemPoints(part, body.pointsAwarded, body.pointsMax);
  if (!points) return fail('invalid-points');

  const examId = body.examId ? optionalUuid(body.examId) : null;
  if (body.examId && !examId) return fail('invalid-exam');

  return {
    ok: true,
    row: {
      user_id: userId,
      source: 'exam_practice',
      practice_mode: body.practiceMode,
      attempt_id: body.attemptId,
      item_key: item.tagId,
      exam_id: examId,
      exam_number: item.exam,
      live_question_uuid: item.liveQuestionUuid,
      part: item.part,
      question_number: item.item,
      item_index: item.relativeItem,
      tag_id: item.tagId,
      exam_tag: item.training.examTag,
      skill_id: item.training.skillId,
      exercise_id: null,
      set_id: null,
      is_correct: points.isCorrect,
      points_awarded: points.pointsAwarded,
      points_max: points.pointsMax,
      student_answer: cleanText(body.studentAnswer),
      accepted_answer: item.acceptedAnswers.join(' | '),
    },
  };
}

function prepareTraining(userId, body) {
  if (body.practiceMode !== 'training') return fail('invalid-practice-mode');
  if (!isLearningAttemptId(body.attemptId)) return fail('invalid-attempt');
  const itemKey = cleanText(body.itemKey, 200);
  if (!itemKey) return fail('missing-item');
  const canonical = lookupTrainingItem(itemKey);
  if (!canonical?.skillId) return fail('unknown-item');
  if (!isCanonicalRuoeSkillId(canonical.skillId)) return fail('unapproved-skill');
  const journeySkill = cleanText(body.journeySkill, 20);
  if (journeySkill && journeySkill !== canonical.skillId) return fail('outside-journey');
  const points = interpretTrainingPoints(body.pointsAwarded, body.pointsMax);
  if (!points) return fail('invalid-points');
  const studentAnswer = body.studentAnswer == null ? '' : String(formatStoredAnswer(body.studentAnswer));

  return {
    ok: true,
    row: {
      user_id: userId,
      source: 'training',
      practice_mode: 'training',
      attempt_id: body.attemptId,
      item_key: canonical.itemKey,
      exam_id: null,
      exam_number: null,
      live_question_uuid: null,
      part: null,
      question_number: null,
      item_index: null,
      tag_id: null,
      exam_tag: null,
      skill_id: canonical.skillId,
      exercise_id: canonical.exerciseId,
      set_id: canonical.setId,
      is_correct: points.isCorrect,
      points_awarded: points.pointsAwarded,
      points_max: points.pointsMax,
      student_answer: studentAnswer,
      accepted_answer: cleanText(body.acceptedAnswer),
    },
  };
}

function formatStoredAnswer(value) {
  if (typeof value === 'string') return value.trim().slice(0, 2000);
  if (typeof value !== 'object') return String(value).trim().slice(0, 2000);
  return Object.keys(value)
    .sort()
    .map((key) => String(value[key] ?? '').trim())
    .filter(Boolean)
    .join(' | ')
    .slice(0, 2000);
}

/**
 * Build one result row from the session user and the catalog.
 * user_id, skill_id and is_correct from the client are not trusted.
 */
export function prepareLearningItemResult({ userId, body }) {
  if (!optionalUuid(userId)) return fail('unauthenticated');
  if (!body || typeof body !== 'object') return fail('invalid-body');
  if (body.source === 'exam_practice') return prepareExamPractice(userId, body);
  if (body.source === 'training') return prepareTraining(userId, body);
  return fail('invalid-source');
}

export function resultIdentity(row) {
  return `${row.user_id}\0${row.source}\0${row.attempt_id}\0${row.item_key}`;
}

/** First write wins. A repeated Check does not change the stored result. */
export function insertIntoResultStore(store, row) {
  const key = resultIdentity(row);
  const existing = store.get(key);
  if (existing) return { ok: true, duplicate: true, id: existing.id };
  const saved = { ...row, id: row.id || crypto.randomUUID(), answered_at: row.answered_at || new Date().toISOString() };
  store.set(key, saved);
  return { ok: true, created: true, id: saved.id };
}
