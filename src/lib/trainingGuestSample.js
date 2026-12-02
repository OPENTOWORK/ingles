import { locateTrainingSkill } from '@/lib/trainingCatalog';

/** The free sample is the first published exercise of that subcategory, in catalog order. */
export function trainingFreeSample(skillId) {
  return locateTrainingSkill(skillId)?.skill?.exercises?.[0] || null;
}

export function isTrainingFreeSample(skillId, exerciseId) {
  const sample = trainingFreeSample(skillId);
  return Boolean(sample) && sample.exerciseId === String(exerciseId || '');
}

export function trainingAuthHrefs(destination) {
  const next = encodeURIComponent(destination || '/training/');
  return {
    registerHref: `/registro/?next=${next}`,
    loginHref: `/login/?next=${next}`,
  };
}
