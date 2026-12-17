/**
 * DRALO A2 Key Listening Test 1 — recording scripts (speakers, voices, dialogues).
 * Questions, options and answers live in src/data/a2DraloListeningTest1.js;
 * the narrator reads the question lines from there.
 */

const DELIVERY = [
  'Accent: natural British English from the south of England, with British pronunciation of every word.',
  'Delivery: relaxed and conversational, like a real person in a real situation, with natural intonation, rhythm and feeling. Never robotic, never flat, never over-acted.',
  'Pace: slow and clear, about 125 words per minute, because the listeners are elementary (A2) learners of English. Make short natural pauses at commas and full stops. Keep this slow pace even when the character is happy or surprised.',
  'Say exactly the words written, clearly and completely, to the very last word. Do not add, repeat or leave out any words, and say "going to" in full (never "gonna").',
].join(' ');

const NARRATOR_DELIVERY = [
  'Accent: natural British English (standard southern English).',
  'Role: the narrator of an English listening exam. Calm, friendly and neutral, like a radio presenter.',
  'Pace: slow and very clear, with a short pause after each sentence.',
  'Say exactly the words written. Do not add, repeat or leave out any words.',
].join(' ');

/** Voices: gpt-4o-mini-tts. Each conversation pairs two clearly different voices. */
export const SPEAKERS = {
  narrator: { voice: 'ballad', instructions: NARRATOR_DELIVERY },

  tom: { voice: 'ash', persona: 'Tom, a friendly 15-year-old boy chatting with a school friend.' },
  emma: { voice: 'coral', persona: 'Emma, a friendly 15-year-old girl who is looking forward to a concert.' },

  lily: { voice: 'coral', persona: 'Lily, a 12-year-old girl talking to her dad at breakfast.' },
  lilyDad: { voice: 'cedar', persona: "Lily's dad, a kind, calm man in his forties who speaks slowly." },

  samMum: { voice: 'marin', persona: "Sam's mum, a warm woman in her forties, shopping for clothes with her son." },
  sam: { voice: 'fable', persona: 'Sam, a 13-year-old British boy from London shopping for a T-shirt with his mum. A bit fussy, then happy.' },

  mrsHall: { voice: 'sage', persona: "Mrs Hall, a kind, patient teacher checking a student's bag before a school trip." },
  ben: { voice: 'ash', persona: 'Ben, a 12-year-old boy talking to his teacher. Confident at first, then worried when he remembers something.' },

  jack: { voice: 'fable', persona: 'Jack, a hungry 12-year-old boy asking his mum about dinner.' },
  jackMum: { voice: 'marin', persona: "Jack's mum, a warm, slightly tired woman in her forties, at home after work." },

  mrsWilson: {
    voice: 'marin',
    persona:
      'Mrs Wilson, a friendly, organised school teacher giving information about a class trip to her students. Speak clearly, like a teacher giving important information.',
  },

  amy: { voice: 'coral', persona: 'Amy, a friendly 15-year-old girl who is happy to see her friend again.' },
  josh: { voice: 'cedar', persona: 'Josh, a friendly 16-year-old boy calmly telling his friend about his holiday.' },

  zoe: { voice: 'coral', persona: 'Zoe, a 15-year-old girl telling her friend about a film she saw.' },
  filmBoy: { voice: 'ash', persona: 'A 15-year-old boy chatting with his friend Zoe.' },
  maxDad: { voice: 'cedar', persona: 'A friendly, relaxed father leaving a slow, clear phone message for his teenage son, Max.' },
  homeworkTeacher: { voice: 'sage', persona: 'A friendly school teacher talking to her class at the end of the lesson on Friday.' },
  cafeBoy: { voice: 'fable', persona: 'A 16-year-old boy chatting with a friend about a new café.' },
  cafeGirl: { voice: 'marin', persona: 'A 16-year-old girl chatting with a friend about a new café.' },
  announcer: { voice: 'cedar', persona: 'A cheerful shop assistant making a slow, clear announcement to customers in a sports shop.' },

  ella: { voice: 'coral', persona: 'Ella, a happy 13-year-old girl talking to her dad about the school summer fair.' },
  ellaDad: { voice: 'cedar', persona: "Ella's dad, a relaxed, funny man in his forties." },
};

