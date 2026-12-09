'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { getPartSlotOutcome } from '@/utils/b2StarsWayProgress';
import styles from './RuoeTestSelector.module.css';

function LockMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function PassMark() {
  return (
    <svg className={styles.tick} width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.2 8.4 6.3 11.5 12.8 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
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
  progressBySlot = null,
  partNumber = null,
}) {
  const dialogId = useId();
  const anchorRef = useRef(null);
  const currentOptionRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [placement, setPlacement] = useState({ above: false, room: 320 });

  useEffect(() => {
    if (!open) return undefined;
    const media = window.matchMedia('(max-width: 640px)');
    const close = () => setOpen(false);
    const dismissOutside = (event) => {
      if (media.matches) return;
      if (anchorRef.current?.contains(event.target)) return;
      close();
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('keydown', onKeyDown);
    media.addEventListener('change', close);
    currentOptionRef.current?.focus();
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('keydown', onKeyDown);
      media.removeEventListener('change', close);
    };
  }, [open]);

  function openSelector(event) {
    if (open) {
      setOpen(false);
      return;
    }
    if (!window.matchMedia('(max-width: 640px)').matches) {
      const { top, bottom } = event.currentTarget.getBoundingClientRect();
      const roomBelow = window.innerHeight - bottom;
      const above = roomBelow < 300 && top > roomBelow;
      setPlacement({
        above,
        room: Math.max(0, (above ? top : roomBelow) - 14),
      });
    }
    setOpen(true);
  }

  async function selectSlot(slot) {
    setOpen(false);
    if (Number(slot) === Number(currentSlot)) return;
    setPending(true);
    try {
      await onSelect(slot);
    } finally {
      setPending(false);
    }
  }

  const accentClass =
    accent === 'writing' || accent === 'listening' || accent === 'speaking' ? ` ${styles[accent]}` : '';

  return (
    <div className={`${styles.anchor}${accentClass}`} ref={anchorRef}>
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
      {open ? (
        <>
          <button type="button" className={styles.backdrop} aria-label="Close test selector" onClick={() => setOpen(false)} />
          <div
            id={dialogId}
            role="dialog"
            aria-labelledby={`${dialogId}-label`}
            className={`${styles.dialog} ${styles.dialogOpen}${placement.above ? ` ${styles.above}` : ''}`}
            style={{ '--picker-room': `${placement.room}px` }}
          >
            <div className={styles.header}>
              <span id={`${dialogId}-label`}>Choose a test</span>
              <button type="button" className={styles.close} aria-label="Close test selector" onClick={() => setOpen(false)}>×</button>
            </div>
            <ul className={styles.list}>
              {slots.map((slot) => {
                const slotNumber = Number(slot);
                const current = slotNumber === Number(currentSlot);
                const planLocked =
                  !current && (planLockedSlots || []).some((lockedSlot) => Number(lockedSlot) === slotNumber);
                const progressLocked = !current && !planLocked && !isSlotUnlocked(slotNumber);
                const lockHref = planLocked ? planLockHref : null;
                const lockLabel = lockHref
                  ? (lockHref.includes('/registro') ? 'Regístrate' : 'Plan Plus')
                  : lockedStatusLabel;
                const outcome = planLocked || progressLocked
                  ? null
                  : getPartSlotOutcome(progressBySlot, partNumber, slotNumber);
                const outcomeLabel = outcome === 'passed' ? 'Passed' : outcome === 'failed' ? 'Not passed' : '';
                const row = (
                  <>
                    <span>Test {slotNumber}</span>
                    {outcome === 'passed' ? (
                      <span className={styles.status}>
                        <PassMark />
                      </span>
                    ) : current || planLocked || progressLocked ? (
                      <span className={styles.status}>
                        {planLocked ? <LockMark /> : null}
                        {current ? 'Current' : lockLabel}
                      </span>
                    ) : null}
                  </>
                );
                const optionClass = `${styles.option}${outcome ? ` ${styles[outcome]}` : ''}`;
                return (
                  <li key={slot}>
                    {lockHref ? (
                      <Link href={lockHref} className={optionClass} aria-label={`Test ${slotNumber}. ${lockLabel}`}>
                        {row}
                      </Link>
                    ) : (
                      <button
                        ref={current ? currentOptionRef : undefined}
                        type="button"
                        className={optionClass}
                        aria-current={current ? 'true' : undefined}
                        aria-label={outcomeLabel ? `Test ${slotNumber}. ${outcomeLabel}` : undefined}
                        disabled={progressLocked}
                        onClick={() => void selectSlot(slotNumber)}
                      >
                        {row}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      ) : null}
    </div>
  );
}
