import { LEVEL_EXAM_SECTION_RANGES } from '@/data/levelExamPartMap';
import {
  buildExamStatisticsModel,
  buildOverviewModel,
  normaliseLearnerActivities,
} from '@/lib/learnerActivityResults';
import { parseUoePartDescripcion } from '@/utils/levelsPuntuaciones';

export function skillFromPartLabel(label) {
  const s = String(label || '').toLowerCase();
  if (/listening|auditiv|audio/.test(s)) return 'listening';
  if (/speaking|oral|habla/.test(s)) return 'speaking';
  if (/\bwriting\b|escritura/.test(s) && !/reading/.test(s)) return 'writing';
  if (/reading|use of english|use-of-english|lector|gramática|grammar/.test(s)) return 'reading';
  return null;
}

/** @returns {'reading'|'writing'|'listening'|'speaking'|null} */
export function skillFromPartNumber(parteNumero, levelSlug = 'b2') {
  const n = Number(parteNumero);
  if (!n || Number.isNaN(n)) return null;
  const ranges = LEVEL_EXAM_SECTION_RANGES[levelSlug] || LEVEL_EXAM_SECTION_RANGES.b2;
  for (const [sectionName, range] of Object.entries(ranges)) {
    if (n >= range.partMin && n <= range.partMax) {
      return skillFromPartLabel(sectionName);
    }
  }
  return null;
}

const IMPROVEMENT_TIPS = {
  reading: 'Strengthen reading comprehension and Use of English',
  writing: 'Develop writing techniques and structure',
  listening: 'Strengthen listening comprehension with more practice',
  speaking: 'Practise fluency and pronunciation in speaking',
};


export function buildExamStatisticsFromLevels(opts = {}) {
  const normalised = normaliseLearnerActivities(opts);
  const overview = buildOverviewModel(normalised, {
    levelFilter: opts.levelFilter,
    now: opts.now,
  });
  const statistics = buildExamStatisticsModel(normalised, {
    levelFilter: opts.levelFilter,
    period: opts.timeRange || 'all',
    activityScope: opts.activityScope || 'standalone',
    now: opts.now,
  });
  const sections = Object.fromEntries(
    Object.entries(statistics.sections).map(([skill, section]) => [
      skill,
      {
        attempts: section.completedAttempts,
        averageScore: section.averageScore ?? 0,
        bestScore: section.bestScore ?? 0,
        scoredAttempts: section.scoredAttempts,
        totalTime: 0,
        status: section.status === 'empty' ? 'not-started' : 'scored',
      },
    ]),
  );
  const ranked = Object.entries(statistics.sections)
    .filter(([, section]) => section.completedAttempts > 0 && section.averageScore != null)
    .sort((a, b) => b[1].averageScore - a[1].averageScore);
  const strengths = ranked.slice(0, 2).map(([skill]) => skill);
  const weaknesses = ranked.length ? ranked.slice(-2).map(([skill]) => skill) : [];
  return {
    totalExams: overview.examsCompleted,
    completedExams: overview.examsCompleted,
    averageScore: overview.readingAverage ?? 0,
    bestScore: statistics.sections.reading.bestScore ?? 0,
    totalTime: 0,
    sections,
    recentAttempts: statistics.history.map((item) => ({
      id: item.id,
      examId: item.examId,
      label: item.historyLabel,
      score: item.pointsAwarded,
      totalQuestions: item.pointsMax,
      percentage: item.scoreStatus === 'final' && item.pointsMax
        ? Math.round((100 * item.pointsAwarded) / item.pointsMax)
        : null,
      date: item.completedAt,
      skill: item.section,
      levelSlug: item.levelSlug,
    })),
    records: statistics.history,
    overview,
    statistics,
    normalised,
    partCharts: [],
    itemAccuracy: { correct: 0, evaluated: 0, percentage: null },
    hasData: statistics.hasData || overview.hasData,
    levelFilter: statistics.levelFilter,
    partialHistory: statistics.partialHistory,
    strengths,
    weaknesses,
    improvementAreas: weaknesses.map((skill) => IMPROVEMENT_TIPS[skill] || `Improve your ${skill}`),
  };
}


function pctFromEstadisticaRow(row) {
  if (row.ultimo_porcentaje != null && !Number.isNaN(Number(row.ultimo_porcentaje))) {
    return Math.round(Number(row.ultimo_porcentaje));
  }
  if (row.mejor_porcentaje != null && !Number.isNaN(Number(row.mejor_porcentaje))) {
    return Math.round(Number(row.mejor_porcentaje));
  }
  const evaluated = Number(row.respuestas_evaluadas) || 0;
  if (evaluated > 0) {
    return Math.round((100 * (Number(row.respuestas_correctas) || 0)) / evaluated);
  }
  return null;
}

