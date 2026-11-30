import { notFound } from 'next/navigation';
import B2FirstExerciseFrame, { exerciseCrumbs } from '@/components/exercises/B2FirstExerciseFrame';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import {
  B2_RUOE_PAPER_PATH,
  B2_RUOE_PARTS,
  b2FirstExerciseMeta,
  b2RuoePartBySlug,
  b2RuoePartPath,
} from '@/data/b2FirstExerciseRoutes';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';
import { pageMetadata } from '@/lib/siteSeo';

export const revalidate = 3600;
export const dynamicParams = false;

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

export default async function B2RuoePartPage({ params, searchParams }) {
  const resolved = await Promise.resolve(params);
  const part = b2RuoePartBySlug(resolved?.part);
  if (!part) notFound();

  const query = await Promise.resolve(searchParams);
  const examSlot = clampB2ExamSlot(query?.examen || 1);
  const loaded = await loadB2RuoeParts(examSlot);
  const parts = (loaded.parts || []).filter((item) => {
    const number = Number(String(item?.nombre || '').match(/\d+/)?.[0] || 0);
    return number === part.part;
  });

  return (
    <B2FirstExerciseFrame
      crumbs={exerciseCrumbs([
        { name: 'Reading and Use of English', path: B2_RUOE_PAPER_PATH },
        { name: `Parte ${part.part}. ${part.name}`, path: b2RuoePartPath(part.part) },
      ])}
      title={`Parte ${part.part}. ${part.name}`}
      intro={part.summary}
      part={part}
      resourceName={part.title}
      resourceDescription={b2FirstExerciseMeta('part', part).description}
      resourcePath={b2RuoePartPath(part.part)}
    >
      <ExamReadingPracticeClient
        initialParts={parts.length ? parts : loaded.parts}
        initialExamSlot={loaded.examSlot}
        lockedPartNumber={part.part}
        headingAs="h2"
        preferStoredSlot={false}
      />
    </B2FirstExerciseFrame>
  );
}
