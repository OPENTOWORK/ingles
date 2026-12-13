import { notFound } from 'next/navigation';
import B2FirstExerciseFrame, { exerciseCrumbs } from '@/components/exercises/B2FirstExerciseFrame';
import { GuestModuleLock } from '@/components/exercises/GuestPracticeShell';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import {
  B2_RUOE_PAPER_PATH,
  B2_RUOE_PARTS,
  b2FirstExerciseMeta,
  b2RuoePartBySlug,
  b2RuoePartPath,
} from '@/data/b2FirstExerciseRoutes';
import { guestCanPractice, guestLockKind } from '@/lib/guestExerciseAccess';
import { guestPart1CorrectLetters, stripGuestRuoeParts } from '@/lib/guestExerciseContent';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { loadGuestSampleAnswerKey } from '@/lib/guestSampleAnswerKey';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';
import { pageMetadata } from '@/lib/siteSeo';

export const dynamic = 'force-dynamic';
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
  const examSlot = clampB2ExamSlot(query?.examen || query?.exam || 1);
  const session = await hasPracticeSession();
  const open = guestCanPractice({ hasSession: session, exam: examSlot, part: part.part });
  const kind = guestLockKind({ exam: examSlot, part: part.part });

  const frame = (children) => (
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
      {children}
    </B2FirstExerciseFrame>
  );

  if (!open) {
    const campaign = new URLSearchParams();
    for (const [key, value] of Object.entries(query || {})) {
      if (typeof value === 'string' && (key.startsWith('utm_') || ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'].includes(key))) {
        campaign.set(key, value);
      }
    }
    return frame(
      <GuestModuleLock
        embedded
        search={campaign.toString()}
        title={`Parte ${part.part}. ${part.name}`}
        summary={part.summary}
        gateType={kind === 'plus' ? 'exam_locked' : 'part_locked'}
        autoOpen
      />,
    );
  }

  if (!session) void loadGuestSampleAnswerKey().catch(() => {});
  const loaded = await loadB2RuoeParts(open && session ? examSlot : 1);
  const parts = (loaded.parts || []).filter((item) => {
    const number = Number(String(item?.nombre || '').match(/\d+/)?.[0] || 0);
    return number === part.part;
  });
  const guestCorrectLetters = session ? null : guestPart1CorrectLetters(parts);
  const visible = session ? parts : stripGuestRuoeParts(parts, { exam: 1 });

  // Practice chrome (Notes / Strategy / Tools), not the SEO breadcrumbs frame.
  return (
    <ExamReadingPracticeClient
      initialParts={visible.length ? visible : []}
      initialExamSlot={session ? loaded.examSlot : 1}
      lockedPartNumber={part.part}
      headingAs="h2"
      preferStoredSlot={false}
      guestSample={!session}
      guestCorrectLetters={guestCorrectLetters && Object.keys(guestCorrectLetters).length ? guestCorrectLetters : null}
    />
  );
}
