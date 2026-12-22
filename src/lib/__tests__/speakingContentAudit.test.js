import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import {
  B2_EXAM1_SPEAKING_PAPERS,
  auditSpeakingContent,
} from '@/features/speaking/domain/speaking-content-audit';
import {
  isB2Part1Introduction,
  resolveB2SpeakingExaminerReply,
} from '@/features/speaking/domain/b2-speaking-paper';
import { getFormattedEnunciado, omitSpeakingExaminerQuestionBlocks } from '@/utils/b2ExamPaperShared';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

describe('speaking parts play their own paper', () => {
  it('audits local speaking tests and records real gaps', () => {
    const report = auditSpeakingContent(root);
    assert.equal(report.ok, true, JSON.stringify(report.errors, null, 2));
    assert.ok(report.gaps.some((gap) => gap.scope === 'B2 exam 6 part 15'));
    assert.ok(report.gaps.some((gap) => /exam 2/.test(gap.scope)));
  });

  it('does not open parts 2 to 4 with the Part 1 introduction', () => {
    const part15 = resolveB2SpeakingExaminerReply({
      b2PartNumber: 15,
      isOpening: true,
      taskContext: B2_EXAM1_SPEAKING_PAPERS[15],
    });
    const part16 = resolveB2SpeakingExaminerReply({
      b2PartNumber: 16,
      isOpening: true,
      taskContext: B2_EXAM1_SPEAKING_PAPERS[16],
    });
    const part17 = resolveB2SpeakingExaminerReply({
      b2PartNumber: 17,
      isOpening: true,
      taskContext: B2_EXAM1_SPEAKING_PAPERS[17],
    });

    for (const line of [part15, part16, part17]) {
      assert.equal(isB2Part1Introduction(line), false);
      assert.doesNotMatch(line, /my name is emma/i);
      assert.doesNotMatch(line, /what is your name/i);
    }
    assert.match(part15, /prefer each way of studying/i);
    assert.match(part16, /technology make city life better/i);
    assert.match(part17, /how has technology changed the way people live in cities/i);
    assert.doesNotMatch(part17, /where are you from/i);
    assert.notEqual(part15, part16);
    assert.notEqual(part16, part17);
  });

  it('asks the Part 2 follow-up after the long turn, and keeps Part 1 scripted', () => {
    const followUp = resolveB2SpeakingExaminerReply({
      b2PartNumber: 15,
      isOpening: false,
      taskContext: B2_EXAM1_SPEAKING_PAPERS[15],
      history: [{ role: 'assistant', content: 'Now look at the two photographs.' }],
    });
    assert.match(followUp, /studying alone or with other people/i);

    const adapter = readFileSync(
      path.join(root, 'src/features/speaking/services/llm/llm.adapter.ts'),
      'utf8',
    );
    const part1 = readFileSync(
      path.join(root, 'src/features/speaking/domain/b2-examiner-prompts.ts'),
      'utf8',
    );
    assert.match(adapter, /const scripted = scriptedB2ExamReply\(p\);\s*if \(scripted\) return scripted;/);
    assert.match(adapter, /b2PartNumber === B2_SPEAKING_PART_MIN/);
    assert.match(adapter, /return resolveB2SpeakingExaminerReply/);
    assert.match(part1, /Good morning\. My name is Emma\. And what is your name\?/);
    assert.equal(resolveB2SpeakingExaminerReply({ b2PartNumber: 14, isOpening: true }), '');
  });

  it('shows the Part 2 compare prompt and follow-up on the paper', () => {
    const blocks = omitSpeakingExaminerQuestionBlocks(
      getFormattedEnunciado(B2_EXAM1_SPEAKING_PAPERS[15]),
      15,
    ).map((block) => block.text);
    assert.ok(blocks.some((text) => /prefer each way of studying/i.test(text)));
    assert.ok(blocks.some((text) => /studying alone or with other people/i.test(text)));
    assert.ok(blocks.some((text) => /Follow-up question/i.test(text)));
  });
});
