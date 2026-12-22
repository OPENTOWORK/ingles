import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FREE_ACCOUNT_MAX_EXAM,
  FREE_SAMPLE,
  GUEST_PART_LOCK_LABEL,
  guestCanPractice,
  guestGateCopy,
  guestLockKind,
  guestLockPresentation,
  practiceLockDestination,
  guestResultWallCopy,
  isFreeSample,
  withCampaignQuery,
  accountExamLocked,
  accountExamSlot,
  accountFreeLimited,
} from '@/lib/guestExerciseAccess';
import {
  buildGuestGradeResult,
  payloadHasLockedAnswers,
  stripAnswerKeyFromText,
  guestRuoePartBoard,
  guestPart1CorrectLetters,
  stripGuestRuoeParts,
} from '@/lib/guestExerciseContent';
import { parseGuestAttempt, writeGuestAttempt } from '@/lib/guestAttemptStore';
import { pushExerciseEvent, resetExerciseEventDedupe } from '@/lib/guestExerciseAnalytics';

const samplePart = {
  id: 'part-1',
  nombre: 'Part 1',
  descripcion: 'Multiple-choice cloze',
  questions: [
    {
      preguntaId: 'q1',
      enunciado: 'Text\nThe gap (1) is here.\n\nAnswer Key\n1 B\n2 A',
      respuestas: [
        { id: 'ex', pregunta_id: 'q1', respuesta: '0 A example', correcta: true },
        { id: 'a1', pregunta_id: 'q1', respuesta: '1 A alpha', correcta: false },
        { id: 'b1', pregunta_id: 'q1', respuesta: '1 B beta', correcta: true },
        { id: 'a2', pregunta_id: 'q1', respuesta: '2 A apart', correcta: true },
        { id: 'b2', pregunta_id: 'q1', respuesta: '2 B beside', correcta: false },
      ],
      respuestasAbiertas: [{ id: 'open', respuesta_texto: 'secret', grading_metadata: { key: 'secret' } }],
    },
  ],
};

test('la muestra gratuita es el examen 1 parte 1 y se puede cambiar en un solo sitio', () => {
  assert.deepEqual(FREE_SAMPLE, { exam: 1, part: 1 });
  assert.equal(isFreeSample(1, 1), true);
  assert.equal(isFreeSample(1, 2), false);
  assert.equal(guestCanPractice({ hasSession: false, exam: 1, part: 1 }), true);
  assert.equal(guestCanPractice({ hasSession: false, exam: 1, part: 2 }), false);
  assert.equal(guestCanPractice({ hasSession: true, exam: 4, part: 7 }), true);
});

test('sin cuenta, el resto de partes y tests lleva al registro; con cuenta, el test 2 a precios', () => {
  assert.equal(FREE_ACCOUNT_MAX_EXAM, 1);
  assert.equal(guestLockKind({ exam: 1, part: 2 }), 'account');
  assert.equal(guestLockKind({ exam: 2, part: 1 }), 'account');
  assert.equal(guestLockPresentation('account').label, 'Gratis con tu cuenta');
  assert.equal(GUEST_PART_LOCK_LABEL, 'Regístrate y prueba gratis');
  assert.equal(guestLockPresentation('account').href, '/registro/');
  assert.equal(guestLockPresentation('plus').label, 'Plan Plus');
  assert.equal(guestLockPresentation('plus').href, '/precios/');
  assert.equal(guestLockKind({ module: 'listening' }), 'account');
  assert.equal(practiceLockDestination({ hasSession: false }), 'register');
  assert.equal(practiceLockDestination({ hasSession: true, isPlus: false }), 'pricing');
  assert.equal(practiceLockDestination({ hasSession: true, isPlus: true }), null);
});

test('el muro pide registro para ver la clave y no menciona aciertos ni errores', () => {
  const copy = guestResultWallCopy({ correct: 5, total: 8, failed: 3 });
  assert.equal(copy.title, 'Tu resultado');
  assert.match(copy.body, /Para ver las respuestas correctas, regístrate/);
  assert.doesNotMatch(copy.body, /bien/);
  assert.doesNotMatch(copy.body, /error/);
  assert.doesNotMatch(copy.body, /guardar/);
  assert.doesNotMatch(copy.body, /sin responder/);
  const perfect = guestResultWallCopy({ correct: 8, total: 8, failed: 0 });
  assert.match(perfect.body, /regístrate/);
  assert.doesNotMatch(perfect.body, /has fallado/);
  assert.doesNotMatch(perfect.body, /\b8\b/);
  const blank = guestResultWallCopy({ correct: 1, total: 8, failed: 2 });
  assert.match(blank.body, /5 preguntas sin responder/);
  assert.doesNotMatch(blank.body, /está bien|fueron error|fue error/);
  assert.equal(guestGateCopy('exam_locked').title, 'Este test es de Plan Plus');
  assert.match(guestGateCopy('explanation_locked').body, /regístrate/);
});

test('las letras correctas salen del ejercicio completo y no del texto recortado', () => {
  assert.deepEqual(guestPart1CorrectLetters([samplePart]), { 0: 'A', 1: 'B', 2: 'A' });
  const stripped = stripGuestRuoeParts([samplePart], { exam: 1 });
  assert.deepEqual(guestPart1CorrectLetters(stripped), { 0: 'A' });
});

