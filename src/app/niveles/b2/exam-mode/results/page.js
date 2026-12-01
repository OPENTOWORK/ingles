import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import ExamModeResultsView from '@/components/niveles/ExamModeResultsView';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function B2ExamModeResultsPage() {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Resultados"
        summary="Los resultados del examen se guardan en tu cuenta."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return <ExamModeResultsView slug="b2" />;
}
