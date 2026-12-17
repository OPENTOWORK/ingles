/**
 * Build the DRALO A2 Key Listening Test 1 recordings:
 *   public/exam/a2/dralo-listening-test-1/part1.mp3 … part5.mp3
 *
 * Usage:
 *   node --loader ./scripts/alias-loader.mjs scripts/build-a2-dralo-listening-test1-audio.mjs
 *     [--part=1,3]        only assemble these parts
 *     [--redo=p2:5]       new take for recording p2, turn 5 (comma-separated; narrator:<words> for narrator lines)
 *     [--no-verify]       skip the speech-to-text check
 *     [--retempo]         recompute the per-speaker pace
 *
 * Speech: OpenAI gpt-4o-mini-tts, one voice per speaker. Every clip is trimmed, slowed to an
 * A2 pace when needed (Rubber Band, formants preserved), loudness-normalised and checked with
 * speech-to-text against the script.
 * Takes are cached in scripts/generated/a2-dralo-listening-test1 (gitignored).
 */
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import OpenAI, { toFile } from 'openai';
import { loadEnvLocal } from './load-env-local.mjs';
import { resolveFfmpegPath } from '../src/lib/listeningAudioFfmpeg.js';
import {
  A2_DRALO_LISTENING_TEST1_PART8 as P8,
  A2_DRALO_LISTENING_TEST1_PART9 as P9,
  A2_DRALO_LISTENING_TEST1_PART10 as P10,
  A2_DRALO_LISTENING_TEST1_PART11 as P11,
  A2_DRALO_LISTENING_TEST1_PART12 as P12,
} from '../src/data/a2DraloListeningTest1.js';
import {
  MUST_HEAR,
  RECORDINGS,
  SPEAKERS,
  TIMING,
  speakerInstructions,
} from './data/a2-dralo-listening-test1-audio.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, 'scripts', 'generated', 'a2-dralo-listening-test1');
const OUT_DIR = path.join(ROOT, 'public', 'exam', 'a2', 'dralo-listening-test-1');
const STATE_FILE = path.join(CACHE, 'state.json');
const REPORT_FILE = path.join(CACHE, 'report.json');

const TTS_MODEL = 'gpt-4o-mini-tts';
const STT_MODEL = 'gpt-4o-transcribe';
const SAMPLE_RATE = 24000;
const MP3_BITRATE = '64k';
const PROCESS_VERSION = 2;
const MAX_ATTEMPTS = 4;
const POOL = 4;
const MAX_INTERNAL_SILENCE = 1.6;
const NOT_BRITISH_OR_REDUCED = [/\bgonna\b/i, /\bwanna\b/i, /\bgotta\b/i, /\bmom\b/i, /\bmommy\b/i];

/** Words per minute after processing (A2: clear and unhurried). */
const TARGET_WPM = { narrator: 132, mrsWilson: 140, default: 146 };
const MIN_TEMPO = 0.72;

const args = process.argv.slice(2);
const argValue = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] || '';
const onlyParts = argValue('part')
  .split(',')
  .map((n) => Number(n))
  .filter(Boolean);
const redo = argValue('redo')
  .split(',')
  .filter(Boolean);
const verify = !args.includes('--no-verify');
const retempo = args.includes('--retempo');

loadEnvLocal();
if (!process.env.OPENAI_API_KEY) {
  console.error('OPENAI_API_KEY is missing in .env.local');
  process.exit(1);
}
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const FFMPEG = resolveFfmpegPath();

for (const dir of ['raw', 'trim', 'clips', 'stt', 'work']) mkdirSync(path.join(CACHE, dir), { recursive: true });
mkdirSync(OUT_DIR, { recursive: true });

const state = existsSync(STATE_FILE)
  ? JSON.parse(readFileSync(STATE_FILE, 'utf8'))
  : { takes: {}, tempo: {} };
const saveState = () => writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));

/* ------------------------------------------------------------------ helpers */

