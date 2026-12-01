import { isCanonicalRuoeSkillId } from '@/lib/ruoeErrorAnalytics/taxonomy';
import { RUOE_SKILL_AVAILABILITY, ruoeSkillAvailability } from '@/lib/ruoeErrorAnalytics/trainingRoutes';

/**
 * Item skill for Training.
 * A homogeneous set can share one skillId. A mixed set carries one skillId per item.
 * The level number, the URL and the interaction type are not evidence.
 */

export const HOMOGENEOUS_SET_SKILLS = Object.freeze({
  'b2-basic-01': 'VB',
  'b2-basic-02': 'VB',
  'b2-basic-03': 'PP',
  'b2-basic-04': 'PP',
  'b2-basic-05': 'VB',
  'b2-basic-06': 'PP',
  'b2-basic-07': 'PP',
  'b2-basic-08': 'PP',
  'b2-basic-09': 'CD',
  'b2-basic-10': 'CD',
  'b2-basic-11': 'CD',
  'b2-basic-12': 'MO',
  'b2-basic-13': 'MO',
  'b2-basic-14': 'MO',
  'b2-basic-15': 'MO',
  'b2-basic-16': 'PC',
  'b2-basic-17': 'PC',
  'b2-basic-18': 'RS',
  'b2-basic-19': 'QC',
  'b2-basic-20': 'PD',
  'b2-basic-21': 'QC',
  'b2-basic-22': 'PR',
  'b2-basic-23': 'LN',
});

/** Core items of the two mixed B2 basic sets. Type items are classified from their own content. */
const ITEM_SKILLS = Object.freeze({
  'b2-basic-24-q01': 'WH',
  'b2-basic-24-q02': 'LN',
  'b2-basic-24-q03': 'WH',
  'b2-basic-24-q04': 'WH',
  'b2-basic-24-q05': 'WH',
  'b2-basic-24-q06': 'LN',
  'b2-basic-24-q07': 'WH',
  'b2-basic-24-q08': 'WH',
  'b2-basic-24-q09': 'WH',
  'b2-basic-24-q10': 'WH',
  'b2-basic-24-q11': 'LN',
  'b2-basic-24-q12': 'WH',
  'b2-basic-25-q01': 'VB',
  'b2-basic-25-q02': 'VB',
  'b2-basic-25-q03': 'ME',
  'b2-basic-25-q04': 'PD',
  'b2-basic-25-q05': 'NN',
  'b2-basic-25-q06': 'VB',
  'b2-basic-25-q07': 'VP',
  'b2-basic-25-q08': 'VP',
  'b2-basic-25-q09': 'ME',
  'b2-basic-25-q10': 'PD',
  'b2-basic-25-q11': 'QC',
  'b2-basic-25-q12': 'VP',
});

const AMBIGUOUS_ITEMS = Object.freeze({});

const TAG_SKILL = Object.freeze({
  subject_verb_agreement: 'VB',
  frequency_adverbs: 'AD',
  article_choice: 'PD',
  quantifier_choice: 'QC',
  preposition_choice: 'PR',
  phrasal_verbs: 'PV',
  collocations: 'CO',
  linker_choice: 'LN',
  passive_form: 'PC',
  reported_statements: 'RS',
  reported_questions: 'RS',
  verb_patterns: 'VP',
  present_perfect_for_since: 'TE',
  present_perfect_result: 'TE',
  tense_sequence: 'PP',
  modal_certainty: 'MO',
  register_choice: 'ME',
});

const TAG_PREFIXES = Object.freeze([
  ['present_perfect', 'PP'],
  ['past_perfect', 'PP'],
  ['past_simple', 'PP'],
  ['past_continuous', 'PP'],
  ['present_simple', 'VB'],
  ['present_continuous', 'VB'],
  ['future_', 'VB'],
  ['going_to', 'VB'],
  ['conditional', 'CD'],
  ['modal', 'MO'],
  ['passive', 'PC'],
  ['reported', 'RS'],
  ['relative', 'WH'],
  ['adverb', 'AD'],
  ['adjective', 'AD'],
  ['article', 'PD'],
  ['quantif', 'QC'],
  ['phrasal', 'PV'],
  ['collocation', 'CO'],
  ['linker', 'LN'],
  ['gerund', 'VP'],
  ['infinitive', 'VP'],
  ['verb_pattern', 'VP'],
]);

