import { GAP_FILL_EXERCISES } from '@/data/trainingGapFillContent';
import { approvedTrainingSkillId } from '@/lib/learningItemResults/trainingAdapter';

/**
 * Current authored gap-fill sets. A set is ready only when it already has a catalog skillId.
 * This does not invent one from the level number.
 */
export function gapFillSetsMissingApprovedSkill() {
  return Object.values(GAP_FILL_EXERCISES)
    .filter((exercise) => !approvedTrainingSkillId(exercise?.skillId))
    .map((exercise) => ({
      exerciseId: exercise.exerciseId,
      title: exercise.title,
      itemCount: exercise.items?.length || 0,
      reason: exercise?.skillId ? 'unapproved-skill' : 'missing-skill',
    }));
}
