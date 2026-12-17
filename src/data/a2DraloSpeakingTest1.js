/**
 * DRALO A2 Key — Speaking Test 1. Original content in the official A2 Key format:
 *   global part 13 = Speaking Part 1 (Interview), 14 = Speaking Part 2 (Discussion).
 * The real test is taken in pairs; this version is for one candidate practising alone.
 * Examiner recordings: public/exam/a2/dralo-speaking-test-1/<step id>.mp3
 * (scripts/build-a2-dralo-speaking-test1-audio.mjs reads `say` and `help.say`).
 */

const BASE = '/exam/a2/dralo-speaking-test-1';

export const A2_DRALO_SPEAKING_TEST1_SLOT = 1;

export function isA2DraloSpeakingTest1(examSlot) {
  return Number(examSlot) === A2_DRALO_SPEAKING_TEST1_SLOT;
}

/** Answer length: `target` is what we suggest, recording stops by itself at `max` (seconds). */
const SHORT = { target: 15, max: 60 };
const EXTENDED = { target: 40, max: 90 };
const LONG_TURN = { target: 90, max: 150 };

/**
 * @param {string} id file name of the recording
 * @param {string} examiner what the examiner says
 * @param {{ label?: string, say?: Array<string | number>, help?: string, answer?: { target: number, max: number }, phase?: number }} [opts]
 *   `say`: recording segments (text, or a pause in seconds) when the line needs real pauses.
 *   `help`: the examiner's back-up prompt, for when the candidate does not understand.
 */
function step(id, examiner, { label, say, help, answer = SHORT, phase = 1 } = {}) {
  return {
    id,
    phase,
    examiner,
    label: label || examiner,
    say: say || [examiner],
    help: help ? { text: help, say: [help], audio: `${BASE}/${id}-help.mp3` } : null,
    answer,
    audio: `${BASE}/${id}.mp3`,
  };
}

export const A2_DRALO_SPEAKING_TEST1_PART13 = {
  partNumber: 13,
  examPartIndex: 0,
  timing: '3–4 minutes',
  instructions: [
    'The examiner asks you questions about yourself and your everyday life.',
    'Phase 1: answer some short questions about you. Phase 2: answer questions about two topics. When the examiner says “Please tell me something about…”, speak for longer and give some details.',
    'Press Play to hear the examiner. Press Speak to answer and Stop and send when you finish. The next question starts after your answer.',
  ],
  phases: {
    1: 'Phase 1 — About you',
    2: 'Phase 2 — Two topics',
  },
  steps: [
    step('part1-q01', "Hello. My name's Helen, and I'm your examiner today. What's your name?", {
      label: "What's your name?",
      answer: { target: 10, max: 45 },
    }),
    step('part1-q02', 'Do you work or are you a student?', {
      help: 'Do you work? Do you study? Are you a student?',
    }),
    step('part1-q03', 'Where do you live?', {
      help: 'Do you live in a city or a town?',
    }),
    step('part1-q04', "Thank you. Now, let's talk about food. What do you usually have for breakfast?", {
      label: 'What do you usually have for breakfast?',
      help: 'Do you usually have bread for breakfast?',
      phase: 2,
    }),
    step('part1-q05', 'Where do you usually have lunch?', {
      help: 'Do you usually have lunch at home?',
      phase: 2,
    }),
    step('part1-q06', 'Now, please tell me something about your favourite food.', {
      label: 'Tell me something about your favourite food.',
      help: 'What is it? When do you eat it? Why do you like it?',
      answer: EXTENDED,
      phase: 2,
    }),
    step('part1-q07', "Thank you. Now, let's talk about your home. Do you live in a house or a flat?", {
      label: 'Do you live in a house or a flat?',
      help: 'Do you live in a house?',
      phase: 2,
    }),
    step('part1-q08', 'Who do you live with?', {
      help: 'Do you live with your family?',
      phase: 2,
    }),
    step('part1-q09', 'Now, please tell me something about your favourite room in your home.', {
      label: 'Tell me something about your favourite room.',
      help: 'Which room is it? What do you do there? Why do you like it?',
      answer: EXTENDED,
      phase: 2,
    }),
  ],
  closing: {
    id: 'part1-end',
    examiner: 'Thank you. That is the end of Part 1.',
    say: ['Thank you. That is the end of Part one.'],
    audio: `${BASE}/part1-end.mp3`,
  },
};

