/** The read always uses the session user. A requested id is ignored. */
export function learningReadScope(sessionUserId, requestedUserId) {
  if (!sessionUserId) return { ok: false, error: 'unauthenticated' };
  return {
    ok: true,
    userId: sessionUserId,
    ignoredRequestedUserId: requestedUserId && requestedUserId !== sessionUserId ? requestedUserId : null,
  };
}

export function rowsForSessionUser(rows, userId) {
  return (Array.isArray(rows) ? rows : []).filter((row) => row?.user_id === userId);
}

export function isLearningResultsTableMissing(error) {
  return error?.code === '42P01' || error?.code === 'PGRST205' || error?.error === 'table-missing';
}

/** Order each source by answered_at descending, then cap the rows. */
export function learningResultsSourceQuery(query, { userId, source, since, until, limit }) {
  let next = query
    .eq('user_id', userId)
    .eq('source', source)
    .gte('answered_at', since);
  if (until) next = next.lt('answered_at', until);
  return next.order('answered_at', { ascending: false }).limit(limit);
}

/** Keep one copy when the current window and the Monday window share a row. */
export function mergeLearningResultRows(...groups) {
  const seen = new Set();
  const rows = [];
  for (const group of groups) {
    for (const row of group || []) {
      const key = `${row?.source}\0${row?.attempt_id}\0${row?.item_key}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(row);
    }
  }
  return rows;
}

export function normalizeLearningRead(status, payload) {
  if (payload?.pilotDisabled) {
    return { rows: [], completions: [], tableMissing: false, pilotDisabled: true, failed: false };
  }
  if (
    payload?.tableMissing ||
    payload?.error === 'table-missing' ||
    (status === 503 && payload?.error === 'table-missing')
  ) {
    return { rows: [], completions: [], tableMissing: true, pilotDisabled: false, failed: false };
  }
  if (!payload?.ok || !Array.isArray(payload.rows)) {
    return { rows: [], completions: [], tableMissing: false, pilotDisabled: false, failed: true };
  }
  return {
    rows: payload.rows,
    completions: Array.isArray(payload.completions) ? payload.completions : [],
    tableMissing: false,
    pilotDisabled: false,
    failed: false,
  };
}
