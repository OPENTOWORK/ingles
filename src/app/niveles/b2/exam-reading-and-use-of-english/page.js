import { GuestRuoeBoard } from '@/components/exercises/GuestPracticeShell';
import PracticeSsrHeading from '@/components/b2/PracticeSsrHeading';
import ExamReadingPracticeClient from '../exam-reading/ExamReadingPracticeClient';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

export default async function B2ReadingAndUseOfEnglishPage({ searchParams }) {
  const session = await hasPracticeSession();
  if (!session) {
    const params = await Promise.resolve(searchParams);
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) {
      if (typeof value === 'string') query.set(key, value);
    }
    return (
      <>
        <PracticeSsrHeading
          title="B2 Reading and Use of English"
          subtitle="Elige una parte"
          note="La Parte 1 del examen 1 está abierta. El resto pide una cuenta gratis."
        />
        <GuestRuoeBoard search={query.toString()} />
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
