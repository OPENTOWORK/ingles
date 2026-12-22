import { LEVEL_EXAM_SECTION_RANGES } from '@/data/levelExamPartMap';
import { parseUoePartDescripcion } from '@/utils/levelsPuntuaciones';
import { LEVELS_SCORE_SOURCE } from '@/utils/levelsScoreSource';
import {
  PROFILE_CEFR_LEVELS,
  ensureAllCefrLevelCharts,
  getPartMaxForLevel,
  getSkillZonesForLevel,
  padBarsToFullPaper,
} from '@/lib/aggregateLevelsStatsByPart';

const SKILLS = ['reading', 'writing', 'listening', 'speaking'];

function skillFromSectionName(name) {
  const label = String(name || '').toLowerCase();
  if (/listening/.test(label)) return 'listening';
  if (/speaking/.test(label)) return 'speaking';
  if (/\bwriting\b/.test(label) && !/reading/.test(label)) return 'writing';
  if (/reading|use of english|use-of-english/.test(label)) return 'reading';
  return null;
}

function skillForPart(partNumber, levelSlug) {
  const part = Number(partNumber);
  if (!part) return null;
  const ranges = LEVEL_EXAM_SECTION_RANGES[levelSlug] || LEVEL_EXAM_SECTION_RANGES.b2;
  for (const [sectionName, range] of Object.entries(ranges)) {
    if (part >= range.partMin && part <= range.partMax) return skillFromSectionName(sectionName);
  }
  return null;
}

/**
 * Shared definitions for Overview and Exam Statistics.
 *
 * record: the latest completed part save in levels_puntuaciones for one
 *   exam + part + score source. A save is completed when it has a finite
 *   percentage (including 0). A null score with nothing to mark is in progress
 *   and is not a record.
 * attempt: one completed record. In-progress rows are not attempts.
 * average: the mean of those record percentages. It is not an item ratio.
 * items correct: respuestas_correctas / respuestas_evaluadas from
 *   levels_estadisticas. That ratio is a different metric and stays labeled
 *   as items correct.
 */

function strictLevelSlug(name) {
  const match = String(name || '')
    .toLowerCase()
    .match(/\b(a2|b1|b2|c1|c2)\b/);
  return match ? match[1] : null;
}

function partNumberFromLabel(label) {
  const match = String(label || '').match(/(?:parte|part)\s*(\d+)/i);
  return match ? Number(match[1]) : null;
}

function inTimeRange(isoDate, timeRange) {
  if (!isoDate || timeRange === 'all' || !timeRange) return true;
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return true;
  const days = timeRange === 'week' ? 7 : 30;
  return Date.now() - date.getTime() <= days * 86400000;
}

