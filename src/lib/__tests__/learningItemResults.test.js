import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  isLearningAttemptId,
  learningAttemptStorageKey,
  resolveLearningAttemptId,
  startNewLearningAttempt,
  trainingAttemptScope,
} from '@/lib/learningItemResults/attemptId.js';
import {
  insertIntoResultStore,
  interpretItemPoints,
  prepareLearningItemResult,
} from '@/lib/learningItemResults/prepare.js';
import { buildLearningAnalyticsContract } from '@/lib/learningItemResults/readContract.js';
import {
  buildErrorAnalyticsDiagnosis,
  diagnosisDisplayText,
  diagnosisRecencyWeight,
  displayPercents,
  ERROR_ANALYTICS_EMPTY_MESSAGE,
} from '@/lib/learningItemResults/diagnosis.js';
import { learningReadScope, learningResultsSourceQuery, normalizeLearningRead, rowsForSessionUser } from '@/lib/learningItemResults/readScope.js';
import {
  buildWeeklyMissions,
  missionsDisplayText,
  MISSIONS_INSUFFICIENT,
  MISSIONS_NO_RESULTS,
  weekWindow,
} from '@/lib/learningItemResults/missions.js';
import { assessAttemptCompletion, rowsForAttemptCompletion, trainingJourneyPool } from '@/lib/learningItemResults/attemptCompletion.js';
import { completeLearningResultRequest, settleBefore } from '@/lib/learningItemResults/client.js';
import { mergeLearningResultRows } from '@/lib/learningItemResults/readScope.js';
import {
  buildMastery,
  MASTERY_BUILDING_MESSAGE,
  MASTERY_BUILDING_TITLE,
  MASTERY_PLAIN_IMAGE,
  masteryDisplayImage,
  rankForScore,
  truncateDisplayScore,
} from '@/lib/learningItemResults/mastery.js';
import { madridDayKey, shiftMadridDay, streakFromCompletions, streakPercent } from '@/lib/learningItemResults/streak.js';
import { approvedTrainingSkillId, recordTrainingItemResult } from '@/lib/learningItemResults/trainingAdapter.js';
import { lookupTrainingItem } from '@/data/trainingItemSkillIndex.js';
import { filterItemsForTrainingSkill } from '@/lib/trainingItemSkills.js';
import { GAP_FILL_EXERCISES } from '@/data/trainingGapFillContent.js';
import { gapFillSetsMissingApprovedSkill } from '@/lib/learningItemResults/trainingCoverage.js';
import { collectRuoePartEvaluations } from '@/utils/examModeGradeAnswers.js';
import { getRuoeAnalyticalItemByQuestion } from '@/lib/ruoeErrorAnalytics/reader.js';
import { RUOE_EXERCISES_COMING_SOON, RUOE_PRACTISE_SKILL_LABEL } from '@/lib/ruoeErrorAnalytics/trainingRoutes.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const USER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const ATTEMPT = '33333333-3333-4333-8333-333333333333';
const ATTEMPT_TWO = '44444444-4444-4444-8444-444444444444';

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
    data,
  };
}

function trainingBody(overrides = {}) {
  return {
    source: 'training',
    practiceMode: 'training',
    attemptId: ATTEMPT,
    itemKey: 'b2-basic-03-q01',
    skillId: 'WH',
    exerciseId: 'b2-basic-03',
    setId: 'b2-basic-03',
    pointsAwarded: 0,
    pointsMax: 1,
    studentAnswer: 'walked',
    user_id: OTHER,
    ...overrides,
  };
}

function examBody(overrides = {}) {
  return {
    source: 'exam_practice',
    practiceMode: 'skill_practice',
    attemptId: ATTEMPT,
    examNumber: 20,
    part: 2,
    questionNumber: 14,
    studentAnswer: 'but',
    pointsAwarded: 1,
    pointsMax: 1,
    user_id: OTHER,
    skillId: 'ZZ',
    is_correct: false,
    ...overrides,
  };
}