const PART2_QUESTION = 'Do you like these different free-time activities? Say why or why not.';

export const A2_DRALO_SPEAKING_TEST1_PART14 = {
  partNumber: 14,
  examPartIndex: 1,
  timing: '5–6 minutes',
  instructions: [
    'Look at the five pictures. The examiner asks you what you think about these free-time activities.',
    'Phase 1: talk about all the pictures for one or two minutes. Say which activities you like and which you don’t like, and why. Then answer the examiner’s questions about them.',
    'Phase 2: answer two more questions about you. Always give a reason.',
    'In the real exam, you talk about the pictures with another candidate. In this practice, you talk on your own.',
  ],
  phases: {
    1: 'Phase 1 — The pictures',
    2: 'Phase 2 — About you',
  },
  pictureQuestion: 'Do you like these different free-time activities?',
  photos: [
    {
      id: 'video-games',
      src: `${BASE}/part2-video-games.svg`,
      alt: 'A boy playing a video game on the sofa',
    },
    {
      id: 'cooking',
      src: `${BASE}/part2-cooking.svg`,
      alt: 'A man cooking in a kitchen',
    },
    {
      id: 'football',
      src: `${BASE}/part2-football.svg`,
      alt: 'Two girls playing football in a park',
    },
    {
      id: 'reading',
      src: `${BASE}/part2-reading.svg`,
      alt: 'A woman reading a book in an armchair',
    },
    {
      id: 'guitar',
      src: `${BASE}/part2-guitar.svg`,
      alt: 'A girl playing the guitar in her bedroom',
    },
  ],
  steps: [
    step(
      'part2-q01',
      `Now, in this part of the test, you are going to talk about some pictures. Here are some pictures that show different free-time activities. ${PART2_QUESTION} I'll say that again. ${PART2_QUESTION} All right? Now, talk about the pictures.`,
      {
        label: 'Do you like these different free-time activities? Why or why not?',
        say: [
          'Now, in this part of the test, you are going to talk about some pictures.',
          1.1,
          'Here are some pictures that show different free-time activities.',
          0.9,
          PART2_QUESTION,
          0.8,
          "I'll say that again.",
          0.5,
          PART2_QUESTION,
          1,
          'All right? Now, talk about the pictures.',
        ],
        answer: LONG_TURN,
      },
    ),
    step('part2-q02', 'Do you think playing video games is fun? Why, or why not?'),
    step('part2-q03', 'Do you think cooking is difficult? Why, or why not?'),
    step('part2-q04', 'Do you think reading is boring? Why, or why not?'),
    step('part2-q05', 'So, which of these free-time activities do you like best? Why?', {
      answer: { target: 20, max: 60 },
    }),
    step('part2-q06', 'Thank you. Now, do you prefer spending your free time at home or outside? Why?', {
      label: 'Do you prefer spending your free time at home or outside? Why?',
      answer: { target: 20, max: 60 },
      phase: 2,
    }),
    step('part2-q07', 'And do you prefer doing things with your family or with your friends? Why?', {
      answer: { target: 20, max: 60 },
      phase: 2,
    }),
  ],
  closing: {
    id: 'part2-end',
    examiner: 'Thank you. That is the end of the test.',
    say: ['Thank you. That is the end of the test.'],
    audio: `${BASE}/part2-end.mp3`,
  },
};

export function getA2DraloSpeakingTest1Part(partNumber) {
  const pn = Number(partNumber);
  if (pn === 13) return A2_DRALO_SPEAKING_TEST1_PART13;
  if (pn === 14) return A2_DRALO_SPEAKING_TEST1_PART14;
  return null;
}

/** Every recording the test needs, in order (examiner steps, back-up prompts, closings). */
export function listA2DraloSpeakingTest1Recordings() {
  return [A2_DRALO_SPEAKING_TEST1_PART13, A2_DRALO_SPEAKING_TEST1_PART14].flatMap((part) => [
    ...part.steps.flatMap((s) => [
      { id: s.id, say: s.say, partNumber: part.partNumber },
      ...(s.help ? [{ id: `${s.id}-help`, say: s.help.say, partNumber: part.partNumber }] : []),
    ]),
    { id: part.closing.id, say: part.closing.say, partNumber: part.partNumber },
  ]);
}
