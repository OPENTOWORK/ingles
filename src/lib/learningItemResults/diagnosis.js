import {
  RUOE_SKILL_CATALOG,
  isCanonicalRuoeSkillId,
  resolveRuoeTrainingDestination,
} from '@/lib/ruoeErrorAnalytics/taxonomy';
import { ruoeSkillPracticeOffer } from '@/lib/ruoeErrorAnalytics/trainingRoutes';
import { TRAINING_GROUPS } from '@/lib/trainingCatalog';

const DAY_MS = 24 * 60 * 60 * 1000;

export const ERROR_ANALYTICS_WINDOW_DAYS = 30;
export const ERROR_ANALYTICS_SOURCE_CAP = 100;
export const ERROR_ANALYTICS_ATTEMPT_CAP = 2;
export const ERROR_ANALYTICS_STRENGTH_ITEMS = 10;
export const ERROR_ANALYTICS_STRENGTH_ACCURACY = 0.8;
export const ERROR_ANALYTICS_EMPTY_MESSAGE =
  'Start practising to discover the skills you need to improve on.';
export const ERROR_ANALYTICS_SUBTITLE =
  'Learn from your mistakes: discover the skills you need to improve on.';

const CATALOG_SKILLS = RUOE_SKILL_CATALOG.filter((entry) => entry.examTag === entry.skillId);

function destinationFor(skillId) {
  return resolveRuoeTrainingDestination(skillId);
}

function groupForSection(section) {
  const value = String(section || '');
  return TRAINING_GROUPS.find((group) => value === group.section || value.startsWith(`${group.section}.`)) || null;
}

function ratioOf(row) {
  const max = Number(row?.points_max);
  if (!Number.isFinite(max) || max <= 0) return null;
  const awarded = Number(row?.points_awarded);
  const safe = Number.isFinite(awarded) ? Math.min(Math.max(awarded, 0), max) : 0;
  return safe / max;
}

function inScope(row) {
  if (!row || (row.source !== 'exam_practice' && row.source !== 'training')) return false;
  if (!isCanonicalRuoeSkillId(row.skill_id)) return false;
  if (row.source === 'exam_practice') {
    const part = Number(row.part);
    if (Number.isFinite(part) && part > 4) return false;
  }
  return ratioOf(row) != null;
}

/** Age in ms. Future timestamps count as just recorded. Rows older than 30 days return null. */
export function diagnosisAgeMs(answeredAt, now) {
  const at = new Date(answeredAt).getTime();
  const end = now instanceof Date ? now.getTime() : new Date(now).getTime();
  if (!Number.isFinite(at) || !Number.isFinite(end)) return null;
  const age = Math.max(0, end - at);
  if (age > ERROR_ANALYTICS_WINDOW_DAYS * DAY_MS) return null;
  return age;
}

/** 0–7 days: 1. 8–14 days: 0.75. 15–30 days: 0.5. */
export function diagnosisRecencyWeight(answeredAt, now) {
  const age = diagnosisAgeMs(answeredAt, now);
  if (age == null) return null;
  if (age <= 7 * DAY_MS) return 1;
  if (age <= 14 * DAY_MS) return 0.75;
  return 0.5;
}

function byNewest(rows) {
  return [...rows].sort((a, b) => String(b.answered_at).localeCompare(String(a.answered_at)));
}

function capBySource(rows) {
  const bySource = new Map();
  for (const row of rows) {
    if (!bySource.has(row.source)) bySource.set(row.source, []);
    bySource.get(row.source).push(row);
  }
  const kept = [];
  for (const group of bySource.values()) {
    kept.push(...byNewest(group).slice(0, ERROR_ANALYTICS_SOURCE_CAP));
  }
  return kept;
}

