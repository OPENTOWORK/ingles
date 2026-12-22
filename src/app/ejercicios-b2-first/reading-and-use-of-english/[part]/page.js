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
import { accountExamLocked, accountExamSlot, FREE_ACCOUNT_MAX_EXAM, guestCanPractice, guestLockKind } from '@/lib/guestExerciseAccess';
import { guestPart1CorrectLetters, stripGuestRuoeParts } from '@/lib/guestExerciseContent';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { loadGuestSampleAnswerKey } from '@/lib/guestSampleAnswerKey';
import { getPracticeAccount } from '@/lib/guestExerciseSession';
import { normalizeItPreviewPlan } from '@/lib/itPreviewRole';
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
  const previewPlan = normalizeItPreviewPlan(Array.isArray(query?.itPreviewPlan) ? query.itPreviewPlan[0] : query?.itPreviewPlan);
  const previewAccount = query?._itPreview != null
    && (previewPlan === 'plus' || previewPlan === 'free');
  const account = await getPracticeAccount();
  const session = Boolean(account);
  const practiceAccount = Boolean(session || previewAccount);
  const freePreview = previewAccount && previewPlan === 'free' && !session;
  const plusLockedExam = (freePreview && examSlot > FREE_ACCOUNT_MAX_EXAM)
    || accountExamLocked(account, examSlot);
  const open = !plusLockedExam && guestCanPractice({ hasSession: practiceAccount, exam: examSlot, part: part.part });
  const kind = plusLockedExam ? 'plus' : guestLockKind({ exam: examSlot, part: part.part });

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

  if (!practiceAccount) void loadGuestSampleAnswerKey().catch(() => {});
  const loaded = await loadB2RuoeParts(
    practiceAccount
      ? (freePreview ? FREE_ACCOUNT_MAX_EXAM : accountExamSlot(account, examSlot))
      : 1,
  );
  const parts = (loaded.parts || []).filter((item) => {
    const number = Number(String(item?.nombre || '').match(/\d+/)?.[0] || 0);
    return number === part.part;
  });
  const guestCorrectLetters = practiceAccount ? null : guestPart1CorrectLetters(parts);
  const visible = practiceAccount ? parts : stripGuestRuoeParts(parts, { exam: 1 });

  // Practice chrome (Notes / Strategy / Tools), not the SEO breadcrumbs frame.
  return (
    <ExamReadingPracticeClient
      initialParts={visible.length ? visible : []}
      initialExamSlot={practiceAccount ? loaded.examSlot : 1}
      lockedPartNumber={part.part}
      headingAs="h2"
      preferStoredSlot={false}
      guestSample={!practiceAccount}
      guestCorrectLetters={guestCorrectLetters && Object.keys(guestCorrectLetters).length ? guestCorrectLetters : null}
      accountSession={session}
      itPreviewPlan={previewAccount && !session ? previewPlan : ''}
    />
  );
}
