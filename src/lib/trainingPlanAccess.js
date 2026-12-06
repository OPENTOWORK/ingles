import { getPlanBySlug } from '@/data/financialPlanConfig';
import { groupTrainingLessons, locateTrainingSkill } from '@/lib/trainingCatalog';
import { isTrainingFreeSample } from '@/lib/trainingGuestSample';

/**
 * Free playable exercises per lesson (estructura).
 * Free students get the first one; the rest open the Plus paywall.
 */
export const FREE_TRAINING_LEVELS_PER_STRUCTURE = 1;

/**
 * @param {object | null | undefined} entitlements
 * @returns {number | null} null = unlimited
 */
export function getTrainingLevelsPerStructureCap(entitlements) {
  if (!entitlements || !Object.prototype.hasOwnProperty.call(entitlements, 'trainingLevelsPerStructure')) {
    return null;
  }
  const raw = entitlements.trainingLevelsPerStructure;
  if (raw == null) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

/** Product rule from plan config (preferred over stale DB entitlement blobs). */
export function getTrainingLevelsPerStructureCapForPlan(planSlug) {
  return getTrainingLevelsPerStructureCap(getPlanBySlug(planSlug).entitlements);
}

/** Tips stay open; the free/plus cap only applies to practice exercises. */
export function trainingLessonPlayableExercises(exercises) {
  return (exercises || []).filter((exercise) => exercise?.kind !== 'tips');
}

/**
 * Index of an exercise inside its lesson (0-based), or -1 if missing.
 */
export function trainingExerciseIndexInLesson(skillId, exerciseId) {
  const skill = locateTrainingSkill(skillId)?.skill;
  if (!skill) return -1;
  const lessons = groupTrainingLessons(trainingLessonPlayableExercises(skill.exercises));
  for (const lesson of lessons) {
    const index = lesson.exercises.findIndex((exercise) => exercise.exerciseId === String(exerciseId || ''));
    if (index >= 0) return index;
  }
  return -1;
}

/**
 * Whether this catalog exercise is open for the visitor.
 * Guests: one sample per skill. Free students: first N exercises per lesson. Plus: all.
 */
export function canAccessTrainingCatalogExercise(exercise, {
  guest = false,
  applyLimits = true,
  planSlug = 'free',
} = {}) {
  if (!exercise?.exerciseId) return false;
  if (exercise.kind === 'tips') return !guest;

  if (guest) {
    return isTrainingFreeSample(exercise.skillId, exercise.exerciseId);
  }

  if (!applyLimits) return true;

  const cap = getTrainingLevelsPerStructureCapForPlan(planSlug);
  if (cap == null) return true;

  const index = trainingExerciseIndexInLesson(exercise.skillId, exercise.exerciseId);
  if (index < 0) return false;
  return index < cap;
}
