'use client';

import { useEffect, useMemo, useState } from 'react';
import ExamSkillIcon from '@/components/exam/ExamSkillIcon';
import {
  buildExamStatisticsModel,
  formatPercent,
  formatScoreLabel,
  normaliseLearnerActivities,
  paginateHistory,
  SECTION_LABELS,
} from '@/lib/learnerActivityResults';
import { useLevelsPracticeData } from '@/hooks/useLevelsPracticeData';
import { PROFILE_CEFR_LEVELS } from '@/lib/aggregateLevelsStatsByPart';
import './ExamStatistics.css';

const SECTION_THEME = {
  reading: { theme: 'reading', ink: '#1e628c', accent: '#38bdf8' },
  writing: { theme: 'writing', ink: '#1a6b48', accent: '#1b9a62' },
  listening: { theme: 'listening', ink: '#a15c12', accent: '#d97706' },
  speaking: { theme: 'speaking', ink: '#b4256c', accent: '#db2777' },
};

function readInitialScope() {
  if (typeof window === 'undefined') {
    return { activityScope: 'standalone', levelSlug: 'all', timeRange: 'all' };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    activityScope: params.get('scope') === 'full-papers' ? 'full_papers' : 'standalone',
    levelSlug: params.get('level') || 'all',
    timeRange: params.get('period') || 'all',
  };
}

function formatResultDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ExamStatistics({ userId, embedded = false, previewData = null }) {
  const [timeRange, setTimeRange] = useState('all');
  const [activityScope, setActivityScope] = useState('standalone');
  const [levelSlug, setLevelSlug] = useState('all');
  const [viewMode, setViewMode] = useState('sections');
  const [historyLimit, setHistoryLimit] = useState(20);
  const [expandedSection, setExpandedSection] = useState('');

  const { data: levelsData, loading, error } = useLevelsPracticeData(userId, {
    enabled: !previewData,
  });
  const practiceData = previewData || levelsData;

  const statistics = useMemo(() => {
    return buildExamStatisticsModel(normaliseLearnerActivities(practiceData || {}), {
      levelFilter: levelSlug === 'all' ? null : levelSlug,
      period: timeRange,
      activityScope,
    });
  }, [practiceData, levelSlug, timeRange, activityScope]);

  useEffect(() => {
    const next = readInitialScope();
    setActivityScope(next.activityScope);
    setLevelSlug(next.levelSlug);
    setTimeRange(next.timeRange);
  }, []);

  useEffect(() => {
    setHistoryLimit(20);
  }, [levelSlug, timeRange, activityScope]);

  if (loading) {
    return (
      <section className="exam-stats" aria-labelledby="exam-stats-title">
        <p className="exam-stats__empty">Loading exam statistics…</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="exam-stats" aria-labelledby="exam-stats-title">
        <p className="exam-stats__empty">{error}</p>
      </section>
    );
  }

  const historyPage = paginateHistory(statistics?.history || [], { offset: 0, limit: historyLimit });
  const scopeLabel = `${activityScope === 'full_papers' ? 'Full papers' : 'Standalone practice'} · ${
    levelSlug === 'all' ? 'All levels' : levelSlug.toUpperCase()
  } · ${timeRange === 'all' ? 'All time' : timeRange === 'month' ? 'This month' : 'This week'}`;

  return (
    <section
      className={`exam-stats${embedded ? ' exam-stats--embedded' : ''}`}
      aria-labelledby={embedded ? undefined : 'exam-stats-title'}
    >
      {!embedded ? (
        <header className="exam-stats__header">
          <div className="exam-stats__title-wrap">
            <h2 id="exam-stats-title">Exam Statistics</h2>
            <p className="exam-stats__subtitle">Your scores and completed attempts.</p>
          </div>
        </header>
      ) : null}

      <div className="exam-stats__filters">
        <div className="exam-stats__view-toggle" role="tablist" aria-label="Activity scope">
          <button
            type="button"
            role="tab"
            aria-selected={activityScope === 'full_papers'}
            className={`exam-stats__view-btn${activityScope === 'full_papers' ? ' is-active' : ''}`}
            onClick={() => setActivityScope('full_papers')}
          >
            Full papers
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activityScope === 'standalone'}
            className={`exam-stats__view-btn${activityScope === 'standalone' ? ' is-active' : ''}`}
            onClick={() => setActivityScope('standalone')}
          >
            Standalone practice
          </button>
        </div>
        <div className="exam-stats__filter">
          <label htmlFor="exam-stats-level">Level</label>
          <select
            id="exam-stats-level"
            value={levelSlug}
            onChange={(event) => setLevelSlug(event.target.value)}
            className="exam-stats__select"
          >
            <option value="all">All levels</option>
            {PROFILE_CEFR_LEVELS.map((slug) => (
              <option key={slug} value={slug}>{slug.toUpperCase()}</option>
            ))}
          </select>
        </div>
        <div className="exam-stats__filter">
          <label htmlFor="exam-stats-range">Period</label>
          <select
            id="exam-stats-range"
            value={timeRange}
            onChange={(event) => setTimeRange(event.target.value)}
            className="exam-stats__select"
          >
            <option value="all">All time</option>
            <option value="month">This month</option>
            <option value="week">This week</option>
          </select>
        </div>
      </div>

      <p className="exam-stats__scope">{scopeLabel}</p>
      {statistics?.partialHistory ? (
        <p className="exam-stats__empty">
          Some older results are partial: only the latest saved score for each paper and part is available.
        </p>
      ) : null}

      <div className="exam-stats__sections">
        <div className="exam-stats__section-heading">
          <h3 className="exam-stats__block-title">Results by section</h3>
          <div className="exam-stats__view-toggle" role="tablist" aria-label="Breakdown">
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'sections'}
              className={`exam-stats__view-btn${viewMode === 'sections' ? ' is-active' : ''}`}
              onClick={() => setViewMode('sections')}
            >
              By section
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'parts'}
              className={`exam-stats__view-btn${viewMode === 'parts' ? ' is-active' : ''}`}
              onClick={() => setViewMode('parts')}
            >
              By part
            </button>
          </div>
        </div>

        <div className="exam-stats__section-grid">
          {Object.entries(statistics?.sections || {}).map(([section, sectionStats]) => {
            const theme = SECTION_THEME[section];
            const empty = sectionStats.completedAttempts === 0;
            const parts = statistics?.partsBySection?.[section] || [];
            return (
              <article
                key={section}
                className="exam-stats__section-card"
                style={{ '--exam-card-ink': theme.ink, '--exam-card-accent': theme.accent }}
              >
                <div className="exam-stats__section-header">
                  <span className="exam-stats__section-icon" aria-hidden="true">
                    <ExamSkillIcon theme={theme.theme} size="md" />
                  </span>
                  <div className="exam-stats__section-copy">
                    <h4 className="exam-stats__section-name">{SECTION_LABELS[section]}</h4>
                    <p>{empty ? 'No completed attempts' : `${sectionStats.completedAttempts} completed ${sectionStats.completedAttempts === 1 ? 'attempt' : 'attempts'}`}</p>
                  </div>
                </div>
                <div className="exam-stats__metrics">
                  <div className="exam-stats__metric">
                    <span className="exam-stats__metric-value">{sectionStats.completedAttempts}</span>
                    <span className="exam-stats__metric-label">Completed attempts</span>
                  </div>
                  <div className="exam-stats__metric">
                    <span className="exam-stats__metric-value">
                      {sectionStats.averageScore == null ? '—' : formatPercent(sectionStats.averageScore)}
                    </span>
                    <span className="exam-stats__metric-label">
                      Average score
                      {sectionStats.scoredAttempts
                        ? ` · ${sectionStats.scoredAttempts} scored`
                        : ''}
                    </span>
                  </div>
                  <div className="exam-stats__metric">
                    <span className="exam-stats__metric-value">
                      {sectionStats.bestScore == null ? '—' : formatPercent(sectionStats.bestScore)}
                    </span>
                    <span className="exam-stats__metric-label">Best score</span>
                  </div>
                </div>
                {viewMode === 'parts' || expandedSection === section ? (
                  <div className="exam-stats__part-breakdown">
                    <p>{activityScope === 'full_papers' ? 'Parts within a full paper' : 'Standalone parts'}</p>
                    {parts.length ? (
                      <ul>
                        {parts.map((part) => (
                          <li key={part.partNumber}>
                            <span>{part.label}</span>
                            <span>{part.completedAttempts} completed</span>
                            <span>{part.averageScore == null ? '—' : formatPercent(part.averageScore)}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>No completed attempts</p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="exam-stats__expand"
                    onClick={() => setExpandedSection(section)}
                  >
                    Show part breakdown
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </div>

      <section className="exam-stats__history" aria-labelledby="exam-stats-history">
        <h3 id="exam-stats-history" className="exam-stats__block-title">Result history</h3>
        {historyPage.rows.length ? (
          <ul className="exam-stats__history-list">
            {historyPage.rows.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.historyLabel}</strong>
                  <p>{item.activityType === 'full_paper' ? 'Full paper' : item.partNumber ? `Part ${item.partNumber}` : 'Standalone practice'}</p>
                </div>
                <span>{item.scoreStatus === 'final' ? formatScoreLabel(item) : '—'}</span>
                <time dateTime={item.completedAt?.toISOString?.() || undefined}>{formatResultDate(item.completedAt)}</time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="exam-stats__empty">No completed attempts in this scope.</p>
        )}
        {historyPage.nextOffset != null ? (
          <button type="button" className="exam-stats__expand" onClick={() => setHistoryLimit(historyPage.nextOffset + 20)}>
            Show more results
          </button>
        ) : null}
      </section>
    </section>
  );
}
