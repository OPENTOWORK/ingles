import { buildErrorAnalyticsDiagnosis } from '@/lib/learningItemResults/diagnosis';
import { buildMastery } from '@/lib/learningItemResults/mastery';
import { buildWeeklyMissions } from '@/lib/learningItemResults/missions';
import { resolveRuoeTrainingDestination } from '@/lib/ruoeErrorAnalytics/taxonomy';
import { ruoeSkillPracticeOffer } from '@/lib/ruoeErrorAnalytics/trainingRoutes';

const RECENT_LIMIT = 20;

function pointsOf(row) {
  return {
    awarded: Number(row.points_awarded) || 0,
    max: Number(row.points_max) || 0,
  };
}

function emptyTotals() {
  return { items: 0, correct: 0, partial: 0, pointsAwarded: 0, pointsMax: 0, accuracy: null };
}

function addRow(totals, row) {
  const points = pointsOf(row);
  totals.items += 1;
  totals.pointsAwarded += points.awarded;
  totals.pointsMax += points.max;
  if (row.is_correct) totals.correct += 1;
  else if (points.awarded > 0) totals.partial += 1;
  totals.accuracy = totals.pointsMax > 0 ? totals.pointsAwarded / totals.pointsMax : null;
  return totals;
}

function accuracyOf(rows) {
  return rows.reduce((totals, row) => addRow(totals, row), emptyTotals());
}

function byAnsweredAt(rows) {
  return [...rows].sort((a, b) => String(a.answered_at).localeCompare(String(b.answered_at)));
}

function trendFrom(older, newer) {
  if (older.accuracy == null || newer.accuracy == null) return 'unknown';
  const delta = newer.accuracy - older.accuracy;
  if (Math.abs(delta) < 0.02) return 'steady';
  return delta > 0 ? 'up' : 'down';
}

function practiceForSkill(skillId) {
  const destination = resolveRuoeTrainingDestination(skillId);
  return {
    destination,
    offer: ruoeSkillPracticeOffer(destination),
  };
}

/**
 * Read model shared by Training and Error Analytics.
 * Accuracy is weighted: points_awarded / points_max.
 * Mastery is calculated here once. Screens render that object.
 */
export function buildLearningAnalyticsContract(rows, {
  now = new Date(),
  weekMs = 7 * 24 * 60 * 60 * 1000,
  completions = [],
  tableMissing = false,
} = {}) {
  const list = Array.isArray(rows) ? rows : [];
  const end = now instanceof Date ? now : new Date(now);
  const weekStart = new Date(end.getTime() - weekMs);
  const skills = new Map();

  for (const row of list) {
    const skillId = row.skill_id;
    if (!skills.has(skillId)) skills.set(skillId, []);
    skills.get(skillId).push(row);
  }

  const skillReports = [...skills.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([skillId, skillRows]) => {
      const ordered = byAnsweredAt(skillRows);
      const recent = ordered.slice(-RECENT_LIMIT);
      const previous = ordered.slice(-RECENT_LIMIT * 2, -RECENT_LIMIT);
      const combined = accuracyOf(ordered);
      const recentTotals = accuracyOf(recent);
      const practice = practiceForSkill(skillId);
      const errors = new Map();
      for (const row of ordered) {
        if (row.is_correct) continue;
        const key = row.tag_id || row.item_key;
        const current = errors.get(key) || {
          skillId,
          tagId: row.tag_id || null,
          examTag: row.exam_tag || null,
          itemKey: row.item_key,
          count: 0,
          partialCount: 0,
          lastAnsweredAt: row.answered_at,
        };
        current.count += 1;
        if ((Number(row.points_awarded) || 0) > 0) current.partialCount += 1;
        current.lastAnsweredAt = row.answered_at;
        errors.set(key, current);
      }
      return {
        skillId,
        visibleName: practice.destination?.visibleName || null,
        section: practice.destination?.section || null,
        block: practice.destination?.block || null,
        availability: practice.destination?.availability || null,
        trainingRoute: practice.destination?.trainingRoute || null,
        practiceOffer: practice.offer,
        examPractice: accuracyOf(ordered.filter((row) => row.source === 'exam_practice')),
        training: accuracyOf(ordered.filter((row) => row.source === 'training')),
        combined,
        recent: recentTotals,
        evolution: ordered.map((row) => ({
          answeredAt: row.answered_at,
          source: row.source,
          pointsAwarded: Number(row.points_awarded) || 0,
          pointsMax: Number(row.points_max) || 0,
          isCorrect: row.is_correct,
        })),
        errors: [...errors.values()],
        masteryInput: {
          skillId,
          sampleSize: combined.items,
          weightedAccuracy: combined.accuracy,
          recentWeightedAccuracy: recentTotals.accuracy,
        },
        characterInput: {
          sampleSize: combined.items,
          accuracy: combined.accuracy,
          recentAccuracy: recentTotals.accuracy,
          trend: trendFrom(accuracyOf(previous), recentTotals),
        },
      };
    });

  const thisWeek = list.filter((row) => {
    const at = new Date(row.answered_at);
    return at >= weekStart && at <= end;
  });

  return {
    generatedAt: end.toISOString(),
    overall: accuracyOf(list),
    recent: accuracyOf(byAnsweredAt(list).slice(-RECENT_LIMIT)),
    examPractice: accuracyOf(list.filter((row) => row.source === 'exam_practice')),
    training: accuracyOf(list.filter((row) => row.source === 'training')),
    skills: skillReports,
    diagnosis: buildErrorAnalyticsDiagnosis(list, { now: end }),
    missionsForTheWeek: {
      from: weekStart.toISOString(),
      to: end.toISOString(),
      ...accuracyOf(thisWeek),
      bySkill: groupAccuracy(thisWeek, (row) => row.skill_id),
      bySource: {
        exam_practice: accuracyOf(thisWeek.filter((row) => row.source === 'exam_practice')),
        training: accuracyOf(thisWeek.filter((row) => row.source === 'training')),
      },
      ...buildWeeklyMissions(list, { now: end }),
    },
    mastery: buildMastery(list, { now: end, completions, tableMissing }),
  };
}

function groupAccuracy(rows, keyOf) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyOf(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.entries()].map(([key, group]) => ({ key, ...accuracyOf(group) }));
}
