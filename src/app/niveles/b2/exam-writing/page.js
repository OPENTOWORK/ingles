import { Suspense } from 'react';
import PracticeSsrHeading from '@/components/b2/PracticeSsrHeading';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import B2WritingExamPracticePage from '@/components/b2/B2WritingExamPracticePage';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { normalizeItPreviewPlan } from '@/lib/itPreviewRole';

export const dynamic = 'force-dynamic';

function queryValue(query, key) {
  const value = query?.[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function B2WritingExamsPage({ searchParams }) {
  const query = await Promise.resolve(searchParams);
  const previewPlan = normalizeItPreviewPlan(queryValue(query, 'itPreviewPlan'));
  const previewAccount = queryValue(query, '_itPreview') != null
    && (previewPlan === 'plus' || previewPlan === 'free');
  const session = await hasPracticeSession();
  if (!session && !previewAccount) {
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
        <B2WritingExamPracticePage itPreviewPlan={previewAccount ? previewPlan : ''} />
      </Suspense>
    </>
  );
}
