/**
 * Build the examiner recordings for DRALO A2 Key Speaking Test 1:
 *   public/exam/a2/dralo-speaking-test-1/<step id>.mp3 (one file per examiner line)
 *
 * Usage:
 *   node --loader ./scripts/alias-loader.mjs scripts/build-a2-dralo-speaking-test1-audio.mjs
 *     [--only=part1-q01,part2-end]   only build these recordings
 *     [--redo=part1-q04,part2-q01#2] new take for these recordings, or one segment (id#index)
 *     [--no-verify]                  skip the speech-to-text check
 *     [--retempo]                    recompute the examiner's pace
 *     [--voice=sage]                 examiner voice (default sage)
 *     [--trial]                      build into the cache folder instead of public/, to compare voices
 *
 * Speech: OpenAI gpt-4o-mini-tts, one British examiner voice. Every clip is trimmed, slowed to an
 * A2 pace when needed (Rubber Band, formants preserved), loudness-normalised and checked with
 * speech-to-text against the script. Takes are cached in scripts/generated/a2-dralo-speaking-test1.
 */
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import OpenAI, { toFile } from 'openai';
import { loadEnvLocal } from './load-env-local.mjs';
import { resolveFfmpegPath } from '../src/lib/listeningAudioFfmpeg.js';
import { listA2DraloSpeakingTest1Recordings } from '../src/data/a2DraloSpeakingTest1.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, 'scripts', 'generated', 'a2-dralo-speaking-test1');
const OUT_DIR = path.join(ROOT, 'public', 'exam', 'a2', 'dralo-speaking-test-1');
const STATE_FILE = path.join(CACHE, 'state.json');
const REPORT_FILE = path.join(CACHE, 'report.json');

const TTS_MODEL = 'gpt-4o-mini-tts';
const STT_MODEL = 'gpt-4o-transcribe';
const SAMPLE_RATE = 24000;
const MP3_BITRATE = '64k';
const PROCESS_VERSION = 1;
const MAX_ATTEMPTS = 4;
const POOL = 4;
const MAX_INTERNAL_SILENCE = 1.4;
/** Words per minute after processing: an A2 examiner speaks clearly, without sounding slowed down. */
const TARGET_WPM = 132;
const MIN_TEMPO = 0.78;
/** Faster takes would need too much stretching to reach the target, so they are taken again. */
const MAX_RAW_WPM = 170;
const LEAD_IN = 0.25;
const TAIL = 0.35;

const INSTRUCTIONS = [
  'Accent: natural British English (standard southern English), with British pronunciation of every word.',
  'Role: Helen, a friendly and patient Cambridge English speaking examiner, talking face to face to one elementary (A2) candidate.',
  'Delivery: warm, calm and natural, like a real person in a real conversation. Questions sound like real questions, with natural intonation. Never robotic, never flat, never over-acted.',
  'Pace: slow, calm and very clear, slower than everyday conversation, about 110 words per minute, because the candidate is an elementary learner. Make a short natural pause at every comma, and a longer one after every full stop and question mark. Keep this slow pace for short questions too.',
  'Say exactly the words written, clearly and completely, to the very last word. Do not add, repeat or leave out any words.',
].join(' ');

