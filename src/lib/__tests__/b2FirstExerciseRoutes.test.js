import assert from 'node:assert/strict';
import test from 'node:test';
import { groupRuoeQuestions } from '@/lib/b2RuoeExerciseGroup';
import { legacyRuoeRedirectTarget, b2RuoePartPath } from '@/data/b2FirstExerciseRoutes';

test('la url antigua conserva utm y gclid y quita src en un solo salto', () => {
  const target = legacyRuoeRedirectTarget(
    '/exam-practice/b2/exam-reading-and-use-of-english/',
    new URLSearchParams('examen=1&src=hero-ejercicio&utm_source=google&utm_medium=cpc&gclid=abc&fbclid=fb'),
  );
  assert.equal(
    target,
    '/ejercicios-b2-first/reading-and-use-of-english/?utm_source=google&utm_medium=cpc&gclid=abc&fbclid=fb',
  );
});

test('part y examen distintos eligen la parte y conservan el set', () => {
  const target = legacyRuoeRedirectTarget(
    '/niveles/b2/exam-reading-and-use-of-english',
    new URLSearchParams('part=3&examen=2&src=email'),
  );
  assert.equal(target, `${b2RuoePartPath(3)}?examen=2`);
});

test('la vista de plan del panel informático sobrevive el salto a la url nueva', () => {
  const target = legacyRuoeRedirectTarget(
    '/niveles/b2/exam-reading-and-use-of-english/',
    new URLSearchParams('_itPreview=3&itPreviewRole=student&itPreviewPlan=plus'),
  );
  assert.equal(
    target,
    '/ejercicios-b2-first/reading-and-use-of-english/?_itPreview=3&itPreviewRole=student&itPreviewPlan=plus',
  );
});

test('una ruta que no es la práctica no redirige', () => {
  assert.equal(legacyRuoeRedirectTarget('/precios/', new URLSearchParams('src=hero')), null);
});

test('agrupa las preguntas de una parte sin inventar filas', () => {
  const parts = groupRuoeQuestions(
    [{ id: 'q1', parte_id: 'p1', enunciado: 'Text\nHello (1) gap' }],
    [{ id: 'p1', nombre_parte: 'Parte 1 B2', Descripción: 'Lee el texto.' }],
    [{ id: 'a1', pregunta_id: 'q1', respuesta: 'word', correcta: false }],
    [],
    1,
  );
  assert.equal(parts.length, 1);
  assert.equal(parts[0].nombre, 'Part 1');
  assert.equal(parts[0].questions[0].respuestas[0].respuesta, 'word');
});
