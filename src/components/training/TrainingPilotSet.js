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
import { currentTrainingAttemptId, recordTrainingSetCompletion } from '@/lib/learningItemResults/client';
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

export default function TrainingPilotSet({ set, nextHref = null, nextRequiresAccount = false, guest = false }) {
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
    setHint('Read the explanations below.');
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
            <Instruction text={set.instruction} />
            {set.wordBank?.length && set.format !== 'bank' ? (
              <div className={styles.bank} aria-label="Word bank">{set.wordBank.join('   ')}</div>
            ) : null}
            {set.format === 'choice' ? (
              <>
                {set.segments?.length ? <ChoicePassage set={set} /> : null}
                <Choices set={set} answers={answers} checked={checked} onChange={updateAnswer} />
              </>
            ) : set.format === 'transformation' ? (
              <Transformations set={set} answers={answers} checked={checked} onChange={updateAnswer} />
            ) : set.format === 'bank' ? (
              <BankPassage set={set} answers={answers} checked={checked} onChange={updateAnswer} />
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
              <Link className={styles.secondary} href="/training/">Back to menu</Link>
              <button type="button" className={styles.primary} onClick={checkAnswers} disabled={checked}>Check</button>
              {nextHref ? (
                nextRequiresAccount ? (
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
      <strong>
        {grade.correct ? (
          'Correct'
        ) : (
          <>
            <span className={styles.notCorrect}>Not correct.</span> Correct answer: {answerText(item)}
          </>
        )}
      </strong>
      {item.explanation ? (
        <details open={!grade.correct}>
          <summary>Why this is correct</summary>
          <p>{item.explanation}</p>
        </details>
      ) : null}
    </div>
  );
}

function Instruction({ text }) {
  const parts = String(text || '').split('2–5 words');
  return (
    <div className={styles.instruction}>
      <b aria-hidden="true">i</b>
      <span>
        {parts.length === 2 ? <>{parts[0]}<strong>2–5 words</strong>{parts[1]}</> : text}
      </span>
    </div>
  );
}

function passageParagraphs(segments) {
  const paragraphs = [[]];
  for (const segment of segments || []) {
    if (segment?.break) {
      paragraphs.push([]);
      continue;
    }
    paragraphs[paragraphs.length - 1].push(segment);
  }
  return paragraphs.filter((parts) => parts.length);
}

function itemForPart(set, part) {
  if (!part || typeof part === 'string') return null;
  return part.gapId
    ? set.items.find((entry) => entry.itemId === part.gapId)
    : set.items[part.gap - 1];
}

function textAfterBase(part, item) {
  if (typeof part !== 'string' || !item?.base) return part;
  const base = String(item.base).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return part.replace(new RegExp(`^\\s*\\(\\s*${base}\\s*\\)`), '');
}

function PassageTitle({ set }) {
  return set.heading ? <h3 className={styles.passageTitle}>{set.heading}</h3> : null;
}

function WordFormation({ set, answers, checked, onChange }) {
  const paragraphs = passageParagraphs(set.segments);
  return (
    <div className={styles.passage}>
      <PassageTitle set={set} />
      {paragraphs.map((parts, paragraphIndex) => (
        <p key={paragraphIndex}>
          {parts.map((part, index) => {
            if (typeof part === 'string') {
              const previous = parts[index - 1];
              const text = textAfterBase(part, itemForPart(set, previous));
              return text ? <span key={index}>{text}</span> : null;
            }
            const item = itemForPart(set, part);
            if (!item) return null;
            const grade = gradeItem(item, answers[item.itemId]);
            const state = checked ? (grade.correct ? styles.inputOk : styles.inputNo) : '';
            const slim = item.base ? styles.slim : '';
            return (
              <span key={item.itemId} className={styles.gap}>
                {item.base ? null : <span className={styles.gapNo}>{item.number}</span>}
                <input
                  className={`${styles.input} ${styles.inline} ${slim} ${state}`}
                  aria-label={item.base ? `Gap ${item.number}, base word ${item.base}` : `Gap ${item.number}`}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={checked}
                  value={answers[item.itemId] || ''}
                  onChange={(event) => onChange(item.itemId, event.target.value)}
                />
                {item.base ? <span className={styles.base}>(<b>{item.base}</b>)</span> : null}
              </span>
            );
          })}
        </p>
      ))}
      {checked ? set.items.map((item, index) => (
        <article key={item.itemId} className={styles.question}>
          <span className={styles.qLabel}>Gap {index + 1}</span>
          <Feedback item={item} grade={gradeItem(item, answers[item.itemId])} />
        </article>
      )) : null}
    </div>
  );
}

function BankPassage({ set, answers, checked, onChange }) {
  const [activeId, setActiveId] = useState(set.items[0]?.itemId || '');
  const paragraphs = passageParagraphs(set.segments);

  function choose(word) {
    if (checked) return;
    const active = set.items.find((item) => item.itemId === activeId);
    const target = active && !answers[active.itemId]
      ? active
      : set.items.find((item) => !answers[item.itemId]) || active;
    if (!target) return;
    onChange(target.itemId, word);
    const next = set.items.find((item) => item.itemId !== target.itemId && !answers[item.itemId]);
    if (next) setActiveId(next.itemId);
  }

  return (
    <div className={styles.passage}>
      <div className={styles.bank} aria-label="Word bank">
        {set.wordBank.map((word, index) => (
          <button
            key={`${word}-${index}`}
            type="button"
            className={styles.bankWord}
            disabled={checked}
            onClick={() => choose(word)}
          >
            {word}
          </button>
        ))}
      </div>
      <PassageTitle set={set} />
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
            const selected = answers[item.itemId] || '';
            return (
              <button
                key={item.itemId}
                type="button"
                className={`${styles.gapChoice} ${activeId === item.itemId ? styles.gapActive : ''} ${state}`}
                aria-label={`Gap ${item.number}${selected ? `, ${selected}` : ''}`}
                disabled={checked}
                onClick={() => {
                  setActiveId(item.itemId);
                  if (selected) onChange(item.itemId, '');
                }}
              >
                {selected || item.number}
              </button>
            );
          })}
        </p>
      ))}
      {checked ? set.items.map((item) => (
        <article key={item.itemId} className={styles.question}>
          <span className={styles.qLabel}>Gap {item.number}</span>
          <Feedback item={item} grade={gradeItem(item, answers[item.itemId])} />
        </article>
      )) : null}
    </div>
  );
}

