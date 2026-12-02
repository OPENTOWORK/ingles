import {
  ruoeBlockForSection,
  ruoeSkillAvailability,
  trainingRouteForSkill,
} from '@/lib/ruoeErrorAnalytics/trainingRoutes';

/**
 * Central exam-tag catalog. Visible names live here and match
 * RUOE_TAG_TO_TRAINING_SKILL.csv. Exam items store the code only.
 *
 * RF is reserved for genuine reported statements or questions and is not imported.
 * TP is retired: those items are already PP or TE.
 */

export const RUOE_SKILL_CATALOG = Object.freeze([
  row('NN', 'NN', 'Nouns', 'A.1.1', 'covered'),
  row('PD', 'PD', 'Pronouns & Determiners', 'A.1.2', 'covered'),
  row('AD', 'AD', 'Adjectives & Adverbs', 'A.1.3', 'covered'),
  row('QC', 'QC', 'Quantifiers & Comparatives', 'A.1.4', 'covered'),
  row('WH', 'WH', 'Wh- words & Relative Clauses', 'A.1.5', 'covered'),
  row('NO', 'NO', 'Negatives, Opposites & Distributives', 'A.1.6', 'covered'),
  row('VB', 'VB', 'Verbs & Basic Tenses', 'A.2.1', 'covered'),
  row('AX', 'AX', 'Auxiliary Verbs & Emphasis', 'A.2.2', 'covered'),
  row('PP', 'PP', 'Present Perfect & Past Tenses', 'A.2.3', 'covered'),
  row('TE', 'TE', 'Time Expressions & Temporal Clauses', 'A.2.5', 'covered'),
  row('PR', 'PR', 'Prepositions of Time, Place & Movement', 'A.2.6', 'covered'),
  row('MO', 'MO', 'Modal Verbs & Past Modals', 'A.3.1', 'covered'),
  row('MD', 'MO', 'Modal Verbs & Past Modals', 'A.3.1', 'alias'),
  row('MC', 'MO', 'Modal Verbs & Past Modals', 'A.3.1', 'alias'),
  row('CD', 'CD', 'Conditionals & Wishes', 'A.3.2', 'covered'),
  row('CC', 'CD', 'Conditionals & Wishes', 'A.3.2', 'alias'),
  row('PC', 'PC', 'Passive Voice & Causatives', 'A.3.3', 'covered'),
  row('RS', 'RS', 'Reported Speech & Reporting Verbs', 'A.3.4', 'covered'),
  row('RV', 'RS', 'Reported Speech & Reporting Verbs', 'A.3.4', 'alias'),
  row('VP', 'VP', 'Verb Patterns & Verb Prepositions', 'A.3.5', 'covered'),
  row('IF', 'VP', 'Verb Patterns & Verb Prepositions', 'A.3.5', 'alias'),
  row('DV', 'VP', 'Verb Patterns & Verb Prepositions', 'A.3.5', 'alias'),
  row('DG', 'DG', 'Degree & Result Structures', 'A.3.6', 'new_training_group_required'),
  row('PV', 'PV', 'Phrasal Verbs & Prepositional Verbs', 'B.01', 'covered'),
  row('CO', 'CO', 'Collocations & Fixed Pairs', 'B.02', 'covered'),
  row('EX', 'EX', 'Idioms & Fixed Expressions', 'B.03', 'covered'),
  row('ME', 'ME', 'Meaning & Lexical Precision', 'B.04', 'covered'),
  row('LN', 'LN', 'Linkers & Discourse Markers', 'B.05', 'covered'),
]);

/** Scope notes that are not display names. */
export const RUOE_TAG_SCOPE_NOTES = Object.freeze({
  VP: 'Includes infinitive complements.',
  MD: 'Necessity, deduction, ability and past modals.',
  QC: 'Comparisons, superlatives and quantifier transformations.',
  DG: 'so/such … that, too and enough. Exercises for A.3.6 are not available yet.',
  CC: 'Conditionals, counterfactuals, wishes, if only and would rather.',
  RV: 'Reporting verb patterns such as advised, asked, warned and announced. RF stays reserved.',
});

const RESERVED = Object.freeze({
  RF: 'Reserved for genuine reported statements or questions. Not imported.',
  TP: 'Retired. Former items are PP or TE.',
});

const byExamTag = new Map(RUOE_SKILL_CATALOG.map((entry) => [entry.examTag, entry]));

/** Skill ids the catalog owns. Aliases such as MD stay exam tags and are not skill ids. */
const canonicalSkillIds = new Set(
  RUOE_SKILL_CATALOG.filter((entry) => entry.examTag === entry.skillId).map((entry) => entry.skillId),
);

export function isCanonicalRuoeSkillId(skillId) {
  return canonicalSkillIds.has(String(skillId || ''));
}

function row(examTag, skillId, visibleName, trainingSection, status) {
  return Object.freeze({ examTag, skillId, visibleName, trainingSection, status });
}

export function getRuoeSkillDefinition(examTag) {
  return byExamTag.get(examTag) || null;
}

export function isReservedRuoeTag(examTag) {
  return Object.prototype.hasOwnProperty.call(RESERVED, examTag);
}

/**
 * One exam tag → canonical skill and Training route.
 * Aliases keep their examTag and resolve to the skillId route.
 * Coming-soon skills stay in the catalog with trainingRoute null.
 */
export function resolveRuoeTrainingDestination(examTag) {
  const definition = byExamTag.get(examTag);
  if (!definition) return null;

  const availability = ruoeSkillAvailability(definition.skillId);
  return {
    examTag: definition.examTag,
    skillId: definition.skillId,
    visibleName: definition.visibleName,
    section: definition.trainingSection,
    block: ruoeBlockForSection(definition.trainingSection),
    availability,
    trainingRoute: trainingRouteForSkill(definition.skillId),
  };
}