function finiteNumber(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function recordPercentage(row, meta) {
  const scoringVersion = Number(row.scoring_version || meta?.scoringVersion) || 1;
  if (scoringVersion === 2) {
    const max = finiteNumber(row.puntos_maximos ?? meta?.puntosMaximos);
    const got = finiteNumber(row.puntos_obtenidos ?? meta?.puntosObtenidos);
    if (max != null && max > 0 && got != null) return Math.round((100 * got) / max);
  }

  const stored = finiteNumber(row.puntuacion);
  if (stored != null) return Math.round(stored);

  const total = finiteNumber(row.total_preguntas ?? meta?.total);
  const correct = finiteNumber(row.correctas ?? meta?.correctas);
  if (total != null && total > 0 && correct != null) return Math.round((100 * correct) / total);
  return null;
}

function recordIdentity(row, meta) {
  const examId = row.examen_id || meta?.examenId || '';
  const partNumber = Number(row.parte_numero) || Number(meta?.parteNumero) || 0;
  const scoreSource = row.score_source || meta?.scoreSource || LEVELS_SCORE_SOURCE.SKILL_PRACTICE;
  return { examId, partNumber, scoreSource };
}

function levelForRecord(examId, examNames) {
  return strictLevelSlug(examNames[examId]) || 'b2';
}

function emptySkill() {
  return {
    attempts: 0,
    averageScore: 0,
    bestScore: 0,
    totalTime: 0,
    itemCorrect: 0,
    itemEvaluated: 0,
    _pctSum: 0,
  };
}

function roundMean(sum, count) {
  if (!count) return 0;
  return Math.round(sum / count);
}

function chartsFromRecords(records) {
  const byLevel = new Map();
  for (const record of records) {
    const slug = record.levelSlug;
    if (!byLevel.has(slug)) byLevel.set(slug, new Map());
    const parts = byLevel.get(slug);
    const bucket = parts.get(record.partNumber) || {
      percentages: [],
      correct: 0,
      total: 0,
    };
    bucket.percentages.push(record.percentage);
    if (record.total > 0) {
      bucket.correct += record.correct;
      bucket.total += record.total;
    }
    parts.set(record.partNumber, bucket);
  }

  const charts = PROFILE_CEFR_LEVELS.map((slug) => {
    const parts = byLevel.get(slug) || new Map();
    const bars = [...parts.entries()].map(([partNumber, bucket]) => ({
      partSort: partNumber,
      name: `Part ${partNumber}`,
      scorePct: roundMean(
        bucket.percentages.reduce((sum, value) => sum + value, 0),
        bucket.percentages.length,
      ),
      correctas: bucket.correct,
      evaluadas: bucket.total,
      incorrectas: Math.max(0, bucket.total - bucket.correct),
      accesos: bucket.percentages.length,
    }));
    const levelName = slug.toUpperCase();
    const fullBars = padBarsToFullPaper(levelName, bars);
    return {
      levelId: slug,
      levelSlug: slug,
      levelName,
      partMax: getPartMaxForLevel(levelName),
      skillZones: getSkillZonesForLevel(levelName),
      bars: fullBars,
      hasData: fullBars.some((bar) => bar.scorePct != null),
    };
  });

  return ensureAllCefrLevelCharts(charts, []);
}

export function buildProfilePracticeSummary({
  estadisticas = [],
  puntuaciones = [],
  partNames = {},
  examNames = {},
  preguntaLevel = {},
  timeRange = 'all',
  levelFilter = null,
} = {}) {
  const activeLevel = strictLevelSlug(levelFilter);
  const completed = [];

  const sorted = [...puntuaciones].sort((a, b) => {
    const aTime = new Date(a.created_at || 0).getTime();
    const bTime = new Date(b.created_at || 0).getTime();
    return bTime - aTime;
  });

  const seen = new Set();
  for (const row of sorted) {
    if (!inTimeRange(row.created_at, timeRange)) continue;
    const meta = parseUoePartDescripcion(row.descripcion);
    const percentage = recordPercentage(row, meta);
    if (percentage == null) continue;

    const { examId, partNumber, scoreSource } = recordIdentity(row, meta);
    if (!partNumber) continue;
    const levelSlug = levelForRecord(examId, examNames);
    const skill = skillForPart(partNumber, levelSlug);
    if (!skill) continue;

    const key = `${levelSlug}|${examId}|${partNumber}|${scoreSource}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const total = finiteNumber(row.total_preguntas ?? meta?.total) || 0;
    const correct = finiteNumber(row.correctas ?? meta?.correctas) || 0;
    completed.push({
      id: row.id || key,
      examId,
      partNumber,
      scoreSource,
      levelSlug,
      skill,
      percentage,
      correct: total > 0 ? correct : 0,
      total: total > 0 ? total : 0,
      aprobado: row.aprobado === true || meta?.aprobado === true || percentage >= 60,
      date: new Date(row.created_at || Date.now()),
      label: examNames[examId]
        ? `${examNames[examId]} · Part ${partNumber}`
        : `Part ${partNumber}`,
    });
  }

  const inScope = activeLevel
    ? completed.filter((record) => record.levelSlug === activeLevel)
    : completed;

  const sections = Object.fromEntries(SKILLS.map((skill) => [skill, emptySkill()]));
  for (const record of inScope) {
    const section = sections[record.skill];
    section.attempts += 1;
    section._pctSum += record.percentage;
    if (record.percentage > section.bestScore) section.bestScore = record.percentage;
  }

  const itemRows = [];
  for (const row of estadisticas) {
    if (!inTimeRange(row.ultima_interaccion || row.creado_en, timeRange)) continue;
    const evaluated = finiteNumber(row.respuestas_evaluadas) || 0;
    if (evaluated <= 0) continue;
    const partLabel = partNames[row.parte_id] || '';
    const levelSlug = strictLevelSlug(preguntaLevel[row.pregunta_id]) || 'b2';
    if (activeLevel && levelSlug !== activeLevel) continue;
    const skill = skillForPart(partNumberFromLabel(partLabel), levelSlug);
    if (!skill) continue;
    const correct = finiteNumber(row.respuestas_correctas) || 0;
    sections[skill].itemCorrect += correct;
    sections[skill].itemEvaluated += evaluated;
    itemRows.push({ skill, correct, evaluated });
  }

  const finalized = {};
  for (const skill of SKILLS) {
    const section = sections[skill];
    finalized[skill] = {
      attempts: section.attempts,
      averageScore: roundMean(section._pctSum, section.attempts),
      bestScore: section.bestScore,
      totalTime: 0,
      itemCorrect: section.itemCorrect,
      itemEvaluated: section.itemEvaluated,
      status: section.attempts > 0 ? 'scored' : 'not-started',
    };
  }

  const itemCorrect = itemRows.reduce((sum, row) => sum + row.correct, 0);
  const itemEvaluated = itemRows.reduce((sum, row) => sum + row.evaluated, 0);
  const percentageSum = inScope.reduce((sum, record) => sum + record.percentage, 0);

  const recentAttempts = [...inScope].sort((a, b) => b.date - a.date).map((record) => ({
    id: record.id,
    examId: record.examId,
    label: record.label,
    score: record.correct,
    totalQuestions: record.total,
    percentage: record.percentage,
    date: record.date,
    timeSpent: 0,
    aprobado: record.aprobado,
    skill: record.skill,
    levelSlug: record.levelSlug,
  }));

  return {
    totalExams: new Set(inScope.map((record) => record.examId).filter(Boolean)).size,
    completedExams: inScope.filter((record) => record.aprobado).length,
    averageScore: inScope.length ? percentageSum / inScope.length : 0,
    bestScore: inScope.reduce((best, record) => Math.max(best, record.percentage), 0),
    totalTime: 0,
    sections: finalized,
    recentAttempts,
    records: inScope,
    partCharts: chartsFromRecords(completed),
    itemAccuracy: {
      correct: itemCorrect,
      evaluated: itemEvaluated,
      percentage: itemEvaluated > 0 ? roundMean(itemCorrect * 100, itemEvaluated) : null,
    },
    hasData: inScope.length > 0,
    levelFilter: activeLevel,
  };
}
