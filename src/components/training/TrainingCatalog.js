'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import PlanUpgradeModal from '@/components/subscriptions/PlanUpgradeModal';
import TrainingGuestPrompt from '@/components/training/TrainingGuestPrompt';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import {
  buildTrainingCatalog,
  groupTrainingLessons,
  locateTrainingSkill,
  moveOpenSkill,
  parseTrainingSkillQuery,
  trainingExerciseRowLabel,
  visibleTrainingExercises,
} from '@/lib/trainingCatalog';
import { canAccessTrainingCatalogExercise } from '@/lib/trainingPlanAccess';
import styles from './TrainingCatalog.module.css';

const CATALOG = buildTrainingCatalog();

function Chevron() {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
      <path
        d="M5 7.5 10 12.5 15 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function TrainingCatalog({ skillId = '', onOpenSkill, guest = false }) {
  const { applyLimits, planSlug, loading: planLoading } = usePlanEntitlements();
  const requested = parseTrainingSkillQuery(skillId);
  const located = locateTrainingSkill(requested);
  const [groupId, setGroupId] = useState(located?.groupId || CATALOG.groups[0].id);
  const [openId, setOpenId] = useState(located?.skill?.skillId || null);
  const [openLessons, setOpenLessons] = useState({});
  const [prompt, setPrompt] = useState(null);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const shouldCap =
    guest || (!planLoading && applyLimits) || (planLoading && planSlug === 'free');

  const exerciseOpen = (exercise) =>
    canAccessTrainingCatalogExercise(exercise, {
      guest,
      applyLimits: shouldCap,
      planSlug,
    });

  useEffect(() => {
    const next = locateTrainingSkill(requested);
    if (!next) {
      setOpenId(null);
      return;
    }
    setGroupId(next.groupId);
    setOpenId(next.skill.skillId);
  }, [requested]);

  const group = CATALOG.groups.find((entry) => entry.id === groupId) || CATALOG.groups[0];
  const skillIds = group.skills.map((skill) => skill.skillId);

  const openSkill = (nextId) => {
    setOpenId(nextId);
    onOpenSkill?.(nextId);
  };

  const onSkillKeyDown = (event) => {
    const next = moveOpenSkill(skillIds, openId, event.key);
    if (next === undefined) return;
    event.preventDefault();
    openSkill(next);
  };

  let lastBlock = '';

  return (
    <div className={styles.layout} id="training-catalog" data-tour="training-catalog">
      <aside className={styles.sidebar}>
        {CATALOG.groups.map((entry) => {
          const showBlock = entry.block !== lastBlock;
          lastBlock = entry.block;
          const selected = entry.id === group.id;
          return (
            <div key={entry.id} className={showBlock && entry !== CATALOG.groups[0] ? styles.groupBlockNext : styles.groupBlock}>
              {showBlock ? <p className={styles.blockLabel}>{entry.block}</p> : null}
              <button
                type="button"
                className={`${styles.groupButton} ${styles[`tone_${entry.tone}`]}`}
                aria-pressed={selected}
                onClick={() => setGroupId(entry.id)}
              >
                {entry.title}
              </button>
            </div>
          );
        })}
      </aside>

      <section className={`${styles.content} ${styles[`tone_${group.tone}`]}`} aria-label={group.title}>
        <p className={styles.contentLabel}>{group.block}</p>
        <h2 className={styles.contentTitle}>{group.title}</h2>
        <p className={styles.intro}>Choose a subcategory to see its tips and exercises.</p>
        <div className={styles.skills} onKeyDown={onSkillKeyDown}>
          {group.skills.map((skill) => {
            const open = skill.skillId === openId;
            const panelId = `training-skill-${skill.skillId}`;
            const visible = visibleTrainingExercises(skill.exercises);
            const tips = visible.filter((exercise) => exercise.kind === 'tips');
            const lessons = groupTrainingLessons(visible.filter((exercise) => exercise.kind !== 'tips'));
            return (
              <article key={skill.skillId} className={open ? styles.skillOpen : styles.skill}>
                <button
                  type="button"
                  className={styles.skillButton}
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => openSkill(open ? null : skill.skillId)}
                >
                  <span className={styles.bar} aria-hidden="true" />
                  <span className={styles.skillCopy}>
                    <span className={styles.skillName}>{skill.visibleName}</span>
                    <span className={styles.skillDescription}>{skill.description}</span>
                  </span>
                  <span className={styles.chev}>
                    <Chevron />
                  </span>
                </button>
                {open ? (
                  <div className={styles.drop} id={panelId}>
                    {skill.availability === 'available' ? (
                      <>
                        {tips.map((exercise) => (
                          <Link key={exercise.exerciseId} href={exercise.href} className={styles.resource}>
                            Tips
                          </Link>
                        ))}
                        {lessons.map((lesson) => {
                          const lessonId = `${skill.skillId}:${lesson.key}`;
                          const lessonOpen = Boolean(openLessons[lessonId]);
                          return (
                            <div key={lesson.key} className={lessonOpen ? styles.lessonOpen : styles.lesson}>
                              <button
                                type="button"
                                className={styles.lessonButton}
                                aria-expanded={lessonOpen}
                                onClick={() => setOpenLessons((current) => ({
                                  ...current,
                                  [lessonId]: !current[lessonId],
                                }))}
                              >
                                <span>{lesson.title}</span>
                                <Chevron />
                              </button>
                              {lessonOpen ? lesson.exercises.map((exercise) => {
                                const allowed = exerciseOpen(exercise);
                                const label = (
                                  <>
                                    <span>{trainingExerciseRowLabel(exercise)}</span>
                                    {!allowed && !guest ? (
                                      <span className={styles.free}>Plus</span>
                                    ) : null}
                                  </>
                                );
                                if (!allowed) {
                                  if (guest) {
                                    return (
                                      <button
                                        key={exercise.exerciseId}
                                        type="button"
                                        className={styles.resource}
                                        onClick={() => setPrompt({ destination: exercise.href })}
                                      >
                                        {label}
                                      </button>
                                    );
                                  }
                                  return (
                                    <button
                                      key={exercise.exerciseId}
                                      type="button"
                                      className={styles.resource}
                                      onClick={() => setUpgradeOpen(true)}
                                    >
                                      {label}
                                    </button>
                                  );
                                }
                                return (
                                  <Link key={exercise.exerciseId} href={exercise.href} className={styles.resource}>
                                    {label}
                                  </Link>
                                );
                              }) : null}
                            </div>
                          );
                        })}
                      </>
                    ) : (
                      <p className={styles.soon}>Exercises coming soon</p>
                    )}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </section>
      <TrainingGuestPrompt
        open={Boolean(prompt)}
        reason="locked"
        destination={prompt?.destination || '/training/'}
        onClose={() => setPrompt(null)}
      />
      <PlanUpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        variant="paid_place"
        lang="es"
        message="Este ejercicio de Training está incluido en el plan Plus. Con el plan gratuito no puedes entrar."
      />
    </div>
  );
}
