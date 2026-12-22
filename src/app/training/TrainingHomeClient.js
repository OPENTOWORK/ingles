'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ErrorAnalyticsPanel from '@/components/perfil/ErrorAnalyticsPanel';
import TrainingCatalog from '@/components/training/TrainingCatalog';
import WeeklyMissions from '@/components/training/WeeklyMissions';
import { loadLearningProgress } from '@/lib/learningItemResults/client';
import { trainingCatalogHref } from '@/lib/trainingCatalog';
import { supabase } from '@/utils/supabaseClient';
import styles from './page.module.css';

const EMPTY = { access: 'loading', missions: null, mastery: null };

const SAMPLE_MASTERY = {
  status: 'ready',
  rankLabel: 'Strategist',
  displayScore: 78,
  imagePath: '/images/dralo-levels/strategist.png',
};

const SAMPLE_MISSIONS = {
  status: 'ready',
  missions: [
    {
      visibleName: 'Nouns',
      equivalentErrors: 4.5,
      attempts: 12,
      trainingRoute: '/training/?skill=NN',
      practiceOffer: { label: 'Practise' },
    },
    {
      visibleName: 'Reported Speech',
      equivalentErrors: 3,
      attempts: 9,
      trainingRoute: '/training/?skill=RS',
      practiceOffer: { label: 'Practise' },
    },
  ],
};

function sampleSkill(name, attempts, errors, accuracy, href) {
  return {
    visibleName: name,
    attempts,
    equivalentErrors: errors,
    recentAccuracy: accuracy,
    sourceLabel: 'Exam Practice and Training',
    practiceOffer: { active: true, href, label: 'Practise' },
  };
}

const SAMPLE_DIAGNOSIS = {
  empty: false,
  windowDays: 30,
  hasErrors: true,
  recentAccuracy: 0.74,
  itemCount: 46,
  sourceLabel: 'Exam Practice and Training',
  groups: [
    {
      id: 'nouns',
      title: 'Nouns & Modifiers',
      tone: 'blue',
      percent: 46,
      skills: [sampleSkill('Nouns', 12, 4.5, 0.62, '/training/?skill=NN')],
    },
    {
      id: 'syntax',
      title: 'Syntax & B2 Structures',
      tone: 'violet',
      percent: 32,
      skills: [sampleSkill('Reported Speech', 9, 3, 0.67, '/training/?skill=RS')],
    },
    {
      id: 'verbs',
      title: 'Verbs & Tenses',
      tone: 'green',
      percent: 22,
      skills: [sampleSkill('Present Perfect', 16, 2, 0.88, '/training/?skill=PP')],
    },
  ],
  strengths: [sampleSkill('Present Perfect', 16, 2, 0.88, '/training/?skill=PP')],
};

const SAMPLE_READY = { access: 'ready', missions: SAMPLE_MISSIONS, mastery: SAMPLE_MASTERY };

const SAMPLE_EMPTY = {
  access: 'ready',
  mastery: {
    status: 'building',
    evidenceMessage: 'Complete more practice to unlock your Mastery Score.',
  },
  missions: { status: 'no-results', missions: [] },
};

const SAMPLE_VIEWS = {
  registered: SAMPLE_READY,
  analytics: SAMPLE_READY,
  empty: SAMPLE_EMPTY,
};

export default function TrainingHomeClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const skill = searchParams.get('skill') || '';
  const sample = process.env.NODE_ENV === 'development' ? searchParams.get('sample') : '';
  const [learning, setLearning] = useState(SAMPLE_VIEWS[sample] || EMPTY);

  const load = useCallback(() => {
    let cancelled = false;
    setLearning(EMPTY);
    supabase.auth.getSession().then(async ({ data }) => {
      const token = data?.session?.access_token || '';
      if (!token) {
        if (!cancelled) setLearning({ access: 'guest', missions: null, mastery: null });
        return;
      }
      const progress = await loadLearningProgress(token);
      if (!cancelled) setLearning(progress);
    }).catch(() => {
      if (!cancelled) setLearning({ access: 'failed', missions: null, mastery: null });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => (SAMPLE_VIEWS[sample] ? undefined : load()), [load, sample]);

  return (
    <main className={styles.page}>
      <div className={styles.catalogWrap}>
        <header className={styles.catalogHead}>
          <p className={styles.eyebrow}>{sample === 'analytics' ? 'Profile · Error Analytics' : 'B2 First · Training'}</p>
          <h1 className={sample === 'analytics' ? styles.title : `${styles.title} ${styles.titleBrand}`}>
            {sample === 'analytics' ? 'Error Analytics' : 'Training'}
          </h1>
          <p className={styles.subtitle}>
            {sample === 'analytics'
              ? 'Sample of a registered student. The numbers are invented.'
              : (
                <>
                  Exercises to practise grammar and vocabulary.
                  <br />
                  The exercises get more challenging as you progress.
                </>
              )}
          </p>
        </header>
        {sample === 'analytics' ? (
          <ErrorAnalyticsPanel
            diagnosis={SAMPLE_DIAGNOSIS}
            missionsForTheWeek={SAMPLE_MISSIONS}
            mastery={SAMPLE_MASTERY}
          />
        ) : (
          <WeeklyMissions
            access={learning.access}
            missionsForTheWeek={learning.missions}
            mastery={learning.mastery}
            practiceHref="#training-catalog"
            onRetry={load}
          />
        )}
        {sample === 'analytics' ? null : (
        <TrainingCatalog
          guest={learning.access === 'guest'}
          skillId={skill}
            onOpenSkill={(skillId) => {
              router.replace(trainingCatalogHref(skillId), { scroll: false });
            }}
          />
        )}
      </div>
    </main>
  );
}