const sha = (value) => createHash('sha1').update(value).digest('hex').slice(0, 16);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ffmpeg(ffArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG, ['-hide_banner', '-nostdin', ...ffArgs], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const out = [];
    const err = [];
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => err.push(d));
    child.on('error', reject);
    child.on('close', (code) => {
      const stderr = Buffer.concat(err).toString('utf8');
      if (code !== 0) reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-600)}`));
      else resolve({ stdout: Buffer.concat(out), stderr });
    });
  });
}

async function pool(items, worker, size = POOL) {
  const results = new Array(items.length);
  let next = 0;
  const run = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      results[i] = await worker(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, run));
  return results;
}

function readWavPcm(file) {
  const buf = readFileSync(file);
  let offset = 12;
  let fmt = null;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    let size = buf.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (id === 'fmt ') {
      fmt = {
        channels: buf.readUInt16LE(start + 2),
        sampleRate: buf.readUInt32LE(start + 4),
        bits: buf.readUInt16LE(start + 14),
      };
    }
    if (id === 'data') {
      if (size === 0xffffffff || start + size > buf.length) size = buf.length - start;
      if (!fmt) break;
      return { ...fmt, data: buf.subarray(start, start + size) };
    }
    offset = start + size + (size % 2);
  }
  throw new Error(`Unreadable WAV: ${file}`);
}

const wavSeconds = (file) => {
  const w = readWavPcm(file);
  return w.data.length / (w.sampleRate * w.channels * (w.bits / 8));
};

const silencePcm = (sec) => Buffer.alloc(Math.round(sec * SAMPLE_RATE) * 2);

/* ------------------------------------------------------------ text helpers */

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function numberWords(n) {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
  if (n < 1000) {
    return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${numberWords(n % 100)}` : ''}`;
  }
  return String(n);
}

function collapseSpelledLetters(words) {
  const out = [];
  let run = [];
  const flush = () => {
    if (run.length >= 3) out.push(run.join(''));
    else out.push(...run);
    run = [];
  };
  for (const w of words) {
    if (w.length === 1) run.push(w);
    else {
      flush();
      out.push(w);
    }
  }
  flush();
  return out;
}

function normalizeWords(text) {
  let t = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'");
  t = t.replace(/£\s*(\d+)(?:\.\d{2})?/g, (_, p) => ` ${numberWords(Number(p))} pounds `);
  t = t.replace(/\b(\d{1,2})[:.](\d{2})\s*(?:a\.?\s?m\.?|p\.?\s?m\.?)?/g, (_, h, m) =>
    ` ${numberWords(Number(h))} ${m === '00' ? "o'clock" : numberWords(Number(m))} `,
  );
  t = t.replace(/\b(\d+)(?:st|nd|rd|th)\b/g, (_, d) => ` ${numberWords(Number(d))} `);
  t = t.replace(/\d+/g, (d) => ` ${numberWords(Number(d))} `);
  t = t
    .replace(/\bmister\b/g, 'mr')
    .replace(/\bokay\b/g, 'ok')
    .replace(/\bo\.k\.?/g, 'ok')
    .replace(/-/g, ' ')
    .replace(/[^a-z' ]+/g, ' ')
    .replace(/'/g, '');
  return collapseSpelledLetters(t.split(/\s+/).filter(Boolean));
}

function wordErrors(expected, actual) {
  const a = expected;
  const b = actual;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

const spokenWordCount = (text) => String(text).split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length;

/* ---------------------------------------------------------------- part plans */

const say = (text) => ({ type: 'clip', speaker: 'narrator', text });
const pause = (sec) => ({ type: 'pause', sec });
const rec = (id) => ({ type: 'rec', id });
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function heardTwice(id, after = TIMING.afterRecording) {
  return [rec(id), pause(after), say('Now listen again.'), pause(TIMING.afterListenAgain), rec(id)];
}

function partOpening(word, rubric) {
  return [say(`Part ${word}.`), pause(TIMING.afterPartTitle), say(rubric), pause(TIMING.afterRubric)];
}

const PLANS = [
  {
    part: 1,
    file: 'part1.mp3',
    title: 'Part 1',
    segments: () => [
      ...partOpening('one', 'For each question, choose the correct answer.'),
      say('Look at question one.'),
      pause(TIMING.lookAtPart1Question),
      ...P8.items.flatMap((item, i) => [
        say(`Question ${numberWords(item.questionNumber)}. ${item.prompt}`),
        pause(TIMING.afterQuestionLine),
        ...heardTwice(`p1q${i + 1}`),
        pause(i < P8.items.length - 1 ? TIMING.betweenQuestions : TIMING.beforeEnd),
      ]),
      say('That is the end of Part one.'),
    ],
  },
  {
    part: 2,
    file: 'part2.mp3',
    title: 'Part 2',
    segments: () => [
      ...partOpening(
        'two',
        'For each question, write the correct answer in the gap. Write one word, or a number, or a date, or a time.',
      ),
      say('Look at questions six to ten now. You have ten seconds.'),
      pause(TIMING.readQuestions[9]),
      say(P9.intro),
      pause(2),
      ...heardTwice('p2', 3),
      pause(TIMING.beforeEnd),
      say('That is the end of Part two.'),
    ],
  },
  {
    part: 3,
    file: 'part3.mp3',
    title: 'Part 3',
    segments: () => [
      ...partOpening('three', 'For each question, choose the correct answer.'),
      say('Look at questions eleven to fifteen now. You have twenty seconds.'),
      pause(TIMING.readQuestions[10]),
      say(P10.intro),
      pause(2),
      ...heardTwice('p3', 3),
      pause(TIMING.beforeEnd),
      say('That is the end of Part three.'),
    ],
  },
  {
    part: 4,
    file: 'part4.mp3',
    title: 'Part 4',
    segments: () => [
      ...partOpening('four', 'For each question, choose the correct answer.'),
      ...P11.items.flatMap((item, i) => [
        say(`Question ${numberWords(item.questionNumber)}. ${item.context} ${item.prompt}`),
        pause(TIMING.readPart4Options),
        ...heardTwice(`p4q${item.questionNumber}`),
        pause(i < P11.items.length - 1 ? TIMING.betweenQuestions : TIMING.beforeEnd),
      ]),
      say('That is the end of Part four.'),
    ],
  },
  {
    part: 5,
    file: 'part5.mp3',
    title: 'Part 5',
    segments: () => [
      ...partOpening('five', 'For each question, choose the correct answer.'),
      say('Look at questions twenty-one to twenty-five now. You have fifteen seconds.'),
      pause(TIMING.readQuestions[12]),
      say(P12.introLines[0]),
      pause(2),
      ...heardTwice('p5', 3),
      pause(TIMING.beforeEnd),
      say('That is the end of Part five.'),
    ],
  },
];

/* -------------------------------------------------------------- clip registry */

const clips = new Map();

function clipFor(speaker, text, recId = null, turn = null) {
  if (!SPEAKERS[speaker]) throw new Error(`Unknown speaker ${speaker}`);
  const key = sha(`${speaker}\u0001${text}`);
  if (!clips.has(key)) clips.set(key, { key, speaker, text, recId, turn });
  return clips.get(key);
}

for (const plan of PLANS) {
  for (const seg of plan.segments()) {
    if (seg.type === 'clip') clipFor(seg.speaker, seg.text);
    if (seg.type === 'rec') {
      const turns = RECORDINGS[seg.id];
      if (!turns) throw new Error(`Missing recording ${seg.id}`);
      turns.forEach(([speaker, text], i) => clipFor(speaker, text, seg.id, i));
    }
  }
}

for (const item of redo) {
  const [recId, turn] = item.split(':');
  for (const clip of clips.values()) {
    const narratorMatch =
      recId === 'narrator' && clip.speaker === 'narrator' && clip.text.toLowerCase().includes(String(turn).toLowerCase());
    if (narratorMatch || (clip.recId === recId && (turn === undefined || clip.turn === Number(turn)))) {
      state.takes[clip.key] = (state.takes[clip.key] || 0) + 1;
      console.log(`New take requested: ${recId}:${clip.turn} → take ${state.takes[clip.key]}`);
    }
  }
}

/* ---------------------------------------------------------------- pipeline */

async function synthesize(clip) {
  const take = state.takes[clip.key] || 0;
  const { voice } = SPEAKERS[clip.speaker];
  const instructions = speakerInstructions(clip.speaker);
  const id = sha([TTS_MODEL, voice, instructions, clip.text, take].join('\u0001'));
  const file = path.join(CACHE, 'raw', `${id}.wav`);
  clip.raw = file;
  if (existsSync(file)) return file;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await openai.audio.speech.create({
        model: TTS_MODEL,
        voice,
        input: clip.text,
        instructions,
        response_format: 'wav',
      });
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      return file;
    } catch (err) {
      if (attempt === 2) throw err;
      console.warn(`  TTS retry (${clip.speaker}): ${err?.status || ''} ${err?.message || err}`);
      await sleep(2000 * (attempt + 1));
    }
  }
  return file;
}

const TRIM_FILTER = [
  'silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB:start_silence=0.05',
  'areverse',
  'silenceremove=start_periods=1:start_duration=0:start_threshold=-50dB:start_silence=0.12',
  'areverse',
].join(',');

async function trim(clip) {
  const file = path.join(CACHE, 'trim', `${path.basename(clip.raw, '.wav')}.wav`);
  clip.trimmed = file;
  if (!existsSync(file)) {
    await ffmpeg([
      '-i', clip.raw,
      '-af', `aresample=${SAMPLE_RATE},${TRIM_FILTER}`,
      '-ac', '1', '-ar', String(SAMPLE_RATE), '-c:a', 'pcm_s16le', '-y', file,
    ]);
  }
  clip.rawSeconds = wavSeconds(file);
  clip.rawWpm = (spokenWordCount(clip.text) / clip.rawSeconds) * 60;
  return file;
}

function computeTempo() {
  const bySpeaker = new Map();
  for (const clip of clips.values()) {
    if (spokenWordCount(clip.text) < 6) continue;
    if (!bySpeaker.has(clip.speaker)) bySpeaker.set(clip.speaker, []);
    bySpeaker.get(clip.speaker).push(clip.rawWpm);
  }
  for (const speaker of Object.keys(SPEAKERS)) {
    if (!retempo && state.tempo[speaker]) continue;
    const list = (bySpeaker.get(speaker) || []).sort((a, b) => a - b);
    if (!list.length) {
      state.tempo[speaker] = state.tempo[speaker] || 1;
      continue;
    }
    const median = list[Math.floor(list.length / 2)];
    const target = TARGET_WPM[speaker] || TARGET_WPM.default;
    state.tempo[speaker] = Number(Math.min(1, Math.max(MIN_TEMPO, target / median)).toFixed(3));
  }
}

async function master(clip) {
  const tempo = state.tempo[clip.speaker] || 1;
  const id = sha(`${clip.trimmed}|${tempo}|${PROCESS_VERSION}`);
  const file = path.join(CACHE, 'clips', `${id}.wav`);
  clip.file = file;
  clip.tempo = tempo;
  if (!existsSync(file)) {
    const pre = [
      tempo < 0.995 ? `rubberband=tempo=${tempo}:formant=preserved:pitchq=quality` : null,
      'highpass=f=70',
    ]
      .filter(Boolean)
      .join(',');
    const target = 'I=-18:TP=-1.5:LRA=11';
    const { stderr } = await ffmpeg([
      '-i', clip.trimmed,
      '-af', `${pre},loudnorm=${target}:print_format=json`,
      '-f', 'null', '-',
    ]);
    const m = JSON.parse(stderr.slice(stderr.lastIndexOf('{'), stderr.lastIndexOf('}') + 1));
    if (!Number.isFinite(Number(m.input_i))) throw new Error(`Silent take for "${clip.text}"`);
    const seconds = clip.rawSeconds / tempo;
    const fadeOutStart = Math.max(0, seconds - 0.04).toFixed(3);
    await ffmpeg([
      '-i', clip.trimmed,
      '-af',
      [
        pre,
        `loudnorm=${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`,
        `aresample=${SAMPLE_RATE}`,
        'afade=t=in:d=0.012',
        `afade=t=out:st=${fadeOutStart}:d=0.04`,
      ].join(','),
      '-ac', '1', '-ar', String(SAMPLE_RATE), '-c:a', 'pcm_s16le', '-y', file,
    ]);
  }
  clip.seconds = wavSeconds(file);
  clip.wpm = (spokenWordCount(clip.text) / clip.seconds) * 60;
  return file;
}

async function longestInternalSilence(clip) {
  const { stderr } = await ffmpeg([
    '-i', clip.file, '-af', 'silencedetect=noise=-45dB:d=0.8', '-f', 'null', '-',
  ]);
  const starts = [...stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...stderr.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  let longest = 0;
  starts.forEach((s, i) => {
    const e = ends[i] ?? clip.seconds;
    if (s < 0.2 || e > clip.seconds - 0.2) return;
    longest = Math.max(longest, e - s);
  });
  return longest;
}

async function transcribe(clip) {
  const audio = readFileSync(clip.file);
  const cacheFile = path.join(CACHE, 'stt', `${sha(audio)}.txt`);
  if (existsSync(cacheFile)) return readFileSync(cacheFile, 'utf8');
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await openai.audio.transcriptions.create({
        file: await toFile(audio, 'clip.wav', { type: 'audio/wav' }),
        model: STT_MODEL,
        language: 'en',
      });
      const text = String(res.text || '').trim();
      writeFileSync(cacheFile, text);
      return text;
    } catch (err) {
      if (attempt === 2) throw err;
      await sleep(2000 * (attempt + 1));
    }
  }
  return '';
}

async function check(clip) {
  clip.transcript = await transcribe(clip);
  const expected = normalizeWords(clip.text);
  const heard = normalizeWords(clip.transcript);
  clip.errors = wordErrors(expected, heard);
  clip.allowed = Math.max(1, Math.ceil(expected.length * 0.12));
  clip.silence = await longestInternalSilence(clip);
  const problems = [];
  if (clip.errors > clip.allowed) problems.push(`${clip.errors} word errors`);
  for (const re of NOT_BRITISH_OR_REDUCED) {
    const hit = clip.transcript.match(re);
    if (hit && !re.test(clip.text)) problems.push(`said "${hit[0]}"`);
  }
  if (expected.length >= 4) {
    const head = heard.slice(0, 6);
    const tail = heard.slice(-6);
    if (!expected.slice(0, 3).some((w) => head.includes(w))) problems.push('start cut');
    if (expected.slice(-3).filter((w) => tail.includes(w)).length < 2) problems.push('end cut');
  }
  if (clip.silence > MAX_INTERNAL_SILENCE) problems.push(`${clip.silence.toFixed(1)}s silence inside`);
  if (spokenWordCount(clip.text) >= 6 && (clip.rawWpm < 80 || clip.rawWpm > 260)) {
    problems.push(`odd pace ${Math.round(clip.rawWpm)} wpm`);
  }
  clip.problems = problems;
  return problems.length === 0;
}

function mustHearFailures() {
  const failures = [];
  for (const [recId, phrases] of Object.entries(MUST_HEAR)) {
    const turns = [...clips.values()].filter((c) => c.recId === recId).sort((a, b) => a.turn - b.turn);
    if (!turns.length) continue;
    const heard = ` ${turns.map((c) => normalizeWords(c.transcript || '').join(' ')).join(' ')} `;
    const heardJoined = heard.replace(/ /g, '');
    for (const phrase of phrases) {
      const wanted = ` ${normalizeWords(phrase).join(' ')} `;
      if (heard.includes(wanted) || heardJoined.includes(wanted.replace(/ /g, ''))) continue;
      const owner = turns.find((c) => ` ${normalizeWords(c.text).join(' ')} `.includes(wanted));
      failures.push({ recId, phrase, clip: owner || null });
    }
  }
  const spelled = [...clips.values()].find((c) => /B\. A\. R\. L\. O\. W\./.test(c.text));
  if (spelled && !/b\W+a\W+r\W+l\W+o\W+w/i.test(spelled.transcript || '')) {
    failures.push({ recId: spelled.recId, phrase: 'B-A-R-L-O-W spelled', clip: spelled });
  }
  return failures;
}

async function prepare(clip) {
  await synthesize(clip);
  await trim(clip);
  await master(clip);
}

async function retake(clip, reason) {
  state.takes[clip.key] = (state.takes[clip.key] || 0) + 1;
  saveState();
  console.log(`  ↻ ${clip.recId || 'narrator'}${clip.turn != null ? `:${clip.turn}` : ''} take ${state.takes[clip.key]} (${reason})`);
  await prepare(clip);
  return check(clip);
}

/* --------------------------------------------------------------------- main */

const all = [...clips.values()];
console.log(`${all.length} clips · ${Object.keys(RECORDINGS).length} recordings`);

await pool(all, async (clip) => {
  await synthesize(clip);
  await trim(clip);
});
computeTempo();
saveState();
console.log('Pace (tempo factor per speaker):');
for (const [speaker, tempo] of Object.entries(state.tempo)) {
  const list = all.filter((c) => c.speaker === speaker && spokenWordCount(c.text) >= 6);
  if (!list.length) continue;
  const raw = list.map((c) => c.rawWpm).sort((a, b) => a - b)[Math.floor(list.length / 2)];
  console.log(`  ${speaker.padEnd(16)} ${SPEAKERS[speaker].voice.padEnd(7)} raw ${Math.round(raw)} wpm → ×${tempo} → ${Math.round(raw * tempo)} wpm`);
}
await pool(all, master);

if (verify) {
  const results = await pool(all, check);
  const score = (clip) => clip.problems.length * 100 + clip.errors;
  for (let i = 0; i < all.length; i += 1) {
    const clip = all[i];
    let ok = results[i];
    const tried = [{ take: state.takes[clip.key] || 0, score: score(clip) }];
    while (!ok && (state.takes[clip.key] || 0) < MAX_ATTEMPTS - 1) {
      ok = await retake(clip, clip.problems.join(', '));
      tried.push({ take: state.takes[clip.key], score: score(clip) });
    }
    if (!ok) {
      const best = tried.sort((a, b) => a.score - b.score)[0];
      if (best.take !== state.takes[clip.key]) {
        state.takes[clip.key] = best.take;
        await prepare(clip);
        await check(clip);
      }
      console.warn(`  ⚠ kept best take for "${clip.text.slice(0, 60)}": ${clip.problems.join(', ')}`);
    }
  }
  let failures = mustHearFailures();
  for (let round = 0; failures.length && round < MAX_ATTEMPTS; round += 1) {
    for (const f of failures) {
      console.log(`  missing "${f.phrase}" in ${f.recId}`);
      if (f.clip && (state.takes[f.clip.key] || 0) < MAX_ATTEMPTS + 2) await retake(f.clip, `missing "${f.phrase}"`);
    }
    failures = mustHearFailures();
  }
  if (failures.length) {
    console.warn('⚠ Still missing after retakes:', failures.map((f) => `${f.recId}: ${f.phrase}`).join('; '));
  }
}

const report = { generatedAt: new Date().toISOString(), ttsModel: TTS_MODEL, sttModel: STT_MODEL, parts: [], clips: [] };

for (const plan of PLANS) {
  if (onlyParts.length && !onlyParts.includes(plan.part)) continue;
  const pcm = [];
  const segments = plan.segments();
  segments.forEach((seg, i) => {
    if (seg.type === 'pause') pcm.push(silencePcm(seg.sec));
    if (seg.type === 'clip') pcm.push(readWavPcm(clipFor(seg.speaker, seg.text).file).data);
    if (seg.type === 'rec') {
      RECORDINGS[seg.id].forEach(([speaker, text], t) => {
        if (t > 0) {
          const gap = speaker === RECORDINGS[seg.id][t - 1][0]
            ? TIMING.betweenMonologueParagraphs
            : TIMING.betweenTurns[(t + i) % TIMING.betweenTurns.length];
          pcm.push(silencePcm(gap));
        }
        pcm.push(readWavPcm(clipFor(speaker, text).file).data);
      });
    }
  });
  pcm.unshift(silencePcm(0.4));
  pcm.push(silencePcm(1));
  const pcmFile = path.join(CACHE, 'work', `part${plan.part}.pcm`);
  writeFileSync(pcmFile, Buffer.concat(pcm));
  const outFile = path.join(OUT_DIR, plan.file);
  await ffmpeg([
    '-f', 's16le', '-ar', String(SAMPLE_RATE), '-ac', '1', '-i', pcmFile,
    '-c:a', 'libmp3lame', '-b:a', MP3_BITRATE, '-write_xing', '1', '-id3v2_version', '3',
    '-metadata', `title=DRALO A2 Key Listening Test 1 – ${plan.title}`,
    '-metadata', 'artist=DRALO',
    '-metadata', 'album=DRALO A2 Key Listening Test 1',
    '-y', outFile,
  ]);
  const seconds = Buffer.concat(pcm).length / (SAMPLE_RATE * 2);
  const mm = Math.floor(seconds / 60);
  const ss = Math.round(seconds % 60).toString().padStart(2, '0');
  console.log(`✔ ${plan.file}  ${mm}:${ss}`);
  report.parts.push({ part: plan.part, file: plan.file, seconds: Number(seconds.toFixed(1)) });
}

report.clips = all.map((c) => ({
  recId: c.recId,
  turn: c.turn,
  speaker: c.speaker,
  voice: SPEAKERS[c.speaker].voice,
  take: state.takes[c.key] || 0,
  text: c.text,
  transcript: c.transcript || null,
  errors: c.errors ?? null,
  rawWpm: Math.round(c.rawWpm),
  wpm: Math.round(c.wpm),
  seconds: Number((c.seconds || 0).toFixed(2)),
  problems: c.problems || [],
}));
writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));
saveState();

const flagged = report.clips.filter((c) => c.problems.length);
console.log(`Report: ${path.relative(ROOT, REPORT_FILE)} · ${flagged.length} clip(s) flagged`);
