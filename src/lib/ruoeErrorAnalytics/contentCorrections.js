/**
 * Approved local answer-key change. It is applied to the tag seed only.
 * The live `levels_respuestas_abiertas` row is not deleted until a later approval.
 */
export const RUOE_APPROVED_ANSWER_CORRECTIONS = Object.freeze([
  {
    tagId: 'EX020P206LN',
    exam: 20,
    part: 2,
    item: 14,
    tag: 'LN',
    acceptedAnswers: Object.freeze(['but', 'yet']),
    removedAnswers: Object.freeze(['although']),
    note: 'Exam 20 Part 2 question 14 accepts only but and yet.',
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
