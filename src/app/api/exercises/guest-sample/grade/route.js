import { NextResponse } from 'next/server';
import { FREE_SAMPLE, isFreeSample } from '@/lib/guestExerciseAccess';
import { buildGuestGradeResult, sampleExplanationText } from '@/lib/guestExerciseContent';
import { loadB2RuoeParts } from '@/lib/b2RuoeExerciseLoad';
import { findLevelsJustificacion } from '@/lib/levelsJustificacionesServer';

export const dynamic = 'force-dynamic';

function partNumber(nombre) {
  return Number(String(nombre || '').match(/\d+/)?.[0] || 0);
}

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
  const loaded = await loadB2RuoeParts(FREE_SAMPLE.exam);
  const partRow = (loaded.parts || []).find((item) => partNumber(item?.nombre) === FREE_SAMPLE.part);
  const requestedId = String(body?.preguntaId || '');
  const question = (partRow?.questions || []).find((item) => item.preguntaId === requestedId)
    || partRow?.questions?.[0];
  if (!question) {
    return NextResponse.json({ error: 'UNAVAILABLE' }, { status: 404 });
  }

  const graded = buildGuestGradeResult(question.respuestas, selections);
  let explanation = sampleExplanationText(graded.sample || {});
  if (graded.sample?.respuestaId) {
    try {
      const storedRow = await findLevelsJustificacion({
        respuestaId: graded.sample.respuestaId,
        preguntaId: question.preguntaId,
        itemNum: graded.sample.questionNumber,
      });
      const stored = String(storedRow?.justificacion || '').trim();
      if (stored) {
        explanation = /what this tests/i.test(stored)
          ? stored
          : `What this tests: the grammar and meaning of this gap. Why it's correct: ${stored}`;
      }
    } catch {
      /* la plantilla basta si la base no responde */
    }
  }

  return NextResponse.json(
    {
      score: graded.score,
      total: graded.total,
      failed: graded.failed,
      marks: graded.marks,
      sample: graded.sample
        ? {
            questionNumber: graded.sample.questionNumber,
            letter: graded.sample.letter,
            word: graded.sample.word,
            explanation,
          }
        : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
