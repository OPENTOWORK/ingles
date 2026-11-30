import { formatLevelsPartDisplayName } from '@/utils/formatLevelsPartDisplayName';

function partNumberFromName(nombre) {
  return Number(String(nombre || '').match(/\d+/)?.[0] || 0);
}

/**
 * Misma forma que usa la práctica en el cliente.
 * @param {Array<Record<string, unknown>>} questionsData
 * @param {Array<Record<string, unknown>>} partsTableData
 * @param {Array<Record<string, unknown>>} answersData
 * @param {Array<Record<string, unknown>>} openAnswersData
 * @param {number | null} onlyPart
 */
export function groupRuoeQuestions(questionsData, partsTableData, answersData, openAnswersData, onlyPart = null) {
  const answersByQuestion = (answersData || []).reduce((acc, answer) => {
    const id = answer?.pregunta_id;
    if (!id) return acc;
    if (!acc[id]) acc[id] = [];
    acc[id].push(answer);
    return acc;
  }, {});

  const openAnswersByQuestion = (openAnswersData || []).reduce((acc, answer) => {
    const id = answer?.pregunta_id_abierta;
    if (!id) return acc;
    if (!acc[id]) acc[id] = [];
    acc[id].push(answer);
    return acc;
  }, {});

  const partsById = (partsTableData || []).reduce((acc, part) => {
    if (part?.id) acc[part.id] = part;
    return acc;
  }, {});

  const grouped = (questionsData || []).reduce((acc, question) => {
    const tablePart = partsById[question?.parte_id];
    const partName = formatLevelsPartDisplayName(tablePart?.nombre_parte || 'Parte sin nombre');
    const partNumber = partNumberFromName(partName);
    if (partNumber < 1 || partNumber > 7) return acc;
    if (onlyPart && partNumber !== onlyPart) return acc;
    const partId = question.parte_id;
    if (!partId) return acc;
    if (!acc[partId]) {
      acc[partId] = {
        id: partId,
        nombre: partName,
        descripcion: tablePart?.['Descripción'] ?? tablePart?.Descripción ?? '',
        questions: [],
      };
    }
    acc[partId].questions.push({
      preguntaId: question.id,
      enunciado: question.enunciado || '',
      respuestas: answersByQuestion[question.id] || [],
      respuestasAbiertas: openAnswersByQuestion[question.id] || [],
    });
    return acc;
  }, {});

  return Object.values(grouped).sort(
    (a, b) => partNumberFromName(a.nombre) - partNumberFromName(b.nombre),
  );
}

export function partNumberFromRuoeName(nombre) {
  return partNumberFromName(nombre);
}
