import PracticeSsrHeading from '@/components/b2/PracticeSsrHeading';
import ExamReadingPracticeClient from '../exam-reading/ExamReadingPracticeClient';
import { B2_RUOE_PARTS } from '@/data/b2FirstExerciseRoutes';
import { getPracticeAccount } from '@/lib/guestExerciseSession';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { guestRuoePartBoard, stripGuestRuoeParts } from '@/lib/guestExerciseContent';
import { accountFreeLimited, FREE_SAMPLE } from '@/lib/guestExerciseAccess';
import { normalizeItPreviewPlan } from '@/lib/itPreviewRole';
import { Suspense } from 'react';

export const dynamic = 'force-dynamic';

function queryValue(query, key) {
  const value = query?.[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function B2ReadingAndUseOfEnglishPage({ searchParams }) {
  const query = await Promise.resolve(searchParams);
  const previewPlan = normalizeItPreviewPlan(queryValue(query, 'itPreviewPlan'));
  const previewAccount = queryValue(query, '_itPreview') != null
    && (previewPlan === 'plus' || previewPlan === 'free');
  const account = await getPracticeAccount();
  const session = Boolean(account);
  if (!session && previewAccount) {
    const loaded = await loadB2RuoeParts(FREE_SAMPLE.exam);
    const parts = guestRuoePartBoard(loaded.parts || [], B2_RUOE_PARTS);
    return (
      <>
        <PracticeSsrHeading
          title="B2 Reading and Use of English"
          subtitle="Elige una parte"
          note={previewPlan === 'plus'
            ? 'Vista plan Plus: las siete partes están abiertas.'
            : 'Vista plan Free: las siete partes del test 1 están abiertas.'}
        />
        <Suspense fallback={null}>
          <ExamReadingPracticeClient
            initialParts={parts}
            initialExamSlot={FREE_SAMPLE.exam}
            preferStoredSlot={false}
            openOnPartPicker
            accountSession={false}
            itPreviewPlan={previewPlan}
          />
        </Suspense>
      </>
    );
  }
  if (!session) {
    const loaded = await loadB2RuoeParts(FREE_SAMPLE.exam);
    const parts = guestRuoePartBoard(
      stripGuestRuoeParts(loaded.parts || [], { exam: FREE_SAMPLE.exam }),
      B2_RUOE_PARTS,
    );
    return (
      <>
        <PracticeSsrHeading
          title="B2 Reading and Use of English"
          subtitle="Elige una parte"
          note="La Parte 1 del test 1 está abierta. El resto pide una cuenta gratis."
        />
        <Suspense fallback={null}>
          <ExamReadingPracticeClient
            initialParts={parts}
            initialExamSlot={FREE_SAMPLE.exam}
            guestSample
            preferStoredSlot={false}
            openOnPartPicker
          />
        </Suspense>
      </>
    );
  }

  return (
    <>
      <PracticeSsrHeading
        title="B2 Reading and Use of English Practice"
        subtitle="Parts 1 to 7"
        note="Loading practice…"
      />
      <Suspense fallback={null}>
        <ExamReadingPracticeClient
          accountSession
          initialExamSlot={accountFreeLimited(account) ? 1 : undefined}
          preferStoredSlot={!accountFreeLimited(account)}
        />
      </Suspense>
    </>
  );
}
