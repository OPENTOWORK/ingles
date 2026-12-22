import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { GAP_FILL_EXERCISES, getGapFillExercise } from '@/data/trainingGapFillContent';
import {
  filterItemsForTrainingSkill,
  resolveTrainingItemSkill,
  trainingInteractionType,
} from '@/lib/trainingItemSkills';
import {
  NAV_LINKS_BEFORE_DRALO,
  NAV_LINK_TRAINING,
  isNavLinkActive,
} from '@/config/appNavMenu';
import { APP_ROUTES } from '@/config/appRoutes';
import {
  TRAINING_GROUPS,
  TRAINING_PUBLISHED_EXERCISES,
  TRAINING_SKILL_DESCRIPTIONS,
  buildTrainingCatalog,
  groupTrainingLessons,
  locateTrainingSkill,
  moveOpenSkill,
  nextTrainingCatalogExercise,
  nextTrainingExercise,
  trainingExerciseRowLabel,
  parseTrainingSkillQuery,
  trainingCatalogHref,
} from '@/lib/trainingCatalog';
import { isTrainingFreeSample, trainingFreeSample } from '@/lib/trainingGuestSample';

const catalog = buildTrainingCatalog();
const skills = catalog.groups.flatMap((group) => group.skills);

test('the only catalog route is /training/?skill=SKILL_ID', () => {
  assert.equal(trainingCatalogHref('VB'), '/training/?skill=VB');
  assert.equal(trainingCatalogHref('DG'), '/training/?skill=DG');
  assert.equal(trainingCatalogHref('MD'), '/training/');
  assert.equal(trainingCatalogHref('level-1'), '/training/');
  assert.equal(parseTrainingSkillQuery('PR'), 'PR');
  assert.equal(parseTrainingSkillQuery('category'), null);
  assert.equal(parseTrainingSkillQuery('subcategory'), null);
  for (const exercise of TRAINING_PUBLISHED_EXERCISES) {
    assert.equal(exercise.href.includes('category='), false);
    assert.equal(exercise.href.includes('subcategory='), false);
    assert.match(exercise.href, /^\/training\/(?:level-\d+|set\/[a-z0-9-]+)\/\?(?:[a-z]+=[^&]+&)*skill=[A-Z]{2}$/);
  }
  const sources = [
    'src/lib/trainingCatalog.js',
    'src/components/training/TrainingCatalog.js',
    'src/app/training/TrainingHomeClient.js',
  ];
  for (const file of sources) {
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(text.includes('?category='), false);
    assert.equal(text.includes('?subcategory='), false);
  }
});

test('direct skill query reopens that subcategory after reload', () => {
  const verbs = locateTrainingSkill('VB');
  assert.equal(verbs.groupId, 'verbs');
  assert.equal(verbs.skill.skillId, 'VB');
  assert.equal(verbs.skill.availability, 'available');
  assert.equal(locateTrainingSkill('DG').groupId, 'syntax');
  assert.equal(locateTrainingSkill('LN').skill.availability, 'coming_soon');
  assert.equal(locateTrainingSkill('MD'), null);
  assert.equal(locateTrainingSkill(''), null);
});

test('keyboard moves one open subcategory and escape closes it', () => {
  const ids = ['NN', 'PD', 'AD'];
  assert.equal(moveOpenSkill(ids, null, 'ArrowDown'), 'NN');
  assert.equal(moveOpenSkill(ids, 'NN', 'ArrowDown'), 'PD');
  assert.equal(moveOpenSkill(ids, 'PD', 'ArrowUp'), 'NN');
  assert.equal(moveOpenSkill(ids, 'AD', 'Home'), 'NN');
  assert.equal(moveOpenSkill(ids, 'NN', 'End'), 'AD');
  assert.equal(moveOpenSkill(ids, 'PD', 'Escape'), null);
  assert.equal(moveOpenSkill(ids, 'PD', 'Enter'), undefined);
});

test('approved groups and published exercises stay on the confirmed skills', () => {
  assert.deepEqual(
    TRAINING_GROUPS.map((group) => group.title),
    ['Nouns & Modifiers', 'Verbs & Tenses', 'Syntax & B2 Structures', 'Vocabulary & Expressions'],
  );
  assert.equal(TRAINING_GROUPS[1].title, 'Verbs & Tenses');
  const bySkill = Object.fromEntries(skills.map((skill) => [skill.skillId, skill]));
  assert.equal(bySkill.VB.visibleName, 'Verbs & Basic Tenses');
  assert.ok(bySkill.NN.exercises.some((exercise) => exercise.exerciseId === 'pilot-nn-agent-suffixes'));
  assert.ok(bySkill.RS.exercises.some((exercise) => exercise.exerciseId === 'pilot-rs-reporting-passives'));
  assert.equal(TRAINING_PUBLISHED_EXERCISES.some((exercise) => exercise.exerciseId.startsWith('b2-basic-')), false);
  assert.equal(skills.some((skill) => skill.exercises.some((exercise) => exercise.kind === 'tips')), false);
});

