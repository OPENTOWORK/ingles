'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';

/**
 * Mobile-only tools window. The trigger stays next to the test selector;
 * the list opens in a dialog in front of the exercise.
 */
export default function PracticePhoneToolsSheet({ lang = 'en', children }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const titleId = useId();
  const closeRef = useRef(null);
  const label = lang === 'es' ? 'Herramientas' : 'Tools';
  const closeLabel = lang === 'es' ? 'Cerrar herramientas' : 'Close tools';

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="practice-phone-tools-trigger"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal size={15} strokeWidth={1.5} aria-hidden="true" />
        {label}
        <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
      </button>
      {mounted && open
        ? createPortal(
            <div className="practice-phone-tools-sheet">
              <button
                type="button"
                className="practice-phone-tools-sheet__backdrop"
                aria-label={closeLabel}
                onClick={() => setOpen(false)}
              />
              <div
                className="practice-phone-tools-sheet__panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
              >
                <header className="practice-phone-tools-sheet__head">
                  <h2 id={titleId}>{label}</h2>
                  <button
                    ref={closeRef}
                    type="button"
                    className="practice-phone-tools-sheet__close"
                    aria-label={closeLabel}
                    onClick={() => setOpen(false)}
                  >
                    ×
                  </button>
                </header>
                <div className="practice-phone-tools-sheet__body">{children}</div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