describe('learning item results', () => {
  it('stores one row for but|yet and keeps the first result of an attempt', () => {
    const item = getRuoeAnalyticalItemByQuestion(20, 2, 14);
    assert.equal(item.tagId, 'EX020P206LN');
    assert.deepEqual(item.acceptedAnswers, ['but', 'yet']);

    const first = prepareLearningItemResult({ userId: USER, body: examBody() });
    const sameItem = prepareLearningItemResult({
      userId: USER,
      body: examBody({ studentAnswer: 'yet', pointsAwarded: 0, is_correct: true }),
    });
    assert.equal(first.ok, true);
    assert.equal(first.row.item_key, 'EX020P206LN');
    assert.equal(sameItem.row.item_key, first.row.item_key);
    assert.equal(first.row.accepted_answer, 'but | yet');
    assert.equal(first.row.user_id, USER);
    assert.equal(first.row.skill_id, item.training.skillId);
    assert.equal(first.row.exam_tag, 'LN');
    assert.notEqual(first.row.skill_id, 'ZZ');

    const store = new Map();
    const created = insertIntoResultStore(store, first.row);
    const duplicate = insertIntoResultStore(store, { ...sameItem.row, is_correct: false, points_awarded: 0 });
    assert.equal(created.created, true);
    assert.equal(duplicate.duplicate, true);
    assert.equal(store.size, 1);
    assert.equal(store.get([...store.keys()][0]).is_correct, true);
    assert.equal(store.get([...store.keys()][0]).student_answer, 'but');

    const nextAttempt = prepareLearningItemResult({
      userId: USER,
      body: examBody({ attemptId: ATTEMPT_TWO, studentAnswer: 'although', pointsAwarded: 0 }),
    });
    insertIntoResultStore(store, nextAttempt.row);
    assert.equal(store.size, 2);
  });

  it('rejects an unknown tag and keeps part 4 points', () => {
    const missing = prepareLearningItemResult({
      userId: USER,
      body: examBody({ questionNumber: 99 }),
    });
    assert.equal(missing.ok, false);
    assert.equal(missing.error, 'unknown-tag');

    const part4 = getRuoeAnalyticalItemByQuestion(1, 4, 25);
    for (const awarded of [0, 1, 2]) {
      const prepared = prepareLearningItemResult({
        userId: USER,
        body: examBody({
          examNumber: 1,
          part: 4,
          questionNumber: 25,
          pointsAwarded: awarded,
          pointsMax: 2,
          studentAnswer: 'a transformed sentence',
          is_correct: awarded === 0,
        }),
      });
      assert.equal(prepared.ok, true);
      assert.equal(prepared.row.points_awarded, awarded);
      assert.equal(prepared.row.points_max, 2);
      assert.equal(prepared.row.is_correct, awarded === 2);
      assert.equal(prepared.row.skill_id, part4.training.skillId);
      assert.equal(prepared.row.item_key, part4.tagId);
    }
    assert.equal(interpretItemPoints(4, 1, 1), null);
  });

  it('does not let the client choose another user or an invented training skill', () => {
    const guest = prepareLearningItemResult({ userId: null, body: examBody() });
    assert.equal(guest.error, 'unauthenticated');

    const levelOnly = prepareLearningItemResult({
      userId: USER,
      body: {
        source: 'training',
        practiceMode: 'training',
        attemptId: ATTEMPT,
        levelNumber: 3,
        levelPath: '/training/level-3/',
        exerciseId: 'b2-basic-01',
        itemKey: 'b2-basic-01-q01',
        pointsAwarded: 1,
        pointsMax: 1,
        user_id: OTHER,
      },
    });
    assert.equal(levelOnly.ok, true);
    assert.equal(levelOnly.row.user_id, USER);
    assert.equal(levelOnly.row.skill_id, 'VB');
    assert.equal(levelOnly.row.exercise_id, 'b2-basic-01');
    assert.notEqual(levelOnly.row.skill_id, 'level-3');

    for (const skillId of ['use-of-english', 'MD', 'level-1', '/training/level-2/']) {
      assert.equal(approvedTrainingSkillId(skillId), null);
    }
    assert.equal(approvedTrainingSkillId('NN'), 'NN');

    const invented = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'future-nouns-q01', skillId: 'NN', exerciseId: 'future-nouns' }),
    });
    assert.equal(invented.ok, false);
    assert.equal(invented.error, 'unknown-item');
  });

  it('records the canonical skill of each training item', () => {
    const past = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'b2-basic-03-q01', skillId: 'VB', exerciseId: 'opened-as-vb', pointsAwarded: 1 }),
    });
    assert.equal(past.ok, true);
    assert.equal(past.row.skill_id, 'PP');
    assert.equal(past.row.exercise_id, 'b2-basic-03');
    assert.equal(past.row.set_id, 'b2-basic-03');
    assert.equal(past.row.user_id, USER);
    assert.equal(past.row.source, 'training');
    assert.equal(past.row.practice_mode, 'training');
    assert.equal(past.row.is_correct, true);
    assert.equal(past.row.points_awarded, 1);
    assert.equal(past.row.points_max, 1);
    assert.notEqual(past.row.skill_id, 'VB');

    const relative = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'b2-basic-24-q01', skillId: 'LN', pointsAwarded: 1 }),
    });
    const contrast = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'b2-basic-24-q02', skillId: 'WH', pointsAwarded: 0, studentAnswer: 'and' }),
    });
    assert.equal(relative.row.skill_id, 'WH');
    assert.equal(contrast.row.skill_id, 'LN');
    assert.equal(contrast.row.exercise_id, 'b2-basic-24');
    assert.equal(lookupTrainingItem('b2-basic-25-q05').skillId, 'NN');

    const noun = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'b2-basic-25-q05', skillId: 'VB', pointsAwarded: 1, studentAnswer: 'are' }),
    });
    assert.equal(noun.row.skill_id, 'NN');

    const blank = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'b2-basic-03-q01', studentAnswer: '', pointsAwarded: 0 }),
    });
    assert.equal(blank.row.points_awarded, 0);
    assert.equal(blank.row.points_max, 1);
    assert.equal(blank.row.is_correct, false);
    assert.equal(blank.row.student_answer, '');

    const store = new Map();
    const saved = insertIntoResultStore(store, past.row);
    const repeated = insertIntoResultStore(store, {
      ...past.row,
      points_awarded: 0,
      is_correct: false,
      student_answer: 'changed',
    });
    assert.equal(saved.created, true);
    assert.equal(repeated.duplicate, true);
    assert.equal(store.size, 1);
    assert.equal([...store.values()][0].points_awarded, 1);
    assert.equal([...store.values()][0].student_answer, past.row.student_answer);
    assert.ok([...store.values()][0].answered_at);

    const next = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'b2-basic-03-q01', attemptId: ATTEMPT_TWO, pointsAwarded: 0 }),
    });
    insertIntoResultStore(store, next.row);
    assert.equal(store.size, 2);
  });

  it('rejects an unknown training item and an item with no approved skill', () => {
    const missing = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'not-a-real-item', skillId: 'PP' }),
    });
    assert.equal(missing.ok, false);
    assert.equal(missing.error, 'unknown-item');
    assert.equal(lookupTrainingItem('b2-basic-01-t42'), null);
    const unassigned = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({ itemKey: 'b2-basic-01-t42', skillId: 'CD' }),
    });
    assert.equal(unassigned.ok, false);
  });

  it('keeps one training attempt across reload and replaces it on try again', () => {
    const storage = memoryStorage();
    const storageKey = learningAttemptStorageKey({
      userId: USER,
      source: 'training',
      practiceMode: 'training',
      scope: trainingAttemptScope('b2-basic-24'),
    });
    const opened = resolveLearningAttemptId({ storage, storageKey });
    const reloaded = resolveLearningAttemptId({ storage, storageKey });
    assert.equal(opened, reloaded);
    const repeated = startNewLearningAttempt({ storage, storageKey });
    assert.notEqual(repeated, opened);
    assert.equal(storage.getItem(storageKey), repeated);
  });

  it('does not record a hidden mixed-set item, a guest, or a failed request', async () => {
    const combining = GAP_FILL_EXERCISES['b2|use-of-english|basico|24'].items;
    const presented = filterItemsForTrainingSkill(combining, 'WH', {
      exerciseId: 'b2-basic-24',
      topic: 'Sentence combining',
    });
    assert.ok(presented.some((item) => item.itemId === 'b2-basic-24-q01'));
    assert.equal(presented.some((item) => item.itemId === 'b2-basic-24-q02'), false);
    assert.equal(presented.some((item) => item.skillId === 'LN'), false);

    const guest = await recordTrainingItemResult({
      userId: null,
      itemKey: 'b2-basic-24-q02',
      skillId: 'WH',
      pointsAwarded: 0,
      pointsMax: 1,
    });
    assert.equal(guest.skipped, true);
    assert.equal(guest.reason, 'guest');

    const failed = await completeLearningResultRequest(() => {
      throw new Error('network');
    });
    assert.equal(failed.ok, false);
    assert.equal(failed.error, 'request-failed');
  });

  it('keeps one open item and the three part 4 scores', () => {
    const key = (partId, questionNumber) => `${partId}::${questionNumber}`;
    const open = collectRuoePartEvaluations({
      part: 2,
      useOpen: true,
      openQuestionNumbers: [14],
      openChecks: { [key('part', 14)]: true },
      openInputs: { [key('part', 14)]: 'but' },
      getQuestionKey: key,
      partId: 'part',
    });
    assert.equal(open.length, 1);
    assert.equal(open[0].pointsAwarded, 1);
    assert.equal(open[0].pointsMax, 1);

    const grades = {
      [key('part', 25)]: { score: 0 },
      [key('part', 26)]: { score: 1 },
      [key('part', 27)]: { score: 2 },
    };
    const part4 = collectRuoePartEvaluations({
      part: 4,
      useOpen: true,
      usePart4V2Grading: true,
      openQuestionNumbers: [25, 26, 27],
      openGrades: grades,
      openInputs: {
        [key('part', 25)]: 'no',
        [key('part', 26)]: 'half',
        [key('part', 27)]: 'full',
      },
      getQuestionKey: key,
      partId: 'part',
    });
    assert.deepEqual(part4.map((row) => [row.pointsAwarded, row.pointsMax]), [[0, 2], [1, 2], [2, 2]]);
    assert.equal(collectRuoePartEvaluations({ part: 5, useOpen: true, openQuestionNumbers: [31] }).length, 0);
  });

  it('stores a UUID attempt and replaces it only for a new attempt', () => {
    const storage = memoryStorage();
    const storageKey = learningAttemptStorageKey({
      userId: USER,
      source: 'exam_practice',
      practiceMode: 'skill_practice',
      scope: 'exam:20:part:2',
    });
    const first = resolveLearningAttemptId({ storage, storageKey });
    const reloaded = resolveLearningAttemptId({ storage, storageKey });
    assert.equal(first, reloaded);
    assert.equal(isLearningAttemptId(first), true);
    assert.notEqual(storageKey, first);
    const fresh = startNewLearningAttempt({ storage, storageKey });
    assert.notEqual(fresh, first);
    assert.equal(storage.getItem(storageKey), fresh);
  });

  it('builds the screen contract from item rows', () => {
    const now = new Date('2026-11-27T18:00:00.000Z');
    const contract = buildLearningAnalyticsContract([
      row('NN', 'exam_practice', 2, 2, true, '2026-11-27T12:00:00.000Z', 'EX001P101NN'),
      row('NN', 'exam_practice', 1, 2, false, '2026-11-27T12:05:00.000Z', 'EX001P102NN'),
      row('NN', 'exam_practice', 0, 2, false, '2026-11-20T12:00:00.000Z', 'EX001P103NN'),
      row('ME', 'training', 1, 1, true, '2026-11-27T12:10:00.000Z', null),
    ], { now });

    assert.equal(contract.overall.pointsAwarded, 4);
    assert.equal(contract.overall.pointsMax, 7);
    const nouns = contract.skills.find((skill) => skill.skillId === 'NN');
    assert.equal(nouns.combined.accuracy, 3 / 6);
    assert.equal(nouns.combined.correct, 1);
    assert.equal(nouns.combined.partial, 1);
    assert.equal(nouns.practiceOffer.label, RUOE_PRACTISE_SKILL_LABEL);
    assert.equal(nouns.practiceOffer.active, true);
    const meaning = contract.skills.find((skill) => skill.skillId === 'ME');
    assert.equal(meaning.practiceOffer.active, false);
    assert.equal(meaning.practiceOffer.message, RUOE_EXERCISES_COMING_SOON);
    assert.equal(contract.missionsForTheWeek.pointsAwarded, 4);
    assert.equal(contract.examPractice.items, 3);
    assert.equal(contract.training.items, 1);
    assert.equal(nouns.errors.length, 2);
    assert.ok(nouns.masteryInput.sampleSize);
    assert.ok(nouns.characterInput.trend);
  });

  it('reports current training sets with no approved skill and keeps the score tables untouched', () => {
    const missing = gapFillSetsMissingApprovedSkill();
    assert.ok(missing.length > 0);
    assert.equal(missing.every((entry) => entry.reason === 'missing-skill'), true);

    const pathsDir = path.join(root, 'src/data/trainingPaths');
    const levelFiles = [];
    for (const folder of fs.readdirSync(pathsDir)) {
      const full = path.join(pathsDir, folder);
      if (!fs.statSync(full).isDirectory()) continue;
      for (const file of fs.readdirSync(full)) {
        if (file.startsWith('level') && file.endsWith('.js')) levelFiles.push(path.join(full, file));
      }
    }
    assert.ok(levelFiles.length > 0);
    for (const file of levelFiles) {
      assert.equal(fs.readFileSync(file, 'utf8').includes('skillId'), false);
    }

    const builder = fs.readFileSync(path.join(pathsDir, 'index.js'), 'utf8');
    assert.equal(builder.includes('skillId'), false);
    const gapFill = fs.readFileSync(path.join(root, 'src/components/training/TrainingGapFillExercise.js'), 'utf8');
    assert.match(gapFill, /skillId: result\.item\.skillId/);
    assert.doesNotMatch(gapFill, /skillId:\s*skill\b/);
    assert.doesNotMatch(gapFill, /skillId:[^\n]*levelNumber/);
    assert.match(gapFill, /startNewTrainingAttempt/);
    assert.match(gapFill, /currentTrainingAttemptId/);
    const legacyPage = fs.readFileSync(path.join(root, 'src/app/training/[levelNumber]/page.js'), 'utf8');
    assert.match(legacyPage, /skillId: exercise\.skillId/);
    assert.doesNotMatch(legacyPage, /skillId:\s*TRAINING_SKILL/);

    const reading = fs.readFileSync(
      path.join(root, 'src/app/niveles/b2/exam-reading/ExamReadingPracticeClient.js'),
      'utf8',
    );
    assert.match(reading, /recordLevelsAnswerEvaluation/);
    assert.match(reading, /mergeLevelsEstadisticas/);
    assert.match(reading, /recordExamPracticeItem/);
    const useOfEnglish = fs.readFileSync(
      path.join(root, 'src/app/niveles/b2/exam-useofenglish/UseOfEnglishPracticeClient.js'),
      'utf8',
    );
    assert.match(useOfEnglish, /mergeLevelsEstadisticas/);
    assert.match(useOfEnglish, /recordExamPracticeItem/);

    const route = fs.readFileSync(path.join(root, 'src/app/api/learning/item-results/route.js'), 'utf8');
    assert.match(route, /getUser\(token\)/);
    assert.match(route, /23505/);
    assert.match(route, /SUPABASE_SERVICE_ROLE_KEY/);
    assert.doesNotMatch(route, /body\.user_id|body\.userId/);

    const sql = fs.readFileSync(path.join(root, 'scripts/sql/learning_item_results.sql'), 'utf8');
    assert.match(sql, /UNIQUE \(user_id, source, attempt_id, item_key\)/);
    assert.match(sql, /ON DELETE CASCADE/);
    assert.match(sql, /FOR SELECT/);
    assert.match(sql, /REVOKE ALL/);
    assert.doesNotMatch(sql, /FOR INSERT/);
    assert.doesNotMatch(sql, /FOR UPDATE/);
    assert.doesNotMatch(sql, /FOR DELETE/);
  });
});

