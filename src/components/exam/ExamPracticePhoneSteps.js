'use client';

import Link from 'next/link';
import './practicePartCards.css';

/**
 * Shared paper part chooser: responsive cards on desktop and mobile.
 */

function LockMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
      <path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function StepShell({ eyebrow, title, children, headingAs = 'h1' }) {
  const TitleTag = headingAs === 'h2' ? 'h2' : 'h1';
  return (
    <div className="phone-practice-step">
      <div className="phone-practice-step__head">
        {eyebrow ? <p className="phone-practice-step__eyebrow">{eyebrow}</p> : null}
        <TitleTag className="phone-practice-step__title">{title}</TitleTag>
      </div>
      {children}
    </div>
  );
}

export function ExamPracticePhonePartPicker({
  eyebrow,
  items = [],
  selectedPartId = null,
  onSelect,
  lang = 'en',
  headingAs = 'h1',
  headerExtra = null,
}) {
  const isEn = lang !== 'es';

  return (
    <StepShell eyebrow={eyebrow} headingAs={headingAs} title={isEn ? 'Choose a part' : 'Elige una parte'}>
      {headerExtra}
      <ul className="phone-practice-step__list">
        {items.map((item) => {
          const locked = Boolean(item.lockHref);
          const className = `phone-practice-step__item${
            item.id === selectedPartId ? ' phone-practice-step__item--current' : ''
          }${locked ? ' phone-practice-step__item--locked' : ''}`;
          const body = (
            <>
              <span className="phone-practice-step__item-body">
                <span className="phone-practice-step__item-num">{item.label}</span>
                {item.subtitle ? (
                  <span className="phone-practice-step__item-sub">{item.subtitle}</span>
                ) : null}
              </span>
              {locked ? (
                <span className="phone-practice-step__lock" aria-hidden="true">
                  {item.lockLabel ? (
                    <span className="phone-practice-step__lock-label">{item.lockLabel}</span>
                  ) : null}
                  <span className="phone-practice-step__lock-icon">
                    <LockMark />
                  </span>
                </span>
              ) : item.score ? (
                <span className="phone-practice-step__item-score">{item.score}</span>
              ) : null}
            </>
          );
          const href = locked ? item.lockHref : item.href;
          if (href) {
            const label = locked
              ? (item.lockLabel
                ? `${item.label}. ${item.lockLabel}`
                : (isEn
                  ? `${item.label} locked. Create a free account`
                  : `${item.label} bloqueada. Crear cuenta gratis`))
              : item.label;
            return (
              <li key={item.id}>
                <Link href={href} className={className} aria-label={label}>
                  {body}
                </Link>
              </li>
            );
          }
          return (
            <li key={item.id}>
              <button type="button" className={className} onClick={() => onSelect?.(item)}>
                {body}
              </button>
            </li>
          );
        })}
      </ul>
    </StepShell>
  );
}

export function ExamPracticePhoneInstructions({
  eyebrow,
  title,
  onContinue,
  onBack = null,
  lang = 'en',
  children,
}) {
  const isEn = lang !== 'es';

  return (
    <StepShell eyebrow={eyebrow} title={title}>
      <div className="phone-practice-step__scroll">
        {children ?? (
          <p className="phone-practice-step__empty">
            {isEn
              ? 'Everything is ready. Tap Start to begin the exercise.'
              : 'Todo listo. Pulsa Empezar para comenzar el ejercicio.'}
          </p>
        )}
      </div>
      <div className="phone-practice-step__actions">
        <button type="button" className="phone-practice-step__cta" onClick={onContinue}>
          {isEn ? 'Start exercise' : 'Empezar ejercicio'}
        </button>
        {onBack ? (
          <button type="button" className="phone-practice-step__back" onClick={onBack}>
            {isEn ? 'Choose another part' : 'Elegir otra parte'}
          </button>
        ) : null}
      </div>
    </StepShell>
  );
}

export function ExamPracticePhoneStepLoading({ eyebrow, lang = 'en', headingAs = 'h1' }) {
  const isEn = lang !== 'es';
  return (
    <StepShell eyebrow={eyebrow} headingAs={headingAs} title={isEn ? 'Choose a part' : 'Elige una parte'}>
      <p className="phone-practice-step__empty">{isEn ? 'Loading…' : 'Cargando…'}</p>
    </StepShell>
  );
}
