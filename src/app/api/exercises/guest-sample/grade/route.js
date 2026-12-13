import { NextResponse } from 'next/server';
import { isFreeSample } from '@/lib/guestExerciseAccess';
import { buildGuestGradeResult } from '@/lib/guestExerciseContent';
import { loadGuestSampleAnswerKey } from '@/lib/guestSampleAnswerKey';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  let body = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const exam = Number(body?.exam);
  const part = Number(body?.part);
  if (!isFreeSample(exam, part)) {
    return NextResponse.json({ error: 'LOCKED' }, { status: 403 });
  }

  const selections = Array.isArray(body?.selections) ? body.selections.slice(0, 20) : [];
  let key = null;
  try {
    key = await loadGuestSampleAnswerKey();
  } catch {
    key = null;
  }
  const requestedId = String(body?.preguntaId || '');
  const question = (key?.questions || []).find((item) => item.preguntaId === requestedId)
    || key?.questions?.[0];
  if (!question) {
    return NextResponse.json({ error: 'UNAVAILABLE' }, { status: 404 });
  }

  const graded = buildGuestGradeResult(question.respuestas, selections);

  return NextResponse.json(
    {
      score: graded.score,
      total: graded.total,
      failed: graded.failed,
      marks: graded.marks,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