test('el visitante no recibe claves, respuestas abiertas ni partes cerradas', () => {
  const stripped = stripGuestRuoeParts([
    samplePart,
    { id: 'part-2', nombre: 'Part 2', descripcion: 'Open cloze', questions: samplePart.questions },
  ], { exam: 1 });
  assert.equal(payloadHasLockedAnswers(stripped), false);
  assert.equal(stripped[0].questions[0].respuestas.find((row) => row.id === 'ex').correcta, true);
  assert.equal(stripped[0].questions[0].respuestas.find((row) => row.id === 'b1').correcta, false);
  assert.equal(stripped[0].questions[0].respuestasAbiertas.length, 0);
  assert.equal(stripped[1].questions.length, 0);
  assert.doesNotMatch(stripped[0].questions[0].enunciado, /Answer Key/);
  assert.equal(stripAnswerKeyFromText('Hello\n\nAnswers\n1 A'), 'Hello');
  const closedExam = stripGuestRuoeParts([samplePart], { exam: 2 });
  assert.equal(closedExam[0].questions.length, 0);
  const board = guestRuoePartBoard(stripped, [
    { part: 1, name: 'Multiple-choice cloze' },
    { part: 3, name: 'Word formation' },
  ]);
  assert.equal(board.length, 2);
  assert.equal(board[0].questions.length > 0, true);
  assert.equal(board[1].id, 'guest-part-3');
  assert.equal(board[1].questions.length, 0);
});

test('la corrección solo devuelve una explicación y no el resto de respuestas', () => {
  const graded = buildGuestGradeResult(samplePart.questions[0].respuestas, [
    { questionNumber: 1, letter: 'A' },
    { questionNumber: 2, letter: 'A' },
  ]);
  assert.equal(graded.score, 1);
  assert.equal(graded.total, 2);
  assert.equal(graded.failed, 1);
  assert.equal(graded.sample.questionNumber, 1);
  assert.equal(graded.sample.letter, 'B');
  assert.deepEqual(graded.marks, [
    { questionNumber: 1, isCorrect: false },
    { questionNumber: 2, isCorrect: true },
  ]);
  const serialized = JSON.stringify({ marks: graded.marks, sample: graded.sample });
  assert.match(serialized, /"letter":"B"/);
  assert.doesNotMatch(serialized, /apart/);
  const allCorrect = buildGuestGradeResult(samplePart.questions[0].respuestas, [
    { questionNumber: 1, letter: 'B' },
    { questionNumber: 2, letter: 'A' },
  ]);
  assert.equal(allCorrect.sample.questionNumber, 1);
  const partial = buildGuestGradeResult(samplePart.questions[0].respuestas, [
    { questionNumber: 1, letter: 'A' },
    { questionNumber: 2, letter: null },
  ]);
  assert.deepEqual(partial.marks, [{ questionNumber: 1, isCorrect: false }]);
  assert.equal(partial.failed, 1);
  assert.equal(partial.sample.letter, 'B');
  assert.equal(partial.sample.word, 'beta');
});

test('el intento anónimo se valida y un evento no se dispara dos veces seguidas', () => {
  const memory = new Map();
  const storage = {
    getItem: (key) => memory.get(key) || null,
    setItem: (key, value) => memory.set(key, value),
  };
  assert.equal(writeGuestAttempt(storage, {
    v: 1,
    exam: 1,
    part: 1,
    preguntaId: 'q1',
    selections: { 1: 'b', 9: 'Z' },
    graded: true,
    score: 4,
    total: 8,
  }), true);
  const parsed = parseGuestAttempt(memory.values().next().value);
  assert.equal(parsed.selections['1'], 'B');
  assert.equal(parsed.selections['9'], undefined);
  assert.equal(parseGuestAttempt('{'), null);

  resetExerciseEventDedupe();
  const layer = [];
  assert.equal(pushExerciseEvent('exercise_completed', { exam: 1, part: 1, score: 4 }, layer), true);
  assert.equal(pushExerciseEvent('exercise_completed', { exam: 1, part: 1, score: 4 }, layer), false);
  assert.equal(layer.length, 1);
  assert.equal(layer[0].event, 'exercise_completed');
});

test('la parte 1 directa conserva utm, gclid y fbclid', () => {
  const href = withCampaignQuery(
    '/ejercicios-b2-first/reading-and-use-of-english/part-1-multiple-choice-cloze/',
    new URLSearchParams('utm_source=google&utm_medium=cpc&gclid=abc&fbclid=fb&examen=3&src=hero'),
  );
  assert.match(href, /utm_source=google/);
  assert.match(href, /gclid=abc/);
  assert.match(href, /fbclid=fb/);
  assert.doesNotMatch(href, /examen=/);
  assert.doesNotMatch(href, /src=/);
});

test('la cuenta Free registrada se queda en el test 1 y Plus no se recorta', () => {
  const freeAccount = { applyLimits: true, maxExamSlot: 1 };
  const plusAccount = { applyLimits: true, maxExamSlot: 20 };
  const staffAccount = { applyLimits: false, maxExamSlot: 20 };

  assert.equal(accountFreeLimited(freeAccount), true);
  assert.equal(accountFreeLimited(plusAccount), false);
  assert.equal(accountExamSlot(freeAccount, 1), 1);
  assert.equal(accountExamSlot(freeAccount, 4), 1);
  assert.equal(accountExamLocked(freeAccount, 2), true);
  assert.equal(accountExamSlot(plusAccount, 8), 8);
  assert.equal(accountExamLocked(plusAccount, 8), false);
  assert.equal(accountExamSlot(staffAccount, 8), 8);
  assert.equal(accountExamLocked(null, 2), false);
});
