'use client';

import Link from 'next/link';
import { MASTERY_BUILDING_MESSAGE, MASTERY_BUILDING_TITLE } from '@/lib/learningItemResults/mastery';
import { MISSIONS_INSUFFICIENT } from '@/lib/learningItemResults/missions';
import { formatEquivalentErrors } from '@/lib/learningItemResults/diagnosis';
import styles from './WeeklyMissions.module.css';

const PROFILE_ANALYTICS = '/profile/?tab=error-analytics';

function errorPhrase(mission) {
  const errors = formatEquivalentErrors(mission.equivalentErrors);
  const errorWord = mission.equivalentErrors === 1 ? 'error' : 'errors';
  const itemWord = mission.attempts === 1 ? 'item' : 'items';
  return `${errors} equivalent ${errorWord} in ${mission.attempts} evaluated ${itemWord}`;
}

function AnalyticsLink() {
  return <Link href={PROFILE_ANALYTICS}>Error Analytics</Link>;
}

function Rank({ mastery, practiceHref }) {
  if (mastery?.status === 'ready' && mastery.imagePath) {
    return (
      <div className={styles.avatar}>
        <img src={mastery.imagePath} alt="" />
        <p className={styles.rank}>{mastery.rankLabel}</p>
        <p className={styles.score}>Mastery Score {mastery.displayScore}%</p>
      </div>
    );
  }

  return (
    <div className={styles.avatar}>
      <p className={styles.rank}>{MASTERY_BUILDING_TITLE}</p>
      <p className={styles.score}>{mastery?.evidenceMessage || MASTERY_BUILDING_MESSAGE}</p>
      <Link className={styles.practise} href={practiceHref}>Start practising</Link>
    </div>
  );
}

function MissionList({ missionsForTheWeek }) {
  const { status, missions } = missionsForTheWeek || {};
  if (status === 'ready' && missions?.length) {
    return (
      <>
        <p className={styles.based}>
          Based on your <AnalyticsLink />.
        </p>
        <ul className={styles.list}>
          {missions.map((mission) => (
            <li key={mission.visibleName} className={styles.mission}>
              <div>
                <strong>{mission.visibleName}</strong>
                <small>{errorPhrase(mission)}</small>
              </div>
              <Link
                className={styles.practise}
                href={mission.trainingRoute}
                aria-label={`Practise ${mission.visibleName}`}
              >
                {mission.practiceOffer.label}
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <p className={styles.empty}>
      {status === 'no-results' ? (
        <>
          Start practising to find out what you need to improve on! Check out <AnalyticsLink /> in your profile.
        </>
      ) : (
        <>
          {MISSIONS_INSUFFICIENT} <AnalyticsLink />.
        </>
      )}
    </p>
  );
}

export default function WeeklyMissions({
  access = 'ready',
  missionsForTheWeek = null,
  mastery = null,
  practiceHref = '/training/',
  onRetry = null,
}) {
  const showRank = access === 'ready';
  let body = null;
  if (access === 'loading') {
    body = <p className={styles.empty}>Loading your progress…</p>;
  } else if (access === 'guest') {
    body = (
      <>
        <p className={styles.empty}>
          Each week, your recent mistakes choose up to two skills to practise. Your Mastery Score and level appear here once you have practised enough.
        </p>
        <div className={styles.actions}>
          <Link className={styles.practise} href="/registro/">Create account</Link>
          <Link className={styles.login} href="/login">Log in</Link>
        </div>
      </>
    );
  } else if (access === 'restricted') {
    body = <p className={styles.empty}>Weekly missions and Mastery Score are not available for this account yet.</p>;
  } else if (access === 'failed') {
    body = (
      <>
        <p className={styles.empty}>We couldn&apos;t load your progress. Try again in a moment.</p>
        {onRetry ? (
          <button type="button" className={styles.login} onClick={onRetry}>Try again</button>
        ) : null}
      </>
    );
  } else {
    body = <MissionList missionsForTheWeek={missionsForTheWeek} />;
  }

  return (
    <section className={showRank ? styles.weekly : `${styles.weekly} ${styles.weeklySolo}`} aria-labelledby="weekly-missions-title">
      {showRank ? <Rank mastery={mastery} practiceHref={practiceHref} /> : null}
      <div className={styles.bubble}>
        <h2 id="weekly-missions-title">Missions for the week</h2>
        {body}
      </div>
    </section>
  );
}
