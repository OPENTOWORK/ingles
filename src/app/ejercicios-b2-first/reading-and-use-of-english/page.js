import { GuestRuoeBoard } from '@/components/exercises/GuestPracticeShell';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import { b2FirstExerciseMeta } from '@/data/b2FirstExerciseRoutes';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';
import { pageMetadata } from '@/lib/siteSeo';

const meta = b2FirstExerciseMeta('paper');

export const dynamic = 'force-dynamic';

export const metadata = pageMetadata({
  absoluteTitle: `${meta.title} | Dralo`,
  description: meta.description,
  path: meta.path,
  robots: { index: true, follow: true },
});

export default async function B2RuoePaperPage({ searchParams }) {
  const params = await Promise.resolve(searchParams);
  const session = await hasPracticeSession();

  if (!session) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) {
      if (typeof value === 'string') query.set(key, value);
    }
    return <GuestRuoeBoard search={query.toString()} />;
  }

  const examSlot = clampB2ExamSlot(params?.examen || params?.exam || 1);
  const loaded = await loadB2RuoeParts(examSlot);

  return (
    <ExamReadingPracticeClient
      initialParts={loaded.parts}
      initialExamSlot={loaded.examSlot}
      headingAs="h2"
      preferStoredSlot={false}
      openOnPartPicker
    />
  );
}