const NON_GRAMMAR_TAGS = new Set([
  'pronunciation_sounds',
  'word_stress',
  'dictation_accuracy',
  'listening_detail',
  'reading_gist',
  'reading_detail',
  'translation_to_english',
  'translation_to_spanish',
  'british_american',
  'functional_language',
  'speaker_intention',
  'text_sequencing',
  'text_cohesion',
  'image_choice',
  'odd_sound',
  'word_classes',
]);

const NOUN_TOPICS = new Set([
  'Nouns: the classroom',
  'Nouns: family',
  'Plurals',
  'Countable and uncountable',
  'Complex noun phrases',
  'Nominalisation',
]);

const WHY_RULES = Object.freeze([
  ['WH', /\b(relative clause|relative pronoun|non-defining|defining clause|refers to a person|refers to a thing)\b/i],
  ['AX', /\b(emphatic|for emphasis)\b|\bemphasis\b/i],
  ['NO', /\b(anyone|anybody|someone|somebody|no one|nobody|everybody|neither|either)\b/i],
  ['AD', /\b(frequency adverb|adjective|adverb)\b/i],
  ['TE', /\b(starting point|for a period|time expression|\bsince\b|\balready\b|\byet\b)\b/i],
  ['DG', /\b(too \w+ to|enough to|so \w+ that|such a)\b/i],
  ['PP', /\b(present perfect|past perfect|past simple|past continuous)\b/i],
  ['VB', /\b(present simple|present continuous|going to|gonna|timetable|third person)\b/i],
  ['CD', /\b(conditional|if only|\bwish\b)\b/i],
  ['PC', /\bpassive\b/i],
  ['RS', /\breported\b/i],
  ['MO', /\b(modal|obligation|permission|deduction|have to)\b/i],
  ['QC', /\b(quantifier|comparative|superlative)\b/i],
  ['LN', /\b(linker|although|however|as a result|so that|in case)\b/i],
  ['VP', /\b(gerund|infinitive|verb pattern|want to|spoke to|give the file to)\b/i],
  ['PR', /\bpreposition\b/i],
  ['PV', /\bphrasal\b/i],
  ['CO', /\bcollocation\b/i],
  ['PD', /\b(article|possessive|subject pronoun|object pronoun|she and i)\b/i],
  ['NN', /\b(plural noun|uncountable noun|countable noun|noun form)\b/i],
  ['ME', /\b(synonym|informal way|formal (?:form|report|english|quantifier))\b/i],
]);

function itemKey(item) {
  return String(item?.itemId || item?.id || '');
}

export function trainingExerciseIdFromItem(item, exerciseId) {
  if (exerciseId) return String(exerciseId);
  const match = itemKey(item).match(/^([a-z0-9]+(?:-[a-z0-9]+)*-\d{2})-[a-z]/i);
  return match ? match[1] : '';
}

function isCoreItem(item, exerciseId) {
  return HOMOGENEOUS_SET_SKILLS[exerciseId] && /-q\d+$/i.test(itemKey(item));
}

function itemTag(item) {
  return String(item?.errorTag || item?.tag || '');
}

