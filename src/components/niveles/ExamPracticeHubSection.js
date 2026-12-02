'use client';

import Link from 'next/link';
import ExamSkillHubCard, { getExamSkillKindFromSlug } from '@/components/exam/ExamSkillHubCard';
import ExamSkillHubCardStyles from '@/components/exam/ExamSkillHubCardStyles';
import {
  GUEST_PREVIEW_REGISTER_LABEL,
  getGuestRegisterHref,
  isGuestExamPracticeLockedHref,
} from '@/lib/guestPreviewAccess';

function classifyExamLink(href = '', text = '') {
  const h = href.toLowerCase();
  const t = text.toLowerCase();
  if (h.includes('exam-mode') || t.includes('exam mode')) return 'exam-mode';
  if (h.includes('writing') || t.includes('writing')) return 'writing';
  if (h.includes('listening') || t.includes('listening')) return 'listening';
  if (h.includes('speaking') || t.includes('speaking')) return 'speaking';
  if (t.includes('reading &') || t.includes('reading and')) return 'reading';
  return 'reading';
}

function cleanLinkLabel(text = '') {
  return String(text)
    .replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+/u, '')
    .trim();
}

function getExamLinkMeta(exam) {
  const kind = classifyExamLink(exam.href, exam.text);
  return {
    kind,
    label: cleanLinkLabel(exam.text),
    isExamMode: kind === 'exam-mode',
  };
}

function hubSkillLabel(kind, label) {
  if (kind === 'reading' && /use of english/i.test(label)) {
    return (
      <>
        Reading
        <br />
        &amp; Use of English
      </>
    );
  }
  if (kind === 'exam-mode') {
    return (
      <>
        Exam mode
        <br />
        <span className="exam-practice-hub__exam-mode-sub">Full timed simulation</span>
      </>
    );
  }
  return label;
}

function ExamPracticeCard({ exam, isStudent, guestPreview = false, variant = 'skill' }) {
  const blockedForStudent = isStudent && !exam.enabledForStudents;
  const guestLocked = guestPreview && isGuestExamPracticeLockedHref(exam.href);
  const { kind, label, isExamMode } = getExamLinkMeta(exam);
  const isBanner = variant === 'banner';

  return (
    <ExamSkillHubCard
      href={
        guestLocked
          ? getGuestRegisterHref(exam.href)
          : blockedForStudent
            ? null
            : exam.href
      }
      kind={kind}
      label={hubSkillLabel(kind, label)}
      hint={null}
      badge={guestLocked ? GUEST_PREVIEW_REGISTER_LABEL : blockedForStudent ? 'Coming soon' : null}
      disabled={blockedForStudent && !guestLocked}
      featured={isExamMode}
      banner={isBanner}
      data-tour={`practice-${kind}`}
    />
  );
}

const EXAM_LEVELS = ['A2', 'B1', 'B2', 'C1', 'C2'];

export function ExamLevelSwitch({ levelSlug }) {
  const current = String(levelSlug || '').toLowerCase();
  return (
    <nav className="exam-practice-hub__levels" aria-label="Level">
      {EXAM_LEVELS.map((code) => {
        const slug = code.toLowerCase();
        const active = slug === current;
        return (
          <Link
            key={code}
            href={`/exam-practice/${slug}/`}
            className={`exam-practice-hub__level${active ? ' is-active' : ''}`}
            aria-current={active ? 'page' : undefined}
          >
            {code}
          </Link>
        );
      })}
    </nav>
  );
}

