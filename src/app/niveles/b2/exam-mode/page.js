import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import LevelExamModePractice from '@/components/niveles/LevelExamModePractice';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function B2ExamModePage() {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Modo examen"
        summary="El examen completo se abre con tu cuenta. Puedes probar antes la Parte 1 del examen 1."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return <LevelExamModePractice slug="b2" />;
}
