import { A2_RW_DIRECTIONS } from '@/data/a2-key-official-spec';

/**
 * DRALO A2 Reading and Writing — Test 1 only.
 * Original paper. Other exam slots keep the previous sample.
 */
const IMG = '/exam/a2/dralo-reading-test-1';
const GAP = '................';

export function isA2DraloReadingTest1(examSlot) {
  return Number(examSlot) === 1;
}

export function a2ReadingDemoForSlot(examSlot, officialDemo, test1Demo) {
  return isA2DraloReadingTest1(examSlot) ? test1Demo : officialDemo;
}

const PART1_ITEMS = [
  {
    questionNumber: 1,
    stimulusType: 'public_sign',
    imageUrl: `${IMG}/part1-pool.svg`,
    message:
      'RIVERSIDE POOL\nChildren under 12 must swim with an adult.\nNo food in the pool.',
    prompt: '',
    options: [
      { letter: 'A', text: 'Children under 12 can swim on their own.' },
      { letter: 'B', text: 'You may eat a snack next to the water.' },
      { letter: 'C', text: 'Young children need an adult with them in the pool.' },
    ],
    correctLetter: 'C',
  },
  {
    questionNumber: 2,
    stimulusType: 'text_message',
    imageUrl: `${IMG}/part1-message.svg`,
    message:
      "Hi Sam,\nThe cinema is full tonight. Let's watch the film at my house at 7. Bring some snacks!\nAlex",
    prompt: '',
    options: [
      { letter: 'A', text: 'Alex wants Sam to buy tickets at the cinema.' },
      { letter: 'B', text: 'Alex is asking Sam to come to his house this evening.' },
      { letter: 'C', text: 'The film starts at the cinema at 7.' },
    ],
    correctLetter: 'B',
  },
  {
    questionNumber: 3,
    stimulusType: 'notice',
    imageUrl: `${IMG}/part1-library.svg`,
    message:
      'CITY LIBRARY\nPlease return books after three weeks.\nYou can renew them online if you need more time.',
    prompt: '',
    options: [
      { letter: 'A', text: 'You should bring books back after three weeks, or renew them.' },
      { letter: 'B', text: 'You can keep every book for only three days.' },
      { letter: 'C', text: 'The library website is closed.' },
    ],
    correctLetter: 'A',
  },
  {
    questionNumber: 4,
    stimulusType: 'email_note',
    imageUrl: `${IMG}/part1-email.svg`,
    message:
      "Hi Nora,\nThanks for inviting me to your birthday lunch on Sunday. I'll be there at 1, and I'll bring a cake.\nLeo",
    prompt: '',
    options: [
      { letter: 'A', text: 'Leo cannot go to the lunch.' },
      { letter: 'B', text: 'Leo is coming to the lunch and will bring a cake.' },
      { letter: 'C', text: 'The lunch is on Monday at 1.' },
    ],
    correctLetter: 'B',
  },
  {
    questionNumber: 5,
    stimulusType: 'shop_sign',
    imageUrl: `${IMG}/part1-cafe.svg`,
    message:
      "OAK CAFE\nToday's soup and a sandwich: £6.\nFree tea with any lunch before 12.",
    prompt: '',
    options: [
      { letter: 'A', text: 'Tea is free all afternoon.' },
      { letter: 'B', text: 'A sandwich costs £6 and the soup is extra.' },
      { letter: 'C', text: 'If you buy lunch before midday, the tea is free.' },
    ],
    correctLetter: 'C',
  },
  {
    questionNumber: 6,
    stimulusType: 'public_sign',
    imageUrl: `${IMG}/part1-station.svg`,
    message:
      'NORTH STATION\nThe 4.30 train to Bristol is late.\nIt will leave at 4.50 from platform 2.',
    prompt: '',
    options: [
      { letter: 'A', text: 'The Bristol train is not leaving at 4.30.' },
      { letter: 'B', text: 'Passengers should go to platform 4.' },
      { letter: 'C', text: 'The train to Bristol is cancelled.' },
    ],
    correctLetter: 'A',
  },
];

