'use client';

import ExamPracticeSideRail from '@/components/exam/ExamPracticeSideRail';
import ReadingInstantFeedbackToggle from '@/components/exam/ReadingInstantFeedbackToggle';
import ReadingPracticeToolsPanel from '@/components/exam/ReadingPracticeToolsPanel';

/**
 * Side rail for skill practice (listening, writing, speaking, …).
 * Instant feedback sits in Tools only when the skill asks for it.
 */
export default function ExamPracticeSessionSideRail({
  strategy = null,
  progress = null,
  topRail = null,
  finishNotice = null,
  showInstantFeedback = false,
  lang = 'en',
}) {
  return (
    <ExamPracticeSideRail
      topRail={topRail}
      strategy={strategy}
      progress={progress}
      tools={<ReadingPracticeToolsPanel lang={lang} />}
      instantFeedback={showInstantFeedback ? <ReadingInstantFeedbackToggle lang={lang} /> : null}
      finishNotice={finishNotice}
    />
  );
}
