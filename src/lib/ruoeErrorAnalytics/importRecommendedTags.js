import { getRuoeAnswerCorrection } from '@/lib/ruoeErrorAnalytics/contentCorrections';
import { parseCsv } from '@/lib/ruoeErrorAnalytics/parseCsv';
import { resolveRuoeTrainingDestination } from '@/lib/ruoeErrorAnalytics/taxonomy';

const TAG_ID = /^EX(\d{3})P([1-4])(\d{2})([A-Z]{2})$/;

/** Global question number of the first item in each part. */
const PART_ITEM_BASE = Object.freeze({ 1: 1, 2: 9, 3: 17, 4: 25 });
const PART_ITEM_COUNT = Object.freeze({ 1: 8, 2: 8, 3: 8, 4: 6 });

export function ruoeRelativeItem(part, item) {
  const base = PART_ITEM_BASE[part];
  if (!base) return null;
  return item - base + 1;
}

export function splitAcceptedAnswers(liveAnswer) {
  return String(liveAnswer || '')
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);
}

function partKey(exam, part) {
  return `${exam}:${part}`;
}

function emptyReport() {
  return {
    items: [],
    drift: [],
    unmatched: [],
    duplicates: [],
    taxonomyGaps: [],
    unconnected: [],
    contentCorrections: [],
    correctionProblems: [],
  };
}

/**
 * Join the recommended audit to live part UUIDs.
 * A part whose enunciado SHA-256 differs from the manifest is skipped whole.
 * Pipe-separated answers stay one item. The Exam 20 answer correction is local only.
 */
export function importRuoeRecommendedTags({
  recommendedCsv,
  manifestCsv,
  currentFingerprints = null,
} = {}) {
  const report = emptyReport();
  const recommended = parseCsv(recommendedCsv);
  const manifestRows = parseCsv(manifestCsv);
  const manifestByPart = new Map();

  for (const row of manifestRows) {
    const exam = Number(row.exam);
    const part = Number(row.part);
    const key = partKey(exam, part);
    if (manifestByPart.has(key)) {
      report.unmatched.push({
        reason: 'duplicate-manifest-part',
        exam,
        part,
        liveQuestionUuid: row.live_question_uuid || '',
      });
      continue;
    }
    manifestByPart.set(key, {
      exam,
      part,
      liveQuestionUuid: String(row.live_question_uuid || '').trim(),
      sha256: String(row.live_content_sha256 || '').trim().toLowerCase(),
    });
  }

  const fingerprints = normalizeFingerprints(currentFingerprints);
  const seenTagIds = new Set();
  const seenItems = new Set();
  const pendingByPart = new Map();

  for (const row of recommended) {
    const parsed = parseRecommendedRow(row);
    if (parsed.error) {
      if (parsed.error === 'taxonomy-gap') report.taxonomyGaps.push(parsed.detail);
      else report.unmatched.push(parsed.detail);
      continue;
    }

    if (seenTagIds.has(parsed.tagId) || seenItems.has(parsed.itemKey)) {
      report.duplicates.push({
        tagId: parsed.tagId,
        exam: parsed.exam,
        part: parsed.part,
        item: parsed.item,
        reason: seenTagIds.has(parsed.tagId) ? 'duplicate-tag-id' : 'duplicate-item',
      });
      continue;
    }
    seenTagIds.add(parsed.tagId);
    seenItems.add(parsed.itemKey);

    const manifest = manifestByPart.get(partKey(parsed.exam, parsed.part));
    if (!manifest?.liveQuestionUuid) {
      report.unmatched.push({
        reason: 'missing-manifest-part',
        tagId: parsed.tagId,
        exam: parsed.exam,
        part: parsed.part,
        item: parsed.item,
      });
      continue;
    }

    const destination = resolveRuoeTrainingDestination(parsed.tag);
    if (!isConnectedDestination(destination)) {
      report.unconnected.push({
        tagId: parsed.tagId,
        tag: parsed.tag,
        reason: destination ? 'invalid-training-destination' : 'unknown-exam-tag',
      });
      continue;
    }

    const bucketKey = partKey(parsed.exam, parsed.part);
    if (!pendingByPart.has(bucketKey)) pendingByPart.set(bucketKey, { manifest, rows: [] });
    pendingByPart.get(bucketKey).rows.push({ ...parsed, destination });
  }

  for (const { manifest, rows } of pendingByPart.values()) {
    const current = fingerprints.get(manifest.liveQuestionUuid) || '';
    if (!current || current !== manifest.sha256) {
      report.drift.push({
        exam: manifest.exam,
        part: manifest.part,
        liveQuestionUuid: manifest.liveQuestionUuid,
        manifestSha256: manifest.sha256,
        currentSha256: current || null,
        reason: current ? 'enunciado-sha256-mismatch' : 'missing-current-fingerprint',
        skippedItems: rows.length,
      });
      continue;
    }

    for (const parsed of rows) {
      const corrected = applyLocalCorrection(parsed, report);
      if (!corrected) continue;
      report.items.push({
        tagId: corrected.tagId,
        exam: corrected.exam,
        part: corrected.part,
        item: corrected.item,
        relativeItem: corrected.relativeItem,
        liveQuestionUuid: manifest.liveQuestionUuid,
        tag: corrected.tag,
        acceptedAnswers: corrected.acceptedAnswers,
        ...(corrected.contentCorrection ? { contentCorrection: corrected.contentCorrection } : {}),
      });
    }
  }

  report.items.sort(compareItems);
  report.drift.sort((a, b) => a.exam - b.exam || a.part - b.part);
  report.counts = buildCounts(report.items);
  return report;
}

