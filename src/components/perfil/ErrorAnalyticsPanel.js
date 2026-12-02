'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { APP_ROUTES } from '@/config/appRoutes';
import WeeklyMissions from '@/components/training/WeeklyMissions';
import { loadLearningProgress } from '@/lib/learningItemResults/client';
import {
  ERROR_ANALYTICS_EMPTY_MESSAGE,
  formatAccuracyPercent,
  formatEquivalentErrors,
} from '@/lib/learningItemResults/diagnosis';
import styles from './ErrorAnalyticsPanel.module.css';

const TONE_COLOR = {
  blue: '#168ed4',
  green: '#1a9269',
  violet: '#7144a0',
  pink: '#d91c70',
};

function pieBackground(groups) {
  const slices = groups.filter((group) => group.percent > 0);
  let cursor = 0;
  const stops = slices.map((group) => {
    const start = cursor;
    cursor += group.percent;
    return `${TONE_COLOR[group.tone] || '#734a91'} ${start}% ${cursor}%`;
  });
  return stops.length ? `conic-gradient(${stops.join(', ')})` : 'transparent';
}

function PracticeControl({ offer }) {
  if (offer?.active && offer.href) {
    return (
      <Link className={styles.practice} href={offer.href}>
        {offer.label}
      </Link>
    );
  }
  return <span className={styles.comingSoon}>{offer?.message}</span>;
}

function SkillLine({ skill }) {
  return (
    <li className={styles.skill}>
      <div>
        <p className={styles.skillName}>{skill.visibleName}</p>
        <p className={styles.skillMeta}>
          {skill.attempts} evaluated {skill.attempts === 1 ? 'item' : 'items'}
          {' · '}
          {formatEquivalentErrors(skill.equivalentErrors)} equivalent {skill.equivalentErrors === 1 ? 'error' : 'errors'}
          {' · '}
          Recent accuracy {formatAccuracyPercent(skill.recentAccuracy)}
          {' · '}
          {skill.sourceLabel}
        </p>
      </div>
      <PracticeControl offer={skill.practiceOffer} />
    </li>
  );
}

function DiagnosisView({ diagnosis }) {
  if (!diagnosis || diagnosis.empty) {
    return (
      <section className={styles.empty} role="status">
        <p>{ERROR_ANALYTICS_EMPTY_MESSAGE}</p>
        <div className={styles.actions}>
          <Link className={styles.action} href={APP_ROUTES.examPracticeDefaultLevel}>
            Go to Exam Practice
          </Link>
          <Link className={`${styles.action} ${styles.actionSecondary}`} href="/training/">
            Explore Training
          </Link>
        </div>
      </section>
    );
  }

  const pieGroups = diagnosis.groups.filter((group) => group.percent > 0);

  return (
    <div className={styles.stack}>
      <section className={styles.summary} aria-label="Recent accuracy">
        <p className={styles.kicker}>Last {diagnosis.windowDays} days</p>
        <p className={styles.accuracy}>{formatAccuracyPercent(diagnosis.recentAccuracy)}</p>
        <p className={styles.summaryText}>
          Recent accuracy
          {diagnosis.sourceLabel ? ` · ${diagnosis.sourceLabel}` : ''}
          {` · ${diagnosis.itemCount} evaluated ${diagnosis.itemCount === 1 ? 'item' : 'items'}`}
        </p>
      </section>

      {diagnosis.hasErrors ? (
        <section className={styles.card} aria-label="Where the mistakes are">
          <h2>Where the mistakes are</h2>
          <div className={styles.pieLayout}>
            <div className={styles.pie} style={{ background: pieBackground(pieGroups) }} aria-hidden="true" />
            <ul className={styles.legend}>
              {pieGroups.map((group) => (
                <li key={group.id}>
                  <span className={`${styles.swatch} ${styles[`tone_${group.tone}`]}`} aria-hidden="true" />
                  <span>{group.title}</span>
                  <strong>{group.percent}%</strong>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <section className={styles.card} role="status">
          <h2>Where the mistakes are</h2>
          <p className={styles.quiet}>No mistakes in the last 30 days.</p>
        </section>
      )}

      <section className={styles.card} aria-label="Skills">
        <h2>By skill</h2>
        {diagnosis.groups.map((group) => (
          <details key={group.id} className={styles.group} open={group.percent > 0}>
            <summary>
              <span className={`${styles.swatch} ${styles[`tone_${group.tone}`]}`} aria-hidden="true" />
              {group.title}
            </summary>
            <ul className={styles.skills}>
              {group.skills.map((skill) => (
                <SkillLine key={skill.visibleName} skill={skill} />
              ))}
            </ul>
          </details>
        ))}
      </section>

      {diagnosis.strengths.length > 0 ? (
        <section className={styles.card} aria-label="What is going well">
          <h2>What is going well</h2>
          <ul className={styles.skills}>
            {diagnosis.strengths.map((skill) => (
              <SkillLine key={skill.visibleName} skill={skill} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default function ErrorAnalyticsPanel({
  accessToken,
  diagnosis = null,
  missionsForTheWeek = null,
  mastery = null,
}) {
  const [view, setView] = useState(() =>
    diagnosis
      ? { access: 'ready', diagnosis, missions: missionsForTheWeek, mastery }
      : { access: 'loading', diagnosis: null, missions: null, mastery: null },
  );
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (diagnosis) {
      setView({ access: 'ready', diagnosis, missions: missionsForTheWeek, mastery });
      return undefined;
    }
    if (!accessToken) {
      setView({ access: 'failed', diagnosis: null, missions: null, mastery: null });
      return undefined;
    }
    let cancelled = false;
    setView({ access: 'loading', diagnosis: null, missions: null, mastery: null });
    loadLearningProgress(accessToken).then((progress) => {
      if (!cancelled) setView(progress);
    }).catch(() => {
      if (!cancelled) setView({ access: 'failed', diagnosis: null, missions: null, mastery: null });
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, diagnosis, missionsForTheWeek, mastery, reloadKey]);

  return (
    <>
      <WeeklyMissions
        access={view.access}
        missionsForTheWeek={view.missions}
        mastery={view.mastery}
        practiceHref="/training/"
        onRetry={() => setReloadKey((value) => value + 1)}
      />
      {view.access === 'ready' ? <DiagnosisView diagnosis={view.diagnosis} /> : null}
    </>
  );
}
