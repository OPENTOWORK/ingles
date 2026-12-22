import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fingerprintRuoeEnunciado } from '@/lib/ruoeErrorAnalytics/fingerprint.js';
import { importRuoeRecommendedTags } from '@/lib/ruoeErrorAnalytics/importRecommendedTags.js';
import { parseCsv } from '@/lib/ruoeErrorAnalytics/parseCsv.js';
import {
  getRuoeAnalyticalItem,
  getRuoeAnalyticalItemByQuestion,
  listRuoeAnalyticalItems,
} from '@/lib/ruoeErrorAnalytics/reader.js';
import { RUOE_SKILL_CATALOG, resolveRuoeTrainingDestination } from '@/lib/ruoeErrorAnalytics/taxonomy.js';
import {
  RUOE_BLOCK,
  RUOE_EXERCISES_COMING_SOON,
  ruoeSkillPracticeOffer,
} from '@/lib/ruoeErrorAnalytics/trainingRoutes.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const auditDir = path.join(root, 'DRALO_RUOE_LIVE_TAG_AUDIT_2026-11-26');
const recommendedCsv = fs.readFileSync(
  path.join(auditDir, 'RUOE_LIVE_TAG_AUDIT_EXAMS_01_20_RECOMMENDED.csv'),
  'utf8',
);
const manifestCsv = fs.readFileSync(path.join(auditDir, 'RUOE_live_part_manifest_2026-11-26.csv'), 'utf8');
const skillCsv = fs.readFileSync(path.join(auditDir, 'RUOE_TAG_TO_TRAINING_SKILL.csv'), 'utf8');
const fingerprints = JSON.parse(
  fs.readFileSync(path.join(root, 'src/data/ruoeErrorAnalytics/liveEnunciadoSha256.json'), 'utf8'),
).sha256ByQuestionId;

function importAudit(currentFingerprints = fingerprints) {
  return importRuoeRecommendedTags({ recommendedCsv, manifestCsv, currentFingerprints });
}

