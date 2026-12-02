import assert from 'node:assert/strict';
import test from 'node:test';
import { TRAINING_PDF_BANK } from '@/data/trainingPdfBank.js';
import { TRAINING_PDF_ITEMS, TRAINING_PDF_JOURNEYS } from '@/data/trainingPdfItemIndex.js';
import { gradePilotAnswer } from '@/data/trainingPilotSets.js';
import { prepareLearningItemResult } from '@/lib/learningItemResults/prepare.js';
import { trainingJourneyPool } from '@/lib/learningItemResults/attemptCompletion.js';
import { buildTrainingCatalog } from '@/lib/trainingCatalog.js';
import { trainingRouteForSkill } from '@/lib/ruoeErrorAnalytics/trainingRoutes.js';

const ATTEMPT = '33333333-3333-4333-8333-333333333333';
const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function grade(item, raw) {
  if (item.answerLetter && item.options?.length) {
    return String(raw || '').trim().toUpperCase() === item.answerLetter;
  }
  return gradePilotAnswer(item, raw).correct;
}

test('every published PDF exercise grades its own key under its skill', () => {
  assert.ok(TRAINING_PDF_BANK.exercises.length > 200);
  const seen = new Set();
  for (const exercise of TRAINING_PDF_BANK.exercises) {
    assert.equal(seen.has(exercise.exerciseId), false, exercise.exerciseId);
    seen.add(exercise.exerciseId);
    assert.ok(exercise.items.length > 0, exercise.exerciseId);
    const theory = TRAINING_PDF_BANK.strategies[exercise.lessonCode];
    assert.ok(theory?.length, exercise.lessonCode);
    assert.equal(/answer key/i.test(JSON.stringify(theory)), false, exercise.lessonCode);
    const journey = trainingJourneyPool(exercise.exerciseId, exercise.skillId);
    assert.deepEqual(journey, exercise.items.map((item) => item.itemId));
    for (const item of exercise.items) {
      const submitted = item.answerLetter && item.options?.length ? item.answerLetter : item.answers[0];
      assert.equal(grade(item, submitted), true, `${item.itemId} ${item.answers[0]}`);
      assert.equal(TRAINING_PDF_ITEMS[item.itemId].skillId, exercise.skillId);
      const prepared = prepareLearningItemResult({
        userId: USER,
        body: {
          source: 'training',
          practiceMode: 'training',
          attemptId: ATTEMPT,
          itemKey: item.itemId,
          skillId: 'NN',
          journeySkill: exercise.skillId,
          exerciseId: exercise.exerciseId,
          pointsAwarded: 1,
          pointsMax: 1,
          studentAnswer: submitted,
        },
      });
      assert.equal(prepared.ok, true, item.itemId);
      assert.equal(prepared.row.skill_id, exercise.skillId);
      assert.equal(prepared.row.exercise_id, exercise.exerciseId);
    }
  }
});

test('the catalog lists the PDF exercises and keeps the two existing sets', () => {
  const catalog = buildTrainingCatalog();
  const exercises = catalog.groups.flatMap((group) => group.skills.flatMap((skill) => skill.exercises));
  assert.equal(exercises.some((exercise) => exercise.exerciseId === 'pilot-nn-agent-suffixes'), true);
  assert.equal(exercises.some((exercise) => exercise.exerciseId === 'pilot-rs-reporting-passives'), true);
  assert.equal(exercises.filter((exercise) => exercise.exerciseId === 'pilot-nn-agent-suffixes').length, 1);
  assert.equal(TRAINING_PDF_BANK.exercises.some((exercise) => exercise.exerciseId === 'pilot-nn-agent-suffixes'), false);
  const prompts = new Set([
    'people believe that the ancient temple is over 2,000 years old.',
    'they say that the famous writer lived in this house.',
    'people think that the thieves escaped through the back door.',
    'experts expect that the museum will reopen in june.',
    'people think that the explorer discovered the island in 1890.',
  ]);
  for (const exercise of TRAINING_PDF_BANK.exercises) {
    for (const item of exercise.items) {
      assert.equal(prompts.has(String(item.prompt || '').trim().toLowerCase()), false, item.itemId);
    }
  }
  for (const skillId of ['PR', 'VP', 'DG', 'PV', 'CO', 'EX', 'ME', 'LN']) {
    assert.equal(trainingRouteForSkill(skillId), null, skillId);
  }
  assert.equal(trainingRouteForSkill('NN'), '/training/?skill=NN');
  assert.equal(TRAINING_PDF_JOURNEYS['pilot-nn-agent-suffixes'], undefined);
});

test('lesson reviews keep the suffix rule and its example, without the answer key', () => {
  const blocks = TRAINING_PDF_BANK.strategies['A.1.1.1.1'];
  const rule = blocks.find((block) => block.type === 'list')?.items.find((item) => item.term === '-er');
  assert.equal(rule.text, 'person associated with a place or activity');
  assert.equal(rule.example, 'villager');
  assert.equal(blocks.some((block) => block.type === 'heading' && block.text === 'Irregular words'), true);
  const reporting = JSON.stringify(TRAINING_PDF_BANK.strategies['A.3.4.4']);
  assert.match(reporting, /It is believed that the painting is genuine/);
  assert.equal(/answer key/i.test(reporting), false);
});

test('recovered PDF keys fit the gap and the duplicated reporting items stay out', () => {
  const pictures = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-nn-a-1-1-1-1-exercise2');
  assert.equal(JSON.stringify(pictures.segments).includes('picture'), false);
  const police = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-nn-a-1-1-1-1-exercise3');
  assert.match(JSON.stringify(police.segments), /her everyday services/);
  assert.equal(police.items.at(-1).answers[0], 'policewoman');
  const irregular = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-nn-a-1-1-3-2-exercise3');
  assert.deepEqual(irregular.items.map((item) => item.answers[0]), ['poverty', 'wealth', 'health']);
  const castle = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-rs-a-3-4-4-set3');
  const built = castle.items.find((item) => item.number === 12);
  assert.equal(built.answers[0], 'is said to have been');
  assert.match(built.suffix, /^built/);
  const storm = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-rs-a-3-4-4-set4');
  assert.equal(storm.items.map((item) => item.number).join(','), '20');
  assert.equal(storm.items[0].answers[0], 'are reported to have been');
  const proposals = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-no-a-1-6-2-set3');
  const either = proposals.items.find((item) => item.number === 13);
  assert.equal(either.itemId, 'pdf-no-a-1-6-2-set3-q13');
  assert.equal(either.given, 'EITHER');
  assert.equal(either.prefix, 'They did not accept');
  assert.equal(either.answers[0], 'either proposal');
  assert.equal(grade(either, 'either proposal'), true);
  assert.equal(grade(either, 'neither proposal'), false);
  const answers = TRAINING_PDF_BANK.exercises.flatMap((exercise) => exercise.items.flatMap((item) => item.answers));
  for (const banned of ['is said to have been built', 'are reported to have been seen', 'are reported to have been damaged', 'Neither proposal was']) {
    assert.equal(answers.includes(banned), false, banned);
  }
  assert.equal(TRAINING_PDF_BANK.pending.some((row) => /EITHER/.test(row.issues.join(' '))), false);
});
