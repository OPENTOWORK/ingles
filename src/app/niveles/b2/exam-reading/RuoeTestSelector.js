'use client';

import { useEffect, useId, useRef, useState } from 'react';
import styles from './RuoeTestSelector.module.css';

export default function RuoeTestSelector({
  currentSlot,
  slots,
  planLockedSlots,
  isSlotUnlocked,
  onSelect,
  onLockedClick,
  accent = 'purple',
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

  function chooseLockedSlot(event, slot) {
    event.preventDefault();
    event.stopPropagation();
    const lockedSlot = Number(slot);
    setOpen(false);
    window.setTimeout(() => onLockedClick?.(lockedSlot), 0);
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
                const locked = planLocked || progressLocked;
                return (
                  <li key={slot}>
                    <button
                      ref={current ? currentOptionRef : undefined}
                      type="button"
                      className={styles.option}
                      aria-current={current ? 'true' : undefined}
                      onClick={(event) => {
                        if (locked) {
                          chooseLockedSlot(event, slotNumber);
                          return;
                        }
                        void selectSlot(slotNumber);
                      }}
                    >
                      <span>Test {slotNumber}</span>
                      {current || locked ? (
                        <span className={styles.status}>{current ? 'Current' : 'Locked'}</span>
                      ) : null}
                    </button>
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
