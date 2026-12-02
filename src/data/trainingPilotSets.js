/**
 * Pilot sets from Training Exercises DRALO.pdf.
 * Left out of this batch:
 * - Agent suffixes, Exercise 2: it asks for two pictures and the PDF has none.
 * - Agent suffixes, Exercise 3: the prompt says "everyday her services", so policewoman is not a secure key.
 * - Reporting passives, Set 3 item 12: "is said to have been built" is six words.
 * - Reporting passives, Set 3 item 15: "are reported to have been seen" is six words.
 * - Reporting passives, Set 4 item 20: "are reported to have been damaged" is six words.
 */

const NN_ID = 'pilot-nn-agent-suffixes';
const RS_ID = 'pilot-rs-reporting-passives';

function gap(exerciseId, number, base, answers, explanation) {
  return {
    itemId: `${exerciseId}-g${String(number).padStart(2, '0')}`,
    base,
    answers,
    explanation,
  };
}

function transformation(exerciseId, number, fields) {
  return {
    itemId: `${exerciseId}-q${String(number).padStart(2, '0')}`,
    ...fields,
  };
}

const agentSuffixes = {
  exerciseId: NN_ID,
  skillId: 'NN',
  format: 'word-formation',
  title: 'Agent and profession suffixes',
  setLabel: 'Exercise 4',
  heading: 'Community Heroes',
  instruction: 'Read the text and change the word in CAPITALS so that it fits the gap. Type one word in each gap.',
  items: [
    gap(NN_ID, 1, 'POST', ['postman'], 'The gap follows “a local”, so it needs the singular person noun: postman.'),
    gap(NN_ID, 2, 'ART', ['artists'], '“Who organise” is plural, so the person noun is artists.'),
    gap(NN_ID, 3, 'MUSIC', ['musician'], '“A skilled” introduces one person: musician.'),
    gap(NN_ID, 4, 'SCIENCE', ['scientist'], '“A dedicated” introduces one person: scientist.'),
    gap(NN_ID, 5, 'HISTORY', ['historian'], '“A knowledgeable” introduces one person: historian.'),
    gap(NN_ID, 6, 'ENGINE', ['engineer'], '“An” introduces one person, and the vowel sound needs engineer.'),
    gap(NN_ID, 7, 'MOUNTAIN', ['mountaineers'], '“Contribute” is plural, so the person noun is mountaineers.'),
    gap(NN_ID, 8, 'JOURNAL', ['journalist'], '“A” introduces one person: journalist.'),
  ],
  segments: [
    'Every town depends on a wide range of people whose work often goes unnoticed. For example, a local ',
    { gap: 1 },
    ' (POST) may know more about the residents than anyone else because they meet people every day.',
    { break: true },
    'Cultural life is often enriched by talented ',
    { gap: 2 },
    ' (ART) who organise exhibitions and events for the public. In addition, a skilled ',
    { gap: 3 },
    ' (MUSIC) may inspire young people to develop their creative abilities.',
    { break: true },
    'Scientific progress is equally important. A dedicated ',
    { gap: 4 },
    ' (SCIENCE) can spend years researching solutions to environmental challenges. At the same time, a knowledgeable ',
    { gap: 5 },
    ' (HISTORY) can help communities understand their past and preserve important traditions.',
    { break: true },
    'Large projects frequently require the expertise of an ',
    { gap: 6 },
    ' (ENGINE) who can design complex structures. In some regions, experienced ',
    { gap: 7 },
    ' (MOUNTAIN) also contribute by helping visitors explore natural areas safely.',
    { break: true },
    'Finally, informed citizens rely on the work of a ',
    { gap: 8 },
    ' (JOURNAL) who reports events accurately and responsibly. Without these professionals, modern society would function far less effectively.',
  ],
};

const reportingPassives = {
  exerciseId: RS_ID,
  skillId: 'RS',
  format: 'transformation',
  title: 'Reporting passives',
  setLabel: 'Reporting passives',
  instruction: 'Complete the second sentence so that it means the same as the first. Use two to five words, including the word given. Do not change the word given.',
  items: [
    transformation(RS_ID, 1, {
      prompt: 'People believe that the ancient temple is over 2,000 years old.',
      given: 'BELIEVED',
      prefix: 'The ancient temple',
      suffix: 'over 2,000 years old.',
      answers: ['is believed to be'],
      explanation: 'A present state uses the personal passive with a to-infinitive: is believed to be.',
    }),
    transformation(RS_ID, 2, {
      prompt: 'They say that the famous writer lived in this house.',
      given: 'SAID',
      prefix: 'The famous writer',
      suffix: 'in this house.',
      answers: ['is said to have lived'],
      explanation: 'An earlier action uses to have and the past participle: is said to have lived.',
    }),
    transformation(RS_ID, 3, {
      prompt: 'People think that the thieves escaped through the back door.',
      given: 'THOUGHT',
      prefix: 'The thieves',
      suffix: 'through the back door.',
      answers: ['are thought to have escaped'],
      explanation: 'The plural subject needs are, and the earlier action needs to have escaped.',
    }),
    transformation(RS_ID, 4, {
      prompt: 'Experts expect that the museum will reopen in June.',
      given: 'EXPECTED',
      prefix: 'The museum',
      suffix: 'in June.',
      answers: ['is expected to reopen'],
      explanation: 'A future expectation uses the personal passive with a to-infinitive: is expected to reopen.',
    }),
    transformation(RS_ID, 5, {
      prompt: 'People think that the explorer discovered the island in 1890.',
      given: 'THOUGHT',
      prefix: 'The explorer',
      suffix: 'the island in 1890.',
      answers: ['is thought to have discovered'],
      explanation: 'An earlier action uses to have and the past participle: is thought to have discovered.',
    }),
  ],
};

