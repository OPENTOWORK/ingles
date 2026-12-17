import { getLevelExamPartDef } from '@/lib/levelsExamCatalog';
import { A2_EXAM_PARTS } from '@/lib/a2ExamCatalog';

function getA2PartDef(partNumber) {
  return A2_EXAM_PARTS.find((p) => p.partNumber === Number(partNumber)) || null;
}

const A2_PRACTICE_TASK_LABELS = {
  1: 'Multiple Choice',
  2: 'Multiple Matching',
  6: 'Guided Writing',
  7: 'Picture Story',
};

const A2_LISTENING_TASK_LABELS = {
  8: 'Multiple Choice (Pictures)',
  9: 'Gap Fill',
  10: 'Multiple Choice',
  11: 'Multiple Choice (Short Extracts)',
  12: 'Matching',
};

const A2_SPEAKING_TASK_LABELS = {
  13: 'Interview',
  14: 'Discussion',
};

const B2_WRITING_LABELS = {
  8: 'Writing Part 1 — Essay',
  9: 'Writing Part 2 — Choose one task',
};

/** Human-readable admin label for a global exam part number. */
export function getExamPartDisplayLabel(slug, partNumber) {
  const s = String(slug || 'b2').toLowerCase();
  const pn = Number(partNumber);

  if (s === 'b2' && B2_WRITING_LABELS[pn]) return B2_WRITING_LABELS[pn];

  const def =
    s === 'a2' ? getA2PartDef(pn) : getLevelExamPartDef(s, pn);
  if (!def) return `Part ${pn}`;

  if (s === 'a2' && A2_PRACTICE_TASK_LABELS[pn]) {
    const paper = pn >= 6 ? 'Writing' : 'Reading';
    return `${paper} Part ${pn} — ${A2_PRACTICE_TASK_LABELS[pn]}`;
  }

  if (s === 'a2' && A2_LISTENING_TASK_LABELS[pn]) {
    return `Listening Part ${pn - 7} — ${A2_LISTENING_TASK_LABELS[pn]}`;
  }

  if (s === 'a2' && A2_SPEAKING_TASK_LABELS[pn]) {
    return `Speaking Part ${pn - 12} — ${A2_SPEAKING_TASK_LABELS[pn]}`;
  }

  if (s === 'b1' && def.title) {
    const taskLabel = String(def.title).replace(/^Part\s*\d+:\s*/i, '').trim();
    return `${def.section} Part ${getLocalPartIndex(s, pn, def)} — ${taskLabel}`;
  }

  if ((s === 'c1' || s === 'c2') && def.title) {
    const taskLabel = String(def.title).replace(/^Part\s*\d+:\s*/i, '').trim();
    const paper =
      def.mode === 'use-of-english' ? 'Use of English' : def.mode === 'reading' ? 'Reading' : def.section;
    return `${paper} Part ${getLocalPartIndex(s, pn, def)} — ${taskLabel}`;
  }

  const section = def.section || def.title || '';
  const activity = String(def.activity || '').replace(/-/g, ' ');
  const localIndex = getLocalPartIndex(s, pn, def);

  if (def.mode === 'writing') {
    if (def.activity === 'essay') return `Writing Part ${localIndex} — Essay`;
    if (def.activity === 'email') return `Writing Part ${localIndex} — Email`;
    if (def.activity === 'part-2') return `Writing Part ${localIndex} — Choose one task`;
    return `Writing Part ${localIndex}${activity ? ` — ${activity}` : ''}`;
  }

  if (def.mode === 'speaking') {
    return `Speaking Part ${localIndex}${activity ? ` — ${activity}` : ''}`;
  }

  if (def.mode === 'listening') {
    return `Listening Part ${localIndex}${activity ? ` — ${activity}` : ''}`;
  }

  if (def.mode === 'reading') {
    return `Reading Part ${localIndex}${activity ? ` — ${activity}` : ''}`;
  }

  if (def.mode === 'use-of-english') {
    return `Use of English Part ${localIndex}${activity ? ` — ${activity}` : ''}`;
  }

  return section ? `${section} — Part ${localIndex}` : `Part ${pn}`;
}

function getLocalPartIndex(slug, partNumber, def) {
  const s = String(slug || 'b2').toLowerCase();
  const pn = Number(partNumber);
  const mode = def?.mode;

  if (s === 'b2') {
    if (mode === 'writing') return pn === 8 ? 1 : pn === 9 ? 2 : pn - 7;
    if (mode === 'listening') return pn - 9;
    if (mode === 'speaking') return pn - 13;
    if (mode === 'reading' || mode === 'use-of-english') {
      if (pn <= 4) return pn;
      if (pn <= 7) return pn - 4;
    }
  }

  if (s === 'b1') {
    if (mode === 'writing') return pn - 6;
    if (mode === 'listening') return pn - 8;
    if (mode === 'speaking') return pn - 12;
  }

  if (s === 'c1') {
    if (mode === 'writing') return pn - 8;
    if (mode === 'listening') return pn - 10;
    if (mode === 'speaking') return pn - 14;
  }

  if (s === 'c2') {
    if (mode === 'writing') return pn - 7;
    if (mode === 'listening') return pn - 9;
    if (mode === 'speaking') return pn - 13;
  }

  return pn;
}