function capByItem(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = `${row.source}\0${row.item_key}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const kept = [];
  for (const group of groups.values()) {
    const seen = new Set();
    for (const row of byNewest(group)) {
      const attempt = row.attempt_id || `${row.answered_at}\0${row.item_key}\0${seen.size}`;
      if (seen.has(attempt)) continue;
      seen.add(attempt);
      kept.push(row);
      if (seen.size >= ERROR_ANALYTICS_ATTEMPT_CAP) break;
    }
  }
  return kept;
}

/**
 * Largest-remainder percentages. Ties prefer the larger weight, then the earlier group.
 * The returned integers sum to 100 when the weights sum to more than zero.
 */
export function displayPercents(weights) {
  const values = Array.isArray(weights) ? weights.map((value) => (Number(value) > 0 ? Number(value) : 0)) : [];
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return values.map(() => 0);
  const raw = values.map((value) => (value / total) * 100);
  const floors = raw.map((value) => Math.floor(value));
  let left = 100 - floors.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({
      index,
      fraction: value - Math.floor(value),
      weight: values[index],
    }))
    .sort((a, b) => b.fraction - a.fraction || b.weight - a.weight || a.index - b.index);
  const percents = [...floors];
  for (const entry of order) {
    if (left <= 0) break;
    percents[entry.index] += 1;
    left -= 1;
  }
  return percents;
}

function sourceLabel(sources) {
  const exam = sources.has('exam_practice');
  const training = sources.has('training');
  if (exam && training) return 'Exam Practice and Training';
  if (exam) return 'Exam Practice';
  if (training) return 'Training';
  return '';
}

function skillView(skillId, rows, now) {
  const destination = destinationFor(skillId);
  let weightedAccuracy = 0;
  let weightSum = 0;
  let equivalentErrors = 0;
  let weightedEquivalentErrors = 0;
  const sources = new Set();
  const attempts = new Set();
  let latestErrorAt = null;
  for (const row of rows) {
    const weight = diagnosisRecencyWeight(row.answered_at, now);
    const ratio = ratioOf(row);
    if (weight == null || ratio == null) continue;
    weightedAccuracy += ratio * weight;
    weightSum += weight;
    const error = 1 - ratio;
    equivalentErrors += error;
    weightedEquivalentErrors += error * weight;
    if (error > 0 && String(row.answered_at) > String(latestErrorAt || '')) {
      latestErrorAt = row.answered_at;
    }
    sources.add(row.source);
    attempts.add(row.attempt_id || `${row.answered_at}\0${row.item_key}`);
  }
  return {
    skillId,
    visibleName: destination?.visibleName || '',
    section: destination?.section || '',
    attempts: rows.length,
    distinctAttempts: attempts.size,
    equivalentErrors,
    weightedEquivalentErrors,
    latestErrorAt,
    recentAccuracy: weightSum > 0 ? weightedAccuracy / weightSum : null,
    sourceLabel: sourceLabel(sources),
    practiceOffer: ruoeSkillPracticeOffer(destination),
  };
}

/** Rows inside the diagnosis window, after the source cap and the two-attempt cap. */
export function countedLearningRows(rows, now = new Date()) {
  const end = now instanceof Date ? now : new Date(now);
  const recent = (Array.isArray(rows) ? rows : []).filter(
    (row) => inScope(row) && diagnosisRecencyWeight(row.answered_at, end) != null,
  );
  return capByItem(capBySource(recent));
}

export function buildErrorAnalyticsDiagnosis(rows, { now = new Date() } = {}) {
  const end = now instanceof Date ? now : new Date(now);
  const counted = countedLearningRows(rows, end);
  const bySkill = new Map();
  for (const row of counted) {
    if (!bySkill.has(row.skill_id)) bySkill.set(row.skill_id, []);
    bySkill.get(row.skill_id).push(row);
  }

  const grouped = TRAINING_GROUPS.map((group) => ({
    id: group.id,
    title: group.title,
    tone: group.tone,
    skills: [],
    weightedEquivalentErrors: 0,
  }));

  for (const definition of CATALOG_SKILLS) {
    const skillRows = bySkill.get(definition.skillId);
    if (!skillRows?.length) continue;
    const skill = skillView(definition.skillId, skillRows, end);
    const group = grouped.find((entry) => entry.id === groupForSection(definition.trainingSection)?.id);
    if (!group) continue;
    group.skills.push(skill);
    group.weightedEquivalentErrors += skill.weightedEquivalentErrors;
  }

  const withErrors = grouped.filter((group) => group.weightedEquivalentErrors > 0);
  const percents = displayPercents(withErrors.map((group) => group.weightedEquivalentErrors));
  withErrors.forEach((group, index) => {
    group.percent = percents[index];
  });

  const visibleGroups = grouped
    .filter((group) => group.skills.length > 0)
    .map((group) => ({
      id: group.id,
      title: group.title,
      tone: group.tone,
      weightedEquivalentErrors: group.weightedEquivalentErrors,
      percent: group.percent || 0,
      skills: group.skills,
    }));

  const sources = new Set(counted.map((row) => row.source));
  let weightedAccuracy = 0;
  let weightSum = 0;
  for (const row of counted) {
    const weight = diagnosisRecencyWeight(row.answered_at, end);
    const ratio = ratioOf(row);
    weightedAccuracy += ratio * weight;
    weightSum += weight;
  }

  const strengths = visibleGroups
    .flatMap((group) => group.skills)
    .filter(
      (skill) =>
        skill.attempts >= ERROR_ANALYTICS_STRENGTH_ITEMS &&
        skill.distinctAttempts >= 2 &&
        skill.recentAccuracy != null &&
        skill.recentAccuracy >= ERROR_ANALYTICS_STRENGTH_ACCURACY,
    )
    .sort(
      (a, b) =>
        b.recentAccuracy - a.recentAccuracy ||
        b.attempts - a.attempts ||
        a.visibleName.localeCompare(b.visibleName),
    );

  const hasErrors = visibleGroups.some((group) => group.weightedEquivalentErrors > 0);

  return {
    windowDays: ERROR_ANALYTICS_WINDOW_DAYS,
    empty: counted.length === 0,
    hasErrors,
    recentAccuracy: weightSum > 0 ? weightedAccuracy / weightSum : null,
    itemCount: counted.length,
    sourceLabel: sourceLabel(sources),
    groups: visibleGroups,
    strengths,
  };
}

export { isLearningResultsTableMissing, learningReadScope, normalizeLearningRead, rowsForSessionUser } from '@/lib/learningItemResults/readScope';

/** Text a student can see. Practice hrefs are not included. */
export function diagnosisDisplayText(diagnosis) {
  if (!diagnosis || diagnosis.empty) return ERROR_ANALYTICS_EMPTY_MESSAGE;
  const lines = [
    diagnosis.sourceLabel,
    ...diagnosis.groups.flatMap((group) => [
      group.title,
      ...group.skills.flatMap((skill) => [
        skill.visibleName,
        skill.sourceLabel,
        skill.practiceOffer?.label,
        skill.practiceOffer?.message,
      ]),
    ]),
    ...diagnosis.strengths.map((skill) => skill.visibleName),
  ];
  return lines.filter(Boolean).join('\n');
}

export function formatAccuracyPercent(value) {
  if (!Number.isFinite(value)) return '—';
  return `${Math.round(value * 100)}%`;
}

export function formatEquivalentErrors(value) {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
