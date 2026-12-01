import { Suspense } from 'react';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import ExamReadingPracticeClient from './ExamReadingPracticeClient';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function B2ReadingExamsPage() {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Reading"
        summary="Las partes 5 a 7 se abren con tu cuenta gratis. Puedes probar ya la Parte 1 del examen 1."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return (
    <Suspense fallback={null}>
      <ExamReadingPracticeClient />
    </Suspense>
  );
}
