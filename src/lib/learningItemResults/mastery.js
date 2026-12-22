import { countedLearningRows, diagnosisRecencyWeight } from '@/lib/learningItemResults/diagnosis';
import { streakFromCompletions, streakPercent } from '@/lib/learningItemResults/streak';

export const MASTERY_SOURCE_ITEMS = 10;
export const MASTERY_TOTAL_ITEMS = 20;
export const MASTERY_MIN_ATTEMPTS = 2;
export const MASTERY_BUILDING_TITLE = 'Building your level';
export const MASTERY_BUILDING_MESSAGE = 'Complete more practice to unlock your Mastery Score.';

export const MASTERY_IMAGES = {
  rookie: '/images/dralo-levels/rookie.png',
  adventurer: '/images/dralo-levels/adventurer.png',
  strategist: '/images/dralo-levels/strategist.png',
  champion: '/images/dralo-levels/champion.png',
};

/** Original Dralo with no Mastery costume, used until a Mastery Score is earned. */
export const MASTERY_PLAIN_IMAGE = '/mascot/6.png';

export function masteryDisplayImage(mastery) {
  if (mastery?.status === 'ready' && mastery.imagePath) return mastery.imagePath;
  return MASTERY_PLAIN_IMAGE;
}

export function masteryDisplayLabel(mastery) {
  if (mastery?.status === 'ready' && mastery.rankLabel) return mastery.rankLabel;
  return 'Dralo';
}

const CALCULATION_WINDOW = {
  days: 30,
  perSourceLimit: 100,
  attemptsPerItem: 2,
  recencyWeights: { days0to7: 1, days8to14: 0.75, days15to30: 0.5 },
};

function ratioOf(row) {
  const max = Number(row?.points_max);
  if (!Number.isFinite(max) || max <= 0) return null;
  const awarded = Number(row?.points_awarded);
  const safe = Number.isFinite(awarded) ? Math.min(Math.max(awarded, 0), max) : 0;
  return safe / max;
}

/** Weighted item accuracy on a 0–100 scale. Null when the source has no counted rows. */
export function weightedSourceScore(rows, now) {
  let weighted = 0;
  let weightSum = 0;
  for (const row of rows) {
    const weight = diagnosisRecencyWeight(row.answered_at, now);
    const ratio = ratioOf(row);
    if (weight == null || ratio == null) continue;
    weighted += ratio * weight;
    weightSum += weight;
  }
  if (weightSum <= 0) return null;
  return (weighted / weightSum) * 100;
}

export function rankForScore(score) {
  if (score < 50) return { rank: 'rookie', rankLabel: 'Rookie' };
  if (score < 70) return { rank: 'adventurer', rankLabel: 'Adventurer' };
  if (score < 85) return { rank: 'strategist', rankLabel: 'Strategist' };
  return { rank: 'champion', rankLabel: 'Champion' };
}

export function truncateDisplayScore(score) {
  if (!Number.isFinite(score)) return null;
  return Math.trunc(Math.min(100, Math.max(0, score)));
}

function buildingMastery({
  examScore = null,
  trainingScore = null,
  evaluatedItemCount,
  distinctAttemptCount,
  lastCalculatedAt,
}) {
  return {
    status: 'building',
    score: null,
    displayScore: null,
    examScore,
    trainingScore,
    streakScore: null,
    activeWeights: null,
    evaluatedItemCount,
    distinctAttemptCount,
    rank: null,
    rankLabel: null,
    imagePath: null,
    evidenceMessage: MASTERY_BUILDING_MESSAGE,
    calculationWindow: CALCULATION_WINDOW,
    lastCalculatedAt,
  };
}

export function buildMastery(rows, {
  now = new Date(),
  completions = [],
  tableMissing = false,
} = {}) {
  const end = now instanceof Date ? now : new Date(now);
  const lastCalculatedAt = end.toISOString();
  if (tableMissing) {
    return buildingMastery({
      evaluatedItemCount: 0,
      distinctAttemptCount: 0,
      lastCalculatedAt,
    });
  }

  const counted = countedLearningRows(rows, end);
  const examRows = counted.filter((row) => row.source === 'exam_practice');
  const trainingRows = counted.filter((row) => row.source === 'training');
  const examAvailable = examRows.length >= MASTERY_SOURCE_ITEMS;
  const trainingAvailable = trainingRows.length >= MASTERY_SOURCE_ITEMS;
  const examScore = examAvailable ? weightedSourceScore(examRows, end) : null;
  const trainingScore = trainingAvailable ? weightedSourceScore(trainingRows, end) : null;
  const attempts = new Set(counted.map((row) => row.attempt_id).filter(Boolean));
  const evaluatedItemCount = counted.length;
  const distinctAttemptCount = attempts.size;
  const ready = evaluatedItemCount >= MASTERY_TOTAL_ITEMS
    && distinctAttemptCount >= MASTERY_MIN_ATTEMPTS
    && (examAvailable || trainingAvailable);

  if (!ready) {
    return buildingMastery({
      examScore,
      trainingScore,
      evaluatedItemCount,
      distinctAttemptCount,
      lastCalculatedAt,
    });
  }

  const activeWeights = {
    examPractice: examAvailable && trainingAvailable ? 0.6 : examAvailable ? 0.9 : 0,
    training: examAvailable && trainingAvailable ? 0.3 : trainingAvailable ? 0.9 : 0,
    streak: 0.1,
  };
  const streakScore = streakPercent(streakFromCompletions(completions, end));
  const score = (examScore || 0) * activeWeights.examPractice
    + (trainingScore || 0) * activeWeights.training
    + streakScore * activeWeights.streak;
  const bounded = Math.min(100, Math.max(0, score));
  const level = rankForScore(bounded);

  return {
    status: 'ready',
    score: bounded,
    displayScore: truncateDisplayScore(bounded),
    examScore,
    trainingScore,
    streakScore,
    activeWeights,
    evaluatedItemCount,
    distinctAttemptCount,
    rank: level.rank,
    rankLabel: level.rankLabel,
    imagePath: MASTERY_IMAGES[level.rank],
    evidenceMessage: null,
    calculationWindow: CALCULATION_WINDOW,
    lastCalculatedAt,
  };
}
