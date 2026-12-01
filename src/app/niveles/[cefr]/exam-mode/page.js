import { notFound } from 'next/navigation';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import LevelExamModePractice from '@/components/niveles/LevelExamModePractice';
import { cefrSlugToLevel } from '@/lib/placementLevelAccess';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function CefrExamModePage({ params }) {
  const resolved = await Promise.resolve(params);
  const slug = String(resolved?.cefr || '').toLowerCase();
  if (!cefrSlugToLevel(slug)) notFound();

  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Modo examen"
        summary="El examen completo se abre con tu cuenta. La muestra abierta es la Parte 1 del examen 1."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return <LevelExamModePractice slug={slug} />;
}
