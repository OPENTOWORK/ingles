import { B2_EXAM_SLOT_MAX } from '@/lib/b2ExamCatalog';
import { starsFromPartExerciseScore } from '@/utils/skillPartFirstProgress';
import { getSortedExamSlots } from '@/utils/skillPracticeNavigation';

/** Best star rating (0–3) for a part across all exam slots. */
export function getBestPartStars(progressBySlot = {}, partNumber, slots = []) {
  let best = 0;
  for (const slot of slots) {
    const part = progressBySlot[slot]?.parts?.[partNumber];
    const stars = starsFromPartExerciseScore(part);
    if (stars > best) best = stars;
  }
  return best;
}

export function countPartAttempts(progressBySlot = {}, partNumber, slots = []) {
  let count = 0;
  for (const slot of slots) {
    if (progressBySlot[slot]?.parts?.[partNumber]?.total > 0) count += 1;
  }
  return count;
}

export function getBestPartScore(progressBySlot = {}, partNumber, slots = []) {
  let best = null;
  for (const slot of slots) {
    const part = progressBySlot[slot]?.parts?.[partNumber];
    if (!part?.total) continue;
    const stars = starsFromPartExerciseScore(part);
    if (!best || stars > best.stars || (stars === best.stars && part.correct > best.correct)) {
      best = { ...part, stars, slot };
    }
  }
  return best;
}

export function getExerciseStars(progressBySlot = {}, partNumber, slot) {
  const part = progressBySlot[slot]?.parts?.[partNumber];
  return starsFromPartExerciseScore(part);
}

export function getExerciseScore(progressBySlot = {}, partNumber, slot) {
  return progressBySlot[slot]?.parts?.[partNumber] ?? null;
}

/** Resultado guardado de un test en esta parte: aprobado, suspenso o sin intento. */
export function getPartSlotOutcome(progressBySlot = {}, partNumber, slot) {
  const part = progressBySlot?.[slot]?.parts?.[partNumber];
  if (!part || !(Number(part.total) > 0)) return null;
  return part.passed ? 'passed' : 'failed';
}

/**
 * First unlocked test in this part that is not passed.
 * Passed tests are skipped even when they have stars. If every unlocked test
 * is passed, stay on the last one.
 */
export function findNextUnpassedExerciseSlot(
  progressBySlot = {},
  partNumber,
  examenIdBySlot = {},
  options = {},
) {
  const slots = getSortedExamSlots(examenIdBySlot);
  let lastUnlocked = slots[0] ?? 1;
  for (const slot of slots) {
    if (!isExerciseSlotUnlocked(progressBySlot, partNumber, slot, examenIdBySlot, options)) continue;
    lastUnlocked = slot;
    if (getPartSlotOutcome(progressBySlot, partNumber, slot) !== 'passed') return slot;
  }
  return lastUnlocked;
}

/**
 * Exercise 1 is always open; later slots need ≥1 star on the previous exercise in the part.
 * `bypassStarGating` opens every slot (see `bypassesExamStarGating`).
 */
export function isExerciseSlotUnlocked(
  progressBySlot = {},
  partNumber,
  examSlot,
  examenIdBySlotOrSlots = {},
  { bypassStarGating = false, maxExamSlot = B2_EXAM_SLOT_MAX } = {},
) {
  const slot = Number(examSlot);
  if (bypassStarGating) return true;
  if (Number.isFinite(maxExamSlot) && slot > maxExamSlot) return false;
  const slots = Array.isArray(examenIdBySlotOrSlots)
    ? [...examenIdBySlotOrSlots].sort((a, b) => a - b)
    : getSortedExamSlots(examenIdBySlotOrSlots);
  const idx = slots.indexOf(slot);
  if (idx <= 0) return true;
  const prevSlot = slots[idx - 1];
  return getExerciseStars(progressBySlot, partNumber, prevSlot) >= 1;
}
