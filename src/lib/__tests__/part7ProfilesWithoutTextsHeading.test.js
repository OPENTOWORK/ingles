import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractPart7ProfilesBlock,
  extractPart7PromptStemBlob,
  extractTextoBloque,
  parsePart7NumberedStems,
  parsePart7PeopleProfiles,
} from '../../utils/b2ExamTextBlocks.js';
import { buildReadingSyntheticMcqGroups } from '../../utils/b2ExamPaperShared.js';

const paper = `Read the article. For questions 43–52, choose from the people (A–D).

Which person…?
43 discovered that the most useful part of a visit happened before most tourists arrived?
44 admits that they had misunderstood the amount of skill involved?
52 says the experience changed the questions they now ask when travelling?

A – Maya, food-tour participant
I had booked a food tour, but the guide asked whether I would mind meeting at 5.30 a.m. instead.

B – Daniel, neighbourhood bakery class
Bread seemed simple to me: flour, water, yeast, heat.

C – Priya, fishing co-operative visit
I expected a demonstration.

D – Owen, family Sunday lunch
A friend invited me to his aunt's house.`;

const answers = [43, 44, 52].flatMap((number) => ['A', 'B', 'C', 'D'].map((letter) => ({
  respuesta: `${number} ${letter}`,
  correcta: letter === 'A',
})));

test('reads Part 7 speakers when the paper has no Texts heading', () => {
  const profiles = parsePart7PeopleProfiles(extractPart7ProfilesBlock(paper));
  assert.equal(Object.keys(profiles).length, 4);
  assert.equal(profiles.A.label, 'Maya, food-tour participant');
  assert.match(extractTextoBloque(paper, 7, { levelSlug: 'b2' }), /^A – Maya/);
  const stems = parsePart7NumberedStems(extractPart7PromptStemBlob(paper));
  assert.deepEqual(stems.map((stem) => stem.questionNumber), [43, 44, 52]);
  assert.equal(stems.some((stem) => stem.stem.includes('5.30')), false);
});

test('builds four labelled Part 7 options without a Texts heading', () => {
  const groups = buildReadingSyntheticMcqGroups(7, paper, 'question-id', answers);
  assert.equal(groups.length, 3);
  assert.equal(groups[0].options.length, 4);
  assert.match(groups[0].options[0].formattedText, /Maya/);
});
