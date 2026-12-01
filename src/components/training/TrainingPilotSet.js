'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import TrainingStrategies from '@/components/training/TrainingStrategies';
import {
  gradePilotAnswer,
  pilotAccent,
  pilotAttemptRecords,
  pilotSetReady,
  pilotStars,
} from '@/data/trainingPilotSets';
import { currentTrainingAttemptId, recordTrainingSetCompletion, startNewTrainingAttempt } from '@/lib/learningItemResults/client';
import { recordTrainingItemResult } from '@/lib/learningItemResults/trainingAdapter';
import TrainingGuestPrompt from '@/components/training/TrainingGuestPrompt';
import { trainingCatalogHref } from '@/lib/trainingCatalog';
import { supabase } from '@/utils/supabaseClient';
import styles from './TrainingPilotSet.module.css';

function gradeItem(item, raw) {
  if (item.answerLetter && item.options?.length) {
    const submitted = String(raw || '').trim().toUpperCase();
    if (!submitted) return { answered: false, correct: false, submitted };
    return { answered: true, correct: submitted === item.answerLetter, submitted };
  }
  return gradePilotAnswer(item, raw);
}

function answeredCount(set, answers) {
  return set.items.filter((item) => gradeItem(item, answers[item.itemId]).answered).length;
}

export default function TrainingPilotSet({ set, nextHref = null, guest = false }) {
  const accent = pilotAccent(set.skillId);
  const exerciseRef = useRef(null);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const [hint, setHint] = useState('You can change your answers until you check them.');
  const [prompt, setPrompt] = useState(null);
  const sendingRef = useRef(false);
  const total = set.items.length;
  const filled = answeredCount(set, answers);
  const grades = set.items.map((item) => gradeItem(item, answers[item.itemId]));
  const correct = grades.filter((grade) => grade.correct).length;
  const stars = checked ? pilotStars(correct, total) : 0;

  function updateAnswer(itemId, value) {
    if (checked) return;
    setAnswers((current) => ({ ...current, [itemId]: value }));
  }

  async function checkAnswers() {
    if (checked || sendingRef.current) return;
    if (!pilotSetReady(set, answers)) {
      const missing = total - answeredCount(set, answers);
      setHint(`Answer ${missing} more ${missing === 1 ? 'question' : 'questions'} before checking.`);
      return;
    }
    sendingRef.current = true;
    setChecked(true);
    setHint('Read the explanations, or start again to practise this set once more.');
    if (guest) setPrompt({ reason: 'result', destination: nextHref || trainingCatalogHref(set.skillId) });
    const { data } = await supabase.auth.getUser();
    const userId = data?.user?.id || null;
    if (!userId) return;
    const attemptId = currentTrainingAttemptId({
      userId,
      exerciseId: set.exerciseId,
      skillId: set.skillId,
    });
    const records = set.items.some((item) => item.answerLetter && item.options?.length)
      ? set.items.map((item) => {
        const grade = gradeItem(item, answers[item.itemId]);
        const option = item.options.find((entry) => entry.id === item.answerLetter);
        return {
          itemKey: item.itemId,
          skillId: set.skillId,
          journeySkill: set.skillId,
          exerciseId: set.exerciseId,
          pointsAwarded: grade.correct ? 1 : 0,
          pointsMax: 1,
          studentAnswer: String(answers[item.itemId] || ''),
          acceptedAnswer: option?.text || item.answers[0],
        };
      })
      : pilotAttemptRecords(set, answers);
    for (const record of records) {
      await recordTrainingItemResult({ userId, attemptId, ...record });
    }
    await recordTrainingSetCompletion({
      userId,
      exerciseId: set.exerciseId,
      skillId: set.skillId,
      itemKeys: set.items.map((item) => item.itemId),
    });
  }

  function startAgain() {
    sendingRef.current = false;
    setAnswers({});
    setChecked(false);
    setHint('You can change your answers until you check them.');
    supabase.auth.getUser().then(({ data }) => {
      const userId = data?.user?.id;
      if (!userId) return;
      startNewTrainingAttempt({
        userId,
        exerciseId: set.exerciseId,
        skillId: set.skillId,
      });
    });
  }

  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <p className={styles.crumb}>
          <Link href={trainingCatalogHref(set.skillId)}>← Training</Link>
          <span aria-hidden="true"> / </span>
          <span>{accent.label}</span>
        </p>
        <header className={styles.intro}>
          <p className={styles.eyebrow}>B2 First · Training</p>
          <h1>Training</h1>
          <p>Exercises to practise grammar and vocabulary.</p>
        </header>
        <section
          ref={exerciseRef}
          className={styles.workspace}
          style={{ '--accent': accent.accent, '--accent-soft': accent.soft }}
          aria-label={set.title}
        >
          <div className={styles.head}>
            <div className={styles.headRow}>
              <span className={styles.headTools}>
                <span className={styles.tag}>{accent.label}</span>
                <TrainingStrategies
                  theory={set.theory}
                  lessonTitle={set.lessonTitle}
                  accent={accent.accent}
                  accentSoft={accent.soft}
                  exerciseRef={exerciseRef}
                />
              </span>
              <span className={styles.count}>{filled} of {total} answered</span>
            </div>
            <h2>{set.title}</h2>
            <p>{set.setLabel}</p>
            <div className={styles.progress} aria-label="Exercise progress">
              <span style={{ width: `${(filled / total) * 100}%` }} />
            </div>
          </div>
          <div className={styles.questions}>
            <div className={styles.instruction}>
              <b aria-hidden="true">i</b>
              <span>{set.instruction}</span>
            </div>
            {set.wordBank?.length ? (
              <p className={styles.bank}>Word bank: {set.wordBank.join(' · ')}</p>
            ) : null}
            {set.format === 'choice' ? (
              <Choices set={set} answers={answers} checked={checked} onChange={updateAnswer} />
            ) : set.format === 'transformation' ? (
              <Transformations set={set} answers={answers} checked={checked} onChange={updateAnswer} />
            ) : (
              <WordFormation set={set} answers={answers} checked={checked} onChange={updateAnswer} />
            )}
          </div>
          {checked ? (
            <div className={styles.result} aria-live="polite">
              <div className={styles.stars} aria-label={stars === 2 ? 'Two stars' : 'One star'}>
                {stars === 2 ? '★★' : '★'}
              </div>
              <h3>{correct} of {total} correct</h3>
              <p>Completing the set earns one star. Every answer correct earns two. A third star needs consistent mastery across two sets and is not awarded here.</p>
            </div>
          ) : null}
          <footer className={styles.footer}>
            <small aria-live="polite">{hint}</small>
            <div className={styles.actions}>
              <button type="button" className={styles.secondary} onClick={startAgain}>Start again</button>
              <button type="button" className={styles.primary} onClick={checkAnswers} disabled={checked}>Check</button>
              {checked && nextHref ? (
                guest ? (
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => setPrompt({ reason: 'locked', destination: nextHref })}
                  >
                    Next
                  </button>
                ) : (
                  <Link className={styles.secondary} href={nextHref}>Next</Link>
                )
              ) : (
                <button type="button" className={styles.secondary} disabled>Next</button>
              )}
            </div>
          </footer>
        </section>
      </div>
      <TrainingGuestPrompt
        open={Boolean(prompt)}
        reason={prompt?.reason || 'locked'}
        destination={prompt?.destination || trainingCatalogHref(set.skillId)}
        onClose={() => setPrompt(null)}
      />
    </main>
  );
}