const DIAGNOSIS_NOW = new Date('2026-11-27T12:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;

function ago(days) {
  return new Date(DIAGNOSIS_NOW.getTime() - days * DAY_MS).toISOString();
}

function diagnosed(rows) {
  return buildErrorAnalyticsDiagnosis(rows, { now: DIAGNOSIS_NOW });
}

function result(fields) {
  return {
    user_id: USER,
    skill_id: 'NN',
    source: 'exam_practice',
    points_awarded: 0,
    points_max: 1,
    is_correct: false,
    answered_at: ago(1),
    item_key: 'item',
    attempt_id: 'attempt-1',
    part: 1,
    student_answer: 'x',
    ...fields,
  };
}

describe('error analytics diagnosis', () => {
  it('combines Exam Practice and Training inside the same skill', () => {
    const diagnosis = diagnosed([
      result({ points_awarded: 1, points_max: 1, is_correct: true, item_key: 'exam-nn', attempt_id: 'exam-a' }),
      result({
        source: 'training',
        points_awarded: 0,
        item_key: 'train-nn',
        attempt_id: 'train-a',
        part: null,
      }),
    ]);
    const nouns = diagnosis.groups[0].skills[0];
    assert.equal(nouns.visibleName, 'Nouns');
    assert.equal(nouns.attempts, 2);
    assert.equal(nouns.recentAccuracy, 0.5);
    assert.equal(nouns.sourceLabel, 'Exam Practice and Training');
    assert.equal(diagnosis.sourceLabel, 'Exam Practice and Training');
    assert.equal(diagnosis.recentAccuracy, 0.5);
  });

  it('keeps only the last 30 days', () => {
    const diagnosis = diagnosed([
      result({ item_key: 'inside', answered_at: ago(30), points_awarded: 1, points_max: 1, is_correct: true }),
      result({ item_key: 'outside', answered_at: ago(30) , points_awarded: 0 }),
    ]);
    const justOutside = new Date(DIAGNOSIS_NOW.getTime() - 30 * DAY_MS - 1).toISOString();
    const dropped = diagnosed([
      result({ item_key: 'inside', answered_at: ago(30), points_awarded: 1, points_max: 1, is_correct: true }),
      result({ item_key: 'outside', answered_at: justOutside, points_awarded: 0 }),
    ]);
    assert.equal(diagnosis.itemCount, 2);
    assert.equal(dropped.itemCount, 1);
    assert.equal(dropped.recentAccuracy, 1);
  });

  it('caps each source at 100 evaluated items', () => {
    const rows = [];
    for (let index = 0; index < 101; index += 1) {
      rows.push(result({
        item_key: `exam-${index}`,
        attempt_id: `exam-attempt-${index}`,
        answered_at: new Date(DIAGNOSIS_NOW.getTime() - (index + 1) * 60 * 1000).toISOString(),
        points_awarded: index === 100 ? 0 : 1,
        points_max: 1,
        is_correct: index !== 100,
      }));
    }
    rows.push(result({
      source: 'training',
      skill_id: 'PP',
      item_key: 'train-pp',
      attempt_id: 'train-attempt',
      points_awarded: 0,
      part: null,
    }));
    const diagnosis = diagnosed(rows);
    const nouns = diagnosis.groups.flatMap((group) => group.skills).find((skill) => skill.visibleName === 'Nouns');
    assert.equal(nouns.attempts, 100);
    assert.equal(nouns.recentAccuracy, 1);
    assert.equal(diagnosis.itemCount, 101);
  });

  it('weights 0–7 days at 1, 8–14 at 0.75 and 15–30 at 0.5', () => {
    assert.equal(diagnosisRecencyWeight(ago(0), DIAGNOSIS_NOW), 1);
    assert.equal(diagnosisRecencyWeight(ago(7), DIAGNOSIS_NOW), 1);
    assert.equal(diagnosisRecencyWeight(ago(8), DIAGNOSIS_NOW), 0.75);
    assert.equal(diagnosisRecencyWeight(ago(14), DIAGNOSIS_NOW), 0.75);
    assert.equal(diagnosisRecencyWeight(ago(15), DIAGNOSIS_NOW), 0.5);
    assert.equal(diagnosisRecencyWeight(ago(30), DIAGNOSIS_NOW), 0.5);
    assert.equal(diagnosisRecencyWeight(ago(31), DIAGNOSIS_NOW), null);

    const diagnosis = diagnosed([
      result({ item_key: 'fresh', answered_at: ago(3), points_awarded: 0 }),
      result({ item_key: 'middle', answered_at: ago(10), points_awarded: 1, points_max: 1, is_correct: true }),
      result({ item_key: 'older', answered_at: ago(20), points_awarded: 1, points_max: 1, is_correct: true }),
    ]);
    assert.equal(diagnosis.recentAccuracy, 1.25 / 2.25);
  });

  it('counts at most two attempts of the same source and item', () => {
    const diagnosis = diagnosed([
      result({ attempt_id: 'newest', answered_at: ago(1), points_awarded: 1, points_max: 1, is_correct: true }),
      result({ attempt_id: 'middle', answered_at: ago(2), points_awarded: 1, points_max: 1, is_correct: true }),
      result({ attempt_id: 'oldest', answered_at: ago(3), points_awarded: 0 }),
      result({
        source: 'training',
        item_key: 'item',
        attempt_id: 'training-attempt',
        answered_at: ago(1),
        points_awarded: 0,
        part: null,
      }),
    ]);
    assert.equal(diagnosis.itemCount, 3);
    assert.equal(diagnosis.recentAccuracy, 2 / 3);
  });

  it('scores part 4 as 0/2, 1/2 and 2/2', () => {
    const diagnosis = diagnosed([
      result({ item_key: 'p4-0', part: 4, points_awarded: 0, points_max: 2 }),
      result({ item_key: 'p4-1', part: 4, points_awarded: 1, points_max: 2 }),
      result({ item_key: 'p4-2', part: 4, points_awarded: 2, points_max: 2, is_correct: true }),
    ]);
    const nouns = diagnosis.groups[0].skills[0];
    assert.equal(diagnosis.recentAccuracy, 0.5);
    assert.equal(nouns.equivalentErrors, 1.5);
    assert.equal(formatCheck(nouns.equivalentErrors), '1.5');
  });

  it('counts an evaluated blank as zero points', () => {
    const diagnosis = diagnosed([
      result({ points_awarded: 0, points_max: 1, student_answer: '', item_key: 'blank' }),
    ]);
    assert.equal(diagnosis.recentAccuracy, 0);
    assert.equal(diagnosis.groups[0].skills[0].equivalentErrors, 1);
    assert.equal(diagnosis.hasErrors, true);
  });

  it('shares equivalent errors across the four groups and uses recency weight', () => {
    const diagnosis = diagnosed([
      result({ skill_id: 'NN', item_key: 'nn', answered_at: ago(1) }),
      result({ skill_id: 'PP', item_key: 'pp', answered_at: ago(20) }),
      result({ skill_id: 'MO', item_key: 'mo', answered_at: ago(1), points_awarded: 1, points_max: 2 }),
      result({ skill_id: 'CO', item_key: 'co', answered_at: ago(1), points_awarded: 0, points_max: 1 }),
    ]);
    const byTitle = Object.fromEntries(diagnosis.groups.map((group) => [group.title, group]));
    assert.equal(byTitle['Nouns & Modifiers'].weightedEquivalentErrors, 1);
    assert.equal(byTitle['Verbs & Tenses'].weightedEquivalentErrors, 0.5);
    assert.equal(byTitle['Syntax & B2 Structures'].weightedEquivalentErrors, 0.5);
    assert.equal(byTitle['Vocabulary & Expressions'].weightedEquivalentErrors, 1);
    const shown = diagnosis.groups.filter((group) => group.percent > 0).map((group) => group.percent);
    assert.deepEqual(shown, [33, 17, 17, 33]);
    assert.equal(shown.reduce((sum, value) => sum + value, 0), 100);
  });

  it('rounds chart shares so the visible total is exactly 100', () => {
    assert.deepEqual(displayPercents([1, 1, 1]), [34, 33, 33]);
    assert.equal(displayPercents([1, 1, 1]).reduce((sum, value) => sum + value, 0), 100);
    assert.deepEqual(displayPercents([1, 2]), [33, 67]);
  });

  it('requires 10 items and two attempts before a skill is a strength', () => {
    const strong = [];
    for (let index = 0; index < 10; index += 1) {
      strong.push(result({
        skill_id: 'AD',
        item_key: `ad-${index}`,
        attempt_id: index < 5 ? 'attempt-a' : 'attempt-b',
        points_awarded: 1,
        points_max: 1,
        is_correct: true,
      }));
    }
    const almost = strong.slice(0, 9);
    const oneAttempt = strong.map((row) => ({ ...row, attempt_id: 'only-one' }));
    const weak = strong.map((row, index) => (
      index < 3 ? { ...row, points_awarded: 0, is_correct: false } : row
    ));
    assert.equal(diagnosed(strong).strengths.map((skill) => skill.visibleName).join(','), 'Adjectives & Adverbs');
    assert.equal(diagnosed(almost).strengths.length, 0);
    assert.equal(diagnosed(oneAttempt).strengths.length, 0);
    assert.equal(diagnosed(weak).strengths.length, 0);
    assert.equal(diagnosed([result({ points_awarded: 1, points_max: 1, is_correct: true })]).strengths.length, 0);

    const nouns = [];
    const pronouns = [];
    for (let index = 0; index < 10; index += 1) {
      nouns.push(result({
        item_key: `nn-${index}`,
        attempt_id: index < 6 ? 'nn-a' : 'nn-b',
        points_awarded: 1,
        points_max: 1,
        is_correct: true,
      }));
      pronouns.push(result({
        skill_id: 'PD',
        item_key: `pd-${index}`,
        attempt_id: index < 4 ? 'pd-a' : 'pd-b',
        points_awarded: index === 0 ? 0 : 1,
        points_max: 1,
        is_correct: index !== 0,
      }));
    }
    const names = diagnosed([...nouns, ...pronouns]).strengths.map((skill) => skill.visibleName);
    assert.deepEqual(names, ['Nouns', 'Pronouns & Determiners']);
  });

  it('links an available skill and leaves a coming-soon skill without a link', () => {
    const diagnosis = diagnosed([
      result({ skill_id: 'NN', item_key: 'nn' }),
      result({ skill_id: 'DG', item_key: 'dg' }),
      result({ skill_id: 'CO', item_key: 'co' }),
    ]);
    const skills = diagnosis.groups.flatMap((group) => group.skills);
    const nouns = skills.find((skill) => skill.visibleName === 'Nouns');
    const degree = skills.find((skill) => skill.visibleName === 'Degree & Result Structures');
    const collocations = skills.find((skill) => skill.visibleName === 'Collocations & Fixed Pairs');
    assert.equal(nouns.practiceOffer.active, true);
    assert.equal(nouns.practiceOffer.href, '/training/?skill=NN');
    assert.equal(nouns.practiceOffer.label, RUOE_PRACTISE_SKILL_LABEL);
    assert.equal(degree.practiceOffer.active, false);
    assert.equal(degree.practiceOffer.href, null);
    assert.equal(degree.practiceOffer.message, RUOE_EXERCISES_COMING_SOON);
    assert.equal(collocations.practiceOffer.href, null);
  });

  it('describes zero errors without a chart of zeros', () => {
    const diagnosis = diagnosed([
      result({ points_awarded: 1, points_max: 1, is_correct: true, item_key: 'ok-1', attempt_id: 'a' }),
      result({ points_awarded: 2, points_max: 2, is_correct: true, item_key: 'ok-2', attempt_id: 'b', part: 4 }),
    ]);
    assert.equal(diagnosis.empty, false);
    assert.equal(diagnosis.hasErrors, false);
    assert.equal(diagnosis.recentAccuracy, 1);
    assert.equal(diagnosis.groups.every((group) => group.percent === 0), true);
  });

  it('describes zero results and a missing table as an empty diagnosis', () => {
    const diagnosis = diagnosed([]);
    assert.equal(diagnosis.empty, true);
    assert.equal(diagnosisDisplayText(diagnosis), ERROR_ANALYTICS_EMPTY_MESSAGE);
    assert.deepEqual(normalizeLearningRead(503, { error: 'table-missing' }), {
      rows: [],
      completions: [],
      tableMissing: true,
      pilotDisabled: false,
      failed: false,
    });
    assert.deepEqual(normalizeLearningRead(200, { ok: true, rows: [], tableMissing: true }), {
      rows: [],
      completions: [],
      tableMissing: true,
      pilotDisabled: false,
      failed: false,
    });
    assert.equal(normalizeLearningRead(200, { ok: true, rows: [], pilotDisabled: true }).pilotDisabled, true);
    assert.equal(normalizeLearningRead(500, { ok: false }).failed, true);
    const fromMissing = buildLearningAnalyticsContract([]).diagnosis;
    assert.equal(fromMissing.empty, true);
  });

  it('never returns another user from the session read', () => {
    const rows = [
      result({ user_id: USER, item_key: 'mine' }),
      result({ user_id: OTHER, item_key: 'theirs', points_awarded: 0 }),
    ];
    const own = rowsForSessionUser(rows, USER);
    assert.deepEqual(own.map((row) => row.item_key), ['mine']);
    const scope = learningReadScope(USER, OTHER);
    assert.equal(scope.userId, USER);
    assert.equal(scope.ignoredRequestedUserId, OTHER);
    assert.equal(diagnosed(own).itemCount, 1);

    const route = fs.readFileSync(path.join(root, 'src/app/api/learning/item-results/route.js'), 'utf8');
    const scopeSource = fs.readFileSync(path.join(root, 'src/lib/learningItemResults/readScope.js'), 'utf8');
    assert.match(route, /userId: scope\.userId/);
    assert.match(scopeSource, /\.eq\('user_id', userId\)/);
    assert.doesNotMatch(route, /\.eq\('user_id', requested/);
    const client = fs.readFileSync(path.join(root, 'src/lib/learningItemResults/client.js'), 'utf8');
    assert.match(client, /fetch\('\/api\/learning\/item-results'/);
    assert.doesNotMatch(client, /user_id=\$\{|userId=\$\{/);
  });

  it('keeps the old error-tracker route and leaves Exam Statistics in place', () => {
    const page = fs.readFileSync(path.join(root, 'src/app/perfil/page.js'), 'utf8');
    assert.match(page, /activeTab === 'error-tracker'/);
    assert.match(page, /UserErrorTrackerPanel/);
    assert.match(page, /activeTab === 'exam-statistics'|ExamStatistics/);
    const sections = fs.readFileSync(path.join(root, 'src/components/perfil/ProfileStudentSections.js'), 'utf8');
    assert.match(sections, /tabId="error-analytics"/);
    assert.match(sections, /ExamStatistics/);
    assert.doesNotMatch(sections, /error-tracker/);
  });

  it('does not show technical codes in the student-facing text', () => {
    const diagnosis = diagnosed([
      result({ skill_id: 'NN', item_key: 'EX001P101NN', tag_id: 'EX001P101NN' }),
      result({ skill_id: 'PP', item_key: 'pp' }),
      result({ skill_id: 'CO', item_key: 'co' }),
    ]);
    const text = diagnosisDisplayText(diagnosis);
    assert.match(text, /Nouns/);
    assert.match(text, /Present Perfect & Past Tenses/);
    assert.match(text, /Collocations & Fixed Pairs/);
    assert.doesNotMatch(text, /\bNN\b|\bPP\b|\bCO\b|EX001/);
    const panel = fs.readFileSync(path.join(root, 'src/components/perfil/ErrorAnalyticsPanel.js'), 'utf8');
    assert.match(panel, /skill\.visibleName/);
    assert.doesNotMatch(panel, /\{skill\.skillId\}|\{row\.tag_id\}|Mastery Score/);
    assert.match(panel, /href=\{offer\.href\}/);
  });
});

function formatCheck(value) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function row(skillId, source, awarded, max, correct, answeredAt, tagId) {
  return {
    skill_id: skillId,
    source,
    points_awarded: awarded,
    points_max: max,
    is_correct: correct,
    answered_at: answeredAt,
    tag_id: tagId,
    exam_tag: tagId ? tagId.slice(-2) : null,
    item_key: tagId || `${skillId}-item`,
  };
}

const MISSION_NOW = new Date('2026-11-27T12:00:00.000Z');

function missionStamp(daysBeforeMonday, extraMs = 0) {
  const { weekStart } = weekWindow(MISSION_NOW);
  return new Date(weekStart.getTime() - daysBeforeMonday * DAY_MS + 12 * 60 * 60 * 1000 + extraMs).toISOString();
}

function missionRows(skillId, count, fields = {}) {
  return Array.from({ length: count }, (_, index) => ({
    skill_id: skillId,
    source: 'exam_practice',
    points_awarded: 0,
    points_max: 1,
    is_correct: false,
    answered_at: missionStamp(fields.daysBefore ?? 2, index * 60000),
    item_key: `${skillId}-${index}`,
    attempt_id: `${skillId}-${index % 2}`,
    part: 1,
    ...fields,
    skill_id: skillId,
  }));
}

describe('weekly missions', () => {
  it('reads each source ordered by answered_at descending before the limit of 100', () => {
    const ops = [];
    const query = {
      eq(column, value) {
        ops.push({ op: 'eq', column, value });
        return query;
      },
      gte(column, value) {
        ops.push({ op: 'gte', column, value });
        return query;
      },
      order(column, options) {
        ops.push({ op: 'order', column, ascending: options.ascending });
        return query;
      },
      limit(value) {
        ops.push({ op: 'limit', value });
        return query;
      },
    };
    learningResultsSourceQuery(query, {
      userId: USER,
      source: 'exam_practice',
      since: '2026-10-01T00:00:00.000Z',
      limit: 100,
    });
    const orderAt = ops.findIndex((entry) => entry.op === 'order');
    const limitAt = ops.findIndex((entry) => entry.op === 'limit');
    assert.ok(orderAt >= 0 && orderAt < limitAt);
    assert.equal(ops[orderAt].column, 'answered_at');
    assert.equal(ops[orderAt].ascending, false);
    assert.equal(ops[limitAt].value, 100);

    const stored = Array.from({ length: 101 }, (_, index) => ({
      user_id: USER,
      source: 'exam_practice',
      answered_at: new Date(Date.UTC(2026, 10, 1, 0, index)).toISOString(),
    }));
    let selected = stored.filter((row) => row.user_id === USER && row.source === 'exam_practice');
    for (const entry of ops) {
      if (entry.op === 'order') {
        selected = [...selected].sort((a, b) => (
          entry.ascending
            ? a.answered_at.localeCompare(b.answered_at)
            : b.answered_at.localeCompare(a.answered_at)
        ));
      }
      if (entry.op === 'limit') selected = selected.slice(0, entry.value);
    }
    assert.equal(selected.length, 100);
    assert.equal(selected[0].answered_at, stored[100].answered_at);
    assert.equal(selected.some((row) => row.answered_at === stored[0].answered_at), false);

    const route = fs.readFileSync(path.join(root, 'src/app/api/learning/item-results/route.js'), 'utf8');
    assert.match(route, /learningResultsSourceQuery\(/);
  });

  it('selects at most two missions and skips skills below 5 items or 3 equivalent errors', () => {
    const many = [
      ...missionRows('PP', 5, { daysBefore: 1 }),
      ...missionRows('NN', 5, { daysBefore: 10 }),
      ...missionRows('AD', 5, { daysBefore: 20 }),
      ...missionRows('VB', 4),
      ...missionRows('PR', 5).map((row, index) => (
        index < 2 ? row : { ...row, points_awarded: 1, points_max: 1, is_correct: true }
      )),
    ];
    const weekly = buildWeeklyMissions(many, { now: MISSION_NOW });
    assert.equal(weekly.missions.length, 2);
    assert.deepEqual(weekly.missions.map((mission) => mission.visibleName), [
      'Present Perfect & Past Tenses',
      'Nouns',
    ]);
    assert.equal(weekly.missions.some((mission) => mission.visibleName === 'Verbs & Basic Tenses'), false);
    assert.equal(weekly.missions.some((mission) => mission.visibleName === 'Prepositions of Time, Place & Movement'), false);
  });

  it('counts partial credit toward the three equivalent errors', () => {
    const halves = (skillId, count) => missionRows(skillId, count).map((row) => ({
      ...row,
      points_awarded: 1,
      points_max: 2,
    }));
    const weekly = buildWeeklyMissions([
      ...halves('QC', 6),
      ...halves('MO', 5),
    ], { now: MISSION_NOW });
    assert.deepEqual(weekly.missions.map((mission) => mission.visibleName), ['Quantifiers & Comparatives']);
    assert.equal(weekly.missions[0].equivalentErrors, 3);
    assert.equal(weekly.missions[0].recentAccuracy, 0.5);
  });

  it('ranks a recent error above an older error, then uses the stable tie-breaks', () => {
    const recent = buildWeeklyMissions([
      ...missionRows('NN', 5, { daysBefore: 20 }),
      ...missionRows('PP', 5, { daysBefore: 1 }),
    ], { now: MISSION_NOW });
    assert.equal(recent.missions[0].visibleName, 'Present Perfect & Past Tenses');

    const same = [];
    for (let index = 0; index < 5; index += 1) {
      const answeredAt = missionStamp(3, index * 60000);
      same.push(
        { ...missionRows('AD', 1)[0], item_key: `ad-${index}`, answered_at: answeredAt },
        { ...missionRows('NN', 1)[0], item_key: `nn-${index}`, answered_at: answeredAt },
      );
    }
    const tied = buildWeeklyMissions(same, { now: MISSION_NOW });
    assert.deepEqual(tied.missions.map((mission) => mission.visibleName), [
      'Adjectives & Adverbs',
      'Nouns',
    ]);
  });

  it('skips coming-soon skills and skills without published exercises, then takes the next eligible skill', () => {
    const rows = [
      ...missionRows('CO', 8, { daysBefore: 1 }),
      ...missionRows('DG', 8, { daysBefore: 1 }),
      ...missionRows('PP', 6, { daysBefore: 1 }),
      ...missionRows('AD', 5, { daysBefore: 2 }),
    ];
    const weekly = buildWeeklyMissions(rows, {
      now: MISSION_NOW,
      hasPublishedResource: (skillId) => skillId !== 'PP',
    });
    assert.deepEqual(weekly.missions.map((mission) => mission.visibleName), ['Adjectives & Adverbs']);
    assert.equal(weekly.missions[0].practiceOffer.href, '/training/?skill=AD');
    assert.equal(weekly.missions[0].trainingRoute, '/training/?skill=AD');
    assert.equal(weekly.missions[0].practiceOffer.label, 'Practise');
  });

  it('gives Training and Error Analytics the same missions, order and counts', () => {
    const rows = [
      ...missionRows('PP', 5, { daysBefore: 1 }),
      ...missionRows('NN', 5, { daysBefore: 8 }),
    ];
    const contract = buildLearningAnalyticsContract(rows, { now: MISSION_NOW });
    const direct = buildWeeklyMissions(rows, { now: MISSION_NOW });
    const signature = (mission) => [
      mission.weekKey,
      mission.visibleName,
      mission.attempts,
      mission.equivalentErrors,
      mission.recentAccuracy,
      mission.trainingRoute,
    ];
    assert.deepEqual(contract.missionsForTheWeek.missions.map(signature), direct.missions.map(signature));
    assert.equal(contract.missionsForTheWeek.weekKey, direct.weekKey);
    assert.equal(contract.missionsForTheWeek.missions[0].trainingRoute, '/training/?skill=PP');
    assert.equal(contract.missionsForTheWeek.pointsAwarded, 0);
  });

  it('describes no results and insufficient evidence without choosing a mission', () => {
    const none = buildWeeklyMissions([], { now: MISSION_NOW });
    assert.equal(none.status, 'no-results');
    assert.equal(none.missions.length, 0);
    assert.equal(missionsDisplayText(none), MISSIONS_NO_RESULTS);

    const few = buildWeeklyMissions(missionRows('NN', 4), { now: MISSION_NOW });
    assert.equal(few.status, 'insufficient');
    assert.equal(missionsDisplayText(few), MISSIONS_INSUFFICIENT);
  });

  it('keeps the same skills during the week and can change them the next Monday', () => {
    const prior = missionRows('NN', 5, { daysBefore: 2 });
    const { weekStart, weekKey } = weekWindow(MISSION_NOW);
    const during = missionRows('PP', 6).map((row, index) => ({
      ...row,
      answered_at: new Date(weekStart.getTime() + 2 * DAY_MS + index * 60000).toISOString(),
    }));
    const friday = buildWeeklyMissions([...prior, ...during], { now: MISSION_NOW });
    assert.deepEqual(friday.missions.map((mission) => mission.skillId), ['NN']);
    assert.equal(friday.weekKey, weekKey);

    const nextMonday = new Date(weekStart.getTime() + 7 * DAY_MS + 60 * 60 * 1000);
    const later = buildWeeklyMissions([...prior, ...during], { now: nextMonday });
    assert.notEqual(later.weekKey, weekKey);
    assert.equal(later.missions[0].skillId, 'PP');
    assert.equal(/^\d{4}-\d{2}-\d{2}$/.test(later.weekKey), true);
  });

  it('updates counts during the week without replacing the mission', () => {
    const prior = missionRows('NN', 5, { daysBefore: 2 });
    const { weekStart } = weekWindow(MISSION_NOW);
    const extra = {
      ...missionRows('NN', 1)[0],
      item_key: 'nn-extra',
      answered_at: new Date(weekStart.getTime() + 2 * DAY_MS).toISOString(),
    };
    const weekly = buildWeeklyMissions([...prior, extra], { now: MISSION_NOW });
    assert.deepEqual(weekly.missions.map((mission) => mission.skillId), ['NN']);
    assert.equal(weekly.missions[0].attempts, 6);
    assert.equal(weekly.missions[0].equivalentErrors, 6);
  });

  it('does not show technical codes in the mission interface', () => {
    const weekly = buildWeeklyMissions([
      ...missionRows('NN', 5),
      ...missionRows('CO', 8),
    ], { now: MISSION_NOW });
    assert.doesNotMatch(missionsDisplayText(weekly), /\bNN\b|\bCO\b|\bPP\b|EX001/);
    const panel = fs.readFileSync(path.join(root, 'src/components/training/WeeklyMissions.js'), 'utf8');
    const analytics = fs.readFileSync(path.join(root, 'src/components/perfil/ErrorAnalyticsPanel.js'), 'utf8');
    const training = fs.readFileSync(path.join(root, 'src/app/training/TrainingHomeClient.js'), 'utf8');
    const client = fs.readFileSync(path.join(root, 'src/lib/learningItemResults/client.js'), 'utf8');
    assert.match(panel, /mission\.visibleName/);
    assert.doesNotMatch(panel, /\{mission\.skillId\}|\{mission\.weekKey\}|\{mastery\.rank\}/);
    assert.match(panel, /Mastery Score/);
    assert.match(panel, /MASTERY_BUILDING_TITLE/);
    assert.match(panel, /access === 'guest'/);
    assert.match(panel, /access === 'restricted'/);
    assert.match(panel, /access === 'failed'/);
    assert.equal(MASTERY_BUILDING_TITLE, 'Building your level');
    assert.equal(MASTERY_BUILDING_MESSAGE, 'Complete more practice to unlock your Mastery Score.');
    assert.doesNotMatch(panel, /base64|data:image/);
    assert.match(analytics, /WeeklyMissions/);
    assert.match(training, /WeeklyMissions/);
    assert.match(analytics, /loadLearningProgress/);
    assert.match(training, /loadLearningProgress/);
    assert.match(client, /buildLearningAnalyticsContract/);
    assert.match(client, /mastery: contract\.mastery/);
    assert.doesNotMatch(analytics, /weightedEquivalentErrors|MISSIONS_MIN_ITEMS|weightedSourceScore|rankForScore/);
    assert.doesNotMatch(training, /weightedEquivalentErrors|MISSIONS_MIN_ITEMS|weightedSourceScore|rankForScore/);
  });
});

const MASTERY_NOW = new Date('2026-11-27T12:00:00.000Z');

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}

function masteryItems(source, count, fields = {}) {
  const attempts = fields.attempts || 2;
  return Array.from({ length: count }, (_, index) => ({
    skill_id: 'NN',
    source,
    points_awarded: fields.awarded ?? 1,
    points_max: fields.max ?? 1,
    is_correct: (fields.awarded ?? 1) === (fields.max ?? 1),
    answered_at: new Date(MASTERY_NOW.getTime() - (fields.ageDays ?? 1) * DAY_MS - index * 1000).toISOString(),
    item_key: fields.itemKey ? `${fields.itemKey}-${index}` : `${source}-${index}`,
    attempt_id: fields.attemptId || `attempt-${index % attempts}`,
    part: source === 'exam_practice' ? (fields.part ?? 1) : null,
  }));
}

function completionOn(dayKey, source = 'exam_practice') {
  return { source, completed_at: `${dayKey}T11:00:00.000Z` };
}

describe('mastery score', () => {
  const today = madridDayKey(MASTERY_NOW);

  it('combines exam, training and streak as 60/30/10', () => {
    const mastery = buildMastery([
      ...masteryItems('exam_practice', 20, { awarded: 1 }),
      ...masteryItems('training', 10, { awarded: 0 }),
    ], { now: MASTERY_NOW });
    near(mastery.examScore, 100);
    near(mastery.trainingScore, 0);
    near(mastery.streakScore, 0);
    assert.deepEqual(mastery.activeWeights, { examPractice: 0.6, training: 0.3, streak: 0.1 });
    near(mastery.score, 60);
    assert.equal(mastery.displayScore, 60);
    assert.equal(mastery.status, 'ready');
  });

  it('uses 90/10 when only Exam Practice is available', () => {
    const days = [0, 1, 2, 3].map((offset) => completionOn(shiftMadridDay(today, -offset)));
    const mastery = buildMastery(masteryItems('exam_practice', 20), {
      now: MASTERY_NOW,
      completions: days,
    });
    assert.equal(mastery.trainingScore, null);
    assert.deepEqual(mastery.activeWeights, { examPractice: 0.9, training: 0, streak: 0.1 });
    near(mastery.streakScore, 100);
    near(mastery.score, 100);
  });

  it('uses 90/10 when only Training is available', () => {
    const mastery = buildMastery(masteryItems('training', 20, { awarded: 1 }), { now: MASTERY_NOW });
    assert.equal(mastery.examScore, null);
    assert.deepEqual(mastery.activeWeights, { examPractice: 0, training: 0.9, streak: 0.1 });
    near(mastery.score, 90);
  });

  it('does not give a weight to a source with fewer than 10 items', () => {
    const mastery = buildMastery([
      ...masteryItems('exam_practice', 20),
      ...masteryItems('training', 9, { awarded: 0 }),
    ], { now: MASTERY_NOW });
    assert.equal(mastery.trainingScore, null);
    assert.equal(mastery.activeWeights.training, 0);
    near(mastery.score, 90);
  });

  it('stays building below 20 items or a single attempt', () => {
    const short = buildMastery(masteryItems('exam_practice', 12), { now: MASTERY_NOW });
    assert.equal(short.status, 'building');
    assert.equal(short.displayScore, null);
    assert.equal(short.rank, null);
    assert.equal(short.imagePath, null);
    assert.equal(short.evidenceMessage, 'Complete more practice to unlock your Mastery Score.');

    const oneAttempt = buildMastery(masteryItems('exam_practice', 20, { attemptId: 'only-one' }), {
      now: MASTERY_NOW,
    });
    assert.equal(oneAttempt.status, 'building');
    assert.equal(oneAttempt.distinctAttemptCount, 1);
    assert.equal(oneAttempt.rankLabel, null);
  });

  it('is ready with two attempts and enough evidence', () => {
    const mastery = buildMastery(masteryItems('exam_practice', 20), { now: MASTERY_NOW });
    assert.equal(mastery.status, 'ready');
    assert.equal(mastery.evaluatedItemCount, 20);
    assert.equal(mastery.distinctAttemptCount, 2);
    assert.equal(mastery.rankLabel, 'Champion');
  });

  it('weights recent items more than older items', () => {
    const mastery = buildMastery([
      ...masteryItems('exam_practice', 10, { awarded: 1, ageDays: 1 }),
      ...masteryItems('exam_practice', 10, { awarded: 0, ageDays: 20, itemKey: 'old' }),
    ], { now: MASTERY_NOW });
    near(mastery.examScore, (10 / 15) * 100);
    assert.ok(mastery.examScore > 50);
  });

  it('keeps only the two most recent attempts of an item', () => {
    const rows = [];
    for (let index = 0; index < 20; index += 1) {
      rows.push(
        ...[20, 2, 1].map((ageDays, attempt) => masteryItems('exam_practice', 1, {
          awarded: attempt === 0 ? 0 : 1,
          ageDays,
          itemKey: `repeat-${index}`,
          attemptId: `attempt-${attempt}`,
        })[0]),
      );
    }
    const mastery = buildMastery(rows, { now: MASTERY_NOW });
    near(mastery.examScore, 100);
  });

  it('keeps Part 4 partial credit at one half', () => {
    const mastery = buildMastery([
      ...masteryItems('exam_practice', 10, { awarded: 1, max: 2 }),
      ...masteryItems('exam_practice', 10, { awarded: 2, max: 2, itemKey: 'full' }),
    ], { now: MASTERY_NOW });
    near(mastery.examScore, 75);
    near(mastery.score, 67.5);
    assert.equal(mastery.displayScore, 67);
    assert.equal(mastery.rankLabel, 'Adventurer');
  });

  it('converts a streak of 0, 1, 2, 3 and 4 days', () => {
    assert.deepEqual([0, 1, 2, 3, 4].map(streakPercent), [0, 25, 50, 75, 100]);
    const lengths = [0, 1, 2, 3, 4].map((days) => streakFromCompletions(
      Array.from({ length: days }, (_, index) => completionOn(shiftMadridDay(today, -index))),
      MASTERY_NOW,
    ));
    assert.deepEqual(lengths, [0, 1, 2, 3, 4]);
  });

  it('keeps yesterday when today has no completed practice', () => {
    const days = streakFromCompletions([
      completionOn(shiftMadridDay(today, -1)),
      completionOn(shiftMadridDay(today, -2)),
    ], MASTERY_NOW);
    assert.equal(days, 2);
    assert.equal(streakPercent(days), 50);
  });

  it('breaks the streak when a day is missing', () => {
    const days = streakFromCompletions([
      completionOn(today),
      completionOn(shiftMadridDay(today, -2)),
    ], MASTERY_NOW);
    assert.equal(days, 1);
  });

  it('ignores login and opening a page', () => {
    const days = streakFromCompletions([
      { source: 'login', completed_at: `${today}T11:00:00.000Z` },
      { source: 'page_open', completed_at: `${today}T11:00:00.000Z` },
      { source: 'tips', completed_at: `${today}T11:00:00.000Z` },
    ], MASTERY_NOW);
    assert.equal(days, 0);
  });

  it('does not treat an unfinished attempt as a completed day', () => {
    const exam = assessAttemptCompletion({ source: 'exam_practice', part: 1, evaluatedItemCount: 1 });
    const part = assessAttemptCompletion({ source: 'exam_practice', part: 4, evaluatedItemCount: 6 });
    const training = assessAttemptCompletion({
      source: 'training',
      exerciseId: 'b2-basic-01',
      evaluatedItemCount: 1,
    });
    assert.equal(exam.ok, false);
    assert.equal(part.ok, true);
    assert.equal(training.ok, false);
    const mastery = buildMastery(masteryItems('exam_practice', 20), { now: MASTERY_NOW, completions: [] });
    assert.equal(mastery.streakScore, 0);
  });

  it('assigns the level from the unrounded score and truncates the display', () => {
    assert.equal(rankForScore(49.999).rankLabel, 'Rookie');
    assert.equal(rankForScore(50).rankLabel, 'Adventurer');
    assert.equal(rankForScore(69.999).rankLabel, 'Adventurer');
    assert.equal(rankForScore(69.8).rankLabel, 'Adventurer');
    assert.equal(truncateDisplayScore(69.8), 69);
    assert.equal(rankForScore(70).rankLabel, 'Strategist');
    assert.equal(rankForScore(84.999).rankLabel, 'Strategist');
    assert.equal(rankForScore(85).rankLabel, 'Champion');
    assert.equal(rankForScore(100).rankLabel, 'Champion');
  });

  it('can move up and down as recent results change', () => {
    const low = buildMastery(masteryItems('exam_practice', 20, { awarded: 0 }), { now: MASTERY_NOW });
    const high = buildMastery(masteryItems('exam_practice', 20, { awarded: 1 }), { now: MASTERY_NOW });
    assert.equal(low.rankLabel, 'Rookie');
    assert.equal(high.rankLabel, 'Champion');
    assert.ok(high.score > low.score);
  });

  it('returns the same mastery object to Training and Error Analytics', () => {
    const rows = masteryItems('exam_practice', 20);
    const completions = [completionOn(today)];
    const first = buildLearningAnalyticsContract(rows, { now: MASTERY_NOW, completions });
    const second = buildLearningAnalyticsContract(rows, { now: MASTERY_NOW, completions });
    assert.deepEqual(first.mastery, second.mastery);
    assert.deepEqual(first.mastery, buildMastery(rows, { now: MASTERY_NOW, completions }));
    assert.equal(first.mastery.imagePath, '/images/dralo-levels/champion.png');
    assert.equal(first.mastery.calculationWindow.days, 30);
    assert.equal(first.mastery.lastCalculatedAt, MASTERY_NOW.toISOString());
  });

  it('uses the original Dralo until a Mastery Score is earned', () => {
    assert.equal(MASTERY_PLAIN_IMAGE, '/mascot/6.png');
    assert.equal(masteryDisplayImage(null), '/mascot/6.png');
    assert.equal(masteryDisplayImage({ status: 'building', imagePath: null }), '/mascot/6.png');
    assert.equal(
      masteryDisplayImage({ status: 'ready', imagePath: '/images/dralo-levels/strategist.png' }),
      '/images/dralo-levels/strategist.png',
    );
  });

  it('points each level at its own public image', () => {
    const expected = {
      rookie: '/images/dralo-levels/rookie.png',
      adventurer: '/images/dralo-levels/adventurer.png',
      strategist: '/images/dralo-levels/strategist.png',
      champion: '/images/dralo-levels/champion.png',
    };
    for (const [rank, imagePath] of Object.entries(expected)) {
      const file = path.join(root, 'public', imagePath);
      const bytes = fs.readFileSync(file);
      assert.equal(bytes[0], 0x89);
      assert.equal(bytes[1], 0x50);
      assert.equal(bytes.toString('utf8').includes('data:image'), false);
      assert.equal(rankForScore(rank === 'rookie' ? 0 : rank === 'adventurer' ? 50 : rank === 'strategist' ? 70 : 85).rank, rank);
      assert.equal(imagePath, expected[rank]);
    }
    const component = fs.readFileSync(path.join(root, 'src/components/training/WeeklyMissions.js'), 'utf8');
    assert.doesNotMatch(component, /base64|data:image|DRALO_Level_System/);
  });

  it('stays building when the results table is missing', () => {
    const mastery = buildLearningAnalyticsContract([
      ...masteryItems('exam_practice', 20),
    ], { now: MASTERY_NOW, tableMissing: true }).mastery;
    assert.equal(mastery.status, 'building');
    assert.equal(mastery.displayScore, null);
    assert.equal(mastery.rank, null);
    assert.equal(mastery.rankLabel, null);
    assert.equal(mastery.imagePath, null);
    assert.equal(mastery.score, null);
  });

  it('checks a finished attempt on the server without trusting a user id', () => {
    const route = fs.readFileSync(path.join(root, 'src/app/api/learning/attempt-completions/route.js'), 'utf8');
    const read = fs.readFileSync(path.join(root, 'src/app/api/learning/item-results/route.js'), 'utf8');
    assert.match(route, /assessAttemptCompletion/);
    assert.match(route, /user_id: userId/);
    assert.doesNotMatch(route, /body\.user_id|body\.userId/);
    assert.match(read, /streakHistoryStart/);
    assert.match(read, /learning_attempt_completions/);
    const sql = fs.readFileSync(path.join(root, 'scripts/sql/learning_attempt_completions.sql'), 'utf8');
    assert.match(sql, /Not applied yet/);
    assert.match(sql, /DROP TABLE public.learning_attempt_completions/);
    assert.match(sql, /UNIQUE \(user_id, source, attempt_id, resource_key\)/);
    assert.match(route, /rowsForAttemptCompletion/);
  });

  it('recognises each exam-mode part when the sitting shares one attempt id', () => {
    const attemptId = '11111111-1111-4111-8111-111111111111';
    const rows = [1, 2].flatMap((part) => Array.from({ length: part === 4 ? 6 : 8 }, (_, index) => ({
      source: 'exam_practice',
      attempt_id: attemptId,
      part,
      item_key: `P${part}-${index + 1}`,
    })));
    const part1 = rowsForAttemptCompletion(rows, { source: 'exam_practice', part: 1 });
    const part2 = rowsForAttemptCompletion(rows, { source: 'exam_practice', part: 2 });
    assert.equal(assessAttemptCompletion({
      source: 'exam_practice',
      part: 1,
      evaluatedItemCount: part1.length,
    }).ok, true);
    assert.equal(assessAttemptCompletion({
      source: 'exam_practice',
      part: 2,
      evaluatedItemCount: part2.length,
    }).ok, true);
    const client = fs.readFileSync(path.join(root, 'src/lib/learningItemResults/client.js'), 'utf8');
    assert.match(client, /body\.part \|\| ''/);
  });

  it('completes a filtered training journey only when the shown items were saved', () => {
    const pool = trainingJourneyPool('b2-basic-24', 'WH');
    assert.ok(pool.includes('b2-basic-24-q01'));
    assert.equal(pool.includes('b2-basic-24-q02'), false);
    const hidden = prepareLearningItemResult({
      userId: USER,
      body: trainingBody({
        itemKey: 'b2-basic-24-q02',
        skillId: 'LN',
        journeySkill: 'WH',
        exerciseId: 'b2-basic-24',
      }),
    });
    assert.equal(hidden.ok, false);
    assert.equal(hidden.error, 'outside-journey');
    const partial = assessAttemptCompletion({
      source: 'training',
      exerciseId: 'b2-basic-24',
      skillId: 'WH',
      sessionSize: 10,
      itemKeys: pool,
      recordedKeys: pool.slice(0, -1),
    });
    const finished = assessAttemptCompletion({
      source: 'training',
      exerciseId: 'b2-basic-24',
      skillId: 'WH',
      sessionSize: 10,
      itemKeys: pool,
      recordedKeys: pool,
    });
    assert.equal(partial.ok, false);
    assert.equal(finished.ok, true);
    assert.equal(finished.expected, pool.length);
  });

  it('waits for the last item write before checking completion', async () => {
    let release;
    const write = new Promise((resolve) => {
      release = resolve;
    });
    const order = [];
    const pending = settleBefore(write, async () => {
      order.push('complete');
    });
    order.push('waiting');
    await Promise.resolve();
    assert.deepEqual(order, ['waiting']);
    release();
    await pending;
    assert.deepEqual(order, ['waiting', 'complete']);
  });

  it('keeps Monday mission skills when the current week exceeds 100 rows', () => {
    const currentWeek = Array.from({ length: 101 }, (_, index) => ({
      ...missionRows('PP', 1, { daysBefore: 0 })[0],
      answered_at: new Date(MISSION_NOW.getTime() - index * 60000).toISOString(),
      item_key: `PP-week-${index}`,
      attempt_id: `PP-week-${index % 2}`,
    }));
    const beforeMonday = missionRows('NN', 5, { daysBefore: 2 });
    const newestOnly = currentWeek.slice(0, 100);
    assert.equal(buildWeeklyMissions(newestOnly, { now: MISSION_NOW }).missions.length, 0);
    const merged = mergeLearningResultRows(newestOnly, beforeMonday);
    const weekly = buildWeeklyMissions(merged, { now: MISSION_NOW });
    assert.deepEqual(weekly.missions.map((mission) => mission.skillId), ['NN']);
    const route = fs.readFileSync(path.join(root, 'src/app/api/learning/item-results/route.js'), 'utf8');
    assert.match(route, /until: frozenUntil/);
    assert.match(route, /mergeLearningResultRows/);
  });
});
