'use client';

import { useMemo } from 'react';
import {
  buildOverviewModel,
  formatPercent,
  formatScoreLabel,
  normaliseLearnerActivities,
  SECTION_LABELS,
} from '@/lib/learnerActivityResults';
import { useLevelsPracticeData } from '@/hooks/useLevelsPracticeData';

function formatResultDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function recentActivityHeading(item) {
  if (item.activityType === 'training') return item.title || 'Training exercise';
  if (item.examSlot) return `Test ${item.examSlot}`;
  return item.examName || item.title || 'Exam practice';
}

function recentActivityDetail(item) {
  if (item.activityType === 'training') return item.subtitle || 'Training';
  const section = SECTION_LABELS[item.section] || item.title || 'Exam practice';
  if (item.activityType === 'full_paper') return `${section} · Full paper`;
  if (item.partNumber) return `${section} · Part ${item.partNumber}`;
  return item.subtitle || section;
}

function examsBreakdown(examsBySection = {}) {
  const parts = Object.entries(examsBySection)
    .filter(([, count]) => count > 0)
    .map(([skill, count]) => `${count} ${SECTION_LABELS[skill] || skill}`);
  return parts.join(' · ') || 'Completed full papers in this level scope';
}

export function useStudentExamSummary(userId, enabled, { levelFilter = null, previewData = null } = {}) {
  const { data, loading, error } = useLevelsPracticeData(userId, { enabled: enabled && !previewData });
  const practiceData = previewData || data;
  const overview = useMemo(() => {
    if (!enabled || !practiceData) return null;
    return buildOverviewModel(normaliseLearnerActivities(practiceData), { levelFilter });
  }, [practiceData, enabled, levelFilter]);
  return {
    overview,
    loading: enabled && !previewData && loading,
    error: previewData ? '' : error,
    sources: practiceData?.sources || null,
  };
}

export function StudentExamSummaryCards({ overview, loading, error, levelFilter = null }) {
  if (!overview && loading) {
    return <p className="perfil-student__note">Loading your exam results…</p>;
  }
  if (error) {
    return <p className="perfil-student__note">{error}</p>;
  }

  const scope = levelFilter ? `${String(levelFilter).toUpperCase()} · All time` : 'All levels · All time';
  const readingAverage = overview?.readingAverage;
  const hasReadingScores = overview?.readingScoredPapers > 0;

  return (
    <div className="perfil-student__metrics" aria-label="Exam summary">
      <article className="perfil-student__card">
        <span className="perfil-student__pill">Exams completed</span>
        <p className="perfil-student__stat">{overview?.examsCompleted ?? 0}</p>
        <p>{examsBreakdown(overview?.examsBySection)}</p>
        <p className="perfil-student__scope">{scope}</p>
      </article>
      <article className="perfil-student__card">
        <span className="perfil-student__pill">Reading & Use of English average</span>
        <p className="perfil-student__stat">{hasReadingScores ? formatPercent(readingAverage) : '—'}</p>
        <p>
          {hasReadingScores
            ? `Across ${overview.readingScoredPapers} scored ${overview.readingScoredPapers === 1 ? 'exam' : 'exams'}`
            : 'No scored full Reading & Use of English papers in this scope yet.'}
        </p>
        <p className="perfil-student__scope">{scope}</p>
      </article>
      <article className="perfil-student__card">
        <span className="perfil-student__pill">Practice this month</span>
        <p className="perfil-student__stat">{overview?.practiceThisMonth ?? 0}</p>
        <p>
          {overview?.practiceExamParts || 0} exam {overview?.practiceExamParts === 1 ? 'part' : 'parts'}
          {' · '}
          {overview?.practiceTraining || 0} Training {overview?.practiceTraining === 1 ? 'exercise' : 'exercises'}
        </p>
        <p className="perfil-student__scope">This month</p>
      </article>
    </div>
  );
}

export function StudentRecentResults({ overview, loading, onOpenExams }) {
  if (loading) return null;
  const recent = overview?.recent || [];
  return (
    <section className="perfil-student__card" aria-labelledby="student-recent-results">
      <div className="perfil-student__row">
        <h2 id="student-recent-results">Recent activity</h2>
        <button type="button" className="perfil-student__text-link" onClick={onOpenExams}>
          See exam results →
        </button>
      </div>
      {overview?.partialHistory ? (
        <p className="perfil-student__note">
          Older saved scores show the latest stored result for each paper and part. Earlier retakes that were overwritten cannot be rebuilt.
        </p>
      ) : null}
      {recent.length ? (
        <ul className="perfil-student__results">
          {recent.map((item) => (
            <li key={item.id}>
              <span>
                <strong>{recentActivityHeading(item)}</strong>
                <small>{recentActivityDetail(item)}</small>
              </span>
              <strong>{item.scoreStatus === 'final' ? formatScoreLabel(item) : '—'}</strong>
              <time dateTime={item.completedAt?.toISOString?.() || undefined}>{formatResultDate(item.completedAt)}</time>
            </li>
          ))}
        </ul>
      ) : (
        <p>No completed activities yet. Finished papers, exam parts and Training exercises will appear here.</p>
      )}
    </section>
  );
}
