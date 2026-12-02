import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import B2FirstExerciseFrame, { exerciseCrumbs } from '@/components/exercises/B2FirstExerciseFrame';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import {
  B2_RUOE_PAPER_PATH,
  B2_RUOE_PARTS,
  b2FirstExerciseMeta,
  b2RuoePartBySlug,
  b2RuoePartPath,
} from '@/data/b2FirstExerciseRoutes';
import { pageMetadata } from '@/lib/siteSeo';

export function generateStaticParams() {
  return B2_RUOE_PARTS.map((part) => ({ part: part.slug }));
}

export async function generateMetadata({ params }) {
  const resolved = await Promise.resolve(params);
  const part = b2RuoePartBySlug(resolved?.part);
  if (!part) return {};
  const meta = b2FirstExerciseMeta('part', part);
  return pageMetadata({
    absoluteTitle: `${meta.title} | Dralo`,
    description: meta.description,
    path: meta.path,
    robots: { index: true, follow: true },
  });
}

export default async function B2RuoePartPage({ params }) {
  const resolved = await Promise.resolve(params);
  const part = b2RuoePartBySlug(resolved?.part);
  if (!part) notFound();
  const meta = b2FirstExerciseMeta('part', part);

  return (
    <B2FirstExerciseFrame
      crumbs={exerciseCrumbs([
        { name: 'Reading and Use of English', path: B2_RUOE_PAPER_PATH },
        { name: `Parte ${part.part}. ${part.name}`, path: b2RuoePartPath(part.part) },
      ])}
      title={`Parte ${part.part}. ${part.name}`}
      intro={part.summary}
      part={part}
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
