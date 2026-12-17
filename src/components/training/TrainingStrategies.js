'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lightbulb } from 'lucide-react';
import styles from './TrainingStrategies.module.css';

function visibleBlocks(theory) {
  const source = Array.isArray(theory) ? theory : [];
  return source.filter((block) => {
    if (!block) return false;
    if (typeof block === 'string') return block.trim() && !/answer key/i.test(block);
    return !/answer key/i.test(JSON.stringify(block));
  });
}

function entryCount(blocks) {
  return blocks.reduce((sum, block) => sum + (block?.type === 'table' ? block.rows.length : 0), 0);
}

function StrategyTable({ block }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {block.headers.map((header, index) => <th key={index} scope="col">{header}</th>)}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <div className={styles.cards}>
        {block.rows.map((row, rowIndex) => (
          <article key={rowIndex} className={styles.card}>
            {row.map((cell, cellIndex) => (
              cell ? <p key={cellIndex} className={cellIndex === 0 ? styles.cardTerm : undefined}>{cell}</p> : null
            ))}
          </article>
        ))}
      </div>
    </div>
  );
}

function TheoryBlock({ block }) {
  if (typeof block === 'string' || block.type === 'paragraph') {
    return <p>{typeof block === 'string' ? block : block.text}</p>;
  }
  if (block.type === 'heading') return <h3 className={styles.subtitle}>{block.text}</h3>;
  if (block.type === 'table') return <StrategyTable block={block} />;
  if (block.type === 'list' && block.items) {
    return (
      <ul className={styles.rules}>
        {block.items.map((item, itemIndex) => (
          <li key={`${item.term}-${itemIndex}`}>
            {item.term ? <strong>{item.term}</strong> : null}
            {item.text ? <span>{item.term ? ` ${item.text}` : item.text}</span> : null}
            {item.example ? <span className={styles.example}>{item.example}</span> : null}
          </li>
        ))}
      </ul>
    );
  }
  return null;
}

export default function TrainingStrategies({ theory, lessonTitle, accent, accentSoft }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef(null);
  const panelRef = useRef(null);
  const titleId = useId();
  const blocks = visibleBlocks(theory);
  const entries = entryCount(blocks);

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return undefined;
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
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const panel = (
    <section
      ref={panelRef}
      className={styles.panel}
      style={{ '--accent': accent, '--accent-soft': accentSoft }}
      role="dialog"
      aria-modal="true"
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
        {entries ? <p className={styles.count}>{entries} {entries === 1 ? 'entry' : 'entries'}</p> : null}
        {blocks.length ? blocks.map((block, index) => <TheoryBlock key={index} block={block} />) : (
          <p>This lesson has no review text before the exercises.</p>
        )}
      </div>
    </section>
  );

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
      {open && typeof document !== 'undefined' ? createPortal(
        <div className={styles.overlay} onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
          {panel}
        </div>,
        document.body,
      ) : null}
    </>
  );
}
