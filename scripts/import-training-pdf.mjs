/**
 * Reads TRAINING PILOTO/Training Exercises DRALO.pdf and writes the Training bank.
 * Run: node scripts/import-training-pdf.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pdfPath = join(root, 'TRAINING PILOTO', 'Training Exercises DRALO.pdf');
const pdfjsPath = join(process.env.TEMP || '/tmp', 'pdfextract', 'node_modules', 'pdfjs-dist', 'legacy', 'build', 'pdf.mjs');
const { getDocument } = await import(pathToFileURL(pdfjsPath).href);

const SKILL_BY_PREFIX = [
  ['A.1.1', 'NN'],
  ['A.1.2', 'PD'],
  ['A.1.3', 'AD'],
  ['A.1.4', 'QC'],
  ['A.1.5', 'WH'],
  ['A.1.6', 'NO'],
  ['A.2.1', 'VB'],
  ['A.2.2', 'AX'],
  ['A.2.3', 'PP'],
  ['A.2.4', 'VB'],
  ['A.2.5', 'TE'],
  ['A.2.6', 'PR'],
  ['A.3.1', 'MO'],
  ['A.3.2', 'CD'],
  ['A.3.3', 'PC'],
  ['A.3.4', 'RS'],
  ['A.3.5', 'VP'],
  ['A.3.6', 'DG'],
  ['B.01', 'PV'],
  ['B.02', 'CO'],
  ['B.03', 'EX'],
  ['B.04', 'ME'],
  ['B.05', 'LN'],
  ['B.1', 'PV'],
  ['B.2', 'CO'],
  ['B.3', 'EX'],
  ['B.4', 'ME'],
  ['B.5', 'LN'],
];

const DIFFICULTY = [
  ['Foundation', 'Foundation'],
  ['Intermediate', 'Intermediate'],
  ['Upper B2', 'Upper B2'],
  ['FCE exam simulation', 'FCE exam simulation'],
];

function skillFor(code) {
  const match = SKILL_BY_PREFIX.find(([prefix]) => code === prefix || code.startsWith(`${prefix}.`));
  return match ? match[1] : null;
}

function slug(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);
}

function normalise(value) {
  return String(value || '').trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
}

function wordCount(value) {
  return normalise(value).split(' ').filter(Boolean).length;
}

async function pdfLines() {
  const data = new Uint8Array(readFileSync(pdfPath));
  const doc = await getDocument({ data, disableWorker: true }).promise;
  const lines = [];
  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const rows = new Map();
    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue;
      const y = Math.round(item.transform[5]);
      const bucket = rows.get(y) || [];
      bucket.push({ x: item.transform[4], str: item.str });
      rows.set(y, bucket);
    }
    lines.push({ page: i, text: `===== PAGE ${i} =====`, parts: [] });
    for (const y of [...rows.keys()].sort((a, b) => b - a)) {
      const parts = rows.get(y).sort((a, b) => a.x - b.x).map((part) => ({ x: part.x, str: part.str }));
      const text = parts.map((part) => part.str).join(' ').replace(/\s+/g, ' ').trim();
      if (text && !(/^\d+$/.test(text) && Number(text) === i)) lines.push({ page: i, y, text, parts });
    }
  }
  return lines;
}

function isNoise(text) {
  return text.startsWith('===== PAGE') || text === 'Cambridge B2 First – Grammar & Use of English';
}

function isSkillHeader(text) {
  return /^(?:A\.\d+\.\d+|B\.\d+)\s+[A-Z]{2}\s+-/.test(text);
}

function lessonStart(text) {
  const lesson = text.match(/^Lesson\s+(A(?:\.\d+)+)\s*:\s*(.*)$/);
  if (lesson) return { code: lesson[1], title: lesson[2] };
  const dashed = text.match(/^(A(?:\.\d+){3})\s+[–-]\s+(.*)$/);
  if (dashed) return { code: dashed[1], title: dashed[2] };
  const plain = text.match(/^(A(?:\.\d+){3})\s+(.+)$/);
  if (plain && !/^[A-Z0-9]{2,5}\s+[–-]/.test(plain[2])) return { code: plain[1], title: plain[2] };
  const coded = text.match(/^(A(?:\.\d+){3})\s+[A-Z0-9]{2,5}\s+[–-]\s+(.*)$/);
  if (coded) return { code: coded[1], title: coded[2], coded: true };
  return null;
}

function titleFragment(text) {
  if (!text || text.length > 60 || /[.!?]/.test(text) || text.includes(' / ') || text.includes('→') || text.includes('●')) return false;
  if (/Example|Function|Pattern/.test(text)) return false;
  if (/^(Exercise |Set \d|Cambridge|Practice|Word |There |1\.)/.test(text)) return false;
  const words = text.split(' ').filter(Boolean);
  if (!words.length || words.length > 6) return false;
  return words.every((word) => /^(?:[&–-]|[A-Z][A-Za-z'/-]*)$/.test(word) || /^(?:in|of|for|and|vs\.?|the|a|an|to|with)$/.test(word));
}

function continuesTitle(previous, text) {
  if (!text || isNoise(text) || lessonStart(text) || isSkillHeader(text)) return false;
  if (/[&–-]\s*$/.test(previous)) return titleFragment(text) || /^&/.test(text);
  return titleFragment(text);
}

/** The PDF gives two different noun lessons the same title. The names follow the parent section. */
const LESSON_TITLE_OVERRIDES = {
  'A.1.1.2.3': 'Irregular Verb-to-Noun Forms',
  'A.1.1.3.2': 'Irregular Adjective-to-Noun Forms',
};

