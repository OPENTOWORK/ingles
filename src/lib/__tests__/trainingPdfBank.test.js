import assert from 'node:assert/strict';
import test from 'node:test';
import { TRAINING_PDF_BANK } from '@/data/trainingPdfBank.js';
import { TRAINING_PDF_ITEMS, TRAINING_PDF_JOURNEYS } from '@/data/trainingPdfItemIndex.js';
import { gradePilotAnswer, PILOT_TRAINING_SETS } from '@/data/trainingPilotSets.js';
import { prepareLearningItemResult } from '@/lib/learningItemResults/prepare.js';
import { trainingJourneyPool } from '@/lib/learningItemResults/attemptCompletion.js';
import { buildTrainingCatalog } from '@/lib/trainingCatalog.js';
import { trainingRouteForSkill } from '@/lib/ruoeErrorAnalytics/trainingRoutes.js';
import { getTrainingExercise } from '@/data/trainingExercises.js';
import { trainingStrategyBlocks, trainingStrategyLessonIds } from '@/lib/trainingStrategies.js';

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
    const theory = trainingStrategyBlocks(exercise.lessonCode);
    assert.ok(theory.length, exercise.lessonCode);
    assert.equal(/answer key/i.test(JSON.stringify(theory)), false, exercise.lessonCode);
    assert.deepEqual(getTrainingExercise(exercise.exerciseId).theory, theory);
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

