import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  PILOT_TRAINING_SETS,
  getPilotTrainingSet,
  gradePilotAnswer,
  pilotAttemptRecords,
  pilotJourneyKeys,
  pilotSetReady,
  pilotStars,
} from '@/data/trainingPilotSets.js';
import { assessAttemptCompletion, trainingJourneyPool } from '@/lib/learningItemResults/attemptCompletion.js';
import { prepareLearningItemResult } from '@/lib/learningItemResults/prepare.js';
import { buildTrainingCatalog, visibleTrainingExercises } from '@/lib/trainingCatalog.js';

const ATTEMPT = '11111111-1111-4111-8111-111111111111';
const USER = '22222222-2222-4222-8222-222222222222';

describe('pilot training sets', () => {
  it('publishes the noun set and the reporting-passive set under their canonical skills', () => {
    const catalog = buildTrainingCatalog();
    const skills = catalog.groups.flatMap((group) => group.skills);
    const nouns = skills.find((skill) => skill.skillId === 'NN');
    const reported = skills.find((skill) => skill.skillId === 'RS');
    const nounSet = nouns.exercises.find((exercise) => exercise.exerciseId === 'pilot-nn-agent-suffixes');
    const passiveSet = reported.exercises.find((exercise) => exercise.exerciseId === 'pilot-rs-reporting-passives');
    assert.equal(nounSet.href, '/training/set/pilot-nn-agent-suffixes/?skill=NN');
    assert.equal(nounSet.itemCount, 8);
    assert.equal(passiveSet.href, '/training/set/pilot-rs-reporting-passives/?skill=RS');
    assert.equal(passiveSet.itemCount, 5);
    assert.equal(catalog.groups.find((group) => group.id === 'nouns').skills.some((skill) => skill.skillId === 'NN'), true);
    assert.equal(catalog.groups.find((group) => group.id === 'syntax').skills.some((skill) => skill.skillId === 'RS'), true);
  });

  it('keeps one result per gap and completes only the whole shown set', () => {
    const set = getPilotTrainingSet('pilot-nn-agent-suffixes');
    const answers = Object.fromEntries(set.items.map((item) => [item.itemId, item.answers[0]]));
    answers[set.items[0].itemId] = '  Postman ';
    assert.equal(pilotSetReady(set, { [set.items[0].itemId]: 'postman' }), false);
    assert.equal(gradePilotAnswer(set.items[0], '  Postman ').correct, true);
    assert.equal(gradePilotAnswer(set.items[1], 'artist').correct, false);
    const records = pilotAttemptRecords(set, answers);
    assert.equal(records.length, 8);
    assert.deepEqual(records.map((record) => record.itemKey), trainingJourneyPool(set.exerciseId, 'NN'));
    assert.equal(records.every((record) => record.skillId === 'NN' && record.pointsMax === 1), true);
    assert.equal(records[0].pointsAwarded, 1);
    const prepared = prepareLearningItemResult({
      userId: USER,
      body: {
        source: 'training',
        practiceMode: 'training',
        attemptId: ATTEMPT,
        itemKey: records[0].itemKey,
        skillId: 'VB',
        journeySkill: 'NN',
        exerciseId: set.exerciseId,
        pointsAwarded: 1,
        pointsMax: 1,
        studentAnswer: 'postman',
      },
    });
    assert.equal(prepared.ok, true);
    assert.equal(prepared.row.skill_id, 'NN');
    const finished = assessAttemptCompletion({
      source: 'training',
      exerciseId: set.exerciseId,
      skillId: 'NN',
      itemKeys: records.map((record) => record.itemKey),
      recordedKeys: records.map((record) => record.itemKey),
    });
    const partial = assessAttemptCompletion({
      source: 'training',
      exerciseId: set.exerciseId,
      skillId: 'NN',
      itemKeys: records.map((record) => record.itemKey).slice(0, 7),
      recordedKeys: records.map((record) => record.itemKey).slice(0, 7),
    });
    assert.equal(finished.ok, true);
    assert.equal(partial.ok, false);
    assert.equal(pilotStars(8, 8), 2);
    assert.equal(pilotStars(7, 8), 1);
  });

  it('accepts only the two-to-five-word reporting passive keys', () => {
    const set = getPilotTrainingSet('pilot-rs-reporting-passives');
    assert.equal(set.setLabel, 'Exercise 5');
    assert.equal(set.exerciseId, 'pilot-rs-reporting-passives');
    assert.equal(set.items.length, 5);
    assert.deepEqual(pilotJourneyKeys(set.exerciseId, 'PC'), []);
    for (const item of set.items) {
      assert.equal(gradePilotAnswer(item, item.answers[0].toUpperCase()).correct, true);
      assert.equal(item.answers[0].split(' ').length <= 5, true);
      assert.equal(item.answers[0].split(' ').includes(item.given.toLowerCase()), true);
    }
    const tooLong = 'are reported to have been damaged';
    assert.equal(set.items.some((item) => item.answers.includes(tooLong)), false);
    assert.equal(gradePilotAnswer(set.items[0], 'is believed as being').correct, false);
    assert.equal(gradePilotAnswer(set.items[0], '').answered, false);
    const records = pilotAttemptRecords(set, Object.fromEntries(
      set.items.map((item) => [item.itemId, item.answers[0]]),
    ));
    assert.equal(new Set(records.map((record) => record.itemKey)).size, 5);
    assert.equal(records.every((record) => record.skillId === 'RS'), true);
  });

  it('records for the signed-in student and does not use the pilot allowlist', () => {
    const catalog = buildTrainingCatalog();
    const nouns = catalog.groups.flatMap((group) => group.skills).find((skill) => skill.skillId === 'NN');
    assert.equal(visibleTrainingExercises(nouns.exercises).some((exercise) => exercise.exerciseId === 'pilot-nn-agent-suffixes'), true);
    const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');
    const route = fs.readFileSync(path.join(root, 'src/app/api/learning/item-results/route.js'), 'utf8');
    const completion = fs.readFileSync(path.join(root, 'src/app/api/learning/attempt-completions/route.js'), 'utf8');
    const trainingPage = fs.readFileSync(path.join(root, 'src/app/training/page.js'), 'utf8');
    const home = fs.readFileSync(path.join(root, 'src/app/training/TrainingHomeClient.js'), 'utf8');
    assert.doesNotMatch(route, /isLearningPilotUser|pilot-disabled|pilotDisabled/);
    assert.doesNotMatch(completion, /isLearningPilotUser|pilot-disabled/);
    assert.match(route, /learningReadScope\(await sessionUserId\(request\)/);
    assert.match(route, /prepareLearningItemResult\(\{ userId, body: item \}\)/);
    assert.match(route, /\.eq\('user_id', scope\.userId\)/);
    assert.match(completion, /\.eq\('user_id', userId\)/);
    assert.doesNotMatch(completion, /body\.userId|body\.user_id/);
    assert.doesNotMatch(trainingPage, /GuestModuleLock/);
    assert.match(home, /process\.env\.NODE_ENV === 'development' \? searchParams\.get\('sample'\) : ''/);
    const catalogSource = fs.readFileSync(path.join(root, 'src/lib/trainingCatalog.js'), 'utf8');
    assert.doesNotMatch(catalogSource, /trainingPilotSets/);
  });

  it('does not publish the picture exercise or the doubtful keys', () => {
    const published = PILOT_TRAINING_SETS.flatMap((set) => set.items.flatMap((item) => item.answers));
    for (const answer of ['policewoman', 'is said to have been built', 'are reported to have been seen', tooLongSafe()]) {
      assert.equal(published.includes(answer), false);
    }
  });
});

function tooLongSafe() {
  return 'are reported to have been damaged';
}