function displayLessonTitle(code, title) {
  if (LESSON_TITLE_OVERRIDES[code]) return LESSON_TITLE_OVERRIDES[code];
  return String(title || '')
    .replace(/\bA2A:\s*/g, '')
    .replace(/\bA2N:\s*/g, '')
    .replace(/\s*\((?:A2A|A2N)\)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isExerciseHead(text) {
  return /^Exercise\s+\d+\b/.test(text) || /^Set\s+\d+\b/.test(text);
}

function isKeyHead(text) {
  return /^(?:\d+\.\s*)?answer key$/i.test(text);
}

function difficultyOf(text) {
  const found = DIFFICULTY.find(([label]) => text.includes(label));
  return found ? found[1] : null;
}

function formatOf(head, body) {
  const joined = `${head}\n${body.join('\n')}`;
  if (/Part 4|Key word transformation/i.test(head)) return 'transformation';
  if (/Part 1|Multiple-choice/i.test(head) || body.some((line) => /^●\s+[A-D]\b/.test(line))) return 'choice';
  if (/Part 3|word in capitals|form a word/i.test(joined)) return 'formation';
  if (/\(\s*[A-Z][A-Z-]{1,}\s*\)/.test(joined)) return 'formation';
  if (/Part 2|Open cloze|one word/i.test(joined)) return 'open';
  return 'open';
}

function parseAnswerValue(raw) {
  const text = raw.replace(/\s+/g, ' ').trim();
  const letter = text.match(/^([A-D])\s*[–:—-]\s*(.+)$/);
  if (letter) return { letter: letter[1], text: letter[2].trim() };
  return { letter: '', text };
}

function parseKeys(lines) {
  const groups = [];
  let current = null;
  for (const line of lines) {
    const head = line.match(/^(?:Exercise|Set)\s+(\d+)\b/);
    if (head) {
      current = { number: Number(head[1]), answers: [] };
      groups.push(current);
      continue;
    }
    if (!current) continue;
    const numbered = line.match(/^(\d+)\.\s+(.+)$/);
    if (numbered) {
      current.answers.push({ number: Number(numbered[1]), ...parseAnswerValue(numbered[2]) });
      continue;
    }
    const mapped = line.match(/^([A-D])\s*(?:→|->)\s*(.+)$/);
    if (mapped) {
      current.answers.push({
        number: mapped[1].charCodeAt(0) - 64,
        letter: mapped[1],
        text: mapped[2].trim(),
      });
    }
  }
  return groups;
}

function splitPromptAndBlank(line) {
  const match = line.match(/^(.*?)(_{3,}|…{2,})(.*)$/);
  if (!match) return null;
  return { before: match[1].trim(), after: match[3].trim() };
}

function parseChoice(body, answers, exerciseId) {
  const items = [];
  let current = null;
  const flush = () => {
    if (!current) return;
    const key = answers.find((answer) => answer.number === current.number);
    current.answerLetter = key?.letter || '';
    const option = current.options.find((entry) => entry.id === current.answerLetter);
    current.answers = option ? [option.text] : (key && !current.answerLetter ? [key.text] : []);
    current.itemId = `${exerciseId}-q${String(current.number).padStart(2, '0')}`;
    items.push(current);
    current = null;
  };
  for (const line of body) {
    const question = line.match(/^(\d+)\.\s+(.+)$/);
    if (question && !/^●/.test(line)) {
      flush();
      current = { number: Number(question[1]), prompt: question[2], options: [] };
      continue;
    }
    const option = line.match(/^●\s+([A-D])\s+(.+)$/);
    if (option && current) current.options.push({ id: option[1], text: option[2].trim() });
    else if (current && current.options.length && !/^●/.test(line) && !/^\d+\./.test(line)) {
      current.options[current.options.length - 1].text += ` ${line}`;
    } else if (current && !current.options.length) current.prompt += ` ${line}`;
  }
  flush();
  return items.filter((item) => item.options.length);
}

function parseTransformations(body, answers, exerciseId) {
  const items = [];
  let index = 0;
  while (index < body.length) {
    const question = body[index].match(/^(\d+)\.\s+(.+)$/);
    if (!question) {
      index += 1;
      continue;
    }
    const number = Number(question[1]);
    const prompt = [question[2]];
    index += 1;
    while (index < body.length && !/^[A-Z][A-Z' -]{1,}$/.test(body[index]) && !/_{3,}/.test(body[index]) && !/^\d+\./.test(body[index])) {
      prompt.push(body[index]);
      index += 1;
    }
    let given = '';
    if (index < body.length && /^[A-Z][A-Z' -]{1,}$/.test(body[index])) {
      given = body[index].trim();
      index += 1;
    }
    const second = [];
    while (index < body.length && !/^\d+\.\s+/.test(body[index])) {
      second.push(body[index]);
      index += 1;
    }
    const sentence = second.join(' ').replace(/\s+/g, ' ').trim();
    const blank = sentence.match(/^(.*?)(_{3,})(.*)$/);
    const key = answers.find((answer) => answer.number === number);
    items.push({
      itemId: `${exerciseId}-q${String(number).padStart(2, '0')}`,
      number,
      prompt: prompt.join(' ').replace(/\s+/g, ' ').trim(),
      given,
      prefix: blank ? blank[1].trim() : sentence,
      suffix: blank ? blank[3].trim() : '',
      answers: key ? [key.text] : [],
    });
  }
  return items;
}

function parsePassage(body, answers, exerciseId, format) {
  const text = body.join('\n');
  const gapPattern = /(?:\((\d+)\)\s*)?(?:_{2,}|_________+)(?:\s*\(\s*([A-Z][A-Z-]*)\s*\))?/g;
  const items = [];
  const segments = [];
  let cursor = 0;
  let fallback = 0;
  let match = gapPattern.exec(text);
  while (match) {
    pushPassageText(segments, text.slice(cursor, match.index));
    fallback += 1;
    const number = Number(match[1] || fallback);
    const base = match[2] || '';
    const key = answers.find((answer) => answer.number === number) || answers[items.length];
    const item = {
      itemId: `${exerciseId}-g${String(number).padStart(2, '0')}`,
      number,
      base,
      answers: key ? [key.text] : [],
    };
    items.push(item);
    segments.push({ gapId: item.itemId });
    cursor = match.index + match[0].length;
    match = gapPattern.exec(text);
  }
  pushPassageText(segments, text.slice(cursor));
  return { format, segments, items };
}

function pushPassageText(segments, text) {
  const parts = String(text || '').split(/\n+/);
  parts.forEach((part, index) => {
    if (index > 0) segments.push({ break: true });
    const clean = part.replace(/\s+/g, ' ');
    if (clean.trim()) segments.push(clean);
  });
}

function listedWords(line) {
  return line.replace(/^Words:\s+/i, '').split(',').map((word) => word.trim()).filter(Boolean);
}

function bankCovers(items, words) {
  const pool = words.map((word) => normalise(word));
  return items.length > 0 && items.every((item) => pool.includes(normalise(item.answers[0])));
}

function matchesBase(answer, word) {
  const formed = normalise(answer);
  const base = normalise(word);
  if (!formed || !base) return false;
  if (formed.startsWith(base) || base.startsWith(formed)) return true;
  return formed.slice(0, 4) === base.slice(0, 4) && base.length >= 4;
}

function assignBases(items, words) {
  const pool = words.map((word) => ({ word, used: false }));
  const bases = [];
  for (const item of items) {
    const match = pool.find((entry) => !entry.used && matchesBase(item.answers[0], entry.word));
    if (!match) return null;
    match.used = true;
    bases.push(match.word.toUpperCase());
  }
  return bases;
}

function applyListedWords(parsed, words) {
  if (!words.length) return parsed;
  if (parsed.items.some((item) => item.base)) return parsed;
  if (bankCovers(parsed.items, words)) return { ...parsed, format: 'bank', wordBank: words };
  const bases = assignBases(parsed.items, words);
  if (!bases) return { ...parsed, format: 'open', wordBank: words };
  return {
    ...parsed,
    format: 'formation',
    wordBank: [],
    items: parsed.items.map((item, index) => ({ ...item, base: bases[index] })),
  };
}

function isPassageTitle(heading) {
  if (!heading || heading.length > 140 || /_{2,}/.test(heading)) return false;
  if (/^[“"']/.test(heading)) return false;
  if (/^(?:Choose the correct|Write one word|Use the word|Complete the second|Do not change|Fill in the gaps|Transform the word)/.test(heading)) return false;
  return true;
}

function tidyTitle(heading) {
  return heading.replace(/\s+/g, ' ').replace(/:([A-Za-z])/g, ': $1').trim();
}

function liftHeading(parsed) {
  const segments = parsed.segments;
  if (!Array.isArray(segments) || typeof segments[0] !== 'string') return parsed;
  if (segments[1]?.break) {
    const heading = tidyTitle(segments[0]);
    if (!isPassageTitle(heading)) return parsed;
    return { ...parsed, heading, segments: segments.slice(2) };
  }
  const lead = segments[0].match(/^(.{12,140}?\?)\s+(?=\S)/);
  if (!lead || !isPassageTitle(tidyTitle(lead[1]))) return parsed;
  const heading = tidyTitle(lead[1]);
  const rest = segments[0].slice(lead[1].length).trim();
  return { ...parsed, heading, segments: rest ? [rest, ...segments.slice(1)] : segments.slice(1) };
}

function attachTrailingBases(parsed) {
  let pending = null;
  const segments = [];
  for (const part of parsed.segments || []) {
    if (part?.gapId) {
      pending = parsed.items.find((item) => item.itemId === part.gapId) || null;
      segments.push(part);
      continue;
    }
    if (typeof part !== 'string') {
      if (part?.break) segments.push(part);
      continue;
    }
    if (pending?.base) {
      const duplicate = part.match(new RegExp(`^\\s*\\(\\s*${pending.base}\\s*\\)`));
      if (!duplicate) {
        if (part.trim()) segments.push(part);
        continue;
      }
      pending = null;
      const cleaned = part.replace(duplicate[0], ' ').replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
      if (cleaned) segments.push(cleaned);
      continue;
    }
    if (!pending) {
      if (part.trim()) segments.push(part);
      continue;
    }
    const match = part.match(/\(\s*([A-Z][A-Z-]{1,})\s*\)/);
    if (!match) {
      segments.push(part);
      continue;
    }
    pending.base = match[1];
    pending = null;
    const cleaned = part.replace(match[0], ' ').replace(/\s+/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
    if (cleaned) segments.push(cleaned);
  }
  return { ...parsed, segments };
}

function extractInlineChoices(lines) {
  const choices = new Map();
  const used = new Set();
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^\d+$/.test(lines[index])) continue;
    const options = [];
    let cursor = index + 1;
    while (cursor < lines.length && /^[A-D]\.\s+\S/.test(lines[cursor])) {
      const match = lines[cursor].match(/^([A-D])\.\s+(.+)$/);
      options.push({ id: match[1], text: match[2].trim() });
      cursor += 1;
    }
    if (options.length >= 2) {
      choices.set(Number(lines[index]), options);
      for (let mark = index; mark < cursor; mark += 1) used.add(mark);
      index = cursor - 1;
    }
  }
  return { lines: lines.filter((_, index) => !used.has(index)), choices };
}

function withInlineChoices(parsed, lines) {
  const extracted = extractInlineChoices(lines);
  if (!extracted.choices.size) return { ...parsed, missingChoices: [] };
  const missing = [];
  const items = parsed.items.map((item) => {
    const options = extracted.choices.get(item.number);
    if (!options || options.length !== 4) {
      missing.push(item.number);
      return item;
    }
    const raw = String(item.answers[0] || '').trim();
    const wrapped = raw.match(/^([A-D])\s*\((.+)\)\s*$/);
    const letter = wrapped && options.some((option) => option.id === wrapped[1] && normalise(option.text) === normalise(wrapped[2]))
      ? wrapped[1]
      : options.find((option) => normalise(option.text) === normalise(raw))?.id || '';
    if (!letter) {
      missing.push(item.number);
      return item;
    }
    return { ...item, options, answerLetter: letter };
  });
  if (missing.length || items.length !== extracted.choices.size) {
    return { ...parsed, missingChoices: missing.length ? missing : [...extracted.choices.keys()] };
  }
  return { ...parsed, format: 'choice', items, wordBank: [], missingChoices: [] };
}

function parseExercise(head, body, keys, exerciseId) {
  const keyGroup = keys.find((group) => head.startsWith(`Exercise ${group.number}`) || head.startsWith(`Set ${group.number}`));
  const answers = keyGroup ? keyGroup.answers : [];
  const optionAt = body.findIndex((line) => line === 'Options');
  const bank = optionAt === -1 ? [] : body.slice(optionAt + 1).map((line) => line.replace(/^●\s*/, '').trim()).filter(Boolean);
  let source = (optionAt === -1 ? body : body.slice(0, optionAt)).filter((line) => !/^(?:Choose the correct|Write one word|Use the word|Complete the second sentence|Do not change the word|Fill in the gaps|Transform the word)/.test(line));
  const wordIndex = source.findIndex((line) => /^Words:\s+\S/i.test(line));
  const words = wordIndex === -1 ? [] : listedWords(source[wordIndex]);
  if (wordIndex !== -1) source = source.filter((_, index) => index !== wordIndex);
  if (bank.length) {
    const passage = liftHeading(parsePassage(source, answers, exerciseId, 'open'));
    const format = passage.items.some((item) => item.base) ? 'formation' : (bankCovers(passage.items, bank) ? 'bank' : 'open');
    return applyListedWords({ ...passage, format, wordBank: format === 'formation' ? [] : bank, missingChoices: [] }, words);
  }
  const format = formatOf(head, source);
  if (format === 'choice') return { format, items: parseChoice(source, answers, exerciseId), segments: null, wordBank: [], heading: '', missingChoices: [] };
  if (format === 'transformation') return { format, items: parseTransformations(source, answers, exerciseId), segments: null, wordBank: [], heading: '', missingChoices: [] };
  const inline = extractInlineChoices(source);
  const buildPassage = (lines) => {
    let passage = applyListedWords({
      ...liftHeading(parsePassage(lines, answers, exerciseId, format)),
      wordBank: [],
    }, words);
    if (passage.format === 'formation') passage = attachTrailingBases(passage);
    return passage;
  };
  if (!inline.choices.size) return { ...buildPassage(source), missingChoices: [] };
  const converted = withInlineChoices(buildPassage(inline.lines), source);
  if (!converted.missingChoices.length) return converted;
  return { ...buildPassage(source), missingChoices: converted.missingChoices };
}

function picturePrompt(lines) {
  const text = lines.join(' ');
  return /\b(?:compare|look at).{0,48}\bpictures?\b|\b(?:first|second) picture\b/i.test(text);
}

/** The PDF names a picture, but the sentences already contain the task. */
function adaptPictureBody(body) {
  return body.map((line) => line
    .replace(/\b[Pp]ictures\b/g, 'situations')
    .replace(/\b[Pp]icture\b/g, 'situation'));
}

function answerTokens(value) {
  return normalise(value)
    .split(' ')
    .map((word) => word.replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, ''))
    .filter(Boolean);
}

const CONTRACTIONS = {
  "won't": ['will', 'not'],
  "can't": ['can', 'not'],
  "wouldn't": ['would', 'not'],
  "couldn't": ['could', 'not'],
  "shouldn't": ['should', 'not'],
  "needn't": ['need', 'not'],
  "mustn't": ['must', 'not'],
  "hadn't": ['had', 'not'],
  "hasn't": ['has', 'not'],
  "haven't": ['have', 'not'],
  "wasn't": ['was', 'not'],
  "weren't": ['were', 'not'],
  "didn't": ['did', 'not'],
  "doesn't": ['does', 'not'],
  "don't": ['do', 'not'],
  "isn't": ['is', 'not'],
  "aren't": ['are', 'not'],
};

const DEDUCED_NOUNS = {
  true: 'truth',
  strong: 'strength',
  proud: 'pride',
  confident: 'confidence',
  mature: 'maturity',
  poor: 'poverty',
  wealthy: 'wealth',
  healthy: 'health',
  young: 'youth',
  grow: 'growth',
};

function repairPromptLines(lines) {
  const out = [];
  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index].replace(/everyday her services/gi, 'her everyday services');
    line = line.replace(
      /experience\s+_{2,}\s*\(\s*WEALTHY\s*\)\s+differences/i,
      'experience differences in ________ ( WEALTHY )',
    );
    const next = lines[index + 1] || '';
    if (/experience\s*$/i.test(line) && /\(\s*WEALTHY\s*\)/i.test(next)) {
      out.push(line.replace(/experience\s*$/i, 'experience differences in'));
      out.push(next.replace(/\s+differences\b/i, ''));
      index += 1;
      continue;
    }
    out.push(line);
  }
  return out;
}

function bareWord(word) {
  return String(word || '').replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '');
}

function hasGiven(words, given) {
  return words.some((word) => bareWord(word) === given);
}

function expandForGiven(words, given) {
  return words.flatMap((word) => {
    const parts = CONTRACTIONS[bareWord(word)];
    if (!parts || hasGiven([word], given) || !hasGiven(parts, given)) return [word];
    return parts;
  });
}

function withEdge(text, word, atStart) {
  const current = String(text || '').trim();
  return (atStart ? `${word} ${current}` : `${current} ${word}`).replace(/\s+/g, ' ').trim();
}

function repairTransformation(item) {
  const prompt = item.prompt || '';
  const given = normalise(item.given);
  if (given === 'by' && /who designed this building/i.test(prompt)) {
    return { ...item, prefix: 'Who', suffix: '?', answers: ['was this building designed by'] };
  }
  if (given === 'by' && /who sent you this email/i.test(prompt)) {
    return { ...item, prefix: 'Who', suffix: '?', answers: ['was this email sent by'] };
  }
  if (given === 'starting' && /the film starts at/i.test(prompt)) {
    return { ...item, answers: ['is starting'] };
  }
  if (given === 'been' && /last time it rained/i.test(prompt)) {
    return { ...item, answers: ["hasn't been raining for"] };
  }
  if (given === 'used' && /no longer works/i.test(prompt)) {
    return { ...item, answers: ['used to work'] };
  }
  if (given === 'have' && /show our passports/i.test(prompt)) {
    return { ...item, answers: ['did have to show'] };
  }
  if (given === 'try' && /different approach/i.test(prompt)) {
    return { ...item, answers: ['did try using a different approach to solve'] };
  }
  if (given === 'until' && /only understood the problem/i.test(prompt)) {
    return { ...item, prefix: 'Not', suffix: 'did we understand.', answers: ['until the manager explained it'] };
  }
  if (given === 'either' && /neither of the two proposals was accepted/i.test(prompt)) {
    return { ...item, prefix: 'They did not accept', suffix: '.', answers: ['either proposal'] };
  }
  return item;
}

/** Keep the full sentence, but move edge words until the gap holds 2–5 words. */
function fitTransformation(item) {
  if (!item?.answers?.[0] || !item.given) return item;
  const given = normalise(item.given);
  const original = String(item.answers[0]);
  let words = expandForGiven(normalise(original).split(' ').filter(Boolean), given);
  let prefix = item.prefix || '';
  let suffix = item.suffix || '';
  let guard = 0;
  while (words.length > 5 && guard < 12) {
    guard += 1;
    if (bareWord(words[words.length - 1]) !== given) {
      const word = words.pop();
      suffix = withEdge(suffix, word, true);
    } else if (bareWord(words[0]) !== given) {
      const word = words.shift();
      prefix = withEdge(prefix, word, false);
    } else break;
  }
  guard = 0;
  while (words.length < 2 && guard < 4) {
    guard += 1;
    const bits = prefix.trim().split(/\s+/).filter(Boolean);
    if (!bits.length) break;
    words.unshift(bits.pop());
    prefix = bits.join(' ');
  }
  const fitted = words.join(' ');
  if (words.length < 2 || words.length > 5 || !hasGiven(words, given)) return item;
  if (fitted === normalise(original) && prefix === (item.prefix || '') && suffix === (item.suffix || '')) return item;
  return { ...item, prefix, suffix, answers: [fitted] };
}

function reviewIssues(exercise) {
  const issues = [];
  if (exercise.picture) issues.push('The prompt asks for a picture and the PDF does not include one.');
  if (!exercise.items.length) issues.push('The exercise text could not be split into items.');
  for (const item of exercise.items) {
    if (!item.answers.length || !item.answers[0]) issues.push(`Item ${item.number || item.itemId} has no answer key.`);
    if (exercise.format === 'choice' && item.options && !item.options.some((option) => option.id === item.answerLetter)) {
      issues.push(`Item ${item.number} does not match an option letter.`);
    }
    if (exercise.format === 'transformation') {
      const count = wordCount(item.answers[0] || '');
      if (item.answers[0] && (count < 2 || count > 5)) {
        issues.push(`Item ${item.number} key “${item.answers[0]}” is ${count} words, outside the 2–5 word rule.`);
      }
    }
    if (/everyday her services/i.test(exercise.bodyText || '') && /policewoman/i.test(item.answers[0] || '')) {
      issues.push('The prompt says “everyday her services”, so policewoman is not a secure key.');
    }
  }
  return issues;
}

function buildLessons(lines) {
  let skill = null;
  const lessons = [];
  let current = null;
  for (let index = 0; index < lines.length; index += 1) {
    const { page, text } = lines[index];
    if (isSkillHeader(text)) {
      const code = text.match(/^(A\.\d+\.\d+|B\.\d+)/);
      skill = skillFor(code[1]) || skill;
      continue;
    }
    const start = lessonStart(text);
    if (!start) continue;
    let title = start.title;
    let next = index + 1;
    while (next < lines.length && continuesTitle(lines[next].text) && (title.endsWith('&') || title.endsWith('-') || title.endsWith('–') || !/[.!?]$/.test(title))) {
      if (isNoise(lines[next].text)) {
        next += 1;
        continue;
      }
      title = `${title} ${lines[next].text}`.replace(/\s+/g, ' ').trim();
      next += 1;
    }
    current = {
      code: start.code,
      title: title.replace(/\s+/g, ' ').trim(),
      skillId: skillFor(start.code) || skill,
      page,
      lines: [],
    };
    lessons.push(current);
    index = next - 1;
    continue;
  }
  // Second pass fills lines. Easier to rescan.
  return { lessons, skill };
}

function fillLessonLines(lines, lessons) {
  const byStart = new Map();
  let cursor = 0;
  for (const lesson of lessons) {
    while (cursor < lines.length && !(lines[cursor].page === lesson.page && lessonStart(lines[cursor].text)?.code === lesson.code)) cursor += 1;
    byStart.set(lesson, cursor);
  }
  for (let i = 0; i < lessons.length; i += 1) {
    const start = byStart.get(lessons[i]);
    const end = i + 1 < lessons.length ? byStart.get(lessons[i + 1]) : lines.length;
    lessons[i].lines = lines.slice(start, end);
  }
}

function joinCell(left, right) {
  if (!left) return right || '';
  if (!right) return left;
  if (/-$/.test(left)) return `${left}${right}`.replace(/\s+/g, ' ').trim();
  return `${left} ${right}`.replace(/\s+/g, ' ').trim();
}

function flowRule(text) {
  const cleaned = text.replace(/^●\s*/, '').trim();
  const bits = cleaned.split(/\s*→\s*/).map((bit) => bit.trim()).filter(Boolean);
  if (bits.length >= 3) return { term: bits[0], text: bits[1], example: bits.slice(2).join(' → ') };
  if (bits.length === 2) return { term: bits[0], text: '', example: bits[1] };
  return { term: cleaned, text: '', example: '' };
}

function textClusters(parts) {
  const groups = [];
  for (const part of [...parts].sort((a, b) => a.x - b.x)) {
    const last = groups[groups.length - 1];
    if (!last || part.x - last.end > 30) groups.push({ x: part.x, end: part.x + Math.max(10, part.str.length * 3.6), texts: [part.str] });
    else {
      last.texts.push(part.str);
      last.end = part.x + Math.max(10, part.str.length * 3.6);
    }
  }
  return groups
    .map((group) => ({ x: group.x, text: group.texts.join(' ').replace(/\s+/g, ' ').trim() }))
    .filter((group) => group.text);
}

function headerColumns(parts) {
  const clusters = textClusters(parts);
  if (clusters.length < 2) return null;
  const headerish = clusters.every((cluster) => /^(structure(\s*\/\s*pattern)?|function(\s*\/\s*meaning)?|meaning|example|verb|stative meaning|dynamic meaning|word|general case|suffix|general meaning)$/i.test(cluster.text));
  return headerish ? clusters.map((cluster) => cluster.x) : null;
}

function columnKey(x, columns) {
  if (!columns?.length) return x < 145 ? 'term' : x < 340 ? 'text' : 'example';
  let index = 0;
  for (let i = 0; i < columns.length - 1; i += 1) {
    const boundary = columns[i] + (columns[i + 1] - columns[i]) * 0.28;
    if (x >= boundary) index = i + 1;
  }
  if (columns.length === 2) return index === 0 ? 'term' : 'example';
  return index === 0 ? 'term' : index === columns.length - 1 ? 'example' : 'text';
}

function columnCells(parts, columns) {
  const cell = { term: [], text: [], example: [] };
  for (const cluster of textClusters(parts)) cell[columnKey(cluster.x, columns)].push(cluster.text);
  return {
    term: cell.term.join(' ').trim(),
    text: cell.text.join(' ').trim(),
    example: cell.example.join(' ').trim(),
  };
}

function isHeadingText(text) {
  return /^(important note|special cases|must-memorise|irregular words|recognition families|remember|unique|the -th|there is a change|grammar pattern)/i.test(text)
    || (/:$/.test(text) && text.length < 80);
}

function structureTheory(entries) {
  const groups = [];
  let columns = null;
  for (const entry of entries) {
    const raw = String(entry.text || '').trim();
    if (!raw || /answer key/i.test(raw)) continue;
    const detected = headerColumns(entry.parts || []);
    if (detected) {
      columns = detected;
      continue;
    }
    if (isHeadingText(raw)) columns = null;
    const prev = groups[groups.length - 1];
    const gap = prev ? prev.y - entry.y : 99;
    const close = prev && entry.page === prev.page && gap >= 0 && gap <= 15 && !raw.startsWith('●');
    if (close) {
      prev.entries.push(entry);
      prev.y = entry.y;
    } else groups.push({ page: entry.page, y: entry.y, entries: [entry], columns, bullet: raw.startsWith('●') });
  }
  const rows = groups.map((group) => {
    const joined = group.entries.map((entry) => entry.text).join(' ').replace(/\s+/g, ' ').trim();
    if (isHeadingText(group.entries[0].text)) return { term: joined, text: '', example: '' };
    if (joined.includes('→')) return { ...flowRule(joined), arrow: true };
    if (group.bullet) return { term: joined.replace(/^●\s*/, ''), text: '', example: '', bullet: true };
    const cell = { term: '', text: '', example: '' };
    for (const entry of group.entries) {
      const part = entry.parts?.length ? columnCells(entry.parts, group.columns) : { term: entry.text, text: '', example: '' };
      cell.term = joinCell(cell.term, part.term);
      cell.text = joinCell(cell.text, part.text);
      cell.example = joinCell(cell.example, part.example);
    }
    return cell;
  });

  const blocks = [];
  let list = null;
  const flush = () => {
    if (list?.items.length) blocks.push(list);
    list = null;
  };
  for (const row of rows) {
    const tidy = (value) => String(value || '').replace(/\s+([.,;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
    const term = tidy(row.term);
    const text = tidy(row.text);
    const example = tidy(row.example);
    if (!term && !text && !example) continue;
    if (isHeadingText(term) && !example) {
      flush();
      const splitAt = term.indexOf(':');
      const label = (splitAt > 0 ? term.slice(0, splitAt) : term).trim();
      const rest = splitAt > 0 ? term.slice(splitAt + 1).trim() : '';
      blocks.push({ type: 'heading', text: label });
      if (rest) blocks.push({ type: 'paragraph', text: rest });
      if (text) blocks.push({ type: 'paragraph', text });
      continue;
    }
    if (text || example || row.arrow || row.bullet) {
      if (!list) list = { type: 'list', items: [] };
      list.items.push({ term, text, example });
      continue;
    }
    flush();
    if (term.length < 72 && !/[.?!]$/.test(term)) blocks.push({ type: 'heading', text: term });
    else blocks.push({ type: 'paragraph', text: term });
  }
  flush();
  return blocks;
}

function parseLesson(lesson) {
  const content = [];
  let skippedTitle = 0;
  for (const line of lesson.lines) {
    if (isNoise(line.text) || lessonStart(line.text)) continue;
    if (skippedTitle < lesson.titleExtra) {
      skippedTitle += 1;
      continue;
    }
    content.push({ text: line.text, parts: line.parts || [], y: line.y, page: line.page });
  }
  const theoryEntries = [];
  const blocks = [];
  let mode = 'theory';
  let block = null;
  let lineState = { y: null };
  const keyLines = [];
  for (const entry of content) {
    const text = entry.text;
    if (isKeyHead(text)) {
      if (block) blocks.push(block);
      block = null;
      mode = 'key';
      continue;
    }
    if (mode === 'key') {
      keyLines.push(text);
      continue;
    }
    if (isExerciseHead(text)) {
      if (block) blocks.push(block);
      block = { head: text, body: [] };
      lineState = { y: null };
      mode = 'exercise';
      continue;
    }
    if (/practice activities/i.test(text) || text.startsWith('1. Grammar pattern') || text === 'Structure / Pattern Function / Meaning Example' || text === 'Word General Case Example' || text === 'Suffix General Meaning Example' || text === 'Word Formation General Case Example') continue;
    if (text === '2. Important note' || text === '2. Special cases and common pitfalls') {
      if (mode === 'theory') theoryEntries.push({ text: text.replace(/^\d+\.\s*/, ''), parts: [] });
      continue;
    }
    if (mode === 'theory') theoryEntries.push(entry);
    else if (block) appendExerciseLine(block, entry, lineState);
  }
  if (block) blocks.push(block);
  const keys = parseKeys(keyLines);
  const exercises = blocks.map((entry) => {
    const number = Number(entry.head.match(/\d+/)[0]);
    const kind = entry.head.startsWith('Set') ? 'set' : 'exercise';
    const reused = lesson.code === 'A.1.1.1.1' && number === 4;
    const exerciseId = reused
      ? 'pilot-nn-agent-suffixes'
      : `pdf-${lesson.skillId.toLowerCase()}-${slug(lesson.code)}-${kind}${number}`;
    const asksForPicture = picturePrompt([entry.head, ...entry.body.slice(0, 12)]);
    const body = repairPromptLines(asksForPicture ? adaptPictureBody(entry.body) : entry.body);
    const parsed = parseExercise(entry.head, body, keys, exerciseId);
    const missingChoices = parsed.missingChoices || [];
    if (reused) {
      parsed.items.forEach((item, itemIndex) => {
        item.itemId = `pilot-nn-agent-suffixes-g${String(itemIndex + 1).padStart(2, '0')}`;
      });
    }
    const exercise = {
      exerciseId,
      skillId: lesson.skillId,
      lessonCode: lesson.code,
      lessonTitle: lesson.title,
      page: lesson.page,
      number,
      kind,
      title: lesson.title,
      difficulty: difficultyOf(entry.head),
      setLabel: `Exercise ${number}`,
      format: parsed.format,
      heading: parsed.heading || '',
      instruction: instructionFor(parsed.format),
      strategyBlocks: structureTheory(theoryEntries),
      segments: parsed.segments,
      wordBank: parsed.wordBank || [],
      items: lesson.code === 'A.1.1.3.2'
        ? parsed.items.map((item) => (
          item.answers?.[0] || !DEDUCED_NOUNS[normalise(item.base)]
            ? item
            : { ...item, answers: [DEDUCED_NOUNS[normalise(item.base)]] }
        ))
        : parsed.items,
      picture: picturePrompt([entry.head, ...body.slice(0, 12)]),
      bodyText: body.join(' '),
      issues: missingChoices.length ? [`Type 1A gaps missing authored A–D options: ${missingChoices.join(', ')}`] : [],
      omitted: [],
      pending: false,
    };
    return exercise;
  });
  return exercises;
}

function isStructuredLine(text) {
  return /^(?:●|\d+\.\s|\d+$|[A-D]\.\s|Options\b|Words:)/.test(text || '') || /^[A-Z][A-Z' -]{1,}$/.test(text || '');
}

function isInstructionLine(text) {
  return /^(?:Choose the correct|Write one word|Use the word|Complete the second sentence|Do not change the word|Fill in the gaps|Transform the word)/.test(text || '');
}

function appendExerciseLine(block, entry, state) {
  const text = entry.text;
  const y = Number.isFinite(entry.y) ? entry.y : null;
  const gap = state.y == null || y == null ? 99 : state.y - y;
  const previous = block.body[block.body.length - 1] || '';
  if (!block.body.length || gap > 22 || isStructuredLine(text) || isStructuredLine(previous) || isInstructionLine(text) || isInstructionLine(previous)) block.body.push(text);
  else block.body[block.body.length - 1] = `${previous} ${text}`.replace(/\s+/g, ' ');
  if (y != null) state.y = y;
}

function instructionFor(format) {
  if (format === 'choice') return 'Choose the correct option (A, B, C or D).';
  if (format === 'bank') return 'Choose the correct option from the word bank.';
  if (format === 'transformation') return 'Complete the second sentence using the word given. Use 2–5 words, including the word given. Do not change the word given.';
  if (format === 'formation') return 'Transform the word in brackets.';
  return 'Fill in the gaps.';
}

function omitDuplicateReporting(exercises) {
  const pilotPrompts = new Set([
    'people believe that the ancient temple is over 2,000 years old.',
    'they say that the famous writer lived in this house.',
    'people think that the thieves escaped through the back door.',
    'experts expect that the museum will reopen in june.',
    'people think that the explorer discovered the island in 1890.',
  ]);
  return exercises.map((exercise) => {
    if (exercise.lessonCode !== 'A.3.4.4') return exercise;
    const kept = [];
    const omittedItems = [];
    for (const item of exercise.items) {
      if (pilotPrompts.has(normalise(item.prompt))) {
        exercise.omitted.push(`Item ${item.number} is already published in pilot-rs-reporting-passives.`);
        omittedItems.push(item);
      } else kept.push(item);
    }
    return { ...exercise, items: kept, omittedItems };
  });
}

function settleExercises(exercises) {
  return exercises.map((exercise) => {
    if (exercise.picture) {
      return {
        ...exercise,
        dropped: exercise.items,
        items: [],
        pending: true,
        issues: ['The prompt asks for a picture and the PDF does not include one.'],
      };
    }
    const kept = [];
    const dropped = [];
    const issues = [...(exercise.issues || [])];
    for (const source of exercise.items) {
      const item = exercise.format === 'transformation'
        ? fitTransformation(repairTransformation(source))
        : source;
      const itemIssues = [];
      if (!item.answers.length || !item.answers[0]) itemIssues.push(`Item ${item.number} has no answer key.`);
      if (exercise.format === 'choice' && item.answerLetter && !(item.options || []).some((option) => option.id === item.answerLetter)) {
        itemIssues.push(`Item ${item.number} key ${item.answerLetter} does not match an option.`);
      }
      if (exercise.format === 'transformation' && item.answers[0]) {
        const count = wordCount(item.answers[0]);
        const given = normalise(item.given);
        if (count < 2 || count > 5) itemIssues.push(`Item ${item.number} key “${item.answers[0]}” is ${count} words, outside the 2–5 word rule.`);
        else if (given && !answerTokens(item.answers[0]).includes(given)) {
          itemIssues.push(`Item ${item.number} key “${item.answers[0]}” does not include the given word ${item.given}.`);
        }
      }
      if (itemIssues.length) {
        issues.push(...itemIssues);
        dropped.push({ ...item, itemIssues });
      } else kept.push(item);
    }
    if (!kept.length) issues.push('No item in this exercise has a secure key.');
    return { ...exercise, items: kept, dropped, issues, pending: kept.length === 0 };
  });
}

const lines = await pdfLines();
const lessons = [];
let skill = null;
for (let index = 0; index < lines.length; index += 1) {
  const text = lines[index].text;
  if (isSkillHeader(text)) {
    skill = skillFor(text.match(/^(A\.\d+\.\d+|B\.\d+)/)[1]) || skill;
    continue;
  }
  const start = lessonStart(text);
  if (!start) continue;
  if (start.coded) {
    const following = lines.slice(index + 1, index + 12).map((line) => line.text);
    if (following.some((line) => line.startsWith(`Lesson ${start.code}.`))) continue;
  }
  let title = start.title;
  let previous = text;
  let next = index + 1;
  let titleExtra = 0;
  while (next < lines.length && titleExtra < 2 && continuesTitle(previous, lines[next].text)) {
    if (isNoise(lines[next].text)) {
      next += 1;
      continue;
    }
    title = `${title} ${lines[next].text}`.replace(/\s+/g, ' ').trim();
    previous = lines[next].text;
    titleExtra += 1;
    next += 1;
    if (!/[&–-]\s*$/.test(previous)) break;
  }
  lessons.push({
    code: start.code,
    title: displayLessonTitle(start.code, title),
    titleExtra,
    skillId: skillFor(start.code) || skill,
    page: lines[index].page,
    lines: [],
  });
}
fillLessonLines(lines, lessons);
let exercises = settleExercises(omitDuplicateReporting(lessons.flatMap(parseLesson)));

const published = exercises.filter((exercise) => !exercise.pending && exercise.items.length && exercise.exerciseId !== 'pilot-nn-agent-suffixes');
const pending = exercises.filter((exercise) => exercise.pending || exercise.issues.length || exercise.omitted.length);

const strategies = {};
for (const exercise of exercises) {
  if (exercise.strategyBlocks?.length && !strategies[exercise.lessonCode]) strategies[exercise.lessonCode] = exercise.strategyBlocks;
}

const catalog = published.map((exercise) => ({
  exerciseId: exercise.exerciseId,
  title: exercise.lessonTitle,
  setLabel: `Exercise ${exercise.number}`,
  skillId: exercise.skillId,
  kind: 'exercise',
  itemCount: exercise.items.length,
  lessonCode: exercise.lessonCode,
  difficulty: exercise.difficulty,
  href: `/training/set/${exercise.exerciseId}/?skill=${exercise.skillId}`,
}));

const itemIndex = {};
const journeys = {};
for (const exercise of published) {
  journeys[exercise.exerciseId] = {
    skillId: exercise.skillId,
    itemKeys: exercise.items.map((item) => item.itemId),
  };
  for (const item of exercise.items) {
    itemIndex[item.itemId] = {
      itemKey: item.itemId,
      skillId: exercise.skillId,
      exerciseId: exercise.exerciseId,
      setId: exercise.exerciseId,
    };
  }
}

const bank = {
  strategies,
  generatedFrom: 'TRAINING PILOTO/Training Exercises DRALO.pdf',
  lessons: lessons.map((lesson) => ({
    code: lesson.code,
    title: lesson.title,
    skillId: lesson.skillId,
    page: lesson.page,
  })),
  exercises: published.map((exercise) => ({
    exerciseId: exercise.exerciseId,
    skillId: exercise.skillId,
    lessonCode: exercise.lessonCode,
    lessonTitle: exercise.lessonTitle,
    page: exercise.page,
    title: exercise.title,
    difficulty: exercise.difficulty,
    setLabel: exercise.setLabel,
    format: exercise.format,
    heading: exercise.heading || '',
    instruction: exercise.instruction,
    wordBank: exercise.wordBank,
    segments: exercise.segments,
    items: exercise.items.map((item) => ({
      itemId: item.itemId,
      number: item.number,
      prompt: item.prompt || '',
      base: item.base || '',
      given: item.given || '',
      prefix: item.prefix || '',
      suffix: item.suffix || '',
      options: item.options || [],
      answerLetter: item.answerLetter || '',
      answers: item.answers,
    })),
  })),
  pending: pending.map((exercise) => ({
    page: exercise.page,
    lessonCode: exercise.lessonCode,
    lessonTitle: exercise.lessonTitle,
    skillId: exercise.skillId,
    label: exercise.kind === 'set' ? `Set ${exercise.number}` : `Exercise ${exercise.number}`,
    difficulty: exercise.difficulty,
    published: !exercise.pending && exercise.items.length > 0,
    issues: [...exercise.omitted, ...exercise.issues],
  })),
};

const outPath = join(root, 'src', 'data', 'trainingPdfBank.js');
writeFileSync(outPath, `/** Generated by scripts/import-training-pdf.mjs. Do not edit by hand. */\nexport const TRAINING_PDF_BANK = ${JSON.stringify(bank, null, 2)};\n`);
writeFileSync(
  join(root, 'src', 'data', 'trainingPdfCatalog.js'),
  `/** Generated by scripts/import-training-pdf.mjs. Catalog rows only: no answer keys and no theory. */\nexport const PDF_TRAINING_RESOURCES = Object.freeze(${JSON.stringify(catalog, null, 2)});\n`,
);
writeFileSync(
  join(root, 'src', 'data', 'trainingPdfItemIndex.js'),
  `/** Generated by scripts/import-training-pdf.mjs. Item identity for result recording. No answer keys. */\nexport const TRAINING_PDF_ITEMS = ${JSON.stringify(itemIndex)};\nexport const TRAINING_PDF_JOURNEYS = ${JSON.stringify(journeys)};\n`,
);
const skillIds = [...new Set(published.map((exercise) => exercise.skillId))].sort();
writeFileSync(
  join(root, 'src', 'data', 'trainingPublishedSkills.js'),
  `/** Generated by scripts/import-training-pdf.mjs. Skills with a published PDF exercise. */\nexport const PUBLISHED_TRAINING_SKILL_IDS = new Set(${JSON.stringify(skillIds)});\n`,
);
console.log(JSON.stringify({
  lessons: lessons.length,
  published: published.length,
  pending: pending.length,
  bySkill: skillIds.map((id) => [id, published.filter((exercise) => exercise.skillId === id).length]),
  pendingSample: bank.pending.slice(0, 12),
}, null, 2));