function isConnectedDestination(destination) {
  if (!destination?.examTag || !destination.skillId || !destination.visibleName || !destination.section) {
    return false;
  }
  if (!destination.block) return false;
  if (destination.availability === 'coming_soon') return destination.trainingRoute == null;
  if (destination.availability === 'available') {
    return destination.trainingRoute === `/training/?skill=${destination.skillId}`;
  }
  return false;
}

function parseRecommendedRow(row) {
  const tagId = String(row.tag_id || '').trim();
  const exam = Number(row.exam);
  const part = Number(row.part);
  const item = Number(row.item);
  const tag = String(row.recommended_tag || '').trim();
  const detail = { tagId, exam, part, item, tag, liveAnswer: row.live_answer || '' };

  if (tag === 'TAXONOMY_GAP') {
    return { error: 'taxonomy-gap', detail: { ...detail, reason: 'taxonomy-gap' } };
  }

  const match = TAG_ID.exec(tagId);
  if (!match) {
    return { error: 'unmatched', detail: { ...detail, reason: 'tag-id-unparsed' } };
  }

  const idExam = Number(match[1]);
  const idPart = Number(match[2]);
  const idRelative = Number(match[3]);
  const idTag = match[4];
  const relativeItem = ruoeRelativeItem(part, item);
  const expectedCount = PART_ITEM_COUNT[part];

  if (
    idExam !== exam ||
    idPart !== part ||
    idTag !== tag ||
    !expectedCount ||
    relativeItem == null ||
    relativeItem < 1 ||
    relativeItem > expectedCount ||
    idRelative !== relativeItem ||
    item !== PART_ITEM_BASE[part] + relativeItem - 1
  ) {
    return { error: 'unmatched', detail: { ...detail, reason: 'tag-id-does-not-match-item' } };
  }

  const acceptedAnswers = splitAcceptedAnswers(row.live_answer);
  if (!acceptedAnswers.length) {
    return { error: 'unmatched', detail: { ...detail, reason: 'missing-accepted-answer' } };
  }

  return {
    tagId,
    exam,
    part,
    item,
    relativeItem,
    tag,
    acceptedAnswers,
    itemKey: `${exam}:${part}:${item}`,
  };
}