function ChoicePassage({ set }) {
  const paragraphs = passageParagraphs(set.segments);
  return (
    <div className={styles.passage}>
      <PassageTitle set={set} />
      {paragraphs.map((parts, paragraphIndex) => (
        <p key={paragraphIndex}>
          {parts.map((part, index) => {
            if (typeof part === 'string') return <span key={index}>{part}</span>;
            const item = part.gapId
              ? set.items.find((entry) => entry.itemId === part.gapId)
              : set.items[part.gap - 1];
            if (!item) return null;
            return <span key={item.itemId} className={styles.gapNo}>({item.number})</span>;
          })}
        </p>
      ))}
    </div>
  );
}

function Choices({ set, answers, checked, onChange }) {
  return set.items.map((item, index) => {
    const grade = gradeItem(item, answers[item.itemId]);
    const label = item.number || index + 1;
    return (
      <article key={item.itemId} className={styles.transform}>
        <span className={styles.qLabel}>Question {label}</span>
        <p className={styles.prompt}>{item.prompt}</p>
        <div className={styles.options} role="radiogroup" aria-label={`Question ${label}`}>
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
        <strong className={styles.given}>{item.given}</strong>
        <div className={styles.second}>
          <span>{item.prefix} </span>
          <input
            className={`${styles.input} ${styles.slimWide} ${state}`}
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
