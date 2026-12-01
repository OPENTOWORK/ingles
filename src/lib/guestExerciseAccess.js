/**
 * Muestra gratuita de ejercicios para quien no tiene sesión.
 * Cámbiala aquí: el resto de la práctica lee esta constante.
 *
 * Permisos reales (no los cambies desde esta muestra):
 * - Visitante: solo el examen y la parte de FREE_SAMPLE, con una explicación.
 * - Cuenta gratuita: examen 1 completo (las 7 partes) y sus explicaciones.
 *   No incluye los exámenes 2+ ni el seguimiento de progreso de Plan Plus.
 * - Plan Plus: catálogo de exámenes.
 */
export const FREE_SAMPLE = { exam: 1, part: 1 };

/** La cuenta gratuita abre el examen 1. Los siguientes son Plan Plus. */
export const FREE_ACCOUNT_MAX_EXAM = 1;

export const GUEST_LOCK_LABEL_ACCOUNT = 'Gratis con tu cuenta';
export const GUEST_LOCK_LABEL_PLUS = 'Plan Plus';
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
  if (Number(exam) > FREE_ACCOUNT_MAX_EXAM) return 'plus';
  if (!isFreeSample(exam, part, sample)) return 'account';
  return 'open';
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
    href: null,
    action: 'register',
  };
}

export function guestCanPractice({ hasSession, exam, part, module = 'ruoe', sample = FREE_SAMPLE } = {}) {
  if (hasSession) return true;
  return guestLockKind({ exam, part, module, sample }) === 'open';
}

/**
 * Texto del muro al terminar la muestra.
 * Z son las otras preguntas falladas, sin contar la explicación de muestra.
 * Si no hay fallos, no decimos que ha fallado.
 * La cuenta gratuita sí abre el resto de partes del examen 1, así que lo decimos.
 */
export function guestResultWallCopy({ correct = 0, total = 0, failed = 0 } = {}) {
  const safeCorrect = Number.isFinite(Number(correct)) ? Number(correct) : 0;
  const safeTotal = Number.isFinite(Number(total)) ? Number(total) : 0;
  const safeFailed = Number.isFinite(Number(failed)) ? Number(failed) : 0;
  const title = `Has acertado ${safeCorrect} de ${safeTotal}`;
  let body = 'Crea tu cuenta gratis para seguir con el resto de partes.';
  if (safeFailed > 1) {
    body = `Crea tu cuenta gratis para ver por qué has fallado las otras ${safeFailed - 1} y seguir con el resto de partes.`;
  } else if (safeFailed === 1) {
    body = 'Crea tu cuenta gratis para ver por qué has fallado y seguir con el resto de partes.';
  }
  return { title, body };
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
      title: 'Esta explicación va con tu cuenta',
      body: 'Crea tu cuenta gratis para ver por qué has fallado las otras y seguir con el resto de partes.',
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
