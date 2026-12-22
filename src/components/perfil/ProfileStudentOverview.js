'use client';

import { useMemo } from 'react';
import {
  buildOverviewModel,
  formatPercent,
  normaliseLearnerActivities,
  SECTION_LABELS,
} from '@/lib/learnerActivityResults';
import { useLevelsPracticeData } from '@/hooks/useLevelsPracticeData';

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