function answerText(item) {
  if (item.answerLetter && item.options?.length) {
    return item.options.find((option) => option.id === item.answerLetter)?.text || item.answers[0];
  }
  return item.answers[0];
}

function Feedback({ item, grade }) {
  return (
    <div className={grade.correct ? styles.feedbackOk : styles.feedbackNo} role="status">
      <strong>{grade.correct ? 'Correct' : `Not correct. Correct answer: ${answerText(item)}`}</strong>
      {item.explanation ? (
        <details open={!grade.correct}>
          <summary>Why this is correct</summary>
          <p>{item.explanation}</p>
        </details>
      ) : null}
    </div>
  );
}

function WordFormation({ set, answers, checked, onChange }) {
  const paragraphs = [[]];
  for (const segment of set.segments) {
    if (segment?.break) {
      paragraphs.push([]);
      continue;
    }
    paragraphs[paragraphs.length - 1].push(segment);
  }
  return (
    <div className={styles.passage}>
      <h3>{set.heading}</h3>
      {paragraphs.map((parts, paragraphIndex) => (
        <p key={paragraphIndex}>
          {parts.map((part, index) => {
            if (typeof part === 'string') return <span key={index}>{part}</span>;
            const item = part.gapId
              ? set.items.find((entry) => entry.itemId === part.gapId)
              : set.items[part.gap - 1];
            if (!item) return null;
            const grade = gradeItem(item, answers[item.itemId]);
            const state = checked ? (grade.correct ? styles.inputOk : styles.inputNo) : '';
            return (
              <span key={item.itemId}>
                <input
                  className={`${styles.input} ${styles.inline} ${state}`}
                  aria-label={`Gap ${part.gap}, base word ${item.base}`}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={checked}
                  value={answers[item.itemId] || ''}
                  onChange={(event) => onChange(item.itemId, event.target.value)}
                />
                {item.base ? <span className={styles.base}> ({item.base})</span> : null}
              </span>
            );
          })}
        </p>
      ))}
      {checked ? set.items.map((item, index) => (
        <article key={item.itemId} className={styles.question}>
          <span className={styles.qLabel}>Gap {index + 1}{item.base ? ` · ${item.base}` : ''}</span>
          <Feedback item={item} grade={gradeItem(item, answers[item.itemId])} />
        </article>
      )) : null}
    </div>
  );
}

