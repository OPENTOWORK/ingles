import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { gradeB2Part4Gap } from '@/lib/b2Part4Grading.js';
import { parseB2KeyWordAnswerKeyRows } from '@/lib/parseB2KeyWordAnswerKey.js';
import {
  applyPendingRuoeOpenRows,
  pendingRuoeExplanation,
} from '@/lib/ruoeErrorAnalytics/contentCorrections.js';
import { getRuoeAnalyticalItemByQuestion } from '@/lib/ruoeErrorAnalytics/reader.js';
import { collectRuoePartEvaluations } from '@/utils/examModeGradeAnswers.js';
import { getOpenAnswerMap, openGapAnswerMatches } from '@/utils/b2ExamPaperShared.js';
import { splitRuoeExplanation } from '@/utils/ruoeAnswerReview.js';

describe('pending Reading and Use of English keys', () => {
  it('accepts both regret forms for Test 2 Part 4 question 25', () => {
    const rows = applyPendingRuoeOpenRows(2, 4, [
      { respuesta_texto: '25 regret not telling him' },
    ]);
    const keys = parseB2KeyWordAnswerKeyRows(rows);
    assert.equal(gradeB2Part4Gap('regret not telling him', keys, 25).score, 2);
    assert.equal(gradeB2Part4Gap('regret not having told him', keys, 25).score, 2);
    assert.equal(gradeB2Part4Gap('regret to tell him', keys, 25).score, 0);
    const explanation = splitRuoeExplanation(pendingRuoeExplanation(2, 4, 25));
    assert.match(explanation.reason, /regret not telling him/);
    assert.match(explanation.reason, /regret not having told him/);
    assert.equal(
      getRuoeAnalyticalItemByQuestion(2, 4, 25).training.visibleName,
      'Verb Patterns & Verb Prepositions',
    );
  });

  it('accepts both regret forms for Test 10 Part 4 question 26', () => {
    const rows = applyPendingRuoeOpenRows(10, 4, [
      { respuesta_texto: '26 regret not asking' },
    ]);
    const keys = parseB2KeyWordAnswerKeyRows(rows);
    assert.equal(gradeB2Part4Gap('regret not asking', keys, 26).score, 2);
    assert.equal(gradeB2Part4Gap('regret not having asked', keys, 26).score, 2);
  });

  it('accepts but and yet, and retires although, for Exam 20 Part 2 question 14', () => {
    const rows = applyPendingRuoeOpenRows(20, 2, [
      { respuesta_texto: '14 although' },
      { respuesta_texto: '14 but' },
      { respuesta_texto: '14 yet' },
    ]);
    const accepted = getOpenAnswerMap(rows);
    assert.equal(openGapAnswerMatches('but', accepted.get(14)), true);
    assert.equal(openGapAnswerMatches('yet', accepted.get(14)), true);
    assert.equal(openGapAnswerMatches('although', accepted.get(14)), false);
    const explanation = splitRuoeExplanation(pendingRuoeExplanation(20, 2, 14));
    assert.equal(
      getRuoeAnalyticalItemByQuestion(20, 2, 14).training.visibleName,
      'Linkers & Discourse Markers',
    );
    assert.doesNotMatch(explanation.reason, /although/i);
    assert.match(explanation.reason, /but/);
    assert.match(explanation.reason, /yet/);
  });

  it('does not record a blank gap as an exam error', () => {
    const rows = collectRuoePartEvaluations({
      part: 4,
      useOpen: true,
      openQuestionNumbers: [25],
      openGrades: { key: { score: 0, maxScore: 2 } },
      usePart4V2Grading: true,
      openInputs: { key: '   ' },
      getQuestionKey: () => 'key',
      partId: 'part',
    });
    assert.deepEqual(rows, []);
  });
});
