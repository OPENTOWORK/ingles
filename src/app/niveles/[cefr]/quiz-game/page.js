import { notFound } from 'next/navigation';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import QuizGamePage from '@/components/quiz-game/QuizGamePage';
import { cefrSlugToLevel } from '@/lib/placementLevelAccess';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function LevelQuizGameRoute({ params }) {
  const resolved = await Promise.resolve(params);
  const level = String(resolved?.cefr || '').toLowerCase();
  if (!cefrSlugToLevel(level)) notFound();

  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Quiz"
        summary="El quiz se abre con tu cuenta gratis. Empiezas con 3 vidas."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return <QuizGamePage level={level} />;
}