function Choices({ set, answers, checked, onChange }) {
  return set.items.map((item, index) => {
    const grade = gradeItem(item, answers[item.itemId]);
    return (
      <article key={item.itemId} className={styles.transform}>
        <span className={styles.qLabel}>Question {index + 1}</span>
        <p className={styles.prompt}>{item.prompt}</p>
        <div className={styles.options} role="radiogroup" aria-label={`Question ${index + 1}`}>
          {item.options.map((option) => {
            const selected = answers[item.itemId] === option.id;
            const state = checked && option.id === item.answerLetter
              ? styles.optionOk
              : checked && selected
                ? styles.optionNo
                : '';
            return (
              <label key={option.id} className={`${styles.option} ${state}`}>
                <input
                  type="radio"
                  name={item.itemId}
                  value={option.id}
                  disabled={checked}
                  checked={selected}
                  onChange={() => onChange(item.itemId, option.id)}
                />
                <span><b>{option.id}</b> {option.text}</span>
              </label>
            );
          })}
        </div>
        {checked ? <Feedback item={item} grade={grade} /> : null}
      </article>
    );
  });
}

function Transformations({ set, answers, checked, onChange }) {
  return set.items.map((item, index) => {
    const grade = gradeItem(item, answers[item.itemId]);
    const state = checked ? (grade.correct ? styles.inputOk : styles.inputNo) : '';
    return (
      <article key={item.itemId} className={styles.transform}>
        <span className={styles.qLabel}>Question {item.number || index + 1}</span>
        <p className={styles.prompt}>{item.prompt}</p>
        <span className={styles.given}>{item.given}</span>
        <div className={styles.second}>
          <span>{item.prefix} </span>
          <input
            className={`${styles.input} ${state}`}
            aria-label={`Question ${item.number || index + 1} transformation, ${item.given}`}
            autoComplete="off"
            spellCheck={false}
            disabled={checked}
            value={answers[item.itemId] || ''}
            onChange={(event) => onChange(item.itemId, event.target.value)}
          />
          <span> {item.suffix}</span>
        </div>
        {checked ? <Feedback item={item} grade={grade} /> : null}
      </article>
    );
  });
}
