import { RUOE_SKILL_CATALOG, isCanonicalRuoeSkillId } from '@/lib/ruoeErrorAnalytics/taxonomy';
import {
  RUOE_SKILL_AVAILABILITY,
  ruoeSkillAvailability,
} from '@/lib/ruoeErrorAnalytics/trainingRoutes';
import { PDF_TRAINING_RESOURCES } from '@/data/trainingPdfCatalog';
import { PILOT_TRAINING_RESOURCES } from '@/data/trainingPilotCatalog';

/** Four approved groups. The green name is Verbs & Tenses in Training and Error Analytics. */
export const TRAINING_GROUPS = Object.freeze([
  {
    id: 'nouns',
    section: 'A.1',
    title: 'Nouns & Modifiers',
    tone: 'blue',
    block: 'Grammar & Syntax',
  },
  {
    id: 'verbs',
    section: 'A.2',
    title: 'Verbs & Tenses',
    tone: 'green',
    block: 'Grammar & Syntax',
  },
  {
    id: 'syntax',
    section: 'A.3',
    title: 'Syntax & B2 Structures',
    tone: 'violet',
    block: 'Grammar & Syntax',
  },
  {
    id: 'vocabulary',
    section: 'B',
    title: 'Vocabulary & Expressions',
    tone: 'pink',
    block: 'Vocabulary & Expressions',
  },
]);

/** Short, neutral descriptions. The first four match the approved Training mockup. */
export const TRAINING_SKILL_DESCRIPTIONS = Object.freeze({
  NN: 'Noun forms and transformations',
  PD: 'Reference, articles and possession',
  AD: 'Description and modification',
  QC: 'Quantity and comparison',
  WH: 'Questions and clauses that identify or add information',
  NO: 'Negation, opposite meaning, and words such as each and both',
  VB: 'Present, past and basic future forms',
  AX: 'Be, do and have, and emphasis with auxiliaries',
  PP: 'Present perfect, past simple, past continuous, past perfect and how those tenses relate',
  TE: 'Time phrases and clauses with when, while, before and after',
  PR: 'Prepositions of time, place and movement',
  MO: 'Ability, obligation, advice, permission and deduction',
  CD: 'If-clauses, unless and wishes',
  PC: 'Passive forms and who does the action',
  RS: 'Reported statements, questions and reporting verbs',
  VP: 'Gerunds, infinitives and verbs with a preposition',
  DG: 'So, such, too and enough when they lead to a result',
  PV: 'Verbs whose meaning changes with a particle',
  CO: 'Words that are commonly used together',
  EX: 'Expressions whose meaning is not the sum of the words',
  ME: 'Choosing the word that fits the meaning',
  LN: 'Words that connect ideas, contrast, cause and result',
});

/** PDF exercises, plus the two sets already integrated from the same document. */
export const TRAINING_PUBLISHED_EXERCISES = Object.freeze([
  ...PILOT_TRAINING_RESOURCES,
  ...PDF_TRAINING_RESOURCES.filter((exercise) => exercise.exerciseId !== 'pilot-nn-agent-suffixes'),
]);

function exerciseNumber(exercise) {
  if (Number.isFinite(exercise?.number)) return exercise.number;
  const match = String(exercise?.exerciseId || '').match(/-(?:exercise|set)(\d+)$/i);
  return match ? Number(match[1]) : 1000;
}

function compareTrainingExercises(a, b) {
  const code = String(a.lessonCode || '').localeCompare(String(b.lessonCode || ''), undefined, { numeric: true });
  if (code) return code;
  const number = exerciseNumber(a) - exerciseNumber(b);
  if (number) return number;
  return String(a.exerciseId).localeCompare(String(b.exerciseId));
}

/** One visible label. The number is the PDF number inside the lesson. */
export function trainingExerciseRowLabel(exercise) {
  if (exercise?.rowLabel) return exercise.rowLabel;
  const number = exerciseNumber(exercise);
  const kind = /(?:^|-)set\d+$/i.test(exercise?.exerciseId || '') ? 'set' : 'exercise';
  const numberLabel = number < 1000 ? `${kind === 'set' ? 'Set' : 'Exercise'} ${number}` : '';
  const difficulty = exercise?.difficulty || '';
  return [numberLabel, difficulty].filter(Boolean).join(' · ') || exercise?.setLabel || '';
}