const args = process.argv.slice(2);
const argList = (name) =>
  (args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
const only = argList('only');
const redo = argList('redo');
const verify = !args.includes('--no-verify');
const retempo = args.includes('--retempo');
const VOICE = argList('voice')[0] || 'sage';
/** --trial builds into the cache folder, so the published files stay untouched while comparing voices. */
const trial = args.includes('--trial');
const OUTPUT = trial ? path.join(CACHE, `trial-${VOICE}`) : OUT_DIR;
const STATE = trial ? path.join(CACHE, `state-trial-${VOICE}.json`) : STATE_FILE;
const REPORT = trial ? path.join(CACHE, `report-trial-${VOICE}.json`) : REPORT_FILE;

loadEnvLocal();
if (!process.env.OPENAI_API_KEY) {
  console.error('OPENAI_API_KEY is missing in .env.local');
  process.exit(1);
}
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const FFMPEG = resolveFfmpegPath();

for (const dir of ['raw', 'trim', 'clips', 'stt']) mkdirSync(path.join(CACHE, dir), { recursive: true });
mkdirSync(OUTPUT, { recursive: true });

const freshState = () => ({ voice: VOICE, takes: {}, tempo: null });
let state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : freshState();
if (state.voice !== VOICE) state = freshState();
const saveState = () => writeFileSync(STATE, JSON.stringify(state, null, 2));

/* ------------------------------------------------------------------ helpers */

const sha = (value) => createHash('sha1').update(value).digest('hex').slice(0, 16);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function ffmpeg(ffArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(FFMPEG, ['-hide_banner', '-nostdin', ...ffArgs], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const err = [];
    child.stderr.on('data', (d) => err.push(d));
    child.on('error', reject);
    child.on('close', (code) => {
      const stderr = Buffer.concat(err).toString('utf8');
      if (code !== 0) reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-600)}`));
      else resolve({ stderr });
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

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
];

function normalizeWords(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/\d+/g, (d) => ` ${ONES[Number(d)] || d} `)
    .replace(/\bokay\b/g, 'ok')
    .replace(/\bfavorite\b/g, 'favourite')
    .replace(/-/g, ' ')
    .replace(/[^a-z' ]+/g, ' ')
    .replace(/'/g, '')
    .split(/\s+/)
    .filter(Boolean);
}

function wordErrors(a, b) {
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

/* -------------------------------------------------------------- clip registry */

const recordings = listA2DraloSpeakingTest1Recordings().filter((r) => !only.length || only.includes(r.id));
if (!recordings.length) {
  console.error('Nothing to build.');
  process.exit(1);
}

/** Each text segment is its own take, so a line said twice still sounds like two real attempts. */
const clips = [];
for (const rec of recordings) {
  rec.segments = rec.say.map((seg, i) => {
    if (typeof seg === 'number') return { type: 'pause', sec: seg };
    const clip = { key: `${rec.id}#${i}`, recId: rec.id, text: seg };
    clips.push(clip);
    return { type: 'clip', clip };
  });
}

for (const id of redo) {
  for (const clip of clips.filter((c) => (id.includes('#') ? c.key === id : c.recId === id))) {
    state.takes[clip.key] = (state.takes[clip.key] || 0) + 1;
    console.log(`New take requested: ${clip.key} → take ${state.takes[clip.key]}`);
  }
}

/* ---------------------------------------------------------------- pipeline */

