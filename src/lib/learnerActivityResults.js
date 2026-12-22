import { LEVEL_EXAM_SECTION_RANGES } from '@/data/levelExamPartMap';
import { parseUoePartDescripcion } from '@/utils/levelsPuntuaciones';
import { LEVELS_SCORE_SOURCE } from '@/utils/levelsScoreSource';
import { madridDayKey } from '@/lib/learningItemResults/streak';

export const ACTIVITY_TYPES = {
  FULL_PAPER: 'full_paper',
  STANDALONE_PART: 'standalone_part',
  PAPER_PART: 'paper_part',
  TRAINING: 'training',
};

export const SCORE_STATUS = {
  FINAL: 'final',
  MISSING: 'missing',
  PROVISIONAL: 'provisional',
};

const SKILLS = ['reading', 'writing', 'listening', 'speaking'];

export const SECTION_LABELS = {
  reading: 'Reading & Use of English',
  writing: 'Writing',
  listening: 'Listening',
  speaking: 'Speaking',
};

function finiteNumber(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function strictLevelSlug(name) {
  const match = String(name || '')
    .toLowerCase()
    .match(/\b(a2|b1|b2|c1|c2)\b/);
  return match ? match[1] : null;
}

function skillFromSectionName(name) {
  const label = String(name || '').toLowerCase();
  if (/listening/.test(label)) return 'listening';
  if (/speaking/.test(label)) return 'speaking';
  if (/\bwriting\b/.test(label) && !/reading/.test(label)) return 'writing';
  if (/reading|use of english|use-of-english/.test(label)) return 'reading';
  return null;
}

export function skillForPart(partNumber, levelSlug = 'b2') {
  const part = Number(partNumber);
  if (!part) return null;
  const ranges = LEVEL_EXAM_SECTION_RANGES[levelSlug] || LEVEL_EXAM_SECTION_RANGES.b2;
  for (const [sectionName, range] of Object.entries(ranges)) {
    if (part >= range.partMin && part <= range.partMax) return skillFromSectionName(sectionName);
  }
  return null;
}

export function sectionPartRange(section, levelSlug = 'b2') {
  const ranges = LEVEL_EXAM_SECTION_RANGES[levelSlug] || LEVEL_EXAM_SECTION_RANGES.b2;
  for (const [sectionName, range] of Object.entries(ranges)) {
    if (skillFromSectionName(sectionName) === section) return range;
  }
  return null;
}

export function examSlotFromName(name) {
  const match = String(name || '').match(/(?:examen|exam|test)\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}

export function examSlotFromId(examId) {
  const match = String(examId || '').match(/(?:examen|exam|test)[-_]?(\d+)/i);
  return match ? Number(match[1]) : null;
}

export function displayExamName(examName, examSlot = null) {
  const slot = examSlot || examSlotFromName(examName);
  if (slot) return `Test ${slot}`;
  return String(examName || 'Exam').trim() || 'Exam';
}

function parseDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Europe/Madrid month: start inclusive, next month start exclusive. */
export function madridMonthRange(now = new Date()) {
  const key = madridDayKey(now instanceof Date ? now : new Date(now));
  const [year, month] = key.split('-').map(Number);
  const startKey = `${year}-${String(month).padStart(2, '0')}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const endKey = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;
  return {
    startKey,
    endKey,
    contains(date) {
      const parsed = parseDate(date);
      if (!parsed) return false;
      const day = madridDayKey(parsed);
      return day >= startKey && day < endKey;
    },
  };
}

export function inPeriod(date, period, now = new Date()) {
  if (!period || period === 'all') return true;
  const parsed = parseDate(date);
  if (!parsed) return false;
  if (period === 'month') return madridMonthRange(now).contains(parsed);
  if (period === 'week') {
    const end = now instanceof Date ? now : new Date(now);
    return end.getTime() - parsed.getTime() <= 7 * 86400000 && parsed.getTime() <= end.getTime();
  }
  return true;
}

/**
 * Awarded points and maximum from the stored scoring result.
 * A pass stored as 100% is ignored when awarded and maximum points exist.
 */
export function scoreFromPuntuacionRow(row = {}) {
  const meta = parseUoePartDescripcion(row.descripcion);
  const scoringVersion = Number(row.scoring_version || meta?.scoringVersion) || 1;
  if (scoringVersion === 2) {
    const awarded = finiteNumber(row.puntos_obtenidos ?? meta?.puntosObtenidos);
    const max = finiteNumber(row.puntos_maximos ?? meta?.puntosMaximos);
    if (awarded != null && max != null && max > 0) {
      return { awarded, max, status: SCORE_STATUS.FINAL };
    }
  }

  const awarded = finiteNumber(row.correctas ?? meta?.correctas);
  const max = finiteNumber(row.total_preguntas ?? meta?.total);
  if (awarded != null && max != null && max > 0) {
    return { awarded, max, status: SCORE_STATUS.FINAL };
  }

  return { awarded: null, max: null, status: SCORE_STATUS.MISSING };
}

export function percentageFromScore(awarded, max) {
  const got = finiteNumber(awarded);
  const total = finiteNumber(max);
  if (got == null || total == null || total <= 0) return null;
  return (100 * got) / total;
}

export function formatScoreLabel(activity) {
  if (!activity || activity.scoreStatus !== SCORE_STATUS.FINAL) return '—';
  const awarded = finiteNumber(activity.pointsAwarded);
  const max = finiteNumber(activity.pointsMax);
  if (awarded == null || max == null) return '—';
  const unit = activity.section === 'writing' || activity.section === 'speaking' ? '' : ' points';
  if (activity.section === 'writing') return `${awarded}/${max}`;
  if (activity.activityType === ACTIVITY_TYPES.TRAINING) return `${awarded}/${max}`;
  return `${awarded}/${max}${unit}`.trim();
}

export function formatPercent(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return `${Math.round(Number(value))}%`;
}

function mean(values) {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function emptySection() {
  return {
    completedAttempts: 0,
    scoredAttempts: 0,
    averageScore: null,
    bestScore: null,
    status: 'empty',
  };
}

function activityPercentage(activity) {
  if (activity?.scoreStatus !== SCORE_STATUS.FINAL) return null;
  return percentageFromScore(activity.pointsAwarded, activity.pointsMax);
}

function matchesLevel(activity, levelFilter) {
  const active = strictLevelSlug(levelFilter);
  if (!active) return true;
  return (activity.levelSlug || 'b2') === active;
}

function historySort(a, b) {
  return (b.completedAt?.getTime?.() || 0) - (a.completedAt?.getTime?.() || 0);
}

function resourceKeyForPart({ examId, partNumber, scoreSource }) {
  return `exam:${examId || 'unknown'}:part:${partNumber}:source:${scoreSource || LEVELS_SCORE_SOURCE.SKILL_PRACTICE}`;
}

function resourceKeyForPaper({ examId, section, scoreSource }) {
  return `exam:${examId || 'unknown'}:paper:${section}:source:${scoreSource || LEVELS_SCORE_SOURCE.EXAM_MODE}`;
}

function makeActivity(fields) {
  const completedAt = parseDate(fields.completedAt);
  return {
    id: fields.id,
    attemptId: fields.attemptId || null,
    activityType: fields.activityType,
    resourceKey: fields.resourceKey,
    levelSlug: fields.levelSlug || 'b2',
    section: fields.section || null,
    examId: fields.examId || null,
    examSlot: fields.examSlot || null,
    examName: fields.examName || null,
    partNumber: fields.partNumber || null,
    parentAttemptId: fields.parentAttemptId || null,
    scoreSource: fields.scoreSource,
    pointsAwarded: fields.pointsAwarded,
    pointsMax: fields.pointsMax,
    scoreStatus: fields.scoreStatus || SCORE_STATUS.MISSING,
    completedAt,
    title: fields.title || '',
    subtitle: fields.subtitle || '',
    historyLabel: fields.historyLabel || '',
    legacy: Boolean(fields.legacy),
    partialHistory: Boolean(fields.partialHistory),
  };
}

function titleForPart(activity) {
  const section = SECTION_LABELS[activity.section] || 'Exam practice';
  const exam = displayExamName(activity.examName, activity.examSlot);
  const part = activity.partNumber ? `Part ${activity.partNumber}` : 'Part';
  return {
    title: section,
    subtitle: `${exam} · ${part}`,
    historyLabel: `${section} · ${exam} · ${part}`,
  };
}

function titleForPaper(activity) {
  const section = SECTION_LABELS[activity.section] || 'Exam practice';
  const exam = displayExamName(activity.examName, activity.examSlot);
  return {
    title: section,
    subtitle: `${exam} · Full paper`,
    historyLabel: `${section} · ${exam} · Full paper`,
  };
}

function fromStoredAttempt(row, examNames = {}) {
  const examName = row.exam_id ? examNames[row.exam_id] : row.title;
  const activity = makeActivity({
    id: row.id || `${row.attempt_id}:${row.resource_key}`,
    attemptId: row.attempt_id,
    activityType: row.activity_type,
    resourceKey: row.resource_key,
    levelSlug: strictLevelSlug(row.level_slug) || 'b2',
    section: row.section,
    examId: row.exam_id,
    examSlot: row.exam_slot || examSlotFromName(examName) || examSlotFromId(row.exam_id),
    examName,
    partNumber: row.part_number,
    parentAttemptId: row.parent_attempt_id,
    scoreSource: row.score_source,
    pointsAwarded: finiteNumber(row.points_awarded),
    pointsMax: finiteNumber(row.points_max),
    scoreStatus: row.score_status,
    completedAt: row.completed_at,
    title: row.title,
    legacy: false,
  });
  const labels =
    activity.activityType === ACTIVITY_TYPES.FULL_PAPER
      ? titleForPaper(activity)
      : activity.activityType === ACTIVITY_TYPES.TRAINING
        ? {
            title: row.title || 'Training exercise',
            subtitle: 'Training',
            historyLabel: row.title || 'Training exercise',
          }
        : titleForPart(activity);
  return { ...activity, ...labels };
}

function fromPuntuacionRow(row, examNames = {}) {
  const meta = parseUoePartDescripcion(row.descripcion);
  const examId = row.examen_id || meta?.examenId || null;
  const partNumber = Number(row.parte_numero) || Number(meta?.parteNumero) || 0;
  if (!partNumber) return null;
  const examName = examNames[examId] || '';
  const levelSlug = strictLevelSlug(examName) || 'b2';
  const section = skillForPart(partNumber, levelSlug);
  if (!section) return null;
  const scoreSource = row.score_source || meta?.scoreSource || LEVELS_SCORE_SOURCE.SKILL_PRACTICE;
  const score = scoreFromPuntuacionRow(row);
  const activityType =
    scoreSource === LEVELS_SCORE_SOURCE.EXAM_MODE
      ? ACTIVITY_TYPES.PAPER_PART
      : ACTIVITY_TYPES.STANDALONE_PART;
  const activity = makeActivity({
    id: row.id || resourceKeyForPart({ examId, partNumber, scoreSource }),
    attemptId: null,
    activityType,
    resourceKey: resourceKeyForPart({ examId, partNumber, scoreSource }),
    levelSlug,
    section,
    examId,
    examSlot: examSlotFromName(examName) || examSlotFromId(examId),
    examName,
    partNumber,
    scoreSource,
    pointsAwarded: score.awarded,
    pointsMax: score.max,
    scoreStatus: score.status,
    completedAt: row.created_at,
    legacy: true,
    partialHistory: true,
  });
  return { ...activity, ...titleForPart(activity) };
}

function groupLegacyFullPapers(paperParts) {
  const groups = new Map();
  for (const part of paperParts) {
    if (!part.parentAttemptId) continue;
    const key = `${part.parentAttemptId}|${part.levelSlug}|${part.examId}|${part.section}|${part.scoreSource}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(part);
  }

  const papers = [];
  for (const parts of groups.values()) {
    const sample = parts[0];
    const range = sectionPartRange(sample.section, sample.levelSlug);
    if (!range) continue;
    const needed = [];
    for (let part = range.partMin; part <= range.partMax; part += 1) needed.push(part);
    const byPart = new Map(parts.map((part) => [part.partNumber, part]));
    if (!needed.every((partNumber) => byPart.has(partNumber))) continue;

    const ordered = needed.map((partNumber) => byPart.get(partNumber));
    const scored = ordered.filter((part) => part.scoreStatus === SCORE_STATUS.FINAL);
    const allScored = scored.length === ordered.length;
    const awarded = allScored ? scored.reduce((sum, part) => sum + part.pointsAwarded, 0) : null;
    const max = allScored ? scored.reduce((sum, part) => sum + part.pointsMax, 0) : null;
    const completedAt = ordered
      .map((part) => part.completedAt)
      .filter(Boolean)
      .sort((a, b) => b - a)[0] || null;
    const paper = makeActivity({
      id: `linked-paper:${sample.parentAttemptId}:${sample.section}`,
      attemptId: sample.parentAttemptId,
      activityType: ACTIVITY_TYPES.FULL_PAPER,
      resourceKey: resourceKeyForPaper({
        examId: sample.examId,
        section: sample.section,
        scoreSource: sample.scoreSource,
      }),
      levelSlug: sample.levelSlug,
      section: sample.section,
      examId: sample.examId,
      examSlot: sample.examSlot,
      examName: sample.examName,
      scoreSource: sample.scoreSource,
      pointsAwarded: awarded,
      pointsMax: max,
      scoreStatus: allScored ? SCORE_STATUS.FINAL : SCORE_STATUS.MISSING,
      completedAt,
      legacy: true,
      partialHistory: true,
    });
    papers.push({
      ...paper,
      ...titleForPaper(paper),
      childParts: ordered,
    });
  }
  return papers;
}

function trainingFromCompletions({ completions = [], itemResults = [] } = {}) {
  const itemsByAttempt = new Map();
  for (const row of itemResults) {
    if (row.source !== 'training' || !row.attempt_id) continue;
    if (!itemsByAttempt.has(row.attempt_id)) itemsByAttempt.set(row.attempt_id, []);
    itemsByAttempt.get(row.attempt_id).push(row);
  }

  return completions
    .filter((row) => row.source === 'training')
    .map((row) => {
      const items = itemsByAttempt.get(row.attempt_id) || [];
      const awarded = items.reduce((sum, item) => sum + (finiteNumber(item.points_awarded) || 0), 0);
      const max = items.reduce((sum, item) => sum + (finiteNumber(item.points_max) || 0), 0);
      const exerciseId = String(row.resource_key || '').replace(/^exercise:/, '').split(':skill:')[0];
      const activity = makeActivity({
        id: row.id || `training:${row.attempt_id}:${row.resource_key}`,
        attemptId: row.attempt_id,
        activityType: ACTIVITY_TYPES.TRAINING,
        resourceKey: row.resource_key,
        levelSlug: 'b2',
        section: null,
        scoreSource: 'training',
        pointsAwarded: max > 0 ? awarded : null,
        pointsMax: max > 0 ? max : null,
        scoreStatus: max > 0 ? SCORE_STATUS.FINAL : SCORE_STATUS.MISSING,
        completedAt: row.completed_at,
        title: row.title || exerciseId || 'Training exercise',
      });
      return {
        ...activity,
        title: activity.title,
        subtitle: 'Training',
        historyLabel: activity.title,
      };
    });
}

function dedupeByIdentity(activities) {
  const seen = new Set();
  const out = [];
  for (const activity of activities) {
    const key = activity.attemptId
      ? `${activity.activityType}|${activity.attemptId}|${activity.resourceKey}`
      : `${activity.activityType}|${activity.resourceKey}|legacy`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(activity);
  }
  return out;
}

/**
 * Normalise every completed activity the profile can count.
 * Stored attempt rows win. Legacy score rows fill gaps and stay marked partial.
 */
export function normaliseLearnerActivities({
  puntuaciones = [],
  examNames = {},
  storedAttempts = [],
  completions = [],
  itemResults = [],
} = {}) {
  const stored = storedAttempts.map((row) => fromStoredAttempt(row, examNames));
  const storedKeys = new Set(
    stored
      .filter((row) => row.activityType !== ACTIVITY_TYPES.TRAINING)
      .map((row) => row.resourceKey),
  );

  const legacyParts = [];
  for (const row of puntuaciones) {
    const activity = fromPuntuacionRow(row, examNames);
    if (!activity) continue;
    if (storedKeys.has(activity.resourceKey)) continue;
    legacyParts.push(activity);
  }

  const standalone = dedupeByIdentity([
    ...stored.filter((row) => row.activityType === ACTIVITY_TYPES.STANDALONE_PART),
    ...legacyParts.filter((row) => row.activityType === ACTIVITY_TYPES.STANDALONE_PART),
  ]);
  const paperParts = dedupeByIdentity([
    ...stored.filter((row) => row.activityType === ACTIVITY_TYPES.PAPER_PART),
    ...legacyParts.filter((row) => row.activityType === ACTIVITY_TYPES.PAPER_PART),
  ]);
  const storedPapers = dedupeByIdentity(stored.filter((row) => row.activityType === ACTIVITY_TYPES.FULL_PAPER));
  const storedPaperKeys = new Set(storedPapers.map((row) => row.resourceKey));
  const legacyPapers = groupLegacyFullPapers(paperParts).filter(
    (paper) => !storedPaperKeys.has(paper.resourceKey),
  );

  const completionTraining = trainingFromCompletions({ completions, itemResults });
  const completionByKey = new Map(
    completionTraining.map((row) => [`${row.attemptId}|${row.resourceKey}`, row]),
  );
  const storedTraining = stored
    .filter((row) => row.activityType === ACTIVITY_TYPES.TRAINING)
    .map((row) => {
      if (row.scoreStatus === SCORE_STATUS.FINAL) return row;
      const filled = completionByKey.get(`${row.attemptId}|${row.resourceKey}`);
      return filled ? { ...row, ...filled, id: row.id, title: row.title || filled.title } : row;
    });
  const storedTrainingKeys = new Set(storedTraining.map((row) => `${row.attemptId}|${row.resourceKey}`));
  const training = dedupeByIdentity([
    ...storedTraining,
    ...completionTraining.filter((row) => !storedTrainingKeys.has(`${row.attemptId}|${row.resourceKey}`)),
  ]);

  const activities = dedupeByIdentity([
    ...standalone,
    ...paperParts,
    ...storedPapers,
    ...legacyPapers,
    ...training,
  ]).sort(historySort);

  return {
    activities,
    standalone,
    paperParts,
    fullPapers: [...storedPapers, ...legacyPapers].sort(historySort),
    training: training.sort(historySort),
    partialHistory: activities.some((row) => row.partialHistory),
  };
}

function summariseCohort(activities) {
  const completedAttempts = activities.length;
  const scored = activities
    .map((activity) => activityPercentage(activity))
    .filter((value) => value != null);
  return {
    completedAttempts,
    scoredAttempts: scored.length,
    averageScore: mean(scored),
    bestScore: scored.length ? Math.max(...scored) : null,
    status: completedAttempts ? 'scored' : 'empty',
  };
}

function filterActivities(activities, { levelFilter, period, now, activityType, section } = {}) {
  return activities.filter((activity) => {
    if (!matchesLevel(activity, levelFilter)) return false;
    if (!inPeriod(activity.completedAt, period, now)) return false;
    if (activityType && activity.activityType !== activityType) return false;
    if (section && activity.section !== section) return false;
    return true;
  });
}

export function buildOverviewModel(normalised, { levelFilter = null, now = new Date() } = {}) {
  const papers = filterActivities(normalised.fullPapers, { levelFilter, period: 'all', now });
  const readingPapers = papers.filter((paper) => paper.section === 'reading');
  const readingSummary = summariseCohort(readingPapers);
  const month = madridMonthRange(now);
  const standaloneMonth = filterActivities(normalised.standalone, { levelFilter, period: 'all', now })
    .filter((activity) => month.contains(activity.completedAt));
  const trainingMonth = normalised.training.filter((activity) => month.contains(activity.completedAt));
  const examsBySection = Object.fromEntries(SKILLS.map((skill) => [skill, 0]));
  for (const paper of papers) {
    if (examsBySection[paper.section] != null) examsBySection[paper.section] += 1;
  }

  const recent = [
    ...papers,
    ...filterActivities(normalised.standalone, { levelFilter, period: 'all', now }),
    ...normalised.training,
  ].sort(historySort);

  return {
    levelFilter: strictLevelSlug(levelFilter),
    examsCompleted: papers.length,
    examsBySection,
    readingAverage: readingSummary.averageScore,
    readingScoredPapers: readingSummary.scoredAttempts,
    readingCompletedPapers: readingSummary.completedAttempts,
    practiceThisMonth: standaloneMonth.length + trainingMonth.length,
    practiceExamParts: standaloneMonth.length,
    practiceTraining: trainingMonth.length,
    recent,
    partialHistory: normalised.partialHistory,
    hasData: papers.length > 0 || standaloneMonth.length > 0 || trainingMonth.length > 0 || normalised.activities.length > 0,
  };
}

export function buildExamStatisticsModel(
  normalised,
  {
    levelFilter = null,
    period = 'all',
    activityScope = 'standalone',
    now = new Date(),
  } = {},
) {
  const scopeType = activityScope === 'full_papers' ? ACTIVITY_TYPES.FULL_PAPER : ACTIVITY_TYPES.STANDALONE_PART;
  const cohort = filterActivities(
    scopeType === ACTIVITY_TYPES.FULL_PAPER ? normalised.fullPapers : normalised.standalone,
    { levelFilter, period, now },
  );
  const sections = {};
  for (const skill of SKILLS) {
    const sectionRows = cohort.filter((activity) => activity.section === skill);
    sections[skill] = summariseCohort(sectionRows);
  }

  const partSource =
    scopeType === ACTIVITY_TYPES.FULL_PAPER
      ? filterActivities(normalised.paperParts, { levelFilter, period, now })
      : cohort;
  const partsBySection = {};
  for (const skill of SKILLS) {
    const buckets = new Map();
    for (const part of partSource.filter((activity) => activity.section === skill)) {
      const key = part.partNumber;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(part);
    }
    partsBySection[skill] = [...buckets.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([partNumber, rows]) => ({
        partNumber,
        label: `Part ${partNumber}`,
        scopeLabel: scopeType === ACTIVITY_TYPES.FULL_PAPER ? 'Parts within a full paper' : 'Standalone parts',
        ...summariseCohort(rows),
      }));
  }

  return {
    levelFilter: strictLevelSlug(levelFilter),
    period,
    activityScope: scopeType === ACTIVITY_TYPES.FULL_PAPER ? 'full_papers' : 'standalone',
    sections,
    partsBySection,
    history: cohort.sort(historySort),
    papers: scopeType === ACTIVITY_TYPES.FULL_PAPER ? cohort : [],
    partialHistory: cohort.some((row) => row.partialHistory) || normalised.partialHistory,
    hasData: cohort.length > 0,
  };
}

export function paginateHistory(history, { offset = 0, limit = 20 } = {}) {
  const start = Math.max(0, Number(offset) || 0);
  const size = Math.max(1, Number(limit) || 20);
  return {
    rows: history.slice(start, start + size),
    total: history.length,
    nextOffset: start + size < history.length ? start + size : null,
  };
}

export { SKILLS, resourceKeyForPart, resourceKeyForPaper };
