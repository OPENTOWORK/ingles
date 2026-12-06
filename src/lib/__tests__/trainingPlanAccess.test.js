import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessTrainingCatalogExercise,
  FREE_TRAINING_LEVELS_PER_STRUCTURE,
  getTrainingLevelsPerStructureCapForPlan,
  trainingExerciseIndexInLesson,
} from '../trainingPlanAccess.js';
import { locateTrainingSkill } from '../trainingCatalog.js';

test('caps Free Training at one open level per structure', () => {
  assert.equal(getTrainingLevelsPerStructureCapForPlan('free'), FREE_TRAINING_LEVELS_PER_STRUCTURE);
  assert.equal(FREE_TRAINING_LEVELS_PER_STRUCTURE, 1);
  assert.equal(getTrainingLevelsPerStructureCapForPlan('premium'), null);
});

test('opens the first exercise of a lesson for Free and locks the rest behind Plus', () => {
  const skill = locateTrainingSkill('NN')?.skill;
  assert.ok(skill);
  const lessonExercises = skill.exercises.filter((exercise) => exercise.kind !== 'tips');
  const firstLessonCode = lessonExercises[0].lessonCode;
  const sameLesson = lessonExercises.filter((exercise) => exercise.lessonCode === firstLessonCode);
  assert.ok(sameLesson.length >= 2);

  assert.equal(trainingExerciseIndexInLesson('NN', sameLesson[0].exerciseId), 0);

  assert.equal(
    canAccessTrainingCatalogExercise(sameLesson[0], {
      guest: false,
      applyLimits: true,
      planSlug: 'free',
    }),
    true,
  );
  assert.equal(
    canAccessTrainingCatalogExercise(sameLesson[1], {
      guest: false,
      applyLimits: true,
      planSlug: 'free',
    }),
    false,
  );
  assert.equal(
    canAccessTrainingCatalogExercise(sameLesson[1], {
      guest: false,
      applyLimits: true,
      planSlug: 'premium',
    }),
    true,
  );
});

test('keeps guest access to one sample per skill only', () => {
  const skill = locateTrainingSkill('NN')?.skill;
  const first = skill.exercises[0];
  const second = skill.exercises[1];
  assert.equal(canAccessTrainingCatalogExercise(first, { guest: true }), true);
  assert.equal(canAccessTrainingCatalogExercise(second, { guest: true }), false);
});
