/**
 * Muestra gratuita de ejercicios para quien no tiene sesión.
 * Cámbiala aquí: el resto de la práctica lee esta constante.
 *
 * Permisos reales (no los cambies desde esta muestra):
 * - Visitante: solo el examen y la parte de FREE_SAMPLE. El resto lleva al registro.
 * - Cuenta gratuita: examen 1 completo (las 7 partes) y sus explicaciones.
 *   El test 2 y los siguientes llevan a precios, para coger Plan Plus.
 * - Plan Plus: catálogo de exámenes.
 */
export const FREE_SAMPLE = { exam: 1, part: 1 };

/** La cuenta gratuita abre el examen 1. Los siguientes son Plan Plus. */
export const FREE_ACCOUNT_MAX_EXAM = 1;

export function accountFreeLimited(account) {
  return Boolean(account?.applyLimits) && (Number(account.maxExamSlot) || 1) <= FREE_ACCOUNT_MAX_EXAM;
}

/** La cuenta Free registrada abre el test 1. Un test posterior queda en Plan Plus. */
export function accountExamSlot(account, requestedSlot) {
  const slot = Number(requestedSlot) || 1;
  if (!account?.applyLimits) return slot;
  const maxSlot = Number(account.maxExamSlot) || FREE_ACCOUNT_MAX_EXAM;
  return slot > maxSlot ? maxSlot : slot;
}

export function accountExamLocked(account, requestedSlot) {
  if (!account?.applyLimits) return false;
  const slot = Number(requestedSlot) || 1;
  const maxSlot = Number(account.maxExamSlot) || FREE_ACCOUNT_MAX_EXAM;
  return slot > maxSlot;
}

export const GUEST_LOCK_LABEL_ACCOUNT = 'Gratis con tu cuenta';
export const GUEST_LOCK_LABEL_PLUS = 'Plan Plus';
export const GUEST_PART_LOCK_LABEL = 'Regístrate y prueba gratis';
export const GUEST_LOCK_SR_LABEL = 'Bloqueado: crea una cuenta gratis para acceder';
export const GUEST_PLUS_SR_LABEL = 'Bloqueado: este contenido es de Plan Plus';

const CAMPAIGN_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'];

export function isFreeSample(exam, part, sample = FREE_SAMPLE) {
  const examNumber = Number(exam);
  const partNumber = Number(part);
  return examNumber === Number(sample.exam) && partNumber === Number(sample.part);
}

/**
 * @returns {'open'|'account'|'plus'}
 * account = la cuenta gratuita lo abre. plus = solo Plan Plus.
 */
export function guestLockKind({ exam = 1, part = 1, module = 'ruoe', sample = FREE_SAMPLE } = {}) {
  if (module !== 'ruoe') return 'account';
  if (!isFreeSample(exam, part, sample)) return 'account';
  return 'open';
}

/**
 * A dónde va un test cerrado.
 * Sin cuenta, al registro. Con cuenta gratis, a precios. Plan Plus no se cierra aquí.
 * @returns {'register'|'pricing'|null}
 */
export function practiceLockDestination({ hasSession = false, isPlus = false } = {}) {
  if (!hasSession) return 'register';
  if (isPlus) return null;
  return 'pricing';
}

export function guestLockPresentation(kind) {
  if (kind === 'plus') {
    return {
      label: GUEST_LOCK_LABEL_PLUS,
      srLabel: GUEST_PLUS_SR_LABEL,
      href: '/precios/',
      action: 'pricing',
    };
  }
  return {
    label: GUEST_LOCK_LABEL_ACCOUNT,
    srLabel: GUEST_LOCK_SR_LABEL,
    href: '/registro/',
    action: 'register',
  };
}

export function guestCanPractice({ hasSession, exam, part, module = 'ruoe', sample = FREE_SAMPLE } = {}) {
  if (hasSession) return true;
  return guestLockKind({ exam, part, module, sample }) === 'open';
}

/**
 * Ventana al pulsar Check sin cuenta.
 * No muestra aciertos ni errores: pide registro para ver las respuestas.
 * correct/failed siguen en el objeto por si el cuerpo menciona preguntas sin responder.
 */
export function guestResultWallCopy({ correct = 0, total = 0, failed = 0 } = {}) {
  const safeCorrect = Number.isFinite(Number(correct)) ? Number(correct) : 0;
  const safeTotal = Number.isFinite(Number(total)) ? Number(total) : 0;
  const safeFailed = Number.isFinite(Number(failed)) ? Number(failed) : 0;
  const unanswered = Math.max(0, safeTotal - safeCorrect - safeFailed);
  let body = 'Para ver las respuestas correctas, regístrate.';
  if (unanswered === 1) body = `1 pregunta sin responder. ${body}`;
  else if (unanswered > 1) body = `${unanswered} preguntas sin responder. ${body}`;
  return {
    title: 'Tu resultado',
    body,
    correct: safeCorrect,
    failed: safeFailed,
    total: safeTotal,
    unanswered,
  };
}

export function guestGateCopy(gateType, stats = {}) {
  if (gateType === 'result_wall') return guestResultWallCopy(stats);
  if (gateType === 'exam_locked') {
    return {
      title: 'Este test es de Plan Plus',
      body: 'Con la cuenta gratis practicas el examen 1, con sus siete partes. Los demás tests están en Plan Plus.',
    };
  }
  if (gateType === 'explanation_locked') {
    return {
      title: 'La respuesta correcta va con tu cuenta',
      body: 'Para ver las respuestas correctas, regístrate.',
    };
  }
  return {
    title: 'Esta parte va con tu cuenta',
    body: 'Crea tu cuenta gratis para practicar el resto de partes y ver las explicaciones.',
  };
}

/** Conserva utm y clics de anuncio. Ignora el resto. */
export function campaignQuery(searchParams) {
  const incoming = searchParams instanceof URLSearchParams
    ? searchParams
    : new URLSearchParams();
  const next = new URLSearchParams();
  for (const [key, value] of incoming.entries()) {
    if (!value) continue;
    if (key.startsWith('utm_') || CAMPAIGN_KEYS.includes(key)) next.set(key, value);
  }
  return next;
}

export function withCampaignQuery(path, searchParams) {
  const query = campaignQuery(searchParams).toString();
  return query ? `${path}?${query}` : path;
}