export default function ExamPracticeHubSection({
  examLinks = [],
  isStudent,
  guestPreview = false,
  quadrant = false,
  skillsQuadrant = false,
  sectionTitle = null,
  quadrantFooter = null,
  levelSlug = '',
}) {
  if (!examLinks.length) return null;

  const examModeLink = examLinks.find((exam) => getExamLinkMeta(exam).isExamMode);
  const skillLinks = examLinks.filter((exam) => !getExamLinkMeta(exam).isExamMode);

  const hubClass = [
    'exam-skill-hub',
    'exam-practice-hub',
    quadrant ? 'exam-practice-hub--quadrant' : '',
    skillsQuadrant ? 'exam-practice-hub--split' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const skillsGrid =
    skillLinks.length > 0 ? (
      <div className="exam-practice-hub__skills-grid">
        {skillLinks.map((exam) => (
          <ExamPracticeCard
            key={exam.href}
            exam={exam}
            isStudent={isStudent}
            guestPreview={guestPreview}
          />
        ))}
      </div>
    ) : null;

  if (skillsQuadrant) {
    return (
      <section className={hubClass} data-tour="level-exam-practice">
        <div className="exam-practice-hub__skills-quadrant">
          <div className="exam-practice-hub__quadrant-inner">
            {sectionTitle || levelSlug ? (
              <div className="exam-practice-hub__section-head">
                {sectionTitle ? (
                  <span className="page-hero__eyebrow exam-practice-hub__section-eyebrow">{sectionTitle}</span>
                ) : (
                  <span />
                )}
                {levelSlug ? <ExamLevelSwitch levelSlug={levelSlug} /> : null}
              </div>
            ) : null}
            <div className="exam-practice-hub__body">
              {skillsGrid}
              {examModeLink ? (
                <div className="exam-practice-hub__exam-mode">
                  <ExamPracticeCard
                    exam={examModeLink}
                    isStudent={isStudent}
                    guestPreview={guestPreview}
                  />
                </div>
              ) : null}
            </div>
            {quadrantFooter ? (
              <div className="exam-practice-hub__quadrant-footer">{quadrantFooter}</div>
            ) : null}
          </div>
        </div>

        <ExamSkillHubCardStyles />
        <ExamPracticeHubLayoutStyles />
      </section>
    );
  }

  return (
    <section className={hubClass} data-tour="level-exam-practice">
      {quadrant ? (
        <div className="exam-practice-hub__quadrant-inner">
          <div className="exam-practice-hub__body">
            {skillsGrid}
            {examModeLink ? (
              <div className="exam-practice-hub__exam-mode">
                  <ExamPracticeCard
                    exam={examModeLink}
                    isStudent={isStudent}
                    guestPreview={guestPreview}
                  />
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="exam-practice-hub__body">
          {skillsGrid}
          {examModeLink ? (
            <div className="exam-practice-hub__exam-mode">
                  <ExamPracticeCard
                    exam={examModeLink}
                    isStudent={isStudent}
                    guestPreview={guestPreview}
                  />
            </div>
          ) : null}
        </div>
      )}

      <ExamSkillHubCardStyles />
      <ExamPracticeHubLayoutStyles />
    </section>
  );
}

export { getExamSkillKindFromSlug };

function ExamPracticeHubLayoutStyles() {
  return (
    <style jsx global>{`
      .niveles-level-page .exam-practice-hub {
        margin-top: 1.5rem;
        margin-bottom: 0.25rem;
        padding: 6px;
      }
      .niveles-level-page .exam-practice-hub--split {
        margin-top: 0;
        padding: 0;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__exam-mode {
        display: flex;
        justify-content: center;
        margin-top: 14px;
        margin-bottom: 0;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__quiz-game {
        margin-top: 14px;
        margin-bottom: 0;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__quiz-game .exam-practice-hub__card {
        width: 100%;
        box-sizing: border-box;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__exam-mode .exam-practice-hub__card {
        width: calc((100% - 12px) / 2);
        max-width: none;
        height: 132px;
        min-height: 132px;
        margin-inline: auto;
        padding: 16px 16px 14px;
        box-sizing: border-box;
      }
      .exam-practice-hub__quiz-game {
        position: relative;
      }
      .exam-practice-hub__quiz-lives {
        position: absolute;
        top: 18px;
        right: 18px;
        z-index: 1;
        pointer-events: none;
      }
      .niveles-level-page .exam-practice-hub__skills-quadrant {
        margin-top: 0;
      }
      .exam-practice-level-hub .exam-practice-hub--split .exam-practice-hub__skills-quadrant .exam-practice-hub__quadrant-inner {
        border: none;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
        overflow: visible;
        box-sizing: border-box;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 4px 20px 16px;
        border-bottom: none;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__section-eyebrow {
        margin-bottom: 0;
        color: var(--brand-purple, #6a4be8);
        background: var(--brand-purple-soft, #f0ebff);
        border: 1px solid #cdbfff;
      }
      .exam-practice-hub__levels {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 6px;
        margin-left: auto;
      }
      .exam-practice-hub__level {
        margin: 0;
        padding: 6px 12px;
        border-radius: 999px;
        border: 1px solid #cdbfff;
        background: #fff;
        color: var(--brand-purple, #6a4be8);
        font-size: 0.82rem;
        font-weight: 800;
        letter-spacing: 0.02em;
        line-height: 1;
        text-decoration: none;
      }
      .exam-practice-hub__level:hover {
        text-decoration: none;
        background: var(--brand-purple-soft, #f0ebff);
        border-color: var(--brand-purple, #6a4be8);
      }
      .exam-practice-hub__level.is-active {
        background: var(--brand-purple, #6a4be8);
        border-color: var(--brand-purple, #6a4be8);
        color: #fff;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__body {
        padding: 18px;
        box-sizing: border-box;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__card {
        height: 132px;
        min-height: 132px;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__label {
        font-size: 1.02rem;
        line-height: 1.25;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__card--featured .exam-practice-hub__label {
        font-size: 1.02rem;
      }
      .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid {
        display: grid;
        width: 100%;
        gap: 12px;
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      @media (max-width: 639px) {
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      .niveles-level-page .exam-practice-hub__quadrant-footer {
        padding: 14px 18px 18px;
        border-top: 1px solid #e8e4f7;
        margin-top: 2px;
      }
      .niveles-level-page .exam-practice-hub--quadrant {
        margin-top: 1.5rem;
        margin-bottom: 0;
        padding: 0;
      }
      .niveles-level-page .exam-practice-hub--quadrant .exam-practice-hub__quadrant-inner {
        border-radius: 28px;
        border: 1px solid #e8e4f7;
        background: #ffffff;
        box-shadow: 0 18px 44px rgba(76, 56, 170, 0.08);
        overflow: hidden;
      }
      .niveles-level-page .exam-practice-hub--quadrant .niveles-section-head {
        margin-bottom: 0;
        border-radius: 0;
        border: none;
        border-bottom: 1px solid #e8e4f7;
        box-shadow: none;
        background: transparent;
      }
      .niveles-level-page .exam-practice-hub__body {
        padding: 16px 18px 18px;
      }
      .niveles-level-page .exam-practice-hub--quadrant .exam-practice-hub__exam-mode,
      .niveles-level-page .exam-practice-hub__quiz-game {
        margin-bottom: 0;
      }
      body.reading-night-mode .exam-practice-level-hub .exam-practice-hub--split .exam-practice-hub__skills-quadrant .exam-practice-hub__quadrant-inner {
        background: transparent;
        border: none;
        box-shadow: none;
      }
      body.reading-night-mode .niveles-level-page .exam-practice-hub--quadrant .exam-practice-hub__quadrant-inner {
        background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
        border-color: #475569;
        box-shadow: 0 10px 32px rgba(0, 0, 0, 0.28);
      }
      body.reading-night-mode .niveles-level-page .exam-practice-hub--quadrant .niveles-section-head {
        border-bottom-color: #475569;
      }
      body.reading-night-mode .niveles-level-page .exam-practice-hub--split .exam-practice-hub__quadrant-footer {
        border-top-color: #475569;
      }
      body.reading-night-mode .exam-practice-level-hub .exam-practice-hub--split .exam-practice-hub__section-head {
        border-bottom: none;
      }
      body.reading-night-mode .exam-practice-hub__level {
        background: #1e293b;
        border-color: #475569;
        color: #e0d6ff;
      }
      body.reading-night-mode .exam-practice-hub__level:hover {
        background: #334155;
      }
      body.reading-night-mode .exam-practice-hub__level.is-active {
        background: var(--brand-purple, #6a4be8);
        border-color: var(--brand-purple, #6a4be8);
        color: #fff;
      }
      @media (max-width: 639px) {
        .niveles-level-page .exam-practice-hub,
        .niveles-level-page .exam-practice-hub--split,
        .niveles-level-page .exam-practice-hub--quadrant {
          flex: 1 1 auto;
          min-height: 0;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
        }
        .niveles-level-page .exam-practice-hub__skills-quadrant,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__quadrant-inner,
        .niveles-level-page .exam-practice-hub--quadrant .exam-practice-hub__quadrant-inner,
        .niveles-level-page .exam-practice-hub__body {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
        }
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__section-head {
          display: flex;
          flex-wrap: wrap;
          padding: 12px 12px 10px;
        }
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__section-eyebrow {
          display: none;
        }
        .niveles-level-page .exam-practice-hub__levels {
          width: 100%;
          justify-content: flex-start;
        }
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__body,
        .niveles-level-page .exam-practice-hub__body {
          padding: 12px 10px 10px;
        }
        .niveles-level-page .exam-practice-hub__skills-grid,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid {
          flex: 0 0 auto;
          min-height: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
          grid-template-columns: none;
        }
        .niveles-level-page .exam-practice-hub__exam-mode,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__exam-mode {
          flex: 0 0 auto;
          width: 100%;
          margin-top: 8px;
        }
        .niveles-level-page .exam-practice-hub__card,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__card {
          flex: 1 1 0;
          height: auto;
          min-height: 0;
          display: grid;
          grid-template-columns: auto minmax(0, 1fr) auto;
          grid-template-rows: auto auto;
          align-items: center;
          column-gap: 10px;
          row-gap: 1px;
          padding: 8px 12px;
        }
        .niveles-level-page .exam-practice-hub__exam-mode .exam-practice-hub__card,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__exam-mode .exam-practice-hub__card {
          display: grid;
          flex: 0 0 auto;
          grid-template-columns: 1fr 2.5rem minmax(8.4rem, max-content) 1fr;
          align-items: center;
          column-gap: 12px;
          width: 100%;
          height: auto;
          min-height: 4.5rem;
          margin-inline: auto;
          padding: 14px 12px;
        }
        .niveles-level-page .exam-practice-hub__icon-wrap {
          grid-column: 1;
          grid-row: 1 / span 2;
          width: 2.15rem;
          height: 2.15rem;
        }
        .niveles-level-page .exam-practice-hub__skills-grid .exam-practice-hub__icon-wrap,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid .exam-practice-hub__icon-wrap {
          grid-row: 1;
          align-self: center;
        }
        .niveles-level-page .exam-practice-hub__skills-grid .exam-practice-hub__card,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid .exam-practice-hub__card {
          display: grid;
          grid-template-columns: 1fr 2.5rem 8.4rem 1fr;
          grid-template-rows: auto;
          align-items: center;
          column-gap: 12px;
          flex: 0 0 auto;
          height: auto;
          min-height: 4.5rem;
          padding: 14px 12px;
        }
        .niveles-level-page .exam-practice-hub__skills-grid .exam-practice-hub__icon-wrap,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid .exam-practice-hub__icon-wrap {
          grid-column: 2;
          grid-row: auto;
          justify-self: center;
        }
        .niveles-level-page .exam-practice-hub__skills-grid .exam-practice-hub__label,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid .exam-practice-hub__label {
          grid-column: 3;
          grid-row: auto;
          justify-self: start;
        }
        .niveles-level-page .exam-practice-hub__skills-grid .exam-practice-hub__card--reading .exam-practice-hub__label,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__skills-grid .exam-practice-hub__card--reading .exam-practice-hub__label {
          text-align: start;
        }
        .niveles-level-page .exam-practice-hub__label,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__label {
          grid-column: 2;
          grid-row: 1;
          font-size: 0.92rem;
          line-height: 1.2;
        }
        .niveles-level-page .exam-practice-hub__exam-mode .exam-practice-hub__icon-wrap,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__exam-mode .exam-practice-hub__icon-wrap {
          grid-column: 2;
          grid-row: auto;
          justify-self: center;
          align-self: center;
        }
        .niveles-level-page .exam-practice-hub__exam-mode .exam-practice-hub__label,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__exam-mode .exam-practice-hub__label {
          grid-column: 3;
          grid-row: auto;
          justify-self: start;
          align-self: center;
          width: max-content;
          max-width: none;
          white-space: nowrap;
          text-align: start;
        }
        .niveles-level-page .exam-practice-hub__card-foot {
          display: contents;
        }
        .niveles-level-page .exam-practice-hub__hint,
        .niveles-level-page .exam-practice-hub__badge {
          grid-column: 2;
          grid-row: 2;
          font-size: 0.72rem;
        }
        .niveles-level-page .exam-practice-hub__arrow {
          grid-column: 3;
          grid-row: 1 / span 2;
          position: static;
        }
        .niveles-level-page .exam-practice-hub__quiz-game .exam-practice-hub__card,
        .niveles-level-page .exam-practice-hub--split .exam-practice-hub__quiz-game .exam-practice-hub__card {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          flex: 0 0 auto;
          height: auto;
          min-height: 64px;
          padding: 12px 14px;
        }
        .niveles-level-page .exam-practice-hub__quiz-game .exam-practice-hub__icon-wrap,
        .niveles-level-page .exam-practice-hub__quiz-game .exam-practice-hub__label,
        .niveles-level-page .exam-practice-hub__quiz-game .exam-practice-hub__card-foot,
        .niveles-level-page .exam-practice-hub__quiz-game .exam-practice-hub__hint,
        .niveles-level-page .exam-practice-hub__quiz-game .exam-practice-hub__arrow {
          grid-column: auto;
          grid-row: auto;
        }
        .niveles-level-page .exam-practice-hub__quiz-game .exam-practice-hub__card-foot {
          display: flex;
        }
        .niveles-level-page .exam-practice-hub .exam-practice-hub__card--disabled .exam-practice-hub__badge {
          position: absolute;
          top: auto;
          right: -2.35rem;
          left: auto;
          bottom: 1.35rem;
          z-index: 2;
          width: 8.6rem;
          margin: 0;
          padding: 0.28rem 0;
          transform: rotate(-45deg);
          background: var(--exam-card-accent, #db2777);
          color: #fff;
          text-align: center;
          font-size: 0.58rem;
          font-weight: 800;
          letter-spacing: 0.12em;
          line-height: 1.2;
          box-shadow: 0 1px 2px rgba(15, 23, 42, 0.16);
        }
      }
    `}</style>
  );
}
