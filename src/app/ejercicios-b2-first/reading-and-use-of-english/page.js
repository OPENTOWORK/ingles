import B2FirstExerciseFrame, { exerciseCrumbs } from '@/components/exercises/B2FirstExerciseFrame';
import { GuestRuoeBoard } from '@/components/exercises/GuestPracticeShell';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import {
  B2_RUOE_PAPER_PATH,
  b2FirstExerciseMeta,
} from '@/data/b2FirstExerciseRoutes';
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
  const frame = (children) => (
    <B2FirstExerciseFrame
      crumbs={exerciseCrumbs([{ name: 'Reading and Use of English', path: B2_RUOE_PAPER_PATH }])}
      title="Ejercicios de Reading and Use of English"
      intro="Reading and Use of English junta la gramática, el vocabulario y la lectura del B2 First. En Dralo practicas cada parte con el ejercicio y revisas el error con una explicación."
      resourceName={meta.title}
      resourceDescription={meta.description}
      resourcePath={meta.path}
    >
      {children}
    </B2FirstExerciseFrame>
  );

  if (!session) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) {
      if (typeof value === 'string') query.set(key, value);
    }
    return frame(<GuestRuoeBoard search={query.toString()} />);
  }

  const examSlot = clampB2ExamSlot(params?.examen || 1);
  const loaded = await loadB2RuoeParts(examSlot);

  return frame(
    <ExamReadingPracticeClient
      initialParts={loaded.parts}
      initialExamSlot={loaded.examSlot}
      headingAs="h2"
      preferStoredSlot={false}
    />,
  );
}
