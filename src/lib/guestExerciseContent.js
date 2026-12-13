import { FREE_SAMPLE } from '@/lib/guestExerciseAccess';

function partNumberFromName(nombre) {
  return Number(String(nombre || '').match(/\d+/)?.[0] || 0);
}

/** Quita claves de respuestas pegadas al enunciado. El texto del ejercicio se queda. */
export function stripAnswerKeyFromText(text = '') {
  let value = String(text || '');
  const key = /\r?\n\s*Answer Key\s*\r?\n/i.exec(value);
  if (key) value = value.slice(0, key.index);
  const answers = /\r?\n\s*Answers?\s*:?\s*\r?\n/i.exec(value);
  if (answers) value = value.slice(0, answers.index);
  return value.trim();
}

/** Fila de opción de la Parte 1: "1 A word" o "1 A) word". */
export function parsePart1AnswerRow(row) {
  const text = String(row?.respuesta || '').trim();
  const match = text.match(/^(\d+)\s+([A-D])\b\s*\)?\s*(.*)$/i);
  if (!match) return null;
  return {
    questionNumber: Number(match[1]),
    letter: match[2].toUpperCase(),
    word: match[3].trim(),
    correcta: row?.correcta === true,
    respuestaId: row?.id || null,
  };
}

function shellOnly(part) {
  return {
    id: part?.id,
    nombre: part?.nombre || '',
    descripcion: String(part?.descripcion || ''),
    questions: [],
  };
}

/** Letra correcta por hueco. Sirve para pintar verde o rojo en el mismo clic. */
export function guestPart1CorrectLetters(parts) {
  const letters = {};
  for (const part of parts || []) {
    for (const question of part?.questions || []) {
      for (const row of question?.respuestas || []) {
        const parsed = parsePart1AnswerRow(row);
        if (!parsed?.correcta || !parsed.letter) continue;
        letters[parsed.questionNumber] = parsed.letter;
      }
    }
  }
  return letters;
}

function stripSampleQuestion(question) {
  return {
    preguntaId: question?.preguntaId,
    enunciado: stripAnswerKeyFromText(question?.enunciado),
    respuestas: (question?.respuestas || []).map((row) => {
      const parsed = parsePart1AnswerRow(row);
      const example = parsed?.questionNumber === 0 && parsed.correcta;
      return {
        id: row?.id,
        pregunta_id: row?.pregunta_id,
        respuesta: row?.respuesta,
        correcta: Boolean(example),
      };
    }),
    respuestasAbiertas: [],
  };
}

/**
 * Las 7 partes del tablero. La muestra trae preguntas; el resto queda vacío
 * para pintarlo con candado, sin claves.
 */
export function guestRuoePartBoard(parts, catalog = []) {
  const byNumber = new Map();
  for (const part of parts || []) {
    const n = partNumberFromName(part?.nombre);
    if (n > 0 && !byNumber.has(n)) byNumber.set(n, part);
  }
  return catalog.map((item) => {
    const n = Number(item.part);
    return byNumber.get(n) || {
      id: `guest-part-${n}`,
      nombre: `Part ${n}`,
      descripcion: item.name || '',
      questions: [],
    };
  });
}

export function stripGuestRuoeParts(parts, { exam = FREE_SAMPLE.exam, sample = FREE_SAMPLE } = {}) {
  const examNumber = Number(exam);
  return (parts || []).map((part) => {
    const partNumber = partNumberFromName(part?.nombre);
    const open = examNumber === Number(sample.exam) && partNumber === Number(sample.part);
    if (!open) return shellOnly(part);
    return {
      id: part.id,
      nombre: part.nombre,
      descripcion: String(part?.descripcion || ''),
      questions: (part.questions || []).map(stripSampleQuestion),
    };
  });
}

export function payloadHasLockedAnswers(parts) {
  const blob = JSON.stringify(parts || []);
  if (/Answer Key/i.test(blob)) return true;
  if (/respuesta_texto|grading_metadata/.test(blob)) return true;
  for (const part of parts || []) {
    for (const question of part?.questions || []) {
      if ((question?.respuestasAbiertas || []).length) return true;
      for (const row of question?.respuestas || []) {
        const parsed = parsePart1AnswerRow(row);
        if (row?.correcta === true && parsed && parsed.questionNumber !== 0) return true;
      }
    }
  }
  return false;
}

/**
 * Corrige la muestra en el servidor.
 * `sample` se usa en las pruebas. La ruta HTTP no lo envía:
 * el visitante solo recibe si cada respuesta está bien o mal.
 */
export function buildGuestGradeResult(answerRows, selections) {
  const byQuestion = new Map();
  for (const row of answerRows || []) {
    const parsed = parsePart1AnswerRow(row);
    if (!parsed || parsed.questionNumber < 1) continue;
    if (!byQuestion.has(parsed.questionNumber)) byQuestion.set(parsed.questionNumber, []);
    byQuestion.get(parsed.questionNumber).push(parsed);
  }

  const selectedByNumber = new Map();
  for (const selection of selections || []) {
    const questionNumber = Number(selection?.questionNumber);
    const letter = String(selection?.letter || '').toUpperCase();
    if (!Number.isFinite(questionNumber) || questionNumber < 1) continue;
    if (!/^[A-D]$/.test(letter)) continue;
    selectedByNumber.set(questionNumber, letter);
  }

  const detailed = [...byQuestion.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([questionNumber, options]) => {
      const correct = options.find((option) => option.correcta) || null;
      const chosen = selectedByNumber.get(questionNumber) || null;
      return {
        questionNumber,
        isCorrect: Boolean(chosen && correct && chosen === correct.letter),
        answered: Boolean(chosen),
        correct,
      };
    });

  const score = detailed.filter((mark) => mark.isCorrect).length;
  const failed = detailed.filter((mark) => mark.answered && !mark.isCorrect).length;
  const sampleMark = detailed.find((mark) => mark.answered && !mark.isCorrect) || detailed[0] || null;
  const sample = sampleMark?.correct
    ? {
        questionNumber: sampleMark.questionNumber,
        letter: sampleMark.correct.letter,
        word: sampleMark.correct.word,
        respuestaId: sampleMark.correct.respuestaId,
      }
    : null;

  return {
    score,
    total: detailed.length,
    failed,
    marks: detailed
      .filter((mark) => mark.answered)
      .map(({ questionNumber, isCorrect }) => ({ questionNumber, isCorrect })),
    sample,
  };
}