test('older gap-fill sets stay available to history but are not the catalog', () => {
  assert.ok(getGapFillExercise('b2', 'use-of-english', 'basico', 1).items.length > 0);
  assert.equal(skills.find((skill) => skill.skillId === 'LN').exercises.length, 0);
  assert.equal(skills.find((skill) => skill.skillId === 'DG').exercises.length, 0);
  assert.equal(skills.find((skill) => skill.skillId === 'PR').exercises.length, 0);
});

test('skills without a PDF exercise stay coming soon', () => {
  const available = skills.filter((skill) => skill.availability === 'available').map((skill) => skill.skillId);
  const soon = skills.filter((skill) => skill.availability === 'coming_soon').map((skill) => skill.skillId);
  for (const skillId of ['NN', 'PD', 'AD', 'QC', 'WH', 'NO', 'VB', 'AX', 'PP', 'TE', 'MO', 'CD', 'PC', 'RS']) {
    assert.ok(available.includes(skillId), skillId);
  }
  assert.deepEqual(soon.sort(), ['CO', 'DG', 'EX', 'LN', 'ME', 'PR', 'PV', 'VP']);
  for (const skill of skills) {
    assert.ok(TRAINING_SKILL_DESCRIPTIONS[skill.skillId]);
    if (skill.availability === 'coming_soon') assert.equal(skill.exercises.length, 0);
  }
});

function basicItems(level) {
  return GAP_FILL_EXERCISES[`b2|use-of-english|basico|${level}`].items;
}

test('the four approved tense sets are Present Perfect and Past Tenses', () => {
  for (const level of [3, 4, 7, 8]) {
    const core = basicItems(level).filter((item) => /-q\d+$/.test(item.itemId || item.id));
    assert.ok(core.length > 0);
    for (const item of core) assert.equal(resolveTrainingItemSkill(item).skillId, 'PP');
  }
});

test('a mixed set keeps each item skill and can be opened from more than one skill', () => {
  const combining = basicItems(24);
  const context = { exerciseId: 'b2-basic-24', topic: 'Sentence combining' };
  assert.equal(resolveTrainingItemSkill(combining.find((item) => item.itemId === 'b2-basic-24-q01'), context).skillId, 'WH');
  assert.equal(resolveTrainingItemSkill(combining.find((item) => item.itemId === 'b2-basic-24-q02'), context).skillId, 'LN');
  assert.equal(resolveTrainingItemSkill(combining.find((item) => item.itemId === 'b2-basic-24-q06'), context).skillId, 'LN');
  const asWh = filterItemsForTrainingSkill(combining, 'WH', context);
  const asLn = filterItemsForTrainingSkill(combining, 'LN', context);
  assert.ok(asWh.some((item) => item.itemId === 'b2-basic-24-q01'));
  assert.equal(asWh.some((item) => item.itemId === 'b2-basic-24-q02'), false);
  assert.equal(asLn.length, 0);
  assert.equal(skills.find((skill) => skill.skillId === 'WH').exercises.some((exercise) => exercise.exerciseId === 'b2-basic-24'), false);
  assert.equal(skills.find((skill) => skill.skillId === 'LN').exercises.length, 0);
});

test('informal rewriting is classified item by item', () => {
  const rewriting = basicItems(25);
  const context = { exerciseId: 'b2-basic-25', topic: 'Informal rewriting' };
  assert.equal(resolveTrainingItemSkill(rewriting.find((item) => item.itemId === 'b2-basic-25-q01'), context).skillId, 'VB');
  assert.equal(resolveTrainingItemSkill(rewriting.find((item) => item.itemId === 'b2-basic-25-q09'), context).skillId, 'ME');
  assert.equal(resolveTrainingItemSkill(rewriting.find((item) => item.itemId === 'b2-basic-25-q05'), context).skillId, 'NN');
  assert.equal(resolveTrainingItemSkill(rewriting.find((item) => item.itemId === 'b2-basic-25-q07'), context).skillId, 'VP');
  const asVb = filterItemsForTrainingSkill(rewriting, 'VB', context);
  const asVp = filterItemsForTrainingSkill(rewriting, 'VP', context);
  assert.ok(asVb.some((item) => item.itemId === 'b2-basic-25-q01'));
  assert.equal(asVb.some((item) => item.itemId === 'b2-basic-25-q07'), false);
  assert.equal(asVp.length, 0);
  assert.equal(asVb.some((item) => item.itemId === 'b2-basic-25-q05'), false);
  const asNn = filterItemsForTrainingSkill(rewriting, 'NN', context);
  assert.ok(asNn.some((item) => item.itemId === 'b2-basic-25-q05'));
  assert.equal(asNn.some((item) => item.itemId === 'b2-basic-25-q01'), false);
  assert.equal(asVb.some((item) => item.itemId === 'b2-basic-25-q09'), false);
});