function parsePartNumberFromLabel(label) {
  const m = String(label || '').match(/parte\s*(\d+)/i);
  return m ? Number(m[1]) : null;
}

export const SKILL_ANALYSIS_KEYS = [
  'reading',
  'writing',
  'listening',
  'speaking',
  'grammar',
  'vocabulary',
];

const SKILL_LABELS = {
  reading: 'Reading',
  writing: 'Writing',
  listening: 'Listening',
  speaking: 'Speaking',
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
};

function emptySkillBuckets() {
  return Object.fromEntries(
    SKILL_ANALYSIS_KEYS.map((k) => [
      k,
      { exercises: 0, _pctSum: 0, _pctCount: 0, _best: 0 },
    ]),
  );
}

/** @returns {typeof SKILL_ANALYSIS_KEYS[number]} */
export function resolveSkillForAnalysis(partLabel, parteNumero, levelSlug = 'b2') {
  const label = String(partLabel || '').toLowerCase();
  if (/vocab|léxico|lexico/.test(label)) return 'vocabulary';
  if (/grammar|gramática|gramatica|use of english|use-of-english/.test(label) && !/reading and writing/.test(label)) {
    return 'grammar';
  }
  const fromPart = skillFromPartLabel(partLabel) || skillFromPartNumber(parteNumero, levelSlug);
  if (fromPart) return fromPart;
  return 'reading';
}

function bumpSkillBucket(buckets, skill, { exercises = 0, pct = null, bestPct = null }) {
  if (!skill || !buckets[skill]) return;
  const b = buckets[skill];
  b.exercises += exercises;
  if (pct != null && !Number.isNaN(pct)) {
    b._pctSum += pct;
    b._pctCount += 1;
  }
  if (bestPct != null && bestPct > b._best) {
    b._best = bestPct;
  }
}

/**
 * Análisis por habilidad para el perfil (Progreso + radar).
 * @returns {Record<string, { score: number, improvement: number, exercises: number }>}
 */
export function buildSkillAnalysisFromLevels({
  estadisticas = [],
  puntuaciones = [],
  partNames = {},
  preguntaLevel = {},
}) {
  const buckets = emptySkillBuckets();

  for (const row of estadisticas) {
    const partLabel = partNames[row.parte_id] || '';
    const levelSlug = preguntaLevel[row.pregunta_id] || 'b2';
    const skill = resolveSkillForAnalysis(
      partLabel,
      parsePartNumberFromLabel(partLabel),
      levelSlug,
    );
    const exercises = Math.max(
      Number(row.intentos_completados) || 0,
      Number(row.respuestas_evaluadas) || 0,
      row.accesos > 0 ? 1 : 0,
    );
    const pct = pctFromEstadisticaRow(row);
    const bestPct =
      row.mejor_porcentaje != null ? Math.round(Number(row.mejor_porcentaje)) : pct;

    if (exercises > 0 || pct != null) {
      bumpSkillBucket(buckets, skill, {
        exercises: exercises || 1,
        pct: pct ?? 0,
        bestPct: bestPct ?? pct ?? 0,
      });
    }
  }

  for (const row of puntuaciones) {
    const meta = parseUoePartDescripcion(row.descripcion);
    const parteNumero = Number(row.parte_numero) || meta?.parteNumero;
    const correct = Number(row.correctas ?? meta?.correctas) || 0;
    const total = Number(row.total_preguntas ?? meta?.total) || 0;
    const pct =
      row.puntuacion != null && !Number.isNaN(Number(row.puntuacion))
        ? Math.round(Number(row.puntuacion))
        : total > 0
          ? Math.round((100 * correct) / total)
          : 0;

    const skill = resolveSkillForAnalysis(
      row.descripcion?.split('|').pop() || '',
      parteNumero,
      'b2',
    );

    bumpSkillBucket(buckets, skill, {
      exercises: 1,
      pct,
      bestPct: pct,
    });
  }

  const out = {};
  for (const key of SKILL_ANALYSIS_KEYS) {
    const b = buckets[key];
    const score = b._pctCount > 0 ? Math.round(b._pctSum / b._pctCount) : 0;
    const improvement = Math.max(0, Math.round((b._best || score) - score));
    out[key] = {
      score,
      improvement,
      exercises: b.exercises,
    };
  }

  return { skills: out, labels: SKILL_LABELS, hasData: estadisticas.length > 0 || puntuaciones.length > 0 };
}

export { SKILL_LABELS, parsePartNumberFromLabel, pctFromEstadisticaRow };
