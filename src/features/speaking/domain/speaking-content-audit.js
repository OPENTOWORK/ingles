import { existsSync } from 'fs';
import path from 'path';
import { listA2DraloSpeakingTest1Recordings } from '@/data/a2DraloSpeakingTest1';
import { B2_LONG_TURN_PHOTO_SETS } from '@/data/b2-speaking-long-turn-photos';
import { getB2Exam6GeneratedPart } from '@/lib/b2Exam6ContentBuilder';
import {
  describeB2LongTurnPrompts,
  isB2Part1Introduction,
  parseB2SpeakingPaper,
  resolveB2SpeakingExaminerReply,
} from '@/features/speaking/domain/b2-speaking-paper';

/** Exam 1 papers already stored in the local update scripts. Not invented. */
export const B2_EXAM1_SPEAKING_PAPERS = {
  15: `You will see two photographs. Compare them and answer the question.

You should speak for about one minute.

Compare the two photographs and say why the people might prefer each way of studying.

Theme: Studying

Photo A: Students studying together in a library.

Photo B: A student studying alone at home.

Follow-up question:
Do you think studying alone or with other people is more effective for most students? Why?`,
  16: `You have 15 seconds to read the task sheet with ideas. Then discuss the topic with your partner for about 2 minutes. Finally, spend about 1 minute trying to reach a decision together.

Central question
How could technology make city life better without creating new problems for residents?

Task prompts
• introduce smart traffic systems to reduce congestion and pollution
• create digital public services for older people and residents who find technology difficult
• use smart lighting and cameras to improve safety in public spaces
• develop apps that let residents report problems such as noise, broken pavements or poor transport
• use real-time environmental data to protect people from pollution and extreme weather

Decision question
Which two ideas would have the biggest positive impact on daily life in the city?`,
  17: `Now, let's discuss some broader questions about technology and city life.

In Part 3, you talked about different ways cities could use technology to improve residents' daily lives. Now I'd like you to discuss this topic in more depth.

1. How has technology changed the way people live in cities?

2. Do you think technology always makes city life better? Why or why not?

3. What problems can appear when cities depend too much on technology?

4. How could technology help make cities safer without affecting people's privacy too much?

5. Do you think cities should invest more in environmental technology or in technology that makes daily life more convenient?

6. In the future, do you think technology will make cities more human or less human? Why?`,
};

function generatedPaperText(partNumber, generated) {
  if (partNumber === 15) {
    const lines = [generated.comparePrompt || '', generated.photoA ? `Photo A: ${generated.photoA}` : '', generated.photoB ? `Photo B: ${generated.photoB}` : ''];
    if (generated.partnerFollowUpQuestion || generated.followUpQuestion) {
      lines.push('Follow-up question:', generated.partnerFollowUpQuestion || generated.followUpQuestion);
    }
    return lines.filter(Boolean).join('\n');
  }
  if (partNumber === 16) {
    const prompts = generated.collaborativePrompts || generated.bulletPoints || [];
    const central = generated.centralQuestion || '';
    const decision = generated.decisionQuestion || '';
    return [
      central ? `Central question\n${central}` : '',
      prompts.length ? `Task prompts\n${prompts.map((prompt) => `• ${prompt}`).join('\n')}` : '',
      decision ? `Decision question\n${decision}` : '',
      !central && generated.taskTitle ? generated.taskTitle : '',
    ].filter(Boolean).join('\n');
  }
  if (partNumber === 17) {
    return (generated.discussionQuestions || []).map((question, index) => `${index + 1}. ${question}`).join('\n');
  }
  return '';
}

function push(list, item) {
  list.push(item);
}

