import { Suspense } from 'react';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import ExamReadingPracticeClient from './ExamReadingPracticeClient';
import { accountFreeLimited } from '@/lib/guestExerciseAccess';
import { getPracticeAccount } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function B2ReadingExamsPage() {
  const account = await getPracticeAccount();
  const session = Boolean(account);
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
      <ExamReadingPracticeClient
        accountSession
        initialExamSlot={accountFreeLimited(account) ? 1 : undefined}
        preferStoredSlot={!accountFreeLimited(account)}
      />
    </Suspense>
  );
}