export function speakerInstructions(speakerId) {
  const s = SPEAKERS[speakerId];
  if (!s) throw new Error(`Unknown speaker: ${speakerId}`);
  if (s.instructions) return s.instructions;
  return `Role: ${s.persona} ${DELIVERY}`;
}

/** Dialogues and monologues: [speakerId, text]. Spelled letters are written with full stops. */
export const RECORDINGS = {
  p1q1: [
    ['tom', 'Hi, Emma. Are you still going to the concert on Saturday?'],
    ['emma', "Yes, I can't wait! I wanted to go on my bike, but it's a long way, and the concert finishes really late."],
    ['tom', 'What about the bus? The number twelve stops right outside.'],
    ['emma', "I know, but the last bus leaves at ten, and the concert doesn't finish until eleven. So my dad's going to drive me there. We can take you too, if you like."],
    ['tom', "Really? Thanks, Emma. That's great!"],
  ],
  p1q2: [
    ['lily', 'Dad, is my swimming lesson at half past four today, like every week?'],
    ['lilyDad', 'Not today, Lily. Your teacher sent me a message this morning. The lesson starts at a quarter past four.'],
    ['lily', 'A quarter past four? But school finishes at four o’clock!'],
    ['lilyDad', "Don't worry. I'll wait for you outside school with your swimming bag, and we can go straight to the pool."],
    ['lily', 'OK. Thanks, Dad.'],
  ],
  p1q3: [
    ['samMum', "Look, Sam. This T-shirt with stripes is nice, and it isn't expensive."],
    ['sam', "Hmm. I've already got two T-shirts with stripes, Mum."],
    ['samMum', 'OK. What about this blue one? It’s really cheap.'],
    ['sam', "It's a bit boring. I really like this red one, with the big star on the front."],
    ['samMum', "Eighteen pounds! Well, it is your birthday next week. OK, let's get it."],
    ['sam', 'Thanks, Mum!'],
  ],
  p1q4: [
    ['mrsHall', 'Right, Ben. Have you got everything for the school trip? What about your lunch?'],
    ['ben', 'Yes, Mrs Hall. My lunch box is in my bag.'],
    ['mrsHall', 'Good. And it might rain this afternoon, so you need a coat.'],
    ['ben', "I'm wearing it. Look!"],
    ['mrsHall', "Great. And your swimming things? We're going to the pool after lunch, remember."],
    ['ben', 'Oh no! My towel and my goggles are on my bed at home!'],
    ['mrsHall', "Don't worry, Ben. You can borrow some at the pool."],
  ],
  p1q5: [
    ['jack', "Mum, what's for dinner tonight? Can we have pizza?"],
    ['jackMum', "Pizza again? We had pizza on Friday! I'm going to cook chicken."],
    ['jack', "Chicken's OK, but it takes a long time, and I'm really hungry."],
    ['jackMum', "That's true. And Dad's coming home late tonight. All right, I'll make spaghetti. It's quick."],
    ['jack', 'Spaghetti! Great!'],
  ],

  p2: [
    ['mrsWilson', 'Good morning, everyone. Please listen carefully, because I want to tell you about our class trip to Greenwood Wildlife Park.'],
    ['mrsWilson', "Last year, we went on a Tuesday, but the park is very busy on Tuesdays now. So this year, we're going on Thursday."],
    ['mrsWilson', "Please meet in the school car park. Don't be late! The bus leaves at a quarter past eight. That's eight fifteen. So please be in the car park at eight o’clock. We'll be back at school at about half past four."],
    ['mrsWilson', "When we arrive, our first activity is very exciting. You're going to help feed the penguins! After that, you can see the lions and the giraffes, and at lunchtime, we'll visit the monkeys."],
    ['mrsWilson', "The trip costs fourteen pounds. That's for the bus and the ticket for the park. I know it was twelve pounds last year, but the bus is more expensive now."],
    ['mrsWilson', "Please give your money to Mr Barlow before Friday. That's B. A. R. L. O. W. He's the new science teacher, and he's coming with us on the trip."],
    ['mrsWilson', "You don't need to bring any lunch, because the park café is giving everyone a sandwich and a drink. But please bring a hat. It's going to be hot and sunny, and we'll be outside all day."],
    ['mrsWilson', 'OK. Does anyone have any questions?'],
  ],

  p3: [
    ['amy', 'Hi, Josh! Welcome back! How was Scotland?'],
    ['josh', 'Hi, Amy. It was brilliant, thanks.'],
    ['amy', 'Did you stay in a hotel?'],
    ['josh', "No. We wanted to go camping at first, but my dad said it was too cold for a tent. So we stayed with my uncle. He's got a big old house next to a lake."],
    ['amy', 'Lucky you! So was it really cold?'],
    ['josh', "Not really. It was quite windy on the first day, and everyone said it was going to rain all week. But it didn't! It was sunny almost every day."],
    ['amy', "Really? That's lucky! It rains a lot in Scotland."],
    ['josh', 'I know! We did lots of things. We cycled round the lake, and we climbed a small mountain. That was really hard work! But the best day was the boat trip. We saw dolphins next to the boat! I’ll never forget it.'],
    ['amy', "Dolphins! That's amazing."],
    ['josh', "Oh, and I've got something for you. I wanted to send you a postcard, but I forgot. Sorry! And I wanted to buy you a scarf, but they were really expensive. So I got you this book about Scottish castles. You love castles, don't you?"],
    ['amy', 'I do! Thank you, Josh. So, are you going to go back to Scotland next summer?'],
    ['josh', "Maybe one day. But next summer, I want to go to Ireland with my cousins. They want to go sailing there, but I'd like to go walking."],
    ['amy', 'That sounds great.'],
  ],

  p4q16: [
    ['filmBoy', 'Did you see that new film at the weekend, Zoe? The one about the space station?'],
    ['zoe', 'Yes, I went with my brother on Saturday.'],
    ['filmBoy', "Was it good? I heard the actors aren't very famous."],
    ['zoe', "No, they aren't, but they were OK. And the story was a bit silly. But the music was fantastic! I listened to it on my phone all day on Sunday."],
    ['filmBoy', "Maybe I'll go and see it, then."],
  ],
  p4q17: [
    ['maxDad', "Hi, Max, it's Dad. I'm still at work, but don't worry, I'll be home at six, as usual."],
    ['maxDad', "Listen, we haven't got any milk, and we need some for breakfast tomorrow. Can you get some from the shop on your way home from football? There's some money on the kitchen table."],
    ['maxDad', "Oh, and we're still having dinner at Grandma's tonight, so don't be late. Thanks. See you later!"],
  ],
  p4q18: [
    ['homeworkTeacher', "OK, everyone, before you go, here's your homework. On Monday, we're going to read a new story together in class, so you don't need to read anything this weekend. And you wrote about your weekend last week, so not that again! This time, I'd like you to learn the ten new words on page forty. There's a short test on Monday morning. Have a good weekend, everyone!"],
  ],
  p4q19: [
    ['cafeBoy', 'Have you been to the new café in the High Street yet?'],
    ['cafeGirl', 'Yes, I went with my sister on Wednesday. The chocolate cake was amazing!'],
    ['cafeBoy', "I know! I had the lemon cake. It was the best cake I've ever had."],
    ['cafeGirl', "But it wasn't cheap, was it? Six pounds for one piece!"],
    ['cafeBoy', "Really? I didn't think it was expensive. But it was very noisy."],
    ['cafeGirl', 'Was it? It was quiet when we were there.'],
  ],
  p4q20: [
    ['announcer', "Good morning, shoppers, and welcome to Sports World. Today only, all our tennis rackets are half price! You can find them on the first floor, next to the football shirts. And don't forget, our new running shoes are now in the shop. They're on the ground floor, near the main door. Sports World is open until eight o’clock this evening. Thank you for shopping with us."],
  ],

  p5: [
    ['ellaDad', 'So, Ella, what are you doing at the summer fair on Saturday?'],
    ['ella', "I'm helping with the cakes. We're making forty chocolate cakes!"],
    ['ellaDad', 'Forty! Wow. What about your friends? Is Jack helping too?'],
    ['ella', "Yes. Jack wanted to sell his old toys, but there are already lots of toys. So he's going to help with the games. He's doing the one where you throw balls at bottles."],
    ['ellaDad', 'That sounds fun. And Holly?'],
    ['ella', "Well, Holly loves reading, so we all thought she wanted to sell books. But she's going to sell drinks, like lemonade and orange juice. She says it's going to be really hot."],
    ['ellaDad', 'Good idea. And what about your teacher, Mr Green?'],
    ['ella', "He plays in a band, you know! But he isn't doing the music this year. He's bringing plants from his garden. He's got lots of tomatoes and flowers."],
    ['ellaDad', 'Lovely. I might buy some. Is Grandma coming?'],
    ['ella', "Yes! She's going to sell clothes. She's got lots of old dresses and coats, and some of them are really beautiful."],
    ['ellaDad', "Ha! I hope she doesn't sell my old jacket! So who's doing the music, then?"],
    ['ella', "Adam! He's bringing his guitar, and he's going to play songs all afternoon."],
    ['ellaDad', "Great. It's going to be a busy day!"],
  ],
};