export const A2_DRALO_TEST1_PART1 = {
  directions: `Part 1\n\n${A2_RW_DIRECTIONS[1]}`,
  example: {
    stimulusType: 'public_sign',
    imageUrl: `${IMG}/part1-example.svg`,
    body: 'SPORTS CENTRE\nClosed on Mondays.\nOpen Tuesday to Sunday, 9 a.m. to 8 p.m.',
    options: [
      'A) The sports centre is open every day.',
      'B) You cannot use the sports centre on Monday.',
      'C) The sports centre closes at 9 a.m.',
    ],
    answer: 'B',
  },
  items: PART1_ITEMS,
};

export function getA2DraloTest1Part1Respuestas() {
  const rows = [];
  for (const item of PART1_ITEMS) {
    for (const opt of item.options) {
      rows.push({
        respuesta: `${item.questionNumber} ${opt.letter}) ${opt.text}`,
        correcta: opt.letter === item.correctLetter,
      });
    }
  }
  return rows;
}

const MAYA =
  'On Saturday morning I go to the market with my grandmother. We buy fruit and bread. I do not like sport, so I never play football. On Saturday afternoon I am tired and I sleep at home. In the evening I play the guitar in my bedroom. On Sunday I cook pasta for my family. I love cooking, and I do not have a job at the weekend.';

const OWEN =
  'On Saturday morning I visit my cousin in another town. I go there by train. On Saturday afternoon I play football with my team in the park. I do not like cooking or shopping. On Sunday morning I ride my bike to the lake. After that I have lunch in a café.';

const PRIYA =
  'I work at a pet shop on Saturday morning. I like animals very much. On Saturday evening I go to the cinema with my sister. I do not play football. On Sunday I get up late, and in the afternoon I help at an animal shelter for two hours.';

export const A2_DRALO_TEST1_PART2 = {
  directions: `Part 2\n\n${A2_RW_DIRECTIONS[2]}`,
  passageText: `Weekend plans\n\nA) Maya\n${MAYA}\n\nB) Owen\n${OWEN}\n\nC) Priya\n${PRIYA}`,
  profilePhotos: [`${IMG}/part2-maya.svg`, `${IMG}/part2-owen.svg`, `${IMG}/part2-priya.svg`],
  items: [
    { questionNumber: 7, prompt: 'Who plays football with a team?', correctLetter: 'B' },
    { questionNumber: 8, prompt: 'Who works in a shop on Saturday morning?', correctLetter: 'C' },
    { questionNumber: 9, prompt: 'Who goes to the market with a family member?', correctLetter: 'A' },
    { questionNumber: 10, prompt: 'Who travels by train at the weekend?', correctLetter: 'B' },
    { questionNumber: 11, prompt: 'Who goes to the cinema?', correctLetter: 'C' },
    { questionNumber: 12, prompt: 'Who cooks a meal for their family?', correctLetter: 'A' },
    { questionNumber: 13, prompt: 'Who sleeps at home on Saturday afternoon?', correctLetter: 'A' },
  ],
};

const SHELTER = [
  'Last month, sixteen-year-old Luca started helping at a small animal shelter every weekend. His friend Nora already worked there, and she asked him to come.',
  'On his first Saturday, Luca arrived at nine o\'clock. He was nervous because he had never looked after dogs before. Nora showed him how to give them water and take them for a short walk.',
  'At eleven, a family came to meet a young dog called Pip. Luca sat on the floor and played with Pip while the family watched. The little dog was friendly, and the family decided to take him home.',
  'On Sunday, Luca cleaned the cats\' room. It was hard work, but he enjoyed it. Before he left, the manager, Mrs Cole, said, "You were very kind to the animals. Can you come again next weekend?" Luca smiled and said yes.',
];

