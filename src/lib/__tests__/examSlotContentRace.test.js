import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createExamContentLoadGate,
  examQuestionsAreInteractive,
  partNumberFromPracticeQuery,
  requestedSkillExamSlot,
  resolveMountedExamSlot,
  shouldApplyExamLoad,
  stalledResumeExamSlot,
} from '@/utils/examContentLoad.js';

describe('exam slot vs question content', () => {
  it('ignores sessionStorage until the URL query has been read', () => {
    const pending = resolveMountedExamSlot({
      searchReady: false,
      queryExamen: null,
      storedSlot: '2',
      currentSlot: 1,
    });
    assert.equal(pending.ready, false);
    assert.equal(pending.source, 'pending');
    assert.equal(pending.slot, 1);
  });

  it('keeps ?examen=8 when sessionStorage still says test 2', () => {
    const resolved = resolveMountedExamSlot({
      searchReady: true,
      queryExamen: '8',
      storedSlot: '2',
      preferStored: true,
    });
    assert.deepEqual(
      { slot: resolved.slot, source: resolved.source },
      { slot: 8, source: 'url' },
    );
  });

  it('uses sessionStorage only when the mounted URL has no examen', () => {
    const resolved = resolveMountedExamSlot({
      searchReady: true,
      queryExamen: '',
      storedSlot: '2',
      preferStored: true,
    });
    assert.equal(resolved.slot, 2);
    assert.equal(resolved.source, 'storage');
  });

  it('does not choose a skill-practice test before the query is mounted', () => {
    assert.equal(
      requestedSkillExamSlot({ searchReady: false, queryExamen: null }),
      null,
    );
    assert.equal(
      requestedSkillExamSlot({ searchReady: true, queryExamen: '8' }),
      8,
    );
    assert.equal(
      requestedSkillExamSlot({ searchReady: true, queryExamen: '1' }),
      null,
    );
  });

  it('does not lock part 1 before ?part= is readable', () => {
    assert.equal(
      partNumberFromPracticeQuery({
        searchReady: false,
        queryPart: null,
        partMin: 1,
        partMax: 7,
      }),
      null,
    );
    assert.equal(
      partNumberFromPracticeQuery({
        searchReady: true,
        queryPart: '4',
        partMin: 1,
        partMax: 7,
      }),
      4,
    );
  });

  it('does not fall back to test 1 when resume stalls on ?examen=8', () => {
    assert.equal(stalledResumeExamSlot('8'), 8);
    assert.equal(stalledResumeExamSlot(null), 1);
  });

  it('drops a late test 2 payload after test 8 was requested', () => {
    const gate = createExamContentLoadGate();
    const test2 = gate.begin(2);
    const test8 = gate.begin(8);
    const painted = [];

    const apply = (attempt, text) => {
      if (!attempt.isCurrent()) return;
      painted.push({ slot: attempt.slot, text });
    };

    apply(test8, 'SAID craft clubs');
    apply(test2, 'REGRET');

    assert.equal(test2.isCurrent(), false);
    assert.equal(test8.isCurrent(), true);
    assert.deepEqual(painted, [{ slot: 8, text: 'SAID craft clubs' }]);
  });

  it('keeps only the last test when switching from 2 to 8 before the first load ends', () => {
    const gate = createExamContentLoadGate();
    const first = gate.begin(2);
    const second = gate.begin(8);
    assert.equal(first.isCurrent(), false);
    assert.equal(second.isCurrent(), true);
    assert.equal(gate.isTokenCurrent(first.token), false);
    assert.equal(gate.isTokenCurrent(second.token), true);
  });

  it('makes the previous paper unanswerable and ignores the earlier response when it finishes last', () => {
    const gate = createExamContentLoadGate();
    let requestedSlot = 2;
    let loadedSlot = 2;
    let loading = false;
    let error = '';
    let text = 'REGRET telling him about the change';

    const select = (slot) => {
      requestedSlot = slot;
      loadedSlot = null;
      loading = true;
      error = '';
      return gate.begin(slot);
    };

    const finish = (attempt, nextText) => {
      const apply = shouldApplyExamLoad({
        attemptCurrent: attempt.isCurrent(),
        requestedSlot,
        payloadSlot: attempt.slot,
      });
      if (!apply) return false;
      loadedSlot = attempt.slot;
      text = nextText;
      loading = false;
      return true;
    };

    const test2 = select(2);
    const test14 = select(14);
    assert.equal(
      examQuestionsAreInteractive({ requestedSlot, loadedSlot, loading, error }),
      false,
    );
    assert.equal(text, 'REGRET telling him about the change');

    assert.equal(finish(test14, 'Living Beyond Earth'), true);
    assert.equal(text, 'Living Beyond Earth');
    assert.equal(
      examQuestionsAreInteractive({ requestedSlot, loadedSlot, loading, error }),
      true,
    );

    assert.equal(finish(test2, 'The place you reach after the road ends'), false);
    assert.equal(text, 'Living Beyond Earth');
    assert.equal(loadedSlot, 14);
    assert.equal(
      examQuestionsAreInteractive({ requestedSlot, loadedSlot, loading, error }),
      true,
    );

    const test8 = select(8);
    assert.equal(
      examQuestionsAreInteractive({ requestedSlot, loadedSlot, loading, error }),
      false,
    );
    assert.equal(finish(test2, 'REGRET'), false);
    assert.equal(finish(test8, 'SAID local craft clubs'), true);
    assert.equal(text, 'SAID local craft clubs');
    assert.equal(finish(test14, 'Living Beyond Earth'), false);
    assert.equal(text, 'SAID local craft clubs');
  });

  it('keeps submission off when the selected test fails to load', () => {
    const gate = createExamContentLoadGate();
    const attempt = gate.begin(14);
    const failed = {
      requestedSlot: 14,
      loadedSlot: null,
      loading: false,
      error: shouldApplyExamLoad({
        attemptCurrent: attempt.isCurrent(),
        requestedSlot: 14,
        payloadSlot: attempt.slot,
      })
        ? 'Could not load test 14'
        : '',
    };
    assert.equal(examQuestionsAreInteractive(failed), false);
    assert.equal(failed.error.length > 0, true);
  });
});
