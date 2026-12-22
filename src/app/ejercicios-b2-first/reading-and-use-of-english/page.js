import { GuestRuoeBoard } from '@/components/exercises/GuestPracticeShell';
import ExamReadingPracticeClient from '@/app/niveles/b2/exam-reading/ExamReadingPracticeClient';
import { b2FirstExerciseMeta } from '@/data/b2FirstExerciseRoutes';
import { accountExamSlot, FREE_SAMPLE } from '@/lib/guestExerciseAccess';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { getPracticeAccount } from '@/lib/guestExerciseSession';
import { normalizeItPreviewPlan } from '@/lib/itPreviewRole';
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

function queryValue(query, key) {
  const value = query?.[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function B2RuoePaperPage({ searchParams }) {
  const params = await Promise.resolve(searchParams);
  const previewPlan = normalizeItPreviewPlan(queryValue(params, 'itPreviewPlan'));
  const previewAccount = queryValue(params, '_itPreview') != null
    && (previewPlan === 'plus' || previewPlan === 'free');
  const account = await getPracticeAccount();
  const session = Boolean(account);

  if (!session && !previewAccount) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params || {})) {
      if (typeof value === 'string') query.set(key, value);
    }
    return <GuestRuoeBoard search={query.toString()} />;
  }

  const requestedSlot = previewAccount && !session
    ? FREE_SAMPLE.exam
    : clampB2ExamSlot(params?.examen || params?.exam || 1);
  const examSlot = accountExamSlot(account, requestedSlot);
  const loaded = await loadB2RuoeParts(examSlot);

  return (
    <ExamReadingPracticeClient
      initialParts={loaded.parts}
      initialExamSlot={loaded.examSlot}
      headingAs="h2"
      preferStoredSlot={false}
      openOnPartPicker
      accountSession={session}
      itPreviewPlan={previewAccount && !session ? previewPlan : ''}
    />
  );
}
