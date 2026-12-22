import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolvePartFinishNoticeFromProgress } from '@/utils/partFinishNoticeDisplay';

describe('part finish notice visibility', () => {
  it('hides a previous saved result until the current attempt is graded', () => {
    const saved = {
      passed: false,
      correct: 2,
      total: 8,
      passing: 5,
    };
    assert.equal(
      resolvePartFinishNoticeFromProgress(null),
      null,
    );
  });

  it('shows the notice from the current graded attempt', () => {
    const current = { passed: false, correct: 3, total: 8, passing: 5 };
    assert.deepEqual(resolvePartFinishNoticeFromProgress(current), current);
  });
});
