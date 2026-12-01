import { Suspense } from 'react';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import TrainingHomeClient from './TrainingHomeClient';

export const dynamic = 'force-dynamic';

export default async function TrainingPage() {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Training"
        summary="Training se abre con tu cuenta gratis. Empiezas con 3 vidas."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return (
    <Suspense fallback={null}>
      <TrainingHomeClient />
    </Suspense>
  );
}
