import LevelExamPaperPracticePage from '@/components/niveles/LevelExamPaperPracticePage';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

/** La práctica de otros niveles no entra en la muestra. La sesión se resuelve antes de pintar. */
export default async function PracticeRoute({ slug, skillRoute }) {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Esta práctica va con tu cuenta"
        summary="Crea tu cuenta gratis para practicar. La muestra abierta es la Parte 1 del examen 1 de Reading and Use of English."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return <LevelExamPaperPracticePage slug={slug} skillRoute={skillRoute} />;
}
