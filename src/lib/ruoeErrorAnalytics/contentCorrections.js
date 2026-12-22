/**
 * Approved answer-key changes. Grading uses them before the production rows
 * are updated. Nothing here is written to the database until that approval.
 */
export const RUOE_APPROVED_ANSWER_CORRECTIONS = Object.freeze([
  {
    tagId: 'EX002P401IF',
    exam: 2,
    part: 4,
    item: 25,
    tag: 'IF',
    acceptedAnswers: Object.freeze(['regret not telling him', 'regret not having told him']),
    addedAnswers: Object.freeze(['regret not having told him']),
    note: 'If only I had told him accepts both regret not telling him and regret not having told him.',
    explanation: [
      'What this tests',
      'Verb patterns with regret',
      '',
      'Why the answer is correct',
      'If only I had told him means the speaker did not tell him and wishes they had. Both regret not telling him and regret not having told him express that regret. Each answer uses REGRET and stays within five words.',
    ].join('\n'),
  },
  {
    tagId: 'EX010P402IF',
    exam: 10,
    part: 4,
    item: 26,
    tag: 'IF',
    acceptedAnswers: Object.freeze(['regret not asking', 'regret not having asked']),
    addedAnswers: Object.freeze(['regret not having asked']),
    note: 'I wish I had asked accepts both regret not asking and regret not having asked.',
    explanation: [
      'What this tests',
      'Verb patterns with regret',
      '',
      'Why the answer is correct',
      'I wish I had asked means the speaker did not ask and wishes they had. Both regret not asking and regret not having asked express that regret about the market seller and the bean recipe.',
    ].join('\n'),
  },
  {
    tagId: 'EX020P206LN',
    exam: 20,
    part: 2,
    item: 14,
    tag: 'LN',
    acceptedAnswers: Object.freeze(['but', 'yet']),
    removedAnswers: Object.freeze(['although']),
    note: 'Exam 20 Part 2 question 14 accepts only but and yet.',
    explanation: [
      'What this tests',
      'Contrast with but or yet',
      '',
      'Why the answer is correct',
      'Both but and yet link two contrasting points. The project is no substitute for a public library, and it serves a different purpose.',
    ].join('\n'),
    liveOpenAnswers: Object.freeze({
      keep: Object.freeze([
        Object.freeze({ id: 'c2114964-e035-47a9-8303-1db2afd57942', respuesta: '14 but' }),
        Object.freeze({ id: '6b15d63f-29b6-4ed5-ad4f-42bf284470ef', respuesta: '14 yet' }),
      ]),
      remove: Object.freeze([
        Object.freeze({ id: 'becf5058-f3f5-4f0b-a921-ab0a44fc3a70', respuesta: '14 although' }),
      ]),
    }),
  },
]);

const byTagId = new Map(RUOE_APPROVED_ANSWER_CORRECTIONS.map((row) => [row.tagId, row]));

export function getRuoeAnswerCorrection(tagId) {
  return byTagId.get(tagId) || null;
}

function openAnswerParts(row) {
  const text = String(row?.respuesta_texto ?? row?.respuestaTexto ?? '').trim();
  const match = text.match(/^(\d{1,2})\s+(.+)$/);
  if (!match) return { number: null, body: text.toLowerCase() };
  return { number: Number(match[1]), body: match[2].trim().toLowerCase() };
}

/**
 * Apply approved key changes to the rows the grader reads.
 * Removals drop a stored alternative. Additions supply a form the stored key omits.
 * The returned rows are a copy; the database rows are left unchanged.
 */
export function applyPendingRuoeOpenRows(exam, part, rows = []) {
  const corrections = RUOE_APPROVED_ANSWER_CORRECTIONS.filter(
    (correction) => correction.exam === Number(exam) && correction.part === Number(part),
  );
  if (!corrections.length) return rows || [];

  let next = (rows || []).map((row) => ({ ...row }));
  for (const correction of corrections) {
    const removed = new Set((correction.removedAnswers || []).map((answer) => answer.toLowerCase()));
    if (removed.size) {
      next = next.filter((row) => {
        const parsed = openAnswerParts(row);
        return parsed.number !== correction.item || !removed.has(parsed.body);
      });
    }
    for (const added of correction.addedAnswers || []) {
      const present = next.some((row) => {
        const parsed = openAnswerParts(row);
        return parsed.number === correction.item && parsed.body === added.toLowerCase();
      });
      if (!present) {
        next.push({ respuesta_texto: `${correction.item} ${added}`, grading_metadata: null });
      }
    }
  }
  return next;
}

/** Prepared explanation that belongs with an approved key change. */
export function pendingRuoeExplanation(exam, part, question) {
  const correction = RUOE_APPROVED_ANSWER_CORRECTIONS.find(
    (row) => row.exam === Number(exam) && row.part === Number(part) && row.item === Number(question),
  );
  return correction?.explanation || '';
}
