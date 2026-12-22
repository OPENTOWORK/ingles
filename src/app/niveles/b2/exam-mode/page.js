import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import LevelExamModePractice from '@/components/niveles/LevelExamModePractice';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { normalizeItPreviewPlan } from '@/lib/itPreviewRole';

export const dynamic = 'force-dynamic';

function queryValue(query, key) {
  const value = query?.[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function B2ExamModePage({ searchParams }) {
  const query = await Promise.resolve(searchParams);
  const previewPlan = normalizeItPreviewPlan(queryValue(query, 'itPreviewPlan'));
  const previewAccount = queryValue(query, '_itPreview') != null
    && (previewPlan === 'plus' || previewPlan === 'free');
  const session = await hasPracticeSession();
  if (!session && !previewAccount) {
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
