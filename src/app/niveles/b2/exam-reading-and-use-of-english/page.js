import PracticeSsrHeading from '@/components/b2/PracticeSsrHeading';
import ExamReadingPracticeClient from '../exam-reading/ExamReadingPracticeClient';
import { B2_RUOE_PARTS } from '@/data/b2FirstExerciseRoutes';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { guestRuoePartBoard, stripGuestRuoeParts } from '@/lib/guestExerciseContent';
import { FREE_SAMPLE } from '@/lib/guestExerciseAccess';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

export default async function B2ReadingAndUseOfEnglishPage() {
  const session = await hasPracticeSession();
  if (!session) {
    const loaded = await loadB2RuoeParts(FREE_SAMPLE.exam);
    const parts = guestRuoePartBoard(
      stripGuestRuoeParts(loaded.parts || [], { exam: FREE_SAMPLE.exam }),
      B2_RUOE_PARTS,
    );
    return (
      <>
        <PracticeSsrHeading
          title="B2 Reading and Use of English"
          subtitle="Elige una parte"
          note="La Parte 1 del test 1 está abierta. El resto pide una cuenta gratis."
        />
        <Suspense fallback={null}>
          <ExamReadingPracticeClient
            initialParts={parts}
            initialExamSlot={FREE_SAMPLE.exam}
            guestSample
            preferStoredSlot={false}
            openOnPartPicker
          />
        </Suspense>
      </>
    );
  }

  return (
    <>
      <PracticeSsrHeading
        title="B2 Reading and Use of English Practice"
        subtitle="Parts 1 to 7"
        note="Loading practice…"
      />
      <Suspense fallback={null}>
        <ExamReadingPracticeClient />
      </Suspense>
    </>
  );
}