export const PILOT_TRAINING_SETS = Object.freeze([agentSuffixes, reportingPassives]);

const byId = new Map(PILOT_TRAINING_SETS.map((set) => [set.exerciseId, set]));
const byItem = new Map(
  PILOT_TRAINING_SETS.flatMap((set) => set.items.map((item) => [
    item.itemId,
    { itemKey: item.itemId, skillId: set.skillId, exerciseId: set.exerciseId, setId: set.exerciseId },
  ])),
);

export { PILOT_TRAINING_RESOURCES } from '@/data/trainingPilotCatalog';

export function getPilotTrainingSet(exerciseId) {
  return byId.get(String(exerciseId || '')) || null;
}

export function lookupPilotTrainingItem(itemKey) {
  return byItem.get(String(itemKey || '').trim()) || null;
}

/** Null when this is not a pilot set. An empty list means the skill does not match. */
export function pilotJourneyKeys(exerciseId, skillId = '') {
  const set = getPilotTrainingSet(exerciseId);
  if (!set) return null;
  if (skillId && skillId !== set.skillId) return [];
  return set.items.map((item) => item.itemId);
}

export function normalisePilotAnswer(value) {
  return String(value || '').trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
}

function answerWords(value) {
  return normalisePilotAnswer(value)
    .split(' ')
    .map((word) => word.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, ''))
    .filter(Boolean);
}

export function gradePilotAnswer(item, raw) {
  const submitted = normalisePilotAnswer(raw);
  if (!submitted) return { answered: false, correct: false, submitted };
  const accepted = item.answers.map((answer) => answerWords(answer).join(' '));
  const words = answerWords(submitted);
  const comparable = words.join(' ');
  if (item.given) {
    const given = answerWords(item.given)[0] || '';
    const correct = accepted.includes(comparable)
      && words.length >= 2
      && words.length <= 5
      && words.includes(given);
    return { answered: true, correct, submitted };
  }
  return { answered: true, correct: accepted.includes(comparable), submitted };
}

export function pilotSetReady(set, answersById) {
  return set.items.every((item) => gradePilotAnswer(item, answersById?.[item.itemId]).answered);
}

/** One record per gap or transformation. Call this only after the set is complete. */
export function pilotAttemptRecords(set, answersById) {
  return set.items.map((item) => {
    const grade = gradePilotAnswer(item, answersById?.[item.itemId]);
    return {
      itemKey: item.itemId,
      skillId: set.skillId,
      journeySkill: set.skillId,
      exerciseId: set.exerciseId,
      pointsAwarded: grade.correct ? 1 : 0,
      pointsMax: 1,
      studentAnswer: String(answersById?.[item.itemId] || ''),
      acceptedAnswer: item.answers[0],
    };
  });
}

export function pilotStars(correct, total) {
  if (!total || correct < 0) return 0;
  return correct === total ? 2 : 1;
}

const CATEGORY_ACCENTS = {
  blue: { accent: '#0094CA', soft: '#E3F3FF', label: 'Nouns & Modifiers' },
  green: { accent: '#1a9269', soft: '#e5f6ef', label: 'Verbs & Tenses' },
  violet: { accent: '#7843A9', soft: '#F2E7FB', label: 'Syntax & B2 Structures' },
  pink: { accent: '#d91c70', soft: '#fde7f1', label: 'Vocabulary & Expressions' },
};

const SKILL_TONE = {
  NN: 'blue', PD: 'blue', AD: 'blue', QC: 'blue', WH: 'blue', NO: 'blue',
  VB: 'green', AX: 'green', PP: 'green', TE: 'green', PR: 'green',
  MO: 'violet', CD: 'violet', PC: 'violet', RS: 'violet', VP: 'violet', DG: 'violet',
  PV: 'pink', CO: 'pink', EX: 'pink', ME: 'pink', LN: 'pink',
};

/** Accent follows the Training category of the skill, not the exercise format. */
export function pilotAccent(skillId) {
  return CATEGORY_ACCENTS[SKILL_TONE[skillId]] || CATEGORY_ACCENTS.blue;
}
