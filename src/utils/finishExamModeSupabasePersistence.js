import { getSessionUserId } from '@/utils/levelsEstadisticas';
import { trackExamPartSnapshots } from '@/lib/meta/browser';

/**
 * Persists finished exam-mode section scores to Supabase for logged-in users.
 */
export async function finishExamModeSupabasePersistence({
  partSnapshots,
  examenId,
  level = 'b2',
  examSlot = '',
}) {
  trackExamPartSnapshots({ level, examSlot, partSnapshots });
  if (!partSnapshots || !Object.keys(partSnapshots).length || !examenId) return;

  const uid = await getSessionUserId();
  if (!uid) return;

  const { persistExamModeSectionScores } = await import('@/utils/persistExamModeSectionScores');
  let paperAttemptId = null;
  try {
    const { loadExamModeSession } = await import('@/utils/examModeSession');
    const session = loadExamModeSession(level, examSlot, uid);
    paperAttemptId = session?.learningAttemptId || null;
  } catch {
    paperAttemptId = null;
  }
  await persistExamModeSectionScores({
    userId: uid,
    examenId,
    partSnapshots,
    examSlot,
    paperAttemptId,
    levelSlug: level,
  });
}
