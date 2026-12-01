import { createHash } from 'crypto';

export function normalizeMetaEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/** Solo dígitos, con prefijo de país si el usuario lo escribió. */
export function normalizeMetaPhone(phone) {
  return String(phone || '').replace(/\D/g, '');
}

export function sha256Hex(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

export function hashMetaEmail(email) {
  const normalized = normalizeMetaEmail(email);
  return normalized ? sha256Hex(normalized) : '';
}

export function hashMetaPhone(phone) {
  const normalized = normalizeMetaPhone(phone);
  return normalized ? sha256Hex(normalized) : '';
}
