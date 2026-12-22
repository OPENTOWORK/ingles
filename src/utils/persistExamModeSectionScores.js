import { ensureAppUserProfile } from '@/utils/ensureAppUserProfile';
import { persistLevelsPartProgress } from '@/utils/persistLevelsPartProgress';
import { LEVELS_SCORE_SOURCE } from '@/utils/levelsScoreSource';

/**
 * Exam-mode section finish: persist each answered part to levels_puntuaciones
 * (exam_mode) and levels_estadisticas.
 */
export async function persistExamModeSectionScores({
  userId,
  examenId,
  partSnapshots = {},
  examSlot = null,
  paperAttemptId = null,
  levelSlug = 'b2',
}) {
  if (!userId || !examenId) return { saved: 0, error: null };

  const profile = await ensureAppUserProfile();
  if (!profile.ok && profile.reason !== 'no_session') {
    return { saved: 0, error: new Error('Could not sync user profile.') };
  }
  if (!profile.ok) return { saved: 0, error: null };

  let saved = 0;
  let lastError = null;

  const entries = Object.entries(partSnapshots);
  await Promise.all(
    entries.map(async ([partKey, snap]) => {
      const partNumber = Number(partKey);
      const progress = snap?.progress;
      const preguntaId = snap?.draft?.preguntaId;
      const parteId = snap?.draft?.parteId || null;
      if (!preguntaId || !partNumber || !progress) return;

      const result = await persistLevelsPartProgress({
        userId,
        preguntaId,
        parteId,
        examenId,
        partNumber,
        progress: {
          ...progress,
          examSlot,
          learningAttemptId: snap?.learningAttemptId || paperAttemptId,
          parentAttemptId: paperAttemptId,
        },
        scoreSource: LEVELS_SCORE_SOURCE.EXAM_MODE,
        statsMode: 'section-finish',
      });

      if (result.error) {
        lastError = result.error;
        return;
      }
      if (result.saved) saved += 1;
    }),
  );

  try {
    const { recordFullPaperAttempt } = await import('@/utils/recordLearnerActivityAttempt');
    const { sectionPartRange, skillForPart } = await import('@/lib/learnerActivityResults');
    const completedParts = Object.entries(partSnapshots)
      .map(([partKey, snap]) => ({
        partNumber: Number(partKey),
        progress: snap?.progress,
      }))
      .filter((entry) => entry.partNumber && entry.progress?.complete);
    const section = skillForPart(completedParts[0]?.partNumber, levelSlug);
    const range = section ? sectionPartRange(section, levelSlug) : null;
    if (range && paperAttemptId) {
      const needed = [];
      for (let part = range.partMin; part <= range.partMax; part += 1) needed.push(part);
      const byPart = new Map(completedParts.map((entry) => [entry.partNumber, entry.progress]));
      if (needed.every((partNumber) => byPart.get(partNumber)?.complete)) {
        let awarded = 0;
        let max = 0;
        for (const partNumber of needed) {
          const progress = byPart.get(partNumber);
          const isV2 = Number(progress.scoringVersion) === 2;
          awarded += Number(
            isV2
              ? progress.puntosObtenidos ?? progress.pointsEarned ?? progress.correct
              : progress.correct,
          ) || 0;
          max += Number(
            isV2
              ? progress.puntosMaximos ?? progress.maxPoints ?? progress.total
              : progress.questionTotal ?? progress.total,
          ) || 0;
        }
        await recordFullPaperAttempt({
          attemptId: paperAttemptId,
          examId: examenId,
          examSlot,
          section,
          levelSlug,
          pointsAwarded: awarded,
          pointsMax: max,
        });
      }
    }
  } catch (attemptError) {
    console.warn('[persistExamModeSectionScores] full paper:', attemptError?.message || attemptError);
  }

  return { saved, error: lastError };
}
