import { createHash } from 'node:crypto';

/**
 * Live part fingerprint used by the 26 November 2026 audit.
 * SHA-256 of `levels_preguntas.enunciado` as UTF-8. Answer rows are not included.
 */
export function fingerprintRuoeEnunciado(enunciado) {
  return createHash('sha256').update(Buffer.from(String(enunciado ?? ''), 'utf8')).digest('hex');
}
