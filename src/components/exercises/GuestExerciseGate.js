'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import styles from './GuestExerciseGate.module.css';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

export function LockGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function GuestExerciseGate({
  open,
  title,
  body,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel = 'Ya tengo cuenta',
  showFreeNote = false,
  score = null,
  onClose,
  onPrimary,
  variant = '',
}) {
  const titleId = useId();
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const returnFocus = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    returnFocus.current = document.activeElement;
    const node = dialogRef.current;
    const focusTimer = window.setTimeout(() => closeRef.current?.focus(), 0);

    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();
        return;
      }
      if (event.key !== 'Tab' || !node) return;
      const items = [...node.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', onKey);
      const previous = returnFocus.current;
      if (previous && typeof previous.focus === 'function') previous.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className={styles.backdrop}>
      <div
        ref={dialogRef}
        className={variant === 'brand' ? `${styles.dialog} ${styles.dialogBrand}` : styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <button ref={closeRef} type="button" className={styles.close} onClick={onClose} aria-label="Cerrar">
          ×
        </button>
        <h2 id={titleId} className={styles.title}>{title}</h2>
        {score ? (
          <div className={styles.score}>
            <p className={styles.scoreItem}>
              <strong>{score.correct}</strong>
              <span>{Number(score.correct) === 1 ? 'está bien' : 'están bien'}</span>
            </p>
            <p className={styles.scoreItem}>
              <strong>{score.failed}</strong>
              <span>{Number(score.failed) === 1 ? 'fue error' : 'fueron error'}</span>
            </p>
          </div>
        ) : null}
        <p className={styles.text}>{body}</p>
        <div className={styles.actions}>
          <Link href={primaryHref} className={styles.primary} onClick={onPrimary}>
            {primaryLabel}
          </Link>
          <Link href={secondaryHref} className={styles.secondary}>
            {secondaryLabel}
          </Link>
        </div>
        {showFreeNote ? <p className={styles.note}>Gratis. Sin tarjeta.</p> : null}
      </div>
    </div>
  );
}
