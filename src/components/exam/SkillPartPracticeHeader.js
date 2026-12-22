'use client';

import { useExamPracticeSidebarSlots } from '@/context/ExamPracticeSidebarSlotsContext';

/**
 * Title row for skill practice — category + subtitle + optional actions (e.g. favourite).
 * Test variant (Test N) belongs in the category line, like Reading / UoE.
 */
export default function SkillPartPracticeHeader({
  title,
  subtitle = null,
  exerciseLabel = null,
  testSelector = null,
  titleActions = null,
  unlockHint = null,
  headingAs = 'h1',
}) {
  const TitleTag = headingAs === 'h2' ? 'h2' : 'h1';
  const { compactToolbar, testLabel, phoneToolsMenu, sideRailMountRef, strategyMountRef } = useExamPracticeSidebarSlots();
  if (compactToolbar) {
    const testLine = testSelector || (exerciseLabel || testLabel ? (
      <p className="practice-exercise-test-label" title={unlockHint || undefined}>{exerciseLabel || testLabel}</p>
    ) : null);
    return (
      <div className="levels-exam-split-card__title-row levels-exam-split-card__title-row--title-mode">
        <div className="levels-exam-split-card__part-title-block">
          <TitleTag className="levels-exam-split-card__part-title">{[title, subtitle].filter(Boolean).join(' - ')}</TitleTag>
          {phoneToolsMenu ? (
            <div className="practice-phone-test-row">
              {testLine}
              {titleActions}
            </div>
          ) : testLine}
        </div>
        {phoneToolsMenu ? (
          <div className="practice-header-actions">
            <div ref={strategyMountRef} className="practice-header-strategy" />
            <div ref={sideRailMountRef} className="practice-header-tools practice-phone-tools-mount" />
          </div>
        ) : titleActions}
      </div>
    );
  }

  if (!title && !subtitle && !exerciseLabel && !titleActions && !unlockHint) return null;

  return (
    <div className="levels-exam-split-card__title-row levels-exam-split-card__title-row--title-mode">
      {title || subtitle || unlockHint ? (
        <div className="levels-exam-split-card__part-title-block">
          {title ? (
            <p className="levels-exam-split-card__part-title-category">{title}</p>
          ) : null}
          {unlockHint ? (
            <p
              id="skill-next-exercise-hint"
              className="levels-exam-split-card__unlock-hint"
              role="status"
            >
              {unlockHint}
            </p>
          ) : null}
          {subtitle ? (
            <TitleTag className="levels-exam-split-card__part-title">{subtitle}</TitleTag>
          ) : title ? (
            <TitleTag className="levels-exam-split-card__part-title">{title}</TitleTag>
          ) : null}
        </div>
      ) : null}
      {exerciseLabel ? (
        <span className="levels-exam-split-card__exercise-label">{exerciseLabel}</span>
      ) : null}
      {titleActions}
    </div>
  );
}
