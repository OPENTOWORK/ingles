import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import QuizGamePage from '@/components/quiz-game/QuizGamePage';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function B2QuizGameRoute() {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Quiz"
        summary="El quiz se abre con tu cuenta gratis. Tiene 3 vidas, que se recuperan con el tiempo."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return <QuizGamePage level="b2" />;
}