test('the interaction type does not decide the linguistic skill', () => {
  const gap = {
    itemId: 'sample-gap',
    tag: 'present_simple_choice',
    type: 'gap',
    why: 'A timetable takes the present simple.',
  };
  const choice = {
    itemId: 'sample-choice',
    errorTag: 'present_simple_choice',
    format: 'mcq',
    explanation: 'A timetable takes the present simple.',
  };
  assert.equal(resolveTrainingItemSkill(gap).skillId, 'VB');
  assert.equal(resolveTrainingItemSkill(choice).skillId, 'VB');
  assert.equal(trainingInteractionType(gap), 'gap');
  assert.equal(trainingInteractionType(choice), 'mcq');
  assert.equal(resolveTrainingItemSkill({ itemId: 'level-12' }).skillId, null);
});

test('Next follows catalogue order inside every published topic', () => {
  let topics = 0;
  let withSuccessor = 0;
  let lastExercises = 0;
  for (const skill of skills) {
    if (skill.availability !== 'available') {
      assert.equal(skill.exercises.length, 0, skill.skillId);
      continue;
    }
    const lessons = groupTrainingLessons(skill.exercises);
    assert.ok(lessons.length > 0, skill.skillId);
    for (const lesson of lessons) {
      topics += 1;
      assert.ok(lesson.exercises.length > 0, lesson.title);
      lesson.exercises.forEach((exercise, index) => {
        const successor = lesson.exercises[index + 1] || null;
        const next = nextTrainingCatalogExercise(skill.skillId, exercise.exerciseId);
        if (successor) {
          withSuccessor += 1;
          assert.equal(next?.exerciseId, successor.exerciseId, exercise.exerciseId);
          assert.equal(next.href, successor.href, exercise.exerciseId);
          assert.equal(next.lessonCode, exercise.lessonCode, exercise.exerciseId);
        } else {
          lastExercises += 1;
          assert.equal(next, null, exercise.exerciseId);
          assert.equal(nextTrainingExercise(skill.skillId, exercise.exerciseId), null, exercise.exerciseId);
        }
      });
    }
  }
  assert.equal(topics, 63);
  assert.equal(withSuccessor, 190);
  assert.equal(lastExercises, 63);
});

test('Next follows the catalog order inside the same lesson', () => {
  const nn = skills.find((skill) => skill.skillId === 'NN');
  const heroes = nn.exercises.find((exercise) => exercise.exerciseId === 'pilot-nn-agent-suffixes');
  const heroesIndex = nn.exercises.indexOf(heroes);
  assert.equal(heroes.lessonCode, 'A.1.1.1.1');
  assert.equal(nn.exercises[heroesIndex - 1].exerciseId, 'pdf-nn-a-1-1-1-1-exercise3');
  assert.equal(nextTrainingExercise('NN', 'pdf-nn-a-1-1-1-1-exercise2'), nn.exercises[heroesIndex - 1].href);
  assert.equal(nextTrainingExercise('NN', 'pdf-nn-a-1-1-1-1-exercise3'), heroes.href);
  assert.equal(nextTrainingExercise('NN', heroes.exerciseId), null);
  assert.equal(nn.exercises[heroesIndex + 1].lessonCode !== heroes.lessonCode, true);
  assert.equal(nextTrainingExercise('NN', nn.exercises.at(-1).exerciseId), null);
  const rs = skills.find((skill) => skill.skillId === 'RS');
  const passive = rs.exercises.find((exercise) => exercise.exerciseId === 'pilot-rs-reporting-passives');
  const reporting = groupTrainingLessons(rs.exercises).find((lesson) => lesson.key === 'A.3.4.4');
  assert.deepEqual(reporting.exercises.map((exercise) => exercise.exerciseId), [
    'pdf-rs-a-3-4-4-set1',
    'pdf-rs-a-3-4-4-set2',
    'pdf-rs-a-3-4-4-set3',
    'pdf-rs-a-3-4-4-set4',
    'pilot-rs-reporting-passives',
  ]);
  assert.deepEqual(
    reporting.exercises.map((exercise) => trainingExerciseRowLabel(exercise)),
    ['Exercise 1', 'Exercise 2', 'Exercise 3', 'Exercise 4', 'Exercise 5'],
  );
  assert.equal(passive.href, '/training/set/pilot-rs-reporting-passives/?skill=RS');
  assert.equal(nextTrainingExercise('RS', 'pdf-rs-a-3-4-4-set4'), passive.href);
  assert.equal(rs.exercises.at(-1).exerciseId, passive.exerciseId);
  assert.equal(nextTrainingExercise('RS', 'pilot-rs-reporting-passives'), null);
  const visible = skills.reduce((sum, skill) => sum + skill.exercises.length, 0);
  assert.equal(visible, TRAINING_PUBLISHED_EXERCISES.length);
});