async function synthesize(clip) {
  const take = state.takes[clip.key] || 0;
  const id = sha([TTS_MODEL, VOICE, INSTRUCTIONS, clip.text, clip.key, take].join('\u0001'));
  const file = path.join(CACHE, 'raw', `${id}.wav`);
  clip.raw = file;
  if (existsSync(file)) return file;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await openai.audio.speech.create({
        model: TTS_MODEL,
        voice: VOICE,
        input: clip.text,
        instructions: INSTRUCTIONS,
        response_format: 'wav',
      });
      writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      return file;
    } catch (err) {
      if (attempt === 2) throw err;
      console.warn(`  TTS retry: ${err?.status || ''} ${err?.message || err}`);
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

/** Short clips (a few words) give no reliable pace, so they use the median of the longer ones. */
function computeTempo() {
  if (state.tempo && !retempo) return;
  const list = clips
    .filter((c) => spokenWordCount(c.text) >= 6)
    .map((c) => c.rawWpm)
    .sort((a, b) => a - b);
  if (!list.length) {
    state.tempo = state.tempo || 1;
    return;
  }
  const median = list[Math.floor(list.length / 2)];
  state.tempo = Number(Math.min(1, Math.max(MIN_TEMPO, TARGET_WPM / median)).toFixed(3));
  console.log(`Pace: raw ${Math.round(median)} wpm → ×${state.tempo} → ${Math.round(median * state.tempo)} wpm`);
}

function tempoFor(clip) {
  if (spokenWordCount(clip.text) < 4) return state.tempo || 1;
  return Number(Math.min(1, Math.max(MIN_TEMPO, TARGET_WPM / clip.rawWpm)).toFixed(3));
}

async function master(clip) {
  const tempo = tempoFor(clip);
  const id = sha(`${clip.trimmed}|${tempo}|${PROCESS_VERSION}`);
  const file = path.join(CACHE, 'clips', `${id}.wav`);
  clip.file = file;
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
    '-i', clip.file, '-af', 'silencedetect=noise=-45dB:d=0.7', '-f', 'null', '-',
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
  const allowed = Math.max(1, Math.ceil(expected.length * 0.1));
  clip.silence = await longestInternalSilence(clip);
  const problems = [];
  if (clip.errors > allowed) problems.push(`${clip.errors} word errors`);
  if (expected.length >= 3) {
    if (!expected.slice(0, 2).some((w) => heard.slice(0, 4).includes(w))) problems.push('start cut');
    if (!expected.slice(-2).some((w) => heard.slice(-4).includes(w))) problems.push('end cut');
  }
  if (clip.silence > MAX_INTERNAL_SILENCE) problems.push(`${clip.silence.toFixed(1)}s silence inside`);
  if (spokenWordCount(clip.text) >= 6 && (clip.rawWpm < 80 || clip.rawWpm > MAX_RAW_WPM)) {
    problems.push(`odd pace ${Math.round(clip.rawWpm)} wpm`);
  }
  clip.problems = problems;
  return problems.length === 0;
}

async function prepare(clip) {
  await synthesize(clip);
  await trim(clip);
  await master(clip);
}

/* --------------------------------------------------------------------- main */

console.log(`${recordings.length} recordings · ${clips.length} clips · voice ${VOICE}`);

await pool(clips, async (clip) => {
  await synthesize(clip);
  await trim(clip);
});
computeTempo();
saveState();
await pool(clips, master);

if (verify) {
  const results = await pool(clips, check);
  const score = (clip) => clip.problems.length * 100 + clip.errors;
  for (let i = 0; i < clips.length; i += 1) {
    const clip = clips[i];
    let ok = results[i];
    const tried = [{ take: state.takes[clip.key] || 0, score: score(clip) }];
    while (!ok && (state.takes[clip.key] || 0) < MAX_ATTEMPTS - 1) {
      state.takes[clip.key] = (state.takes[clip.key] || 0) + 1;
      saveState();
      console.log(`  ↻ ${clip.key} take ${state.takes[clip.key]} (${clip.problems.join(', ')})`);
      await prepare(clip);
      ok = await check(clip);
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
}

const previous = existsSync(REPORT) ? JSON.parse(readFileSync(REPORT, 'utf8')) : null;
const report = previous?.voice === VOICE ? previous : { recordings: {} };
report.generatedAt = new Date().toISOString();
report.ttsModel = TTS_MODEL;
report.sttModel = STT_MODEL;
report.voice = VOICE;
report.tempo = state.tempo;

for (const rec of recordings) {
  const pcm = [silencePcm(LEAD_IN)];
  for (const seg of rec.segments) {
    pcm.push(seg.type === 'pause' ? silencePcm(seg.sec) : readWavPcm(seg.clip.file).data);
  }
  pcm.push(silencePcm(TAIL));
  const data = Buffer.concat(pcm);
  const pcmFile = path.join(CACHE, 'clips', `${rec.id}.pcm`);
  writeFileSync(pcmFile, data);
  const outFile = path.join(OUTPUT, `${rec.id}.mp3`);
  await ffmpeg([
    '-f', 's16le', '-ar', String(SAMPLE_RATE), '-ac', '1', '-i', pcmFile,
    '-c:a', 'libmp3lame', '-b:a', MP3_BITRATE, '-write_xing', '1', '-id3v2_version', '3',
    '-metadata', `title=DRALO A2 Key Speaking Test 1 – ${rec.id}`,
    '-metadata', 'artist=DRALO',
    '-metadata', 'album=DRALO A2 Key Speaking Test 1',
    '-y', outFile,
  ]);
  const seconds = data.length / (SAMPLE_RATE * 2);
  const recClips = rec.segments.filter((s) => s.type === 'clip').map((s) => s.clip);
  const flagged = recClips.filter((c) => c.problems?.length);
  report.recordings[rec.id] = {
    file: path.relative(ROOT, outFile).replace(/\\/g, '/'),
    seconds: Number(seconds.toFixed(2)),
    clips: recClips.map((c) => ({
      text: c.text,
      transcript: c.transcript ?? null,
      errors: c.errors ?? null,
      take: state.takes[c.key] || 0,
      rawWpm: Math.round(c.rawWpm),
      tempo: tempoFor(c),
      wpm: Math.round(c.wpm),
      problems: c.problems || [],
    })),
  };
  console.log(`✔ ${rec.id}.mp3  ${seconds.toFixed(1)}s${flagged.length ? `  ⚠ ${flagged.map((c) => c.problems.join(', ')).join('; ')}` : ''}`);
}

writeFileSync(REPORT, JSON.stringify(report, null, 2));
saveState();
const flaggedTotal = clips.filter((c) => c.problems?.length).length;
console.log(`Report: ${path.relative(ROOT, REPORT)} · ${flaggedTotal} clip(s) flagged`);
