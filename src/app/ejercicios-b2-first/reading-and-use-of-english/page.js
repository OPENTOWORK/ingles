import Link from 'next/link';
import B2FirstExerciseFrame, { exerciseCrumbs } from '@/components/exercises/B2FirstExerciseFrame';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import {
  B2_RUOE_PAPER_PATH,
  B2_RUOE_PARTS,
  b2FirstExerciseMeta,
  b2RuoePartPath,
} from '@/data/b2FirstExerciseRoutes';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';
import { pageMetadata } from '@/lib/siteSeo';

const meta = b2FirstExerciseMeta('paper');

export const metadata = pageMetadata({
  absoluteTitle: `${meta.title} | Dralo`,
  description: meta.description,
  path: meta.path,
  robots: { index: true, follow: true },
});

export const revalidate = 3600;

export default async function B2RuoePaperPage({ searchParams }) {
  const params = await Promise.resolve(searchParams);
  const examSlot = clampB2ExamSlot(params?.examen || 1);
  const loaded = await loadB2RuoeParts(examSlot);

  return (
    <B2FirstExerciseFrame
      crumbs={exerciseCrumbs([{ name: 'Reading and Use of English', path: B2_RUOE_PAPER_PATH }])}
      title="Ejercicios de Reading and Use of English"
      intro="Reading and Use of English junta la gramática, el vocabulario y la lectura del B2 First. En Dralo practicas cada parte con el ejercicio y revisas el error con una explicación."
      resourceName={meta.title}
      resourceDescription={meta.description}
      resourcePath={meta.path}
    >
      <ul className="b2-first-exercises__list">
        {B2_RUOE_PARTS.map((part) => (
          <li key={part.slug}>
            <Link href={b2RuoePartPath(part.part)}>
              Parte {part.part}. {part.name}
              <p>{part.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
      <ExamReadingPracticeClient
        initialParts={loaded.parts}
        initialExamSlot={loaded.examSlot}
        headingAs="h2"
        preferStoredSlot={false}
      />
    </B2FirstExerciseFrame>
  );
}
