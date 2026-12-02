'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './RuoeTestSelector.module.css';

function LockMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export default function RuoeTestSelector({
  currentSlot,
  slots,
  planLockedSlots,
  planLockHref = null,
  isSlotUnlocked,
  onSelect,
  accent = 'purple',
  lockedStatusLabel = 'Locked',
}) {
  const dialogId = useId();
  const dialogRef = useRef(null);
  const anchorRef = useRef(null);
  const currentOptionRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const breakpoint = window.matchMedia('(max-width: 640px)');
    const close = () => dialog.close();
    const dismissOutside = (event) => {
      if (!breakpoint.matches && !anchorRef.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', dismissOutside);
    breakpoint.addEventListener('change', close);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      breakpoint.removeEventListener('change', close);
    };
  }, [open]);

  function openSelector(event) {
    const dialog = dialogRef.current;
    if (dialog.open) {
      dialog.close();
      return;
    }
    if (window.matchMedia('(max-width: 640px)').matches) {
      dialog.showModal();
    } else {
      const { top, bottom } = event.currentTarget.getBoundingClientRect();
      const roomBelow = window.innerHeight - bottom;
      const opensAbove = roomBelow < 300 && top > roomBelow;
      dialog.classList.toggle(styles.above, opensAbove);
      dialog.style.setProperty('--picker-room', `${Math.max(0, (opensAbove ? top : roomBelow) - 14)}px`);
      dialog.show();
    }
    setOpen(true);
    currentOptionRef.current?.focus();
  }

  async function selectSlot(slot) {
    dialogRef.current.close();
    if (slot === currentSlot) return;
    setPending(true);
    try {
      await onSelect(slot);
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className={`${styles.anchor}${
        accent === 'writing' || accent === 'listening' || accent === 'speaking' ? ` ${styles[accent]}` : ''
      }`}
      ref={anchorRef}
    >
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        disabled={pending}
        onClick={openSelector}
      >
        Test {currentSlot} <span className={styles.chevron} aria-hidden="true" />
      </button>
      <dialog
        ref={dialogRef}
        id={dialogId}
        className={styles.dialog}
        aria-labelledby={`${dialogId}-label`}
        onClose={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            event.currentTarget.close();
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className={styles.header}>
          <span id={`${dialogId}-label`}>Choose a test</span>
          <button type="button" className={styles.close} aria-label="Close test selector" onClick={() => dialogRef.current.close()}>×</button>
        </div>
        <ul className={styles.list}>
          {slots.map((slot) => {
            const current = slot === currentSlot;
            const planLocked = !current && planLockedSlots.includes(slot);
            const progressLocked = !current && !planLocked && !isSlotUnlocked(slot);
            const lockHref = planLocked ? planLockHref : null;
            const lockLabel = lockHref
              ? (lockHref.includes('/registro') ? 'Regístrate' : 'Plan Plus')
              : lockedStatusLabel;
            const row = (
              <>
                <span>Test {slot}</span>
                {current || planLocked || progressLocked ? (
                  <span className={styles.status}>
                    {planLocked ? <LockMark /> : null}
                    {current ? 'Current' : lockLabel}
                  </span>
                ) : null}
              </>
            );
            return (
              <li key={slot}>
                {lockHref ? (
                  <Link href={lockHref} className={styles.option} aria-label={`Test ${slot}. ${lockLabel}`}>
                    {row}
                  </Link>
                ) : (
                  <button
                    ref={current ? currentOptionRef : undefined}
                    type="button"
                    className={styles.option}
                    aria-current={current ? 'true' : undefined}
                    disabled={progressLocked}
                    onClick={() => void selectSlot(slot)}
                  >
                    {row}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </dialog>
    </div>
  );
}