function explanation(item) {
  return String(item?.why || item?.explanation || '')
    .replace(/This item practises\s+[^.]+[.]?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function evidenceText(item) {
  return [explanation(item), item?.sentence, item?.question, item?.instruction]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ');
}

function tagSkill(tag) {
  if (!tag || NON_GRAMMAR_TAGS.has(tag)) return null;
  if (TAG_SKILL[tag]) return TAG_SKILL[tag];
  const prefixed = TAG_PREFIXES.find(([prefix]) => tag.startsWith(prefix));
  return prefixed ? prefixed[1] : null;
}

function skillsInText(text) {
  const found = [];
  for (const [skillId, pattern] of WHY_RULES) {
    if (pattern.test(text) && !found.includes(skillId)) found.push(skillId);
  }
  return found;
}

function assigned(skillId, source) {
  return { skillId, status: 'assigned', source, candidates: [skillId], reason: '', recommendation: '' };
}

function unassigned(reason) {
  return { skillId: null, status: 'unassigned', source: reason, candidates: [], reason, recommendation: '' };
}

function ambiguous(candidates, reason, recommendation) {
  return {
    skillId: null,
    status: 'ambiguous',
    source: 'content',
    candidates,
    reason,
    recommendation,
  };
}

function fromPronounChoice(item) {
  const text = evidenceText(item);
  if (/\b(anyone|anybody|someone|somebody|no one|nobody|everybody|neither|either)\b/i.test(text)) {
    return assigned('NO', 'pronoun-choice');
  }
  if (/\b(article|possessive|subject|object pronoun|she and i)\b/i.test(text)) {
    return assigned('PD', 'pronoun-choice');
  }
  return unassigned('pronoun-choice-unclear');
}

function fromTopicVocabulary(topic) {
  if (NOUN_TOPICS.has(topic)) return assigned('NN', 'noun-topic');
  return unassigned('topic-vocabulary');
}

function fromExplanation(item) {
  const found = skillsInText(evidenceText(item));
  if (found.length === 1) return assigned(found[0], 'explanation');
  if (found.length > 1) return unassigned('several-signals');
  return unassigned('no-clear-skill');
}

export function resolveTrainingItemSkill(item, context = {}) {
  const key = itemKey(item);
  if (AMBIGUOUS_ITEMS[key]) {
    return { ...AMBIGUOUS_ITEMS[key], skillId: null, status: 'ambiguous', source: 'review' };
  }
  if (ITEM_SKILLS[key]) return assigned(ITEM_SKILLS[key], 'item-review');

  const exerciseId = trainingExerciseIdFromItem(item, context.exerciseId);
  if (isCoreItem(item, exerciseId)) return assigned(HOMOGENEOUS_SET_SKILLS[exerciseId], 'set');

  const tag = itemTag(item);
  if ((context.topic || '') === 'Too and enough' && /\b(too|enough)\b/i.test(evidenceText(item))) {
    return assigned('DG', 'degree');
  }
  if (tag === 'pronoun_choice') return fromPronounChoice(item);
  if (tag === 'topic_vocabulary') return fromTopicVocabulary(context.topic || '');
  if (NON_GRAMMAR_TAGS.has(tag)) return unassigned('not-a-grammar-skill');

  const fromTag = tagSkill(tag);
  if (fromTag) return assigned(fromTag, 'tag');

  if (
    tag === 'error_correction' ||
    tag === 'error_spotting' ||
    tag === 'sentence_combining' ||
    tag === 'key_word_transformation' ||
    tag === 'word_formation' ||
    tag === 'paraphrase_meaning' ||
    tag === 'synonyms_antonyms' ||
    tag === 'sentence_transformation' ||
    tag === 'informal_rewrite' ||
    !tag
  ) {
    return fromExplanation(item);
  }

  return fromExplanation(item);
}

export function isPlayableTrainingSkill(skillId) {
  return isCanonicalRuoeSkillId(skillId) && ruoeSkillAvailability(skillId) === RUOE_SKILL_AVAILABILITY.AVAILABLE;
}

/**
 * Stamp each item with its own skillId.
 * A requested playable skill keeps only those items.
 * A coming-soon skill keeps none: the tag is stored for later, not opened as practice.
 * With no skill, every classified item stays, still carrying its own skillId.
 */
export function filterItemsForTrainingSkill(items, skillId, context = {}) {
  const requested = String(skillId || '').trim();
  const stamped = (items || []).map((item) => {
    const decision = resolveTrainingItemSkill(item, {
      ...context,
      exerciseId: context.exerciseId || item.exerciseId,
    });
    return decision.skillId ? { ...item, skillId: decision.skillId } : { ...item, skillId: undefined };
  });
  if (!requested) return stamped;
  if (!isPlayableTrainingSkill(requested)) return [];
  return stamped.filter((item) => item.skillId === requested);
}

export function trainingInteractionType(item) {
  return String(item?.format || item?.type || 'unspecified');
}

/** Topics whose level is published under that skill when the items agree. */
export const TRAINING_TOPIC_SKILLS = Object.freeze({
  'Nouns: the classroom': 'NN',
  'Nouns: family': 'NN',
  Plurals: 'NN',
  'Countable and uncountable': 'NN',
  'Complex noun phrases': 'NN',
  Nominalisation: 'NN',
  'Adverbs of frequency': 'AD',
  'Stance adverbs': 'AD',
  'WH- questions': 'WH',
  'Relative who / which': 'WH',
  'Relative clauses': 'WH',
  'Defining/non-defining clauses': 'WH',
  'Non-defining relatives': 'WH',
  'Complex relatives': 'WH',
  'Reduced relatives': 'WH',
  'Indirect questions': 'WH',
  'Someone anyone no one': 'NO',
  'Verb to be': 'AX',
  'Have got': 'AX',
  'Question tags': 'AX',
  'Emphasis do / did': 'AX',
  'Emphasis structures': 'AX',
  'For since already yet': 'TE',
  'Like + -ing': 'VP',
  'Verb + to or -ing': 'VP',
  'Gerunds vs infinitives': 'VP',
  'Gerund vs infinitive': 'VP',
  'Verb patterns B1': 'VP',
  'Prepositions of place': 'PR',
  'Articles a / an / the': 'PD',
  'Articles in context': 'PD',
  'Present simple': 'VB',
  'Present continuous': 'VB',
  'Temporary situations': 'VB',
  'Present simple vs continuous': 'VB',
  'Present simple vs continuous review': 'VB',
  'Stative verbs': 'VB',
  'Going to': 'VB',
  Will: 'VB',
  'Will vs going to': 'VB',
  'Will vs going to review': 'VB',
  'Future forms review': 'VB',
  'Past simple regular': 'PP',
  'Past simple irregular': 'PP',
  'Past continuous': 'PP',
  'Present perfect intro': 'PP',
  'Present perfect vs past': 'PP',
  'Present perfect continuous': 'PP',
  'Past perfect': 'PP',
  'Past perfect exercises': 'PP',
  'Past perfect continuous': 'PP',
  'Can / cannot': 'MO',
  'Must and have to': 'MO',
  Should: 'MO',
  'Advice modals': 'MO',
  'Obligation modals': 'MO',
  'Possibility modals': 'MO',
  'Ability and permission': 'MO',
  'Deduction must and can’t': 'MO',
  'Past modals': 'MO',
  'Probability may and might': 'MO',
  'Modal transformations': 'MO',
  'Deduction modals': 'MO',
  'Probability modals': 'MO',
  'Modal error correction': 'MO',
  'Advanced modal gap fills': 'MO',
  'Modal past deduction': 'MO',
  'Present passive': 'PC',
  'Past passive': 'PC',
  'Passive present and past': 'PC',
  'Passive with by': 'PC',
  'Passive with modals': 'PC',
  'Passive error correction': 'PC',
  'Passive in news reports': 'PC',
  'Advanced passives': 'PC',
  'Advanced passives B1': 'PC',
  'Passive impersonal': 'PC',
  'Reported speech intro': 'RS',
  'Reported statements': 'RS',
  'Reported questions': 'RS',
  'Reporting dialogue completion': 'RS',
  'Zero conditional': 'CD',
  'First conditional': 'CD',
  'Second conditional': 'CD',
  'Third conditional': 'CD',
  'Second vs third conditional': 'CD',
  'Wish present': 'CD',
  'Wish past': 'CD',
  'If only': 'CD',
  'Wish/if only': 'CD',
  'Unless and as long as': 'CD',
  Comparatives: 'QC',
  Superlatives: 'QC',
});

const REVIEWED_MIXED_SKILLS = Object.freeze({
  'b2-basic-24': ['WH'],
  'b2-basic-25': ['VB', 'PD', 'QC', 'VP', 'NN'],
});

/**
 * A single template item of another task type does not publish the whole set under that skill.
 * Reviewed sets, homogeneous sets, topic clusters and larger item groups do.
 */
export function isCatalogResource(row) {
  if (!isPlayableTrainingSkill(row.skillId) || !row.itemCount) return false;
  const setSkill = HOMOGENEOUS_SET_SKILLS[row.exerciseId];
  if (setSkill === row.skillId) return true;
  if ((REVIEWED_MIXED_SKILLS[row.exerciseId] || []).includes(row.skillId)) return true;
  return TRAINING_TOPIC_SKILLS[row.title] === row.skillId && row.itemCount >= 2;
}
