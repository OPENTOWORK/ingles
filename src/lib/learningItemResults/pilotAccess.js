const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Comma-separated auth user ids. Empty means the pilot is off for every account. */
export function learningPilotUserIds(env = process.env) {
  return new Set(
    String(env.LEARNING_PILOT_USER_IDS || '')
      .split(/[\s,]+/)
      .map((value) => value.trim().toLowerCase())
      .filter((value) => USER_ID.test(value)),
  );
}

export function isLearningPilotUser(userId, env = process.env) {
  const id = String(userId || '').trim().toLowerCase();
  if (!USER_ID.test(id)) return false;
  return learningPilotUserIds(env).has(id);
}