/**
 * Words the transcription must contain for each recording (answers and key distractors).
 * Checked on the generated audio, normalised (numbers as words, no punctuation).
 */
export const MUST_HEAR = {
  p1q1: ['bike', 'bus', 'drive'],
  p1q2: ['half past four', 'quarter past four', 'four oclock'],
  p1q3: ['stripes', 'blue', 'red', 'star', 'eighteen pounds'],
  p1q4: ['lunch box', 'coat', 'towel', 'goggles'],
  p1q5: ['pizza', 'chicken', 'spaghetti'],
  p2: ['tuesday', 'thursday', 'quarter past eight', 'eight oclock', 'penguins', 'fourteen pounds', 'twelve pounds', 'barlow', 'hat'],
  p3: ['hotel', 'uncle', 'windy', 'sunny', 'boat trip', 'dolphins', 'postcard', 'scarf', 'book', 'ireland', 'sailing'],
  p4q16: ['actors', 'story', 'music'],
  p4q17: ['milk', 'money', 'grandmas'],
  p4q18: ['story', 'weekend', 'ten new words', 'page forty'],
  p4q19: ['chocolate cake', 'lemon cake', 'six pounds', 'noisy'],
  p4q20: ['tennis rackets', 'half price', 'football shirts', 'running shoes'],
  p5: ['cakes', 'toys', 'games', 'reading', 'drinks', 'band', 'plants', 'clothes', 'guitar'],
};

/** Pauses (seconds) — Cambridge A2 Key rubric timings. */
export const TIMING = {
  afterPartTitle: 1,
  afterRubric: 1.2,
  readQuestions: { 9: 10, 10: 20, 12: 15 },
  lookAtPart1Question: 5,
  afterQuestionLine: 3,
  readPart4Options: 4,
  afterRecording: 2.5,
  afterListenAgain: 1.2,
  betweenQuestions: 5,
  beforeEnd: 4,
  betweenTurns: [0.34, 0.42, 0.3, 0.46, 0.38],
  betweenMonologueParagraphs: 0.75,
};
