import { clampB2ExamSlot } from '@/utils/b2ResolveExam';

/**
 * El primer render no conoce la query: `useMountedSearchParams` empieza vacía
 * para no desalinear el HTML del servidor. Hasta que la query real está leída,
 * no hay que tratar ese vacío como «sin ?examen=» ni leer sessionStorage.
 *
 * @param {{
 *   searchReady: boolean,
 *   queryExamen?: string | null,
 *   storedSlot?: string | number | null,
 *   preferStored?: boolean,
 *   initialSlot?: number,
 *   currentSlot?: number,
 * }} input
 */
export function resolveMountedExamSlot({
  searchReady,
  queryExamen = null,
  storedSlot = null,
  preferStored = true,
  initialSlot = 1,
  currentSlot = 1,
}) {
  if (!searchReady) {
    return {
      ready: false,
      slot: clampB2ExamSlot(currentSlot || initialSlot),
      source: 'pending',
    };
  }

  const hasQuery = queryExamen !== null && queryExamen !== undefined && String(queryExamen) !== '';
  if (hasQuery) {
    return { ready: true, slot: clampB2ExamSlot(queryExamen), source: 'url' };
  }

  const hasStored = storedSlot !== null && storedSlot !== undefined && String(storedSlot) !== '';
  if (preferStored && hasStored) {
    return { ready: true, slot: clampB2ExamSlot(storedSlot), source: 'storage' };
  }

  return { ready: true, slot: clampB2ExamSlot(initialSlot), source: 'default' };
}

/**
 * En práctica por partes, ?examen=1 es el valor automático y el progreso elige
 * el siguiente test. Un examen posterior en la URL es un enlace directo.
 * Antes de leer la query no hay petición: devolver null obliga a esperar.
 */
export function requestedSkillExamSlot({
  searchReady,
  queryExamen = null,
  openingAnotherPart = false,
}) {
  if (!searchReady || openingAnotherPart) return null;
  if (queryExamen === null || queryExamen === undefined || String(queryExamen) === '') return null;
  const slot = clampB2ExamSlot(queryExamen);
  return slot > 1 ? slot : null;
}

/** Si el progreso tarda, el respaldo es el examen de la URL, no el test 1. */
export function stalledResumeExamSlot(queryExamen) {
  if (queryExamen !== null && queryExamen !== undefined && String(queryExamen) !== '') {
    return clampB2ExamSlot(queryExamen);
  }
  return 1;
}

/**
 * Parte pedida en la URL. Null mientras la query no está montada, para no
 * fijar la parte 1 antes de ver ?part=.
 */
export function partNumberFromPracticeQuery({ searchReady, queryPart, partMin, partMax }) {
  if (!searchReady) return null;
  const n = Number(queryPart);
  if (Number.isFinite(n) && n >= partMin && n <= partMax) return n;
  return partMin;
}

/**
 * Varias cargas del examen pueden estar en vuelo (URL, sessionStorage y un
 * cambio rápido de test). Solo la última puede pintar preguntas, clave y
 * explicación.
 */
export function createExamContentLoadGate() {
  let latest = 0;
  return {
    begin(slot) {
      latest += 1;
      const token = latest;
      return {
        token,
        slot,
        isCurrent() {
          return token === latest;
        },
      };
    },
    isTokenCurrent(token) {
      return token === latest;
    },
    currentToken() {
      return latest;
    },
  };
}

/**
 * A load may be applied only when it is still the latest request and it
 * belongs to the slot the learner selected. An earlier response that finishes
 * afterwards must not replace the passage, the key or the explanation.
 */
export function shouldApplyExamLoad({
  attemptCurrent,
  mounted = true,
  requestedSlot,
  payloadSlot,
}) {
  if (!mounted || !attemptCurrent) return false;
  return Number(requestedSlot) === Number(payloadSlot);
}

/** Questions, Check and exam-mode finish stay off until the loaded paper is the selected one. */
export function examQuestionsAreInteractive({
  requestedSlot,
  loadedSlot,
  loading = false,
  error = '',
}) {
  if (loading || error) return false;
  return loadedSlot != null && Number(loadedSlot) === Number(requestedSlot);
}
