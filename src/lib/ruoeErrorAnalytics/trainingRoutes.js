/**
 * Training navigation for RUOE Error Analytics.
 * The address is the canonical skill id: `/training/?skill=SKILL_ID`.
 * Coming-soon skills have no route and no practice link.
 */
import { PUBLISHED_TRAINING_SKILL_IDS } from '@/data/trainingPublishedSkills';

export const RUOE_BLOCK = Object.freeze({
  GRAMMAR: 'Grammar & Syntax',
  VOCABULARY: 'Vocabulary & Expressions',
});

export const RUOE_SKILL_AVAILABILITY = Object.freeze({
  AVAILABLE: 'available',
  COMING_SOON: 'coming_soon',
});

export const RUOE_EXERCISES_COMING_SOON = 'Exercises coming soon';
export const RUOE_PRACTISE_SKILL_LABEL = 'Practise this skill';

/** A skill is coming soon when the PDF catalog has no exercise for it. */

export function ruoeBlockForSection(section) {
  if (String(section).startsWith('B.')) return RUOE_BLOCK.VOCABULARY;
  return RUOE_BLOCK.GRAMMAR;
}

export function ruoeSkillAvailability(skillId) {
  return PUBLISHED_TRAINING_SKILL_IDS.has(skillId)
    ? RUOE_SKILL_AVAILABILITY.AVAILABLE
    : RUOE_SKILL_AVAILABILITY.COMING_SOON;
}

/** Available skills only. Coming-soon skills return null. */
export function trainingRouteForSkill(skillId) {
  if (ruoeSkillAvailability(skillId) !== RUOE_SKILL_AVAILABILITY.AVAILABLE) return null;
  return `/training/?skill=${skillId}`;
}

/**
 * Practice control for one resolved skill.
 * Coming soon shows the message and keeps the button inactive.
 */
export function ruoeSkillPracticeOffer(destination) {
  if (destination?.availability === RUOE_SKILL_AVAILABILITY.AVAILABLE && destination.trainingRoute) {
    return {
      active: true,
      href: destination.trainingRoute,
      label: RUOE_PRACTISE_SKILL_LABEL,
      message: null,
    };
  }
  return {
    active: false,
    href: null,
    label: null,
    message: RUOE_EXERCISES_COMING_SOON,
  };
}
