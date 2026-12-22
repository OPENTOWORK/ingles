import { B2_LONG_TURN_PHOTO_SETS } from '@/data/b2-speaking-long-turn-photos';

/** Canonical Part 1 warm-up. Later parts must not speak this line. */
export const B2_PART1_INTRODUCTION =
  'Good morning. My name is Emma. And what is your name?';

const PART1_INTRODUCTION_RE =
  /good morning\b[\s\S]{0,120}my name is emma|my name is emma\b[\s\S]{0,80}what is your name|could i have your mark sheets|this is my colleague/i;

export function isB2Part1Introduction(text = '') {
  const value = String(text || '').trim();
  if (!value) return false;
  if (value === B2_PART1_INTRODUCTION) return true;
  return PART1_INTRODUCTION_RE.test(value);
}

function paperLines(taskContext = '') {
  return String(taskContext || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function sectionAfter(lines, startRe) {
  const index = lines.findIndex((line) => startRe.test(line));
  if (index < 0) return '';
  const collected = [];
  for (const line of lines.slice(index + 1)) {
    if (/^(central question|task prompts|decision question|follow-up question|theme|photo [ab])\b/i.test(line)) {
      break;
    }
    if (/^\d+\.\s+/.test(line) && collected.length) break;
    collected.push(line.replace(/^[•*-]\s+/, '').trim());
  }
  return collected.filter(Boolean).join(' ').trim();
}

function numberedQuestions(lines) {
  return lines
    .map((line) => line.match(/^\d+\.\s+(.+)$/))
    .filter(Boolean)
    .map((match) => match[1].trim());
}

/**
 * Pull the candidate-facing prompts out of a speaking enunciado.
 * Missing fields stay empty. Nothing is invented.
 */
export function parseB2SpeakingPaper(partNumber, taskContext = '') {
  const pn = Number(partNumber);
  const lines = paperLines(taskContext);
  const text = lines.join('\n');

  if (pn === 14) {
    return { partNumber: 14, interviewQuestions: numberedQuestions(lines) };
  }

  if (pn === 15) {
    const comparePrompt =
      lines.find((line) => /^compare the two photographs\b/i.test(line)) ||
      lines.find((line) => /^compare both photographs\b/i.test(line)) ||
      '';
    let followUp = '';
    const labelIndex = lines.findIndex((line) =>
      /^(follow-up question|partner follow-up)\b/i.test(line),
    );
    if (labelIndex >= 0) followUp = sectionAfter(lines, /^(follow-up question|partner follow-up)\b/i);
    if (!followUp) {
      const inline = text.match(/follow-up question:\s*(.+)$/i);
      followUp = inline ? inline[1].trim() : '';
    }
    return { partNumber: 15, comparePrompt, followUp };
  }

  if (pn === 16) {
    return {
      partNumber: 16,
      centralQuestion: sectionAfter(lines, /^central question\b/i),
      decisionQuestion: sectionAfter(lines, /^decision question\b/i),
      taskPrompts: lines
        .filter((line) => /^[•*-]\s+/.test(line))
        .map((line) => line.replace(/^[•*-]\s+/, '').trim()),
    };
  }

  if (pn === 17) {
    return { partNumber: 17, discussionQuestions: numberedQuestions(lines) };
  }

  return { partNumber: pn };
}

function clampExamSlot(examSlot) {
  const slot = Number(examSlot) || 1;
  return Math.min(6, Math.max(1, slot));
}

/**
 * Part 2 prompts shown on screen. The compare line can come from the
 * exam's photograph set when the saved paper does not include one.
 * The follow-up is only the text stored on the paper.
 */
export function describeB2LongTurnPrompts(taskContext = '', examSlot = 1) {
  const parsed = parseB2SpeakingPaper(15, taskContext);
  const meta = B2_LONG_TURN_PHOTO_SETS[clampExamSlot(examSlot)] || null;
  const compareFromPaper = String(parsed.comparePrompt || '').trim();
  const compareFromPhotos = String(meta?.comparePrompt || '').trim();
  return {
    comparePrompt: compareFromPaper || compareFromPhotos,
    followUp: String(parsed.followUp || '').trim(),
    compareFromPhotos: !compareFromPaper && Boolean(compareFromPhotos),
    followUpMissing: !String(parsed.followUp || '').trim(),
  };
}

/** Send the photograph compare line with the paper when the enunciado omitted it. */
export function enrichB2SpeakingTaskContext(partNumber, taskContext = '', examSlot = 1) {
  if (Number(partNumber) !== 15) return String(taskContext || '');
  const prompts = describeB2LongTurnPrompts(taskContext, examSlot);
  const raw = String(taskContext || '').trim();
  if (!prompts.comparePrompt || /compare the two photographs\b/i.test(raw)) return raw;
  return `${raw}\n\n${prompts.comparePrompt}`.trim();
}

function assistantTurns(history = []) {
  return (history || [])
    .filter((line) => line?.role === 'assistant')
    .map((line) => String(line.content || '').trim())
    .filter(Boolean);
}

function alreadyAsked(turns, prompt) {
  const needle = String(prompt || '').trim().toLowerCase();
  if (!needle) return false;
  const slice = needle.slice(0, 48);
  return turns.some((turn) => turn.toLowerCase().includes(slice));
}

function withoutPart1Introduction(partNumber, line) {
  const spoken = String(line || '').trim();
  if (!spoken || Number(partNumber) === 14 || !isB2Part1Introduction(spoken)) return spoken;
  if (Number(partNumber) === 15) {
    return 'Now look at the two photographs. Compare them and answer the question on the screen. You have about one minute.';
  }
  if (Number(partNumber) === 16) {
    return 'Now, talk together about the situation on the screen and try to reach a decision.';
  }
  return "Now let's discuss the topic of Part 3. I'll ask the questions on the screen.";
}

/**
 * Examiner line for a B2 speaking part.
 * Parts 2–4 speak the paper for that part. They never open with the Part 1 introduction.
 * @param {{
 *   b2PartNumber?: number,
 *   isOpening?: boolean,
 *   taskContext?: string,
 *   history?: { role: 'user' | 'assistant', content: string }[],
 * }} [params]
 * @returns {string}
 */
export function resolveB2SpeakingExaminerReply({
  b2PartNumber,
  isOpening = false,
  taskContext = '',
  history = /** @type {{ role: 'user' | 'assistant', content: string }[]} */ ([]),
} = {}) {
  const pn = Number(b2PartNumber);
  if (pn === 14) return '';

  const asked = assistantTurns(history);
  const opening = Boolean(isOpening) || asked.length === 0;

  if (pn === 15) {
    const paper = parseB2SpeakingPaper(15, taskContext);
    const compare = paper.comparePrompt;
    const followUp = paper.followUp;
    if (opening) {
      return withoutPart1Introduction(
        15,
        compare
          ? `Now look at the two photographs. ${compare} You have about one minute.`
          : 'Now look at the two photographs. Compare them and answer the question on the screen. You have about one minute.',
      );
    }
    if (followUp && !alreadyAsked(asked, followUp)) {
      return `Thank you. ${followUp}`;
    }
    return 'Thank you. That is the end of Part 2.';
  }

  if (pn === 16) {
    const paper = parseB2SpeakingPaper(16, taskContext);
    const lead = paper.centralQuestion || paper.taskPrompts?.[0] || '';
    if (opening) {
      return withoutPart1Introduction(
        16,
        lead
          ? `Now, I'd like you to talk about this together. ${lead}`
          : 'Now, talk together about the situation on the screen and try to reach a decision.',
      );
    }
    if (paper.decisionQuestion && !alreadyAsked(asked, paper.decisionQuestion)) {
      return `Thank you. ${paper.decisionQuestion}`;
    }
    return 'Thank you. That is the end of Part 3.';
  }

  if (pn === 17) {
    const paper = parseB2SpeakingPaper(17, taskContext);
    const next = (paper.discussionQuestions || []).find((question) => !alreadyAsked(asked, question));
    if (opening) {
      return withoutPart1Introduction(
        17,
        next
          ? `Now let's discuss this topic a little more. ${next}`
          : "Now let's discuss the topic of Part 3. I'll ask the questions on the screen.",
      );
    }
    if (next) return `Thank you. ${next}`;
    return 'Thank you. That is the end of Part 4.';
  }

  return '';
}
