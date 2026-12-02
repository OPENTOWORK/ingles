import { Suspense } from 'react';
import B2FirstExerciseFrame, { exerciseCrumbs } from '@/components/exercises/B2FirstExerciseFrame';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import { B2_RUOE_PAPER_PATH, b2FirstExerciseMeta } from '@/data/b2FirstExerciseRoutes';
import { pageMetadata } from '@/lib/siteSeo';

const meta = b2FirstExerciseMeta('paper');

export const metadata = pageMetadata({
  absoluteTitle: `${meta.title} | Dralo`,
  description: meta.description,
  path: meta.path,
  robots: { index: true, follow: true },
});

export default function B2RuoePaperPage() {
  return (
    <B2FirstExerciseFrame
      crumbs={exerciseCrumbs([{ name: 'Reading and Use of English', path: B2_RUOE_PAPER_PATH }])}
      title="Ejercicios de Reading and Use of English"
      intro="Reading and Use of English junta la gramática, el vocabulario y la lectura del B2 First. En Dralo practicas cada parte con el ejercicio y revisas el error con una explicación."
      resourceName={meta.title}
      resourceDescription={meta.description}
      resourcePath={meta.path}
    >
      <Suspense fallback={null}>
        <ExamReadingPracticeClient />
      </Suspense>
    </B2FirstExerciseFrame>
  );
}
