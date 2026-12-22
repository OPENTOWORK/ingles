'use client';

import { SlidersHorizontal, ChevronDown } from 'lucide-react';
import { useExamPracticeSidebarSlots } from '@/context/ExamPracticeSidebarSlotsContext';
import ExamPracticeSideColumnAnchor from '@/components/exam/ExamPracticeSideColumnAnchor';
import ExamPracticeHeaderStrategy from '@/components/exam/ExamPracticeHeaderStrategy';
import PracticePhoneToolsSheet from '@/components/exam/PracticePhoneToolsSheet';
import PracticeMoreTools from '@/components/exam/PracticeMoreTools';

/**
 * Columna lateral: Progress + Tools. Strategies sit in the practice header.
 */
export default function ExamPracticeSideRail({
  leading = null,
  topRail = null,
  strategy = null,
  progress = null,
  tools = null,
  instantFeedback = null,
  finishNotice = null,
}) {
  const { compactToolbar, portSideRailToToolbar, phoneToolsMenu, menuHeaderTools, menuTimerTools, menuExerciseStars, lang } = useExamPracticeSidebarSlots();

  if (!leading && !topRail && !strategy && !progress && !tools && !instantFeedback && !finishNotice) return null;

  const toolsSummary = (
    <>
      <SlidersHorizontal size={15} strokeWidth={1.5} aria-hidden="true" />
      {lang === 'es' ? 'Herramientas' : 'Tools'}
      <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
    </>
  );

  const headerStrategy = <ExamPracticeHeaderStrategy>{strategy}</ExamPracticeHeaderStrategy>;

  if (compactToolbar && portSideRailToToolbar && phoneToolsMenu) {
    return (
      <>
        {headerStrategy}
        <ExamPracticeSideColumnAnchor>
          <PracticePhoneToolsSheet lang={lang}>
            {instantFeedback}
            {leading}
            {topRail}
            {menuHeaderTools}
            {menuTimerTools}
            {menuExerciseStars}
            {progress}
            {tools}
            {finishNotice}
          </PracticePhoneToolsSheet>
        </ExamPracticeSideColumnAnchor>
      </>
    );
  }

  if (compactToolbar && portSideRailToToolbar) {
    return (
      <>
        {headerStrategy}
        <ExamPracticeSideColumnAnchor>
          <div className="practice-compact-actions">
            {leading}
            {topRail}
            <PracticeMoreTools summary={toolsSummary}>
              {instantFeedback}
              {menuHeaderTools}
              {menuTimerTools}
              {menuExerciseStars}
              {progress}
              {tools}
            </PracticeMoreTools>
            {finishNotice}
          </div>
        </ExamPracticeSideColumnAnchor>
      </>
    );
  }

  const rail = (
    <div className="levels-listening-practice-side">
      {leading}
      {topRail}
      {progress || tools || instantFeedback || finishNotice ? (
        <div className="levels-listening-practice-side__panels">
          {instantFeedback}
          {progress}
          {tools}
          {finishNotice}
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      {headerStrategy}
      <ExamPracticeSideColumnAnchor>{rail}</ExamPracticeSideColumnAnchor>
    </>
  );
}
