import { Suspense } from 'react';
import PracticeSsrHeading from '@/components/b2/PracticeSsrHeading';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import B2ExamPaperPracticePage from '@/components/b2/B2ExamPaperPracticePage';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { normalizeItPreviewPlan } from '@/lib/itPreviewRole';

export const dynamic = 'force-dynamic';

function queryValue(query, key) {
  const value = query?.[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function B2ListeningExamsPage({ searchParams }) {
  const query = await Promise.resolve(searchParams);
  const previewPlan = normalizeItPreviewPlan(queryValue(query, 'itPreviewPlan'));
  const previewAccount = queryValue(query, '_itPreview') != null
    && (previewPlan === 'plus' || previewPlan === 'free');
  const session = await hasPracticeSession();
  if (!session && !previewAccount) {
    return (
      <GuestModuleLock
        title="Listening"
        summary="Listening se practica con tu cuenta gratis, en el examen 1."
        gateType="part_locked"
        autoOpen
      />
    );
  }

  return (
    <>
      <PracticeSsrHeading
        title="B2 Listening Practice"
        subtitle="Parts 10 to 13"
        note="Loading Listening (Parts 10 to 13)…"
      />
      <Suspense fallback={null}>
        <B2ExamPaperPracticePage
          skillRoute="exam-listening"
          title="B2 Listening Practice"
          subtitle="Parts 10 to 13"
          partMin={10}
          partMax={13}
          emptyErrorMessage="No questions available for B2 Listening."
          loadingLabel="Loading Listening (Parts 10 to 13)…"
          refreshLabel="Refresh Listening (10–13)"
          preferOpenInputs={false}
          showAudioFromEnunciado
          itPreviewPlan={previewAccount ? previewPlan : ''}
          lang="en"
        />
      </Suspense>
    </>
  );
}