describe('RUOE audited tags', () => {
  const report = importAudit();

  it('keeps the central skill names identical to the training CSV', () => {
    const rows = parseCsv(skillCsv);
    assert.equal(rows.length, RUOE_SKILL_CATALOG.length);
    rows.forEach((row, index) => {
      const skill = RUOE_SKILL_CATALOG[index];
      assert.equal(skill.examTag, row.exam_tag);
      assert.equal(skill.skillId, row.skill_id);
      assert.equal(skill.visibleName, row.visible_name);
      assert.equal(skill.trainingSection, row.training_section);
      assert.equal(skill.status, row.status);
    });
  });

  it('imports 600 unique items across exams 1–20 with no gaps or duplicates', () => {
    assert.equal(report.items.length, 600);
    assert.equal(report.counts.uniqueTagIds, 600);
    assert.equal(report.counts.exams, 20);
    assert.equal(report.duplicates.length, 0);
    assert.equal(report.unmatched.length, 0);
    assert.equal(report.taxonomyGaps.length, 0);
    assert.equal(report.drift.length, 0);
    assert.equal(report.unconnected.length, 0);
    assert.equal(new Set(report.items.map((item) => item.tagId)).size, 600);
    assert.deepEqual(
      report.items.map((item) => item.tag),
      report.items.map((item) => item.tag).filter((tag) => tag !== 'TAXONOMY_GAP' && tag !== 'RF' && tag !== 'TP'),
    );

    for (let exam = 1; exam <= 20; exam += 1) {
      assert.equal(report.counts.byExam[exam], 30, `exam ${exam}`);
      assert.equal(report.counts.byExamPart[`${exam}.1`], 8);
      assert.equal(report.counts.byExamPart[`${exam}.2`], 8);
      assert.equal(report.counts.byExamPart[`${exam}.3`], 8);
      assert.equal(report.counts.byExamPart[`${exam}.4`], 6);
    }
    assert.equal(report.counts.byExam[20], 30);
  });

  it('matches the captured enunciado hashes to the manifest', () => {
    const manifest = parseCsv(manifestCsv);
    assert.equal(manifest.length, 80);
    assert.equal(Object.keys(fingerprints).length, 80);
    for (const row of manifest) {
      assert.equal(fingerprints[row.live_question_uuid], row.live_content_sha256);
    }
  });

  it('skips a whole part when its enunciado hash drifts', () => {
    const drifted = { ...fingerprints };
    const uuid = '2de39962-2385-444e-b2a4-76e5b7b23264';
    drifted[uuid] = '0'.repeat(64);
    const driftedReport = importAudit(drifted);
    assert.equal(driftedReport.drift.length, 1);
    assert.equal(driftedReport.drift[0].exam, 1);
    assert.equal(driftedReport.drift[0].part, 1);
    assert.equal(driftedReport.drift[0].skippedItems, 8);
    assert.equal(driftedReport.items.length, 592);
    assert.equal(driftedReport.items.some((item) => item.liveQuestionUuid === uuid), false);
  });

  it('keeps several accepted answers on one analytical item', () => {
    const multi = report.items.filter((item) => item.acceptedAnswers.length > 1);
    assert.ok(multi.length > 0);
    const concessive = report.items.find((item) => item.tagId === 'EX009P205LN');
    assert.deepEqual(concessive.acceptedAnswers, ['although', 'though', 'while', 'whilst']);
    assert.equal(report.items.filter((item) => item.tagId === 'EX009P205LN').length, 1);
  });

  it('accepts only but and yet for Exam 20 Part 2 question 14', () => {
    const item = report.items.find((row) => row.tagId === 'EX020P206LN');
    assert.equal(item.exam, 20);
    assert.equal(item.part, 2);
    assert.equal(item.item, 14);
    assert.equal(item.relativeItem, 6);
    assert.equal(item.tag, 'LN');
    assert.deepEqual(item.acceptedAnswers, ['but', 'yet']);
    assert.deepEqual(item.contentCorrection.removedAnswers, ['although']);
    assert.deepEqual(item.contentCorrection.auditedAnswers, ['but', 'yet', 'although']);
    assert.equal(report.contentCorrections.length, 3);
    assert.equal(report.contentCorrections.every((row) => row.writtenToDatabase === false), true);
    assert.equal(
      report.items.filter((row) => row.contentCorrection).length,
      3,
    );
    const regret = report.items.find((row) => row.tagId === 'EX002P401IF');
    assert.deepEqual(regret.acceptedAnswers, ['regret not telling him', 'regret not having told him']);
    const asked = report.items.find((row) => row.tagId === 'EX010P402IF');
    assert.deepEqual(asked.acceptedAnswers, ['regret not asking', 'regret not having asked']);
  });

  it('counts the split tense tags and the new degree tag', () => {
    assert.equal(report.counts.byTag.PP, 9);
    assert.equal(report.counts.byTag.TE, 4);
    assert.equal(report.counts.byTag.DG, 6);
    assert.equal(report.counts.byTag.TP || 0, 0);
    assert.equal(report.counts.byTag.RF || 0, 0);
  });

  it('routes available skills by canonical skillId and leaves coming soon unlinked', () => {
    const levelRoute = /\/training\/level-\d+/;
    const homeFallback = /^\/training\/?$/;

    for (const item of report.items) {
      const destination = resolveRuoeTrainingDestination(item.tag);
      assert.ok(destination, item.tagId);
      assert.equal(destination.examTag, item.tag);
      assert.ok(destination.skillId, item.tagId);
      assert.ok(destination.visibleName, item.tagId);
      assert.ok(destination.section, item.tagId);
      assert.ok(destination.block, item.tagId);
      assert.equal(levelRoute.test(String(destination.trainingRoute)), false, item.tagId);
      assert.equal(homeFallback.test(String(destination.trainingRoute)), false, item.tagId);

      if (destination.availability === 'available') {
        assert.equal(destination.trainingRoute, `/training/?skill=${destination.skillId}`);
        assert.equal(destination.block, RUOE_BLOCK.GRAMMAR);
        const offer = ruoeSkillPracticeOffer(destination);
        assert.equal(offer.active, true);
        assert.equal(offer.href, destination.trainingRoute);
      } else {
        assert.equal(destination.availability, 'coming_soon');
        assert.equal(destination.trainingRoute, null);
        const offer = ruoeSkillPracticeOffer(destination);
        assert.equal(offer.active, false);
        assert.equal(offer.href, null);
        assert.equal(offer.message, RUOE_EXERCISES_COMING_SOON);
      }
    }

    assert.deepEqual(resolveRuoeTrainingDestination('AD'), {
      examTag: 'AD',
      skillId: 'AD',
      visibleName: 'Adjectives & Adverbs',
      section: 'A.1.3',
      block: RUOE_BLOCK.GRAMMAR,
      availability: 'available',
      trainingRoute: '/training/?skill=AD',
    });
    for (const examTag of ['MD', 'MC']) {
      const destination = resolveRuoeTrainingDestination(examTag);
      assert.equal(destination.skillId, 'MO');
      assert.equal(destination.trainingRoute, '/training/?skill=MO');
    }
    assert.equal(resolveRuoeTrainingDestination('CC').skillId, 'CD');
    assert.equal(resolveRuoeTrainingDestination('CC').trainingRoute, '/training/?skill=CD');
    assert.equal(resolveRuoeTrainingDestination('RV').skillId, 'RS');
    assert.equal(resolveRuoeTrainingDestination('RV').trainingRoute, '/training/?skill=RS');
    assert.equal(resolveRuoeTrainingDestination('IF').skillId, 'VP');
    assert.equal(resolveRuoeTrainingDestination('DV').skillId, 'VP');
    assert.equal(resolveRuoeTrainingDestination('IF').availability, 'coming_soon');
    assert.equal(resolveRuoeTrainingDestination('IF').trainingRoute, null);

    const degree = resolveRuoeTrainingDestination('DG');
    assert.equal(degree.skillId, 'DG');
    assert.equal(degree.section, 'A.3.6');
    assert.equal(degree.block, RUOE_BLOCK.GRAMMAR);
    assert.equal(degree.availability, 'coming_soon');
    assert.equal(degree.trainingRoute, null);
    assert.equal(ruoeSkillPracticeOffer(degree).message, RUOE_EXERCISES_COMING_SOON);

    for (const examTag of ['PV', 'CO', 'EX', 'ME', 'LN']) {
      const destination = resolveRuoeTrainingDestination(examTag);
      assert.equal(destination.skillId, examTag);
      assert.equal(destination.block, RUOE_BLOCK.VOCABULARY);
      assert.equal(destination.availability, 'coming_soon');
      assert.equal(destination.trainingRoute, null);
    }
  });

  it('keeps the enunciado fingerprint function stable', () => {
    assert.equal(fingerprintRuoeEnunciado('essential'), fingerprintRuoeEnunciado('essential'));
    assert.notEqual(fingerprintRuoeEnunciado('essential'), fingerprintRuoeEnunciado('essential '));
  });

  it('serves the same seed the dry run writes', () => {
    const seed = listRuoeAnalyticalItems();
    assert.equal(seed.length, 600);
    assert.deepEqual(
      seed.map(({ training, ...item }) => item),
      report.items,
    );
    const question = getRuoeAnalyticalItemByQuestion(20, 2, 14);
    assert.equal(question.tagId, 'EX020P206LN');
    assert.deepEqual(question.acceptedAnswers, ['but', 'yet']);
    assert.equal(question.training.visibleName, 'Linkers & Discourse Markers');
    assert.equal(question.training.skillId, 'LN');
    assert.equal(question.training.availability, 'coming_soon');
    assert.equal(question.training.trainingRoute, null);
    assert.equal(getRuoeAnalyticalItem('EX001P101ME').tag, 'ME');
    assert.equal(getRuoeAnalyticalItem('EX001P101ME').training.visibleName, 'Meaning & Lexical Precision');
    assert.equal(getRuoeAnalyticalItem('EX001P101ME').training.trainingRoute, null);
  });
});