export function auditSpeakingContent(root) {
  const errors = [];
  const gaps = [];
  const openings = [];

  const recordings = listA2DraloSpeakingTest1Recordings();
  const audioByPart = new Map();
  for (const recording of recordings) {
    if (!recording.say?.length || recording.say.every((part) => typeof part === 'number')) {
      push(errors, { code: 'empty-question', scope: `A2 test 1 ${recording.id}`, detail: 'Examiner line is empty.' });
    }
    const relative = path.join('public', 'exam', 'a2', 'dralo-speaking-test-1', `${recording.id}.mp3`);
    const absolute = path.join(root, relative);
    if (!existsSync(absolute)) {
      push(errors, { code: 'missing-audio', scope: `A2 test 1 ${recording.id}`, detail: relative });
    }
    const partKey = String(recording.partNumber);
    if (!audioByPart.has(relative)) audioByPart.set(relative, new Set());
    audioByPart.get(relative).add(partKey);
  }
  for (const [file, parts] of audioByPart) {
    if (parts.size > 1) {
      push(errors, {
        code: 'reused-audio',
        scope: 'A2 test 1',
        detail: `${file} is used by parts ${[...parts].join(', ')}`,
      });
    }
  }

  for (const [slot, meta] of Object.entries(B2_LONG_TURN_PHOTO_SETS)) {
    const compare = String(meta?.comparePrompt || '').trim();
    if (!compare) {
      push(gaps, { code: 'missing-question', scope: `B2 exam ${slot} part 15`, detail: 'Photograph set has no compare prompt.' });
    }
    for (const file of ['photo-a.png', 'photo-b.png']) {
      const relative = path.join('public', 'b2-speaking', `exam-${slot}`, file);
      if (!existsSync(path.join(root, relative))) {
        push(errors, { code: 'missing-audio', scope: `B2 exam ${slot} part 15`, detail: `Missing photograph ${relative}` });
      }
    }
    const spoken = resolveB2SpeakingExaminerReply({
      b2PartNumber: 15,
      isOpening: true,
      taskContext: compare,
    });
    openings.push({ scope: `B2 exam ${slot} part 15 photos`, spoken });
    if (isB2Part1Introduction(spoken)) {
      push(errors, { code: 'part1-audio', scope: `B2 exam ${slot} part 15`, detail: spoken });
    }
  }

  const papers = [
    { scope: 'B2 exam 1', slot: 1, parts: B2_EXAM1_SPEAKING_PAPERS },
  ];

  try {
    const exam6 = {};
    for (const partNumber of [15, 16, 17]) {
      const generated = getB2Exam6GeneratedPart(partNumber);
      exam6[partNumber] = generatedPaperText(partNumber, generated);
      if (partNumber === 15 && !generated.partnerFollowUpQuestion && !generated.followUpQuestion) {
        push(gaps, {
          code: 'missing-question',
          scope: 'B2 exam 6 part 15',
          detail: 'The local exam 6 seed has a compare prompt and no follow-up question. None was invented.',
        });
      }
      if (partNumber === 16 && !generated.centralQuestion && !generated.decisionQuestion) {
        push(gaps, {
          code: 'missing-question',
          scope: 'B2 exam 6 part 16',
          detail: 'The local exam 6 seed has task ideas and no separate central or decision question.',
        });
      }
    }
    papers.push({ scope: 'B2 exam 6', slot: 6, parts: exam6 });
  } catch (error) {
    push(gaps, { code: 'missing-paper', scope: 'B2 exam 6', detail: error.message });
  }

  for (let slot = 2; slot <= 5; slot += 1) {
    push(gaps, {
      code: 'missing-paper',
      scope: `B2 exam ${slot} parts 16-17`,
      detail: 'No local enunciado for these parts. The live text is not in the project, so it was not invented.',
    });
  }

  for (const paper of papers) {
    const spokenByPart = [];
    for (const partNumber of [15, 16, 17]) {
      const text = paper.parts[partNumber] || '';
      const parsed = parseB2SpeakingPaper(partNumber, text);
      const scope = `${paper.scope} part ${partNumber}`;
      if (partNumber === 15) {
        const visible = describeB2LongTurnPrompts(text, paper.slot);
        if (/^compare the two photographs\b/im.test(text) && !visible.comparePrompt) {
          push(errors, { code: 'empty-question', scope, detail: 'Compare prompt is in the paper but not shown.' });
        }
        if (/follow-up question\b/i.test(text) && !visible.followUp) {
          push(errors, { code: 'empty-question', scope, detail: 'Follow-up is in the paper but not shown.' });
        }
        if (!parsed.comparePrompt && !/compare the two photographs\b/i.test(text)) {
          push(gaps, { code: 'missing-question', scope, detail: 'Paper has no compare prompt.' });
        }
      }
      if (partNumber === 16 && /central question/i.test(text) && !parsed.centralQuestion) {
        push(errors, { code: 'empty-question', scope, detail: 'Central question label has no text.' });
      }
      if (partNumber === 17 && /^\d+\.\s+/m.test(text) && !(parsed.discussionQuestions || []).length) {
        push(errors, { code: 'empty-question', scope, detail: 'Numbered discussion questions were not read.' });
      }
      const spoken = resolveB2SpeakingExaminerReply({
        b2PartNumber: partNumber,
        isOpening: true,
        taskContext: text,
      });
      spokenByPart.push(spoken);
      openings.push({ scope, spoken });
      if (!spoken) push(errors, { code: 'missing-audio', scope, detail: 'Opening line is empty.' });
      if (isB2Part1Introduction(spoken)) {
        push(errors, { code: 'part1-audio', scope, detail: spoken });
      }
    }
    if (new Set(spokenByPart).size !== spokenByPart.length) {
      push(errors, {
        code: 'reused-audio',
        scope: paper.scope,
        detail: 'Two speaking parts open with the same line.',
      });
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    gaps,
    openings,
  };
}
