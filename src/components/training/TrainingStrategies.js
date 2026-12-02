'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lightbulb } from 'lucide-react';
import styles from './TrainingStrategies.module.css';

function placeBeside(exercise) {
  const rect = exercise?.getBoundingClientRect();
  const room = rect ? rect.left : 0;
  if (typeof window !== 'undefined' && window.innerWidth >= 1100 && room >= 348) {
    return {
      mode: 'dock',
      top: 12,
      left: 12,
      width: Math.min(360, room - 24),
      maxHeight: window.innerHeight - 24,
    };
  }
  return { mode: 'overlay' };
}

function theoryBlocks(theory) {
  const source = Array.isArray(theory) ? theory : [];
  return source.filter((block) => {
    if (!block) return false;
    if (typeof block === 'string') return block.trim() && !/answer key/i.test(block);
    return !/answer key/i.test(JSON.stringify(block));
  });
}

export default function TrainingStrategies({ theory, lessonTitle, accent, accentSoft, exerciseRef }) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState(null);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const titleId = useId();
  const blocks = theoryBlocks(theory);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return undefined;
    function place() {
      setPlacement(placeBeside(exerciseRef.current));
    }
    place();
    window.addEventListener('resize', place);
    function onKey(event) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener('keydown', onKey);
    const focusPanel = window.requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(focusPanel);
      window.removeEventListener('resize', place);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, exerciseRef]);

  const panel = placement ? (
    <section
      ref={panelRef}
      className={placement.mode === 'dock' ? `${styles.panel} ${styles.dock}` : styles.panel}
      style={{
        '--accent': accent,
        '--accent-soft': accentSoft,
        ...(placement.mode === 'dock' ? {
          top: placement.top,
          left: placement.left,
          width: placement.width,
          maxHeight: placement.maxHeight,
        } : null),
      }}
      role="dialog"
      aria-modal={placement.mode === 'overlay' ? 'true' : undefined}
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <header className={styles.bar}>
        <h2 id={titleId}>Strategies</h2>
        <button type="button" className={styles.close} onClick={close} aria-label="Close strategies">
          ×
        </button>
      </header>
      <div className={styles.body}>
        {lessonTitle ? <p className={styles.lessonTitle}>{lessonTitle}</p> : null}
        {blocks.length ? blocks.map((block, index) => {
          if (typeof block === 'string') return <p key={index}>{block}</p>;
          if (block.type === 'heading') return <h3 key={index} className={styles.subtitle}>{block.text}</h3>;
          if (block.type === 'paragraph') return <p key={index}>{block.text}</p>;
          return (
            <ul key={index} className={styles.rules}>
              {block.items.map((item, itemIndex) => (
                <li key={`${item.term}-${itemIndex}`}>
                  {item.term ? <strong>{item.term}</strong> : null}
                  {item.text ? <span>{item.term ? ` ${item.text}` : item.text}</span> : null}
                  {item.example ? <span className={styles.example}>{item.example}</span> : null}
                </li>
              ))}
            </ul>
          );
        }) : <p>This lesson has no review text before the exercises.</p>}
      </div>
    </section>
  ) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={open ? `${styles.trigger} ${styles.triggerOpen}` : styles.trigger}
        style={{ '--skill-practice-accent': accent }}
        aria-expanded={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <Lightbulb size={16} strokeWidth={1.5} aria-hidden="true" />
        <span>Strategies</span>
      </button>
      {open && placement && typeof document !== 'undefined' ? createPortal(
        placement.mode === 'overlay' ? (
          <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
            {panel}
          </div>
        ) : panel,
        document.body,
      ) : null}
    </>
  );
}