/** Consecutive exercises that share a lesson, in catalog order. */
export function groupTrainingLessons(exercises) {
  const lessons = [];
  for (const exercise of exercises || []) {
    const key = exercise.lessonCode || exercise.lessonTitle || exercise.title || exercise.exerciseId;
    const title = exercise.lessonTitle || exercise.title;
    const last = lessons[lessons.length - 1];
    if (last && last.key === key) last.exercises.push(exercise);
    else lessons.push({ key, title, exercises: [exercise] });
  }
  return lessons;
}

function isComingSoonSkill(skillId) {
  return ruoeSkillAvailability(skillId) === RUOE_SKILL_AVAILABILITY.COMING_SOON;
}

function groupIdForSection(section) {
  if (section.startsWith('A.1')) return 'nouns';
  if (section.startsWith('A.2')) return 'verbs';
  if (section.startsWith('A.3')) return 'syntax';
  if (section.startsWith('B')) return 'vocabulary';
  return null;
}

function canonicalSkills() {
  return RUOE_SKILL_CATALOG.filter((entry) => entry.examTag === entry.skillId);
}

export function trainingCatalogHref(skillId) {
  if (!isCanonicalRuoeSkillId(skillId)) return '/training/';
  return `/training/?skill=${skillId}`;
}

/** Reads only the canonical skill query. Category and subcategory are not routes. */
export function parseTrainingSkillQuery(value) {
  const skillId = String(value || '').trim();
  return isCanonicalRuoeSkillId(skillId) ? skillId : null;
}

export function buildTrainingCatalog() {
  const exercisesBySkill = new Map();
  for (const exercise of TRAINING_PUBLISHED_EXERCISES) {
    if (!isCanonicalRuoeSkillId(exercise.skillId) || isComingSoonSkill(exercise.skillId)) {
      throw new Error(`Refusing to publish ${exercise.exerciseId} under ${exercise.skillId}`);
    }
    const list = exercisesBySkill.get(exercise.skillId) || [];
    list.push(exercise);
    exercisesBySkill.set(exercise.skillId, list);
  }
  for (const list of exercisesBySkill.values()) list.sort(compareTrainingExercises);

  const skills = canonicalSkills().map((entry) => {
    const exercises = isComingSoonSkill(entry.skillId) ? [] : exercisesBySkill.get(entry.skillId) || [];
    const availability =
      isComingSoonSkill(entry.skillId) || exercises.length === 0 ? 'coming_soon' : 'available';
    return Object.freeze({
      skillId: entry.skillId,
      visibleName: entry.visibleName,
      section: entry.trainingSection,
      description: TRAINING_SKILL_DESCRIPTIONS[entry.skillId] || '',
      availability,
      exercises: Object.freeze(availability === 'available' ? exercises : []),
      groupId: groupIdForSection(entry.trainingSection),
    });
  });

  return Object.freeze({
    groups: TRAINING_GROUPS.map((group) =>
      Object.freeze({
        ...group,
        skills: Object.freeze(skills.filter((skill) => skill.groupId === group.id)),
      }),
    ),
  });
}

export function isPilotTrainingExercise(exercise) {
  return String(exercise?.exerciseId || '').startsWith('pilot-');
}

/** Every published PDF exercise is visible. Previous gap-fill sets stay out of the catalog. */
export function visibleTrainingExercises(exercises) {
  return Array.isArray(exercises) ? exercises : [];
}

/** Next published exercise of the same skill, in catalog order. Null on the last one. */
export function nextTrainingExercise(skillId, exerciseId) {
  const exercises = locateTrainingSkill(skillId)?.skill?.exercises || [];
  const index = exercises.findIndex((exercise) => exercise.exerciseId === exerciseId);
  if (index < 0) return null;
  return exercises[index + 1]?.href || null;
}

export function locateTrainingSkill(skillId) {
  const id = parseTrainingSkillQuery(skillId);
  if (!id) return null;
  const catalog = buildTrainingCatalog();
  for (const group of catalog.groups) {
    const skill = group.skills.find((entry) => entry.skillId === id);
    if (skill) return { groupId: group.id, skill };
  }
  return null;
}

/** One open subcategory. Arrow keys move it. Escape closes it. */
export function moveOpenSkill(skillIds, openId, key) {
  const ids = Array.isArray(skillIds) ? skillIds.filter(Boolean) : [];
  if (!ids.length) return undefined;
  const index = ids.indexOf(openId);
  if (key === 'Home') return ids[0];
  if (key === 'End') return ids[ids.length - 1];
  if (key === 'ArrowDown') return ids[index < 0 ? 0 : Math.min(ids.length - 1, index + 1)];
  if (key === 'ArrowUp') return ids[index < 0 ? ids.length - 1 : Math.max(0, index - 1)];
  if (key === 'Escape') return null;
  return undefined;
}
