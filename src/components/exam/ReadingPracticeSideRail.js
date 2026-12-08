'use client';

import ExamPracticeSideRail from '@/components/exam/ExamPracticeSideRail';
import ReadingInstantFeedbackToggle from '@/components/exam/ReadingInstantFeedbackToggle';
import B2ReadingStrategyPanel from '@/components/b2/B2ReadingStrategyPanel';
import ReadingPracticeProgressPanel from '@/components/exam/ReadingPracticeProgressPanel';
import ReadingPracticeToolsPanel from '@/components/exam/ReadingPracticeToolsPanel';
import ReadingPracticeDictionary from '@/components/exam/ReadingPracticeDictionary';
import { useReadingPracticeSession } from '@/context/ReadingPracticeSessionContext';

export default function ReadingPracticeSideRail({
  strategyPack,
  partNumber,
  questions,
  checkedQuestions,
  selectedOptions,
  groupedAnswers,
  openChecks,
  correctCount,
  totalSlots,
  hideFeedback,
  examSlot,
  progressBySlot,
  examLabelsBySlot,
  slug = 'b2',
  skillRoute = null,
  passing,
  topRail = null,
  finishNotice = null,
  hideTools = false,
  lang = 'en',
  scoringVersion = 1,
  questionsAnswered,
  totalQuestions,
  correctItems,
  pointsEarned,
  maxPoints,
  accuracyByPoints,
}) {
  const session = useReadingPracticeSession();

  return (
    <ExamPracticeSideRail
      leading={null}
      topRail={topRail}
      strategy={
        strategyPack ? (
          <B2ReadingStrategyPanel pack={strategyPack} partNumber={partNumber} />
        ) : null
      }
      progress={
        <ReadingPracticeProgressPanel
          questions={questions}
          checkedQuestions={checkedQuestions}
          selectedOptions={selectedOptions}
          groupedAnswers={groupedAnswers}
          openChecks={openChecks}
          flaggedQuestions={session.flaggedQuestions}
          confidenceByQuestion={session.confidenceByQuestion}
          partNumber={partNumber}
          correctCount={correctCount}
          totalSlots={totalSlots}
          scoringVersion={scoringVersion}
          questionsAnswered={questionsAnswered}
          totalQuestions={totalQuestions}
          correctItems={correctItems}
          pointsEarned={pointsEarned}
          maxPoints={maxPoints}
          accuracyByPoints={accuracyByPoints}
          checkAttempts={session.checkAttempts}
          hideFeedback={hideFeedback}
          examSlot={examSlot}
          progressBySlot={progressBySlot}
          examLabelsBySlot={examLabelsBySlot}
          slug={slug}
          skillRoute={skillRoute}
          passing={passing}
          lang={lang}
        />
      }
      tools={hideTools ? null : <ReadingPracticeToolsPanel lang={lang} />}
      dictionary={hideTools ? null : <ReadingPracticeDictionary lang={lang} />}
      instantFeedback={hideTools ? null : <ReadingInstantFeedbackToggle lang={lang} />}
      finishNotice={finishNotice}
    />
  );
}
