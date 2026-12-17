/** Strategy packs for A2 Key Listening practice (global parts 8–12 = Listening Parts 1–5). */

const A2_LISTENING_STRATEGIES = {
  8: {
    strategy:
      'You will hear five short conversations, and each one is played twice. Before each conversation, read the question and look at the three pictures. Think of the English word for each picture. The speakers often talk about all three pictures, but only one answers the question.',
    commonTraps: [
      'Choosing the first picture you hear about — people often change their plans.',
      'Choosing a picture because you hear its word, when the speaker says "no" or "not today".',
      'Mixing up times: "a quarter past", "half past" and "a quarter to" are all different.',
    ],
    listenFor: [
      'Words that change the answer: but, not, already, instead, again.',
      'The final decision, often near the end of the conversation: "OK", "So…", "In the end…".',
      'Numbers, times and prices.',
    ],
    studyTip:
      'Use the first listening to choose and the second listening to check. Cross out the pictures the speakers say no to.',
  },
  9: {
    strategy:
      'One person gives some information and you complete the notes. Before you listen, read the notes and decide what kind of answer each gap needs: a day, a time, a number, a price or a name. The answers come in the same order as the notes.',
    commonTraps: [
      'Writing the first number you hear — speakers sometimes say a different time or price first, and then the correct one.',
      'Writing a word that is already on the page, for example "the" before the gap.',
      'Spelling a name wrongly when the speaker spells it letter by letter.',
    ],
    listenFor: [
      'Days, times, prices and numbers.',
      'Words that correct information: but, now, this year.',
      'Names spelled letter by letter: write each letter as you hear it.',
    ],
    studyTip:
      'Write one word or a number in each gap. In the second listening, check your spelling and your numbers.',
  },
  10: {
    strategy:
      'You will hear one longer conversation between two people. Read the five questions before you listen — they follow the order of the conversation. The speakers often talk about all three options, so wait until you hear the real answer.',
    commonTraps: [
      'Choosing an option because you hear the word: "I wanted to go by train" does not mean the person went by train.',
      'Confusing what one speaker wants with what another person wants.',
      'Answering too quickly, before the speaker says "but" or "so".',
    ],
    listenFor: [
      'Question words: where, what, who.',
      'Plans and changes: "at first", "but", "so we…".',
      'Feelings: "my favourite part was…", "I loved…".',
    ],
    studyTip:
      'Underline the key words in each question before you listen. In the second listening, check the answers you are not sure about.',
  },
  11: {
    strategy:
      'You will hear five short recordings with different people and places, and there is one question for each recording. Read the sentence about the situation and the question before you listen. Listen for the main idea: why someone is phoning, what two people agree about, what is cheaper.',
    commonTraps: [
      'All three options are often in the recording — only one answers the question.',
      'In conversations, check who says what: do both people agree?',
      'Mixing up information from the recording before.',
    ],
    listenFor: [
      'Requests: what one person asks another person to do, and why.',
      'Agreeing and disagreeing: "Me too", "So do I", "I don\'t think so".',
      'Prices and offers: how much something costs, and what is cheaper.',
    ],
    studyTip:
      'Each recording is new: forget the one before and focus on the next question. Use the second listening to check that your answer matches the question.',
  },
  12: {
    strategy:
      'You will hear a conversation and match five people to eight options (A–H). Before you listen, read the question and all the options. The example (0) is done for you, so cross out that letter. You hear about the people in the same order as the list.',
    commonTraps: [
      'Choosing an option because you hear its word — people also talk about things they are NOT going to do.',
      'Using a letter twice — each letter is used only once.',
      'Forgetting that three options are not used.',
    ],
    listenFor: [
      'Changes of plan: "at first…, but now…", "not any more".',
      'The person\'s name, and then what they are going to do.',
      'Different words for the options: "apples and bananas" = fruit.',
    ],
    studyTip:
      'Cross out the letters as you use them. If you miss a person, keep listening and complete the answer in the second listening.',
  },
};

/** @param {number} partNumber global A2 part (8–12) */
export function getA2ListeningStrategyPack(partNumber) {
  return A2_LISTENING_STRATEGIES[Number(partNumber)] || null;
}
