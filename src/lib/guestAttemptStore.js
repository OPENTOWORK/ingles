export const GUEST_ATTEMPT_KEY = 'dralo.guestAttempt.v1';

const LETTER = /^[A-D]$/;

function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Esquema mínimo. Cualquier forma rara se descarta. */
export function parseGuestAttempt(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!isRecord(value) || value.v !== 1) return null;
    const exam = Number(value.exam);
    const part = Number(value.part);
    const preguntaId = String(value.preguntaId || '').trim();
    if (!Number.isFinite(exam) || exam < 1 || !Number.isFinite(part) || part < 1) return null;
    if (!preguntaId || preguntaId.length > 80) return null;
    if (!isRecord(value.selections)) return null;
    const selections = {};
    for (const [questionNumber, letter] of Object.entries(value.selections)) {
      const n = Number(questionNumber);
      const normalized = String(letter || '').toUpperCase();
      if (!Number.isFinite(n) || n < 1 || n > 20) continue;
      if (!LETTER.test(normalized)) continue;
      selections[String(n)] = normalized;
    }
    const score = Number(value.score);
    const total = Number(value.total);
    return {
      v: 1,
      exam,
      part,
      preguntaId,
      selections,
      graded: value.graded === true,
      score: Number.isFinite(score) ? score : null,
      total: Number.isFinite(total) ? total : null,
      gateType: typeof value.gateType === 'string' ? value.gateType.slice(0, 40) : 'result_wall',
    };
  } catch {
    return null;
  }
}

export function readGuestAttempt(storage) {
  try {
    return parseGuestAttempt(storage?.getItem(GUEST_ATTEMPT_KEY));
  } catch {
    return null;
  }
}

export function writeGuestAttempt(storage, attempt) {
  const parsed = parseGuestAttempt(attempt);
  if (!parsed) return false;
  try {
    storage?.setItem(GUEST_ATTEMPT_KEY, JSON.stringify(parsed));
    return true;
  } catch {
    return false;
  }
}

export function clearGuestAttempt(storage) {
  try {
    storage?.removeItem(GUEST_ATTEMPT_KEY);
  } catch {
    /* si no se puede borrar, el siguiente intento lo reescribe */
  }
}