test('lesson reviews keep the source tables and the indirect-question note', () => {
  const suffixes = getTrainingExercise('pdf-nn-a-1-1-1-1-exercise1');
  const table = suffixes.theory.find((block) => block.type === 'table');
  assert.deepEqual(table.headers, ['Suffix', 'General meaning', 'Examples']);
  assert.deepEqual(table.rows[0], ['-er', 'person associated with a place or activity', 'villager']);
  assert.deepEqual(getTrainingExercise('pdf-nn-a-1-1-1-1-exercise3').theory, suffixes.theory);
  assert.deepEqual(getTrainingExercise('pilot-nn-agent-suffixes').theory, suffixes.theory);
  const questions = getTrainingExercise('pdf-wh-a-1-5-1-set1');
  const note = questions.theory.find((block) => block.type === 'paragraph' && /indirect questions/i.test(block.text));
  assert.equal(note.text, 'In indirect questions, do not use question word order: say Could you tell me where he lives?, not where does he live?');
  assert.deepEqual(getTrainingExercise('pdf-wh-a-1-5-1-set2').theory, questions.theory);
  const pronouns = getTrainingExercise('pdf-pd-a-1-2-3-exercise1');
  const pronounTable = pronouns.theory.find((block) => block.type === 'table');
  assert.deepEqual(pronounTable.headers, ['Word', 'General Case', 'Example']);
  assert.equal(pronounTable.rows.length, 16);
  assert.deepEqual(pronounTable.rows[0], ['someone / somebody', 'Unspecified person', 'Someone left a message.']);
  assert.deepEqual(getTrainingExercise('pdf-pd-a-1-2-3-exercise4').theory, pronouns.theory);
  const reporting = JSON.stringify(trainingStrategyBlocks('A.3.4.4'));
  assert.match(reporting, /It is believed that the painting is genuine/);
  assert.equal(/answer key/i.test(reporting), false);
  const published = new Set(TRAINING_PDF_BANK.lessons.map((lesson) => lesson.code));
  assert.deepEqual(new Set(trainingStrategyLessonIds()), published);
  for (const lessonId of trainingStrategyLessonIds()) {
    for (const block of trainingStrategyBlocks(lessonId)) {
      if (block.type !== 'table') continue;
      for (const row of block.rows) assert.equal(row.length, block.headers.length, lessonId);
    }
  }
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

test('published exercises use the design-guide format and keep their keys', () => {
  const nouns = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-nn-a-1-1-1-1-exercise1');
  assert.equal(nouns.format, 'formation');
  assert.equal(nouns.instruction, 'Transform the word in brackets.');
  assert.equal(nouns.heading, 'Do you like the area where you live?');
  assert.deepEqual(nouns.items.map((item) => item.base), ['VILLAGE', 'ART', 'MUSIC', 'POST']);
  assert.deepEqual(nouns.items.map((item) => item.answers[0]), ['villager', 'artists', 'musician', 'postman']);
  assert.equal(JSON.stringify(nouns.segments).includes('break'), false);

  const articles = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-pd-a-1-2-1-exercise1');
  assert.equal(articles.format, 'bank');
  assert.equal(articles.instruction, 'Choose the correct option from the word bank.');
  assert.deepEqual(articles.wordBank, ['a', 'an', 'the', 'Ø']);
  assert.deepEqual(articles.items.map((item) => item.answers[0]), ['an', 'a', 'an', 'the']);

  const adjectives = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-ad-a-1-3-1-exercise1');
  assert.equal(adjectives.format, 'formation');
  assert.equal(adjectives.heading, 'What kind of place would you like to visit in the future?');
  assert.deepEqual(adjectives.items.map((item) => item.base), ['NATURE', 'FRIEND', 'HISTORY', 'CARE', 'DANGER']);
  assert.equal(JSON.stringify(adjectives.segments).includes('Words:'), false);

  const cloze = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-pd-a-1-2-2-exercise1');
  assert.equal(cloze.format, 'choice');
  assert.equal(cloze.instruction, 'Choose the correct option (A, B, C or D).');
  assert.equal(cloze.items[0].itemId, 'pdf-pd-a-1-2-2-exercise1-g01');
  assert.equal(cloze.items[0].answerLetter, 'A');
  assert.equal(cloze.items[0].answers[0], 'A (my)');
  assert.equal(JSON.stringify(cloze.segments).includes('A. my'), false);

  for (const exercise of TRAINING_PDF_BANK.exercises) {
    if (exercise.format !== 'choice') continue;
    for (const item of exercise.items) {
      assert.deepEqual(item.options.map((option) => option.id), ['A', 'B', 'C', 'D'], item.itemId);
      assert.ok(item.answerLetter, item.itemId);
    }
  }
  assert.equal(PILOT_TRAINING_SETS[0].instruction, 'Transform the word in brackets.');
  assert.equal(PILOT_TRAINING_SETS[1].instruction, 'Complete the second sentence using the word given. Use 2–5 words, including the word given. Do not change the word given.');
  assert.equal(/\([A-Z]{2,}/.test(JSON.stringify(PILOT_TRAINING_SETS[0].segments)), false);

  const titles = new Map(TRAINING_PDF_BANK.lessons.map((lesson) => [lesson.code, lesson.title]));
  assert.equal(titles.get('A.2.1.4'), 'Dual-Pattern Verbs with Meaning Changes');
  assert.equal(titles.get('A.1.1.2.3'), 'Irregular Verb-to-Noun Forms');
  assert.equal(titles.get('A.1.1.3.2'), 'Irregular Adjective-to-Noun Forms');
  assert.equal(titles.get('A.1.1.3.1'), 'Abstract Nouns');
  assert.equal(titles.get('A.1.3.3'), 'Adjective-to-Adverb Formations');
  const community = TRAINING_PDF_BANK.exercises.find((row) => row.exerciseId === 'pdf-nn-a-1-1-1-1-exercise3');
  assert.equal(community.setLabel, 'Exercise 3');
  for (const exercise of TRAINING_PDF_BANK.exercises) {
    assert.match(exercise.setLabel, /^Exercise \d+$/, exercise.exerciseId);
    assert.equal(/\b(?:Foundation|Intermediate|Upper B2|FCE exam simulation|A2A|A2N)\b/.test(`${exercise.setLabel} ${exercise.lessonTitle}`), false, exercise.exerciseId);
    if (exercise.format !== 'formation') continue;
    exercise.segments.forEach((part, index) => {
      if (!part?.gapId) return;
      const item = exercise.items.find((entry) => entry.itemId === part.gapId);
      const following = exercise.segments[index + 1];
      if (typeof following !== 'string' || !item?.base) return;
      assert.equal(new RegExp(`^\\s*\\(\\s*${item.base}\\s*\\)`).test(following), false, item.itemId);
    });
  }
});
