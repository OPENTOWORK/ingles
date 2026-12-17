/** Strategy packs for A2 Key Speaking practice (global parts 13–14 = Speaking Parts 1–2). */

const A2_SPEAKING_STRATEGIES = {
  13: {
    strategy:
      'The examiner asks you simple questions about yourself and your everyday life. Answer every question with a full sentence, and add one more detail: where, when, who with or why. When you hear "Please tell me something about…", speak for longer: say three or four sentences.',
    commonMistakes: [
      'Answering with one word ("Pizza.") instead of a sentence ("I usually have pizza on Fridays.").',
      'Saying a speech you learned at home that does not answer the question.',
      'Stopping after one sentence when the examiner asks you to tell them something.',
    ],
    focusOn: [
      'The present simple for habits: I live…, I usually have…, I go…',
      'Small details: with my family, at the weekend, near my school.',
      'Reasons with because: I like it because it is quiet.',
    ],
    studyTip:
      'If you do not understand a question, ask: "Can you repeat that, please?" In this practice, press Easier question to hear a simpler question, or Repeat to hear it again.',
  },
  14: {
    strategy:
      'Look at all five pictures before you start. Talk about each activity: say if you like it or not, and give a reason. Then answer the examiner\'s questions. In Phase 2, the examiner asks what you prefer: choose one thing and say why.',
    commonMistakes: [
      'Only describing the pictures ("A boy is playing a video game") without saying what you think.',
      'Saying "yes" or "no" without a reason.',
      'Talking about only one or two pictures and then stopping.',
    ],
    focusOn: [
      'Likes and dislikes: I love…, I really like…, I don\'t like…, I prefer…',
      'Opinion words: fun, boring, easy, difficult, exciting, relaxing.',
      'Reasons and contrasts: because, but, and, so.',
    ],
    studyTip:
      'Use the whole time for the pictures: one or two sentences for each activity is enough. In the real exam you talk with a partner, so remember to ask: "What about you?"',
  },
};

/** @param {number} partNumber global A2 part (13–14) */
export function getA2SpeakingStrategyPack(partNumber) {
  return A2_SPEAKING_STRATEGIES[Number(partNumber)] || null;
}
