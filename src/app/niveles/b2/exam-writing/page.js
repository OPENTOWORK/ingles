import { Suspense } from 'react';
import PracticeSsrHeading from '@/components/b2/PracticeSsrHeading';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import B2WritingExamPracticePage from '@/components/b2/B2WritingExamPracticePage';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function B2WritingExamsPage() {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Writing"
        summary="Writing se practica con tu cuenta gratis. La corrección avanzada es de Plan Plus."
        gateType="part_locked"
        autoOpen
      />
    );
  }

  return (
    <>
      <PracticeSsrHeading
        title="B2 Writing Practice"
        subtitle="B2 Writing — Parts 1 & 2"
        note="Loading B2 Writing…"
      />
      <Suspense fallback={null}>
        <B2WritingExamPracticePage />
      </Suspense>
    </>
  );
}