function applyLocalCorrection(parsed, report) {
  const correction = getRuoeAnswerCorrection(parsed.tagId);
  if (!correction) return parsed;

  const audited = parsed.acceptedAnswers;
  if (correction.addedAnswers?.length && !correction.removedAnswers?.length) {
    const base = correction.acceptedAnswers.filter((answer) => !correction.addedAnswers.includes(answer));
    const matches = audited.length === base.length
      && audited.every((answer, index) => answer === base[index]);
    if (!matches) {
      report.correctionProblems.push({
        tagId: parsed.tagId,
        reason: 'approved-correction-does-not-match-audited-answers',
        auditedAnswers: audited,
      });
      return null;
    }
    report.contentCorrections.push({
      tagId: parsed.tagId,
      exam: parsed.exam,
      part: parsed.part,
      item: parsed.item,
      addedAnswers: [...correction.addedAnswers],
      acceptedAnswers: [...correction.acceptedAnswers],
      writtenToDatabase: false,
    });
    return {
      ...parsed,
      acceptedAnswers: [...correction.acceptedAnswers],
      contentCorrection: {
        addedAnswers: [...correction.addedAnswers],
        auditedAnswers: [...audited],
      },
    };
  }

  const missing = (correction.removedAnswers || []).filter((answer) => !audited.includes(answer));
  const next = audited.filter((answer) => !correction.removedAnswers.includes(answer));
  const matches =
    missing.length === 0 &&
    next.length === correction.acceptedAnswers.length &&
    next.every((answer, index) => answer === correction.acceptedAnswers[index]);

  if (!matches) {
    report.correctionProblems.push({
      tagId: parsed.tagId,
      reason: 'approved-correction-does-not-match-audited-answers',
      auditedAnswers: audited,
    });
    return null;
  }

  const applied = {
    tagId: parsed.tagId,
    exam: parsed.exam,
    part: parsed.part,
    item: parsed.item,
    removedAnswers: [...correction.removedAnswers],
    acceptedAnswers: [...correction.acceptedAnswers],
    writtenToDatabase: false,
    liveOpenAnswers: correction.liveOpenAnswers,
  };
  report.contentCorrections.push(applied);

  return {
    ...parsed,
    acceptedAnswers: [...correction.acceptedAnswers],
    contentCorrection: {
      removedAnswers: [...correction.removedAnswers],
      auditedAnswers: [...audited],
    },
  };
}

function normalizeFingerprints(currentFingerprints) {
  const map = new Map();
  if (!currentFingerprints) return map;
  if (currentFingerprints instanceof Map) {
    for (const [uuid, sha] of currentFingerprints) {
      map.set(String(uuid), String(sha || '').toLowerCase());
    }
    return map;
  }
  if (Array.isArray(currentFingerprints)) {
    for (const row of currentFingerprints) {
      const uuid = row.liveQuestionUuid || row.live_question_uuid || row.id;
      const sha = row.sha256 || row.live_content_sha256 || row.sha;
      if (uuid) map.set(String(uuid), String(sha || '').toLowerCase());
    }
    return map;
  }
  for (const [uuid, sha] of Object.entries(currentFingerprints)) {
    map.set(uuid, String(sha || '').toLowerCase());
  }
  return map;
}

function compareItems(a, b) {
  return a.exam - b.exam || a.part - b.part || a.item - b.item;
}

export function buildCounts(items) {
  const byExam = {};
  const byExamPart = {};
  const byTag = {};
  for (const item of items) {
    byExam[item.exam] = (byExam[item.exam] || 0) + 1;
    const partKeyName = `${item.exam}.${item.part}`;
    byExamPart[partKeyName] = (byExamPart[partKeyName] || 0) + 1;
    byTag[item.tag] = (byTag[item.tag] || 0) + 1;
  }
  return {
    exams: Object.keys(byExam).length,
    items: items.length,
    uniqueTagIds: new Set(items.map((item) => item.tagId)).size,
    byExam,
    byExamPart,
    byTag,
  };
}
