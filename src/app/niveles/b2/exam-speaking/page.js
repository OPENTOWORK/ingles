import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import B2SpeakingExamPractice from '@/components/b2/B2SpeakingExamPractice';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { normalizeItPreviewPlan } from '@/lib/itPreviewRole';

export const dynamic = 'force-dynamic';

function queryValue(query, key) {
  const value = query?.[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function B2SpeakingExamsPage({ searchParams }) {
  const query = await Promise.resolve(searchParams);
  const previewPlan = normalizeItPreviewPlan(queryValue(query, 'itPreviewPlan'));
  const previewAccount = queryValue(query, '_itPreview') != null
    && (previewPlan === 'plus' || previewPlan === 'free');
  const session = await hasPracticeSession();
  if (!session && !previewAccount) {
    return (
      <GuestModuleLock
        title="Speaking"
        summary="Speaking se practica con tu cuenta gratis. El coach completo es de Plan Plus."
        gateType="part_locked"
        autoOpen
      />
    );
  }

  return (
    <B2SpeakingExamPractice
      title="B2 Speaking Practice"
      subtitle="Parts 1 to 4 — voice examiner simulation"
      loadingLabel="Loading Speaking (Parts 1 to 4)…"
      refreshLabel="Refresh Speaking (1–4)"
      lang="en"
      itPreviewPlan={previewAccount ? previewPlan : ''}
    />
  );
}
