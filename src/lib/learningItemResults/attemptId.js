const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isLearningAttemptId(value) {
  return UUID_PATTERN.test(String(value || ''));
}

export function createLearningAttemptId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  throw new Error('crypto.randomUUID is not available');
}

/**
 * sessionStorage key for one practice scope.
 * The stored value is the attempt UUID. The key itself is never used as that UUID.
 */
export function learningAttemptStorageKey({ userId, source, practiceMode, scope }) {
  return `dralo_learning_attempt_v1:${userId}:${source}:${practiceMode}:${scope}`;
}

export function skillPracticeAttemptScope(examNumber, part) {
  return `exam:${Number(examNumber)}:part:${Number(part)}`;
}

export function examModeAttemptScope(slug, examSlot, part) {
  return `${slug}:${Number(examSlot)}:part:${Number(part)}`;
}

export function trainingAttemptScope(exerciseId, skillId = '') {
  const skill = String(skillId || '').trim();
  return skill ? `exercise:${exerciseId}:skill:${skill}` : `exercise:${exerciseId}`;
}

/**
 * Reuse the UUID already stored for this scope, or create one.
 * An associated exam-mode UUID wins, and is copied into sessionStorage.
 */
export function resolveLearningAttemptId({
  storage,
  storageKey,
  associatedId = null,
  createId = createLearningAttemptId,
}) {
  if (!storage || !storageKey) throw new Error('Attempt storage is required');
  if (isLearningAttemptId(associatedId)) {
    storage.setItem(storageKey, associatedId);
    return associatedId;
  }
  const existing = storage.getItem(storageKey);
  if (isLearningAttemptId(existing)) return existing;
  const created = createId();
  if (!isLearningAttemptId(created)) throw new Error('Attempt id must be a UUID');
  storage.setItem(storageKey, created);
  return created;
}

/** Explicit new attempt. The previous UUID is replaced. */
export function startNewLearningAttempt({
  storage,
  storageKey,
  createId = createLearningAttemptId,
}) {
  const created = createId();
  if (!isLearningAttemptId(created)) throw new Error('Attempt id must be a UUID');
  storage.setItem(storageKey, created);
  return created;
}