test('each subcategory has one fixed free sample', () => {
  const seen = new Set();
  for (const group of catalog.groups) {
    for (const skill of group.skills) {
      if (skill.availability !== 'available') {
        assert.equal(trainingFreeSample(skill.skillId), null);
        continue;
      }
      const sample = trainingFreeSample(skill.skillId);
      assert.equal(sample.exerciseId, skill.exercises[0].exerciseId);
      assert.equal(isTrainingFreeSample(skill.skillId, sample.exerciseId), true);
      assert.equal(isTrainingFreeSample(skill.skillId, skill.exercises[1]?.exerciseId), false);
      assert.equal(seen.has(sample.exerciseId), false);
      seen.add(sample.exerciseId);
    }
  }
  assert.equal(isTrainingFreeSample('NN', 'pilot-nn-agent-suffixes'), false);
  assert.equal(trainingFreeSample('NN').exerciseId, 'pdf-nn-a-1-1-1-1-exercise1');
});

test('exercises are grouped by the PDF lesson and keep that lesson number', () => {
  const nn = skills.find((skill) => skill.skillId === 'NN');
  const lessons = groupTrainingLessons(nn.exercises);
  const suffixes = lessons.find((lesson) => lesson.key === 'A.1.1.1.1');
  const states = lessons.find((lesson) => lesson.title === 'States, Relationships & Collectives');
  const disciplines = lessons.find((lesson) => lesson.title === 'Disciplines, Beliefs & Status');
  assert.equal(suffixes.title, 'Agent, Profession & Human Role Suffixes');
  assert.deepEqual(suffixes.exercises.map((exercise) => exercise.exerciseId), [
    'pdf-nn-a-1-1-1-1-exercise1',
    'pdf-nn-a-1-1-1-1-exercise2',
    'pdf-nn-a-1-1-1-1-exercise3',
    'pilot-nn-agent-suffixes',
  ]);
  assert.equal(trainingExerciseRowLabel(suffixes.exercises[0]), 'Exercise 1');
  assert.equal(trainingExerciseRowLabel(suffixes.exercises[2]), 'Exercise 3');
  assert.equal(trainingExerciseRowLabel(suffixes.exercises[3]), 'Exercise 4');
  assert.deepEqual(
    states.exercises.map((exercise) => trainingExerciseRowLabel(exercise)),
    ['Exercise 1', 'Exercise 2', 'Exercise 3', 'Exercise 4'],
  );
  assert.ok(disciplines.exercises.length > 0);
  assert.equal(lessons.some((lesson) => lesson.exercises.some((exercise) => /Pilot/.test(trainingExerciseRowLabel(exercise)))), false);
  for (const exercise of nn.exercises) {
    assert.match(trainingExerciseRowLabel(exercise), /^Exercise \d+$/, exercise.exerciseId);
  }
  const seen = new Set();
  for (const exercise of nn.exercises) {
    assert.equal(seen.has(exercise.exerciseId), false);
    seen.add(exercise.exerciseId);
  }
});

test('Training is a top-level nav item and does not activate Exam Practice', () => {
  assert.equal(NAV_LINK_TRAINING.label, 'Training');
  assert.equal(NAV_LINK_TRAINING.href, '/training/');
  assert.deepEqual(
    NAV_LINKS_BEFORE_DRALO.map((item) => item.label),
    ['Exam Practice', 'Training', 'Exam Strategies'],
  );
  assert.equal(NAV_LINKS_BEFORE_DRALO[0].menuItems, undefined);
  assert.equal(NAV_LINKS_BEFORE_DRALO[0].href, APP_ROUTES.examPracticeDefaultLevel);
  assert.equal(isNavLinkActive('/training/', '/training', null), true);
  assert.equal(isNavLinkActive('/training/', '/training/level-1', null), true);
  assert.equal(isNavLinkActive(APP_ROUTES.examPracticeDefaultLevel, '/training', null), false);
  assert.equal(isNavLinkActive(APP_ROUTES.examPracticeDefaultLevel, '/training/level-6', null), false);
});
