import { A2_LISTENING_DIRECTIONS } from '@/data/a2-key-official-spec';
import { A2_DRALO_LISTENING_TEST1_TRANSCRIPTS } from '@/data/a2DraloListeningTest1Transcripts';

/**
 * DRALO A2 Key — Listening Test 1 (parts 8–12 globally, Listening Parts 1–5).
 * Original paper: recordings and pictures live in public/exam/a2/dralo-listening-test-1.
 * Other exam slots keep the previous sample tasks.
 */
const BASE = '/exam/a2/dralo-listening-test-1';

const PRACTICE_NOTE = 'Practice mode: you can replay the audio before checking your answers.';

export function isA2DraloListeningTest1(examSlot) {
  return Number(examSlot) === 1;
}

/** @param {number} examSlot @param {object} official @param {object} test1 */
export function a2ListeningDemoForSlot(examSlot, official, test1) {
  return isA2DraloListeningTest1(examSlot) ? test1 : official;
}

function picture(question, letter, file, caption) {
  return { letter, imageUrl: `${BASE}/part1-q${question}-${file}.svg`, caption };
}

export const A2_DRALO_LISTENING_TEST1_PART8 = {
  directions: `Part 1\n\n${A2_LISTENING_DIRECTIONS[1]}`,
  audio: {
    url: `${BASE}/part1.mp3`,
    title: 'Part 1 · Five short conversations',
  },
  briefing: {
    whatYouWillHear:
      'Five short conversations about everyday life: getting to a concert, a swimming lesson, buying a T-shirt, a school trip and dinner (about 7 minutes, each conversation heard twice).',
    whatYouNeedToDo:
      'For questions 1–5, look at the three pictures and choose the correct answer (A, B or C). You will hear each conversation twice.',
    practiceNote: PRACTICE_NOTE,
  },
  items: [
    {
      questionNumber: 1,
      prompt: 'How will Emma get to the concert?',
      options: [
        picture(1, 'A', 'a-bus', 'A bus'),
        picture(1, 'B', 'b-bike', 'A bike'),
        picture(1, 'C', 'c-car', 'A car'),
      ],
      correctLetter: 'C',
    },
    {
      questionNumber: 2,
      prompt: "What time does Lily's swimming lesson start today?",
      options: [
        picture(2, 'A', 'a-four', 'A clock at four o’clock'),
        picture(2, 'B', 'b-quarter-past-four', 'A clock at a quarter past four'),
        picture(2, 'C', 'c-half-past-four', 'A clock at half past four'),
      ],
      correctLetter: 'B',
    },
    {
      questionNumber: 3,
      prompt: 'Which T-shirt does Sam buy?',
      options: [
        picture(3, 'A', 'a-star', 'A red T-shirt with a yellow star'),
        picture(3, 'B', 'b-stripes', 'A T-shirt with green and white stripes'),
        picture(3, 'C', 'c-plain-blue', 'A plain blue T-shirt'),
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 4,
      prompt: 'What has Ben forgotten to bring?',
      options: [
        picture(4, 'A', 'a-towel-goggles', 'A towel and swimming goggles'),
        picture(4, 'B', 'b-lunch-box', 'A lunch box'),
        picture(4, 'C', 'c-raincoat', 'A raincoat'),
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 5,
      prompt: 'What are they going to have for dinner?',
      options: [
        picture(5, 'A', 'a-pizza', 'Pizza'),
        picture(5, 'B', 'b-spaghetti', 'Spaghetti'),
        picture(5, 'C', 'c-chicken', 'Chicken'),
      ],
      correctLetter: 'B',
    },
  ],
};

export const A2_DRALO_LISTENING_TEST1_PART9 = {
  directions: `Part 2\n\n${A2_LISTENING_DIRECTIONS[2]}`,
  audio: {
    url: `${BASE}/part2.mp3`,
    title: 'Part 2 · A teacher talking about a school trip',
  },
  briefing: {
    whatYouWillHear:
      'A teacher, Mrs Wilson, talking to her class about a school trip to a wildlife park (about 4 minutes, heard twice).',
    whatYouNeedToDo:
      'For questions 6–10, write the correct answer in each gap. Write one word, or a number, or a date, or a time. You will hear the recording twice.',
    practiceNote: PRACTICE_NOTE,
  },
  intro: 'You will hear a teacher talking to her students about a school trip.',
  noteTitle: ['Class trip', 'for Year 7'],
  rows: [
    { label: 'Place:', text: 'Greenwood Wildlife Park' },
    { label: 'Day of trip:', number: 6, before: '', after: '' },
    { label: 'Bus leaves school at:', number: 7, before: '', after: ' a.m.' },
    { label: 'First activity:', number: 8, before: 'feeding the ', after: '' },
    { label: 'Cost of trip:', number: 9, before: '£ ', after: '' },
    { label: 'Give your money to:', number: 10, before: 'Mr ', after: '' },
  ],
  gapNumbers: [6, 7, 8, 9, 10],
  answers: {
    6: ['Thursday'],
    7: [
      '8.15',
      '8:15',
      '08.15',
      '08:15',
      '8.15am',
      '8:15am',
      '8.15 am',
      '8:15 am',
      '8.15 a.m.',
      '8:15 a.m.',
      'quarter past eight',
      'a quarter past eight',
      'eight fifteen',
    ],
    8: ['penguins', 'penguin', 'the penguins'],
    9: ['14', '£14', '14.00', '£14.00', 'fourteen'],
    10: ['Barlow', 'Mr Barlow'],
  },
};

export const A2_DRALO_LISTENING_TEST1_PART10 = {
  directions: `Part 3\n\n${A2_LISTENING_DIRECTIONS[3]}`,
  audio: {
    url: `${BASE}/part3.mp3`,
    title: 'Part 3 · Josh and Amy talk about a holiday',
  },
  briefing: {
    whatYouWillHear:
      'Josh talking to his friend Amy about his holiday in Scotland (about 4½ minutes, heard twice).',
    whatYouNeedToDo:
      'For questions 11–15, choose the correct answer (A, B or C). You will hear the conversation twice.',
    practiceNote: PRACTICE_NOTE,
  },
  intro: 'You will hear Josh talking to his friend, Amy, about his holiday in Scotland.',
  items: [
    {
      questionNumber: 11,
      prompt: 'Where did Josh stay in Scotland?',
      options: [
        { letter: 'A', text: 'in a hotel' },
        { letter: 'B', text: 'at a campsite' },
        { letter: 'C', text: "at his uncle's house" },
      ],
      correctLetter: 'C',
    },
    {
      questionNumber: 12,
      prompt: 'What was the weather like on most days?',
      options: [
        { letter: 'A', text: 'sunny' },
        { letter: 'B', text: 'windy' },
        { letter: 'C', text: 'rainy' },
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 13,
      prompt: 'What did Josh enjoy most?',
      options: [
        { letter: 'A', text: 'cycling round a lake' },
        { letter: 'B', text: 'going on a boat trip' },
        { letter: 'C', text: 'climbing a mountain' },
      ],
      correctLetter: 'B',
    },
    {
      questionNumber: 14,
      prompt: 'What has Josh got for Amy?',
      options: [
        { letter: 'A', text: 'a postcard' },
        { letter: 'B', text: 'a scarf' },
        { letter: 'C', text: 'a book' },
      ],
      correctLetter: 'C',
    },
    {
      questionNumber: 15,
      prompt: 'What does Josh want to do next summer?',
      options: [
        { letter: 'A', text: 'go back to Scotland' },
        { letter: 'B', text: 'visit Ireland' },
        { letter: 'C', text: 'go sailing' },
      ],
      correctLetter: 'B',
    },
  ],
};

export const A2_DRALO_LISTENING_TEST1_PART11 = {
  directions: `Part 4\n\n${A2_LISTENING_DIRECTIONS[4]}`,
  audio: {
    url: `${BASE}/part4.mp3`,
    title: 'Part 4 · Five short recordings',
  },
  briefing: {
    whatYouWillHear:
      'Five short recordings: a film, a phone message, homework, a new café and a shop announcement (about 7 minutes, each recording heard twice).',
    whatYouNeedToDo:
      'For questions 16–20, choose the correct answer (A, B or C). You will hear each recording twice.',
    practiceNote: PRACTICE_NOTE,
  },
  items: [
    {
      questionNumber: 16,
      context: 'You will hear a girl talking to her friend about a film.',
      prompt: 'What did she like most about the film?',
      options: [
        { letter: 'A', text: 'the music' },
        { letter: 'B', text: 'the actors' },
        { letter: 'C', text: 'the story' },
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 17,
      context: 'You will hear a father leaving a message for his son.',
      prompt: 'Why is he phoning?',
      options: [
        { letter: 'A', text: 'to say that he will be home late' },
        { letter: 'B', text: 'to ask his son to buy something' },
        { letter: 'C', text: 'to change their plans for the evening' },
      ],
      correctLetter: 'B',
    },
    {
      questionNumber: 18,
      context: 'You will hear a teacher talking to her class.',
      prompt: 'What must the students do for homework?',
      options: [
        { letter: 'A', text: 'read a story' },
        { letter: 'B', text: 'write about their weekend' },
        { letter: 'C', text: 'learn some new words' },
      ],
      correctLetter: 'C',
    },
    {
      questionNumber: 19,
      context: 'You will hear two friends talking about a new café.',
      prompt: 'What do they agree about?',
      options: [
        { letter: 'A', text: 'The prices are low.' },
        { letter: 'B', text: 'The cakes are very good.' },
        { letter: 'C', text: 'It is too noisy.' },
      ],
      correctLetter: 'B',
    },
    {
      questionNumber: 20,
      context: 'You will hear an announcement in a sports shop.',
      prompt: 'What is cheaper today?',
      options: [
        { letter: 'A', text: 'running shoes' },
        { letter: 'B', text: 'football shirts' },
        { letter: 'C', text: 'tennis rackets' },
      ],
      correctLetter: 'C',
    },
  ],
};

export const A2_DRALO_LISTENING_TEST1_PART12 = {
  directions: `Part 5\n\n${A2_LISTENING_DIRECTIONS[5]}`,
  audio: {
    url: `${BASE}/part5.mp3`,
    title: 'Part 5 · Ella and her dad talk about the summer fair',
  },
  briefing: {
    whatYouWillHear:
      'Ella talking to her dad about the school summer fair (about 4 minutes, heard twice).',
    whatYouNeedToDo:
      'For questions 21–25, choose what each person will help with (A–H). There are three letters you do not need to use. You will hear the conversation twice.',
    practiceNote: PRACTICE_NOTE,
  },
  introLines: [
    'You will hear Ella talking to her dad about the school summer fair.',
    'What will each person help with at the fair?',
  ],
  example: { number: 0, name: 'Ella', letter: 'B' },
  people: [
    { number: 21, name: 'Jack' },
    { number: 22, name: 'Holly' },
    { number: 23, name: 'Mr Green' },
    { number: 24, name: 'Grandma' },
    { number: 25, name: 'Adam' },
  ],
  optionsTitle: 'Things at the fair',
  optionPool: [
    { letter: 'A', text: 'books' },
    { letter: 'B', text: 'cakes' },
    { letter: 'C', text: 'clothes' },
    { letter: 'D', text: 'drinks' },
    { letter: 'E', text: 'games' },
    { letter: 'F', text: 'music' },
    { letter: 'G', text: 'plants' },
    { letter: 'H', text: 'toys' },
  ],
  answers: {
    21: 'E',
    22: 'D',
    23: 'G',
    24: 'C',
    25: 'F',
  },
};

const PARTS_BY_NUMBER = {
  8: A2_DRALO_LISTENING_TEST1_PART8,
  9: A2_DRALO_LISTENING_TEST1_PART9,
  10: A2_DRALO_LISTENING_TEST1_PART10,
  11: A2_DRALO_LISTENING_TEST1_PART11,
  12: A2_DRALO_LISTENING_TEST1_PART12,
};

/** @param {number} partNumber global A2 part (8–12) */
export function getA2DraloListeningTest1Part(partNumber) {
  return PARTS_BY_NUMBER[Number(partNumber)] || null;
}

function recordingIdFor(partNumber, questionNumber) {
  if (partNumber === 8) return `p1q${questionNumber}`;
  if (partNumber === 10) return 'p3';
  if (partNumber === 11) return `p4q${questionNumber}`;
  return null;
}

/**
 * Situation, question, options and transcript for an answer explanation
 * (Listening Parts 1, 3 and 4).
 * @param {number} partNumber global A2 part (8, 10 or 11)
 * @param {number} questionNumber
 */
export function getA2DraloListeningExplainContext(partNumber, questionNumber) {
  const pn = Number(partNumber);
  const qn = Number(questionNumber);
  const part = getA2DraloListeningTest1Part(pn);
  const item = part?.items?.find((i) => i.questionNumber === qn);
  const transcript = A2_DRALO_LISTENING_TEST1_TRANSCRIPTS[recordingIdFor(pn, qn)];
  if (!item || !transcript) return '';
  const options = item.options.map((o) => `${o.letter}) ${o.text || o.caption}`).join('\n');
  return [
    item.context || part.intro || '',
    `Question ${qn}: ${item.prompt}`,
    `Options:\n${options}`,
    `Recording transcript (heard twice):\n${transcript}`,
  ]
    .filter(Boolean)
    .join('\n\n');
}
