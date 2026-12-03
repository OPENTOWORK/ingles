import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  bypassesExamStarGating,
  hasFullNivelesLevelAccess,
  isExamModeSectionKeyBlockedForStudent,
  isExamStrategiesLockedForUser,
  isNivelesLevelComingSoonForUser,
  isTrainingLockedForUser,
  usesStudentContentRestrictions,
} from '@/constants/studentFeatureAccess.js';
import { planBypassesExamStarGating } from '@/data/financialPlanConfig.js';
import { B2_EXAM_SLOT_MAX } from '@/lib/b2ExamCatalog.js';
import { isExerciseSlotUnlocked } from '@/utils/b2StarsWayProgress.js';

const NO_PROGRESS = {};
const SLOTS = Array.from({ length: B2_EXAM_SLOT_MAX }, (_, i) => i + 1);

describe('staff exam slot access', () => {
  it('lets teachers, coordinators and admins skip star gating', () => {
    for (const role of ['profesor', 'teacher', 'coordinador', 'admin', 'informatico', 'Resp.marketing']) {
      assert.equal(bypassesExamStarGating(role), true, role);
    }
    assert.equal(bypassesExamStarGating('alumno'), false);
  });

  it('opens every slot for staff even when their plan cap is 1', () => {
    for (const slot of SLOTS) {
      assert.equal(
        isExerciseSlotUnlocked(NO_PROGRESS, 1, slot, SLOTS, {
          bypassStarGating: true,
          maxExamSlot: 1,
        }),
        true,
        `slot ${slot}`,
      );
    }
  });

  it('opens every test for Plus and Pro and keeps the free plan locked', () => {
    assert.equal(planBypassesExamStarGating('premium'), true);
    assert.equal(planBypassesExamStarGating('friendly_plus'), true);
    assert.equal(planBypassesExamStarGating('pro'), true);
    assert.equal(planBypassesExamStarGating('free'), false);
    assert.equal(planBypassesExamStarGating('starter'), false);
  });

  it('still caps students at their plan slot and requires a star to advance', () => {
    const opts = { bypassStarGating: false, maxExamSlot: 10 };
    assert.equal(isExerciseSlotUnlocked(NO_PROGRESS, 1, 1, SLOTS, opts), true);
    assert.equal(isExerciseSlotUnlocked(NO_PROGRESS, 1, 2, SLOTS, opts), false);
    assert.equal(isExerciseSlotUnlocked(NO_PROGRESS, 1, 11, SLOTS, opts), false);
  });

  it('gives teachers and coordinators full content access without student locks', () => {
    for (const role of ['profesor', 'teacher', 'coordinador', 'coordinator']) {
      assert.equal(hasFullNivelesLevelAccess(role), true, role);
      assert.equal(usesStudentContentRestrictions(role), false, role);
      assert.equal(isTrainingLockedForUser(role), false, role);
      assert.equal(isNivelesLevelComingSoonForUser(role, 'C1'), false, role);
      assert.equal(isExamModeSectionKeyBlockedForStudent(role, 'listening'), false, role);
      assert.equal(isExamModeSectionKeyBlockedForStudent(role, 'speaking'), false, role);
    }

    assert.equal(usesStudentContentRestrictions('alumno'), true);
    assert.equal(isTrainingLockedForUser('alumno'), false);
    assert.equal(isNivelesLevelComingSoonForUser('alumno', 'C1'), true);
    assert.equal(isExamModeSectionKeyBlockedForStudent('alumno', 'listening'), false);
    assert.equal(isExamModeSectionKeyBlockedForStudent('alumno', 'speaking'), false);
    assert.equal(isExamStrategiesLockedForUser('alumno', 'free'), false);
    assert.equal(isExamStrategiesLockedForUser('student', 'free'), false);
    assert.equal(isExamStrategiesLockedForUser('alumno', 'premium'), false);
    assert.equal(isExamStrategiesLockedForUser('profesor', 'free'), false);
  });
});