export const A2_DRALO_TEST1_PART3 = {
  directions: `Part 3\n\n${A2_RW_DIRECTIONS[3]}`,
  passageTitle: 'A Weekend at the Animal Shelter',
  passageParagraphs: SHELTER,
  passageText: ['A Weekend at the Animal Shelter', ...SHELTER].join('\n\n'),
  photoUrl: `${IMG}/part3-shelter.svg`,
  items: [
    {
      questionNumber: 14,
      prompt: 'Why did Luca start helping at the shelter?',
      options: [
        { letter: 'A', text: 'He saw a notice in the street.' },
        { letter: 'B', text: 'A friend invited him.' },
        { letter: 'C', text: 'His family had too many pets.' },
      ],
      correctLetter: 'B',
    },
    {
      questionNumber: 15,
      prompt: 'What time did Luca arrive on Saturday?',
      options: [
        { letter: 'A', text: 'At nine o\'clock.' },
        { letter: 'B', text: 'At eleven o\'clock.' },
        { letter: 'C', text: 'On Sunday morning.' },
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 16,
      prompt: 'What happened to Pip?',
      options: [
        { letter: 'A', text: 'He stayed at the shelter.' },
        { letter: 'B', text: 'Nora took him to her house.' },
        { letter: 'C', text: 'A family took him home.' },
      ],
      correctLetter: 'C',
    },
    {
      questionNumber: 17,
      prompt: 'What did Luca do on Sunday?',
      options: [
        { letter: 'A', text: 'He cleaned the cats\' room.' },
        { letter: 'B', text: 'He walked every dog again.' },
        { letter: 'C', text: 'He started a job in a shop.' },
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 18,
      prompt: 'At the end of the weekend, Luca',
      options: [
        { letter: 'A', text: 'decided not to return.' },
        { letter: 'B', text: 'took Pip to his house.' },
        { letter: 'C', text: 'agreed to help again next weekend.' },
      ],
      correctLetter: 'C',
    },
  ],
};

const ICE_1 = `Ice cream is a cold, sweet food. People in many countries love it, especially when the weather is (19) ${GAP}.`;
const ICE_2 = `A long time ago, it was difficult to keep food cold, so ice cream was a special treat. Most families could not (20) ${GAP} it every day.`;
const ICE_3 = `Now you can find ice cream in shops and cafés. There are many flavours. Chocolate is a very (21) ${GAP} flavour, and fruit flavours are popular too.`;
const ICE_4 = `Eating ice cream is a nice way to (22) ${GAP} cool on a hot afternoon. It is better to eat it slowly, because very cold food can (23) ${GAP} your teeth.`;
const ICE_5 = `Many people also make ice cream at home. It does not take long, and it is fun to (24) ${GAP} a new flavour with your friends.`;

export const A2_DRALO_TEST1_PART4 = {
  directions: `Part 4\n\n${A2_RW_DIRECTIONS[4]}`,
  passageTitle: 'The History of Ice Cream',
  passageParagraphs: [ICE_1, ICE_2, ICE_3, ICE_4, ICE_5],
  passageText: ['The History of Ice Cream', ICE_1, ICE_2, ICE_3, ICE_4, ICE_5].join('\n\n'),
  items: [
    {
      questionNumber: 19,
      options: [
        { letter: 'A', text: 'hot' },
        { letter: 'B', text: 'cold' },
        { letter: 'C', text: 'wet' },
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 20,
      options: [
        { letter: 'A', text: 'sell' },
        { letter: 'B', text: 'buy' },
        { letter: 'C', text: 'cook' },
      ],
      correctLetter: 'B',
    },
    {
      questionNumber: 21,
      options: [
        { letter: 'A', text: 'angry' },
        { letter: 'B', text: 'empty' },
        { letter: 'C', text: 'common' },
      ],
      correctLetter: 'C',
    },
    {
      questionNumber: 22,
      options: [
        { letter: 'A', text: 'become' },
        { letter: 'B', text: 'stay' },
        { letter: 'C', text: 'leave' },
      ],
      correctLetter: 'B',
    },
    {
      questionNumber: 23,
      options: [
        { letter: 'A', text: 'hurt' },
        { letter: 'B', text: 'help' },
        { letter: 'C', text: 'wash' },
      ],
      correctLetter: 'A',
    },
    {
      questionNumber: 24,
      options: [
        { letter: 'A', text: 'drive' },
        { letter: 'B', text: 'wear' },
        { letter: 'C', text: 'share' },
      ],
      correctLetter: 'C',
    },
  ],
};

const BEACH = [
  `Hi Sam,`,
  `I hope (0) ${GAP} are well. Yesterday I went to the beach (25) ${GAP} my friends. The weather was sunny and the sea was warm.`,
  `We played football (26) ${GAP} the sand and then we had (27) ${GAP} picnic. I forgot my hat, so I borrowed one (28) ${GAP} Mia.`,
  `In the afternoon we were tired (29) ${GAP} happy. Next time, you should come (30) ${GAP} us!`,
  'See you soon,',
  'Alex',
];

export const A2_DRALO_TEST1_PART5 = {
  directions: `Part 5\n\n${A2_RW_DIRECTIONS[5]}`,
  email: {
    fromLabel: 'From:',
    toLabel: 'To:',
    from: 'Alex',
    to: 'Sam',
  },
  example: { number: 0, answer: 'you' },
  bodyParagraphs: BEACH,
  bodyText: BEACH.join('\n\n'),
  gapNumbers: [25, 26, 27, 28, 29, 30],
  answers: {
    25: ['with'],
    26: ['on'],
    27: ['a'],
    28: ['from'],
    29: ['but', 'and'],
    30: ['with'],
  },
};

export const A2_DRALO_TEST1_PART6 = {
  partTitle: 'Part 6',
  questionLabel: 'Question 31',
  scenario:
    'Your friend Jamie wants to visit your city next Saturday.\nWrite an email to Jamie.',
  bulletsIntro: 'In your email:',
  bullets: [
    'say where you want to meet Jamie',
    'say what you would like to do together',
    'say what Jamie should bring',
  ],
  pictures: [],
  wordCountNote: 'Write 25 words or more.',
  answerSheetNote: '',
  wordMin: 25,
  wordMax: 80,
  modelAnswer:
    'Hi Jamie, Let\'s meet at the station at 11 on Saturday. We can walk by the river and have lunch in the park. Please bring a jacket and some water. See you soon!',
  scoringGuide:
    'A good email tells Jamie a meeting place, an activity to do together, and something to bring. It should be at least 25 words and sound like a message to a friend.',
};

export const A2_DRALO_TEST1_PART7 = {
  partTitle: 'Part 7',
  questionLabel: 'Question 32',
  scenario: 'Look at the three pictures.\nWrite the story shown in the pictures.',
  bulletsIntro: '',
  bullets: [],
  pictures: [
    { src: `${IMG}/part7-1.svg` },
    { src: `${IMG}/part7-2.svg` },
    { src: `${IMG}/part7-3.svg` },
  ],
  wordCountNote: 'Write 35 words or more.',
  answerSheetNote: '',
  wordMin: 35,
  wordMax: 100,
  modelAnswer:
    'Mia was walking in the park when she saw a small dog alone by a bench. She read the name on its collar and phoned the owner. The owner arrived, took the dog, and everyone was happy.',
  scoringGuide:
    'The three pictures show one girl in a yellow jacket. First she finds a small brown dog alone by a bench in a park. Then she looks at the dog\'s collar and phones someone. Finally the owner arrives and the dog goes back to him. A good story tells this sequence in the past and uses at least 35 words. Do not show this guide to the student.',
};
