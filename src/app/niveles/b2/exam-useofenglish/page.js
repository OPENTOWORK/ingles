import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import UseOfEnglishPracticeClient from './UseOfEnglishPracticeClient';
import { hasPracticeSession } from '@/lib/guestExerciseSession';

export const dynamic = 'force-dynamic';

export default async function UseOfEnglishExamsPage() {
  const session = await hasPracticeSession();
  if (!session) {
    return (
      <GuestModuleLock
        title="Use of English"
        summary="Con la cuenta gratis sigues con el resto de partes. La muestra abierta es la Parte 1 del examen 1."
        gateType="part_locked"
        autoOpen
      />
    );
  }
  return <UseOfEnglishPracticeClient />;
}
