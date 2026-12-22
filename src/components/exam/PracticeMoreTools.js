'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const MENU_WIDTH = 300;
const VIEWPORT_GUTTER = 12;

function menuPosition(trigger) {
  if (!trigger) return null;
  const rect = trigger.getBoundingClientRect();
  const width = Math.min(MENU_WIDTH, window.innerWidth - VIEWPORT_GUTTER * 2);
  let left = rect.right - width;
  left = Math.max(VIEWPORT_GUTTER, Math.min(left, window.innerWidth - width - VIEWPORT_GUTTER));
  return {
    position: 'fixed',
    top: Math.round(rect.bottom + 8),
    left: Math.round(left),
    width,
    right: 'auto',
    zIndex: 90,
  };
}

/** Tools menu lives in the practice header, which clips overflow. Portal it so the list can open over the exercise. */
export default function PracticeMoreTools({ summary, children }) {
  const detailsRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [style, setStyle] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setStyle(null);
      return undefined;
    }

    const sync = () => {
      const trigger = detailsRef.current?.querySelector('summary');
      setStyle(menuPosition(trigger));
    };

    sync();
    window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, true);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('scroll', sync, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      const target = event.target;
      if (detailsRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <>
      <details
        ref={detailsRef}
        className="practice-more-tools"
        open={open}
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary aria-controls={menuId} aria-expanded={open} aria-haspopup="true">
          {summary}
        </summary>
      </details>
      {mounted && open && style
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              className="practice-more-tools__menu"
              style={style}
            >
              {children}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
