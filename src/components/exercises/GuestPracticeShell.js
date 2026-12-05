'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen } from 'lucide-react';
import { rememberLoginNext } from '@/lib/loginNext';
import { buildSignupHref } from '@/lib/signupTracking';
import {
  B2_RUOE_PARTS,
  b2RuoePartPath,
} from '@/data/b2FirstExerciseRoutes';
import { FREE_SAMPLE, guestGateCopy, guestLockKind, guestLockPresentation, withCampaignQuery } from '@/lib/guestExerciseAccess';
import { pushExerciseEvent } from '@/lib/guestExerciseAnalytics';
import GuestExerciseGate, { LockGlyph } from '@/components/exercises/GuestExerciseGate';
import { ExamPracticePhonePartPicker } from '@/components/exam/ExamPracticePhoneSteps';
import styles from '@/components/exercises/GuestExerciseGate.module.css';

function currentReturnPath(pathname, search) {
  const path = pathname || '/ejercicios-b2-first/reading-and-use-of-english/';
  const query = search || '';
  return query ? `${path}?${query.replace(/^\?/, '')}` : path;
}

export function useGuestGateLinks(gateType, initialSearch = '') {
  const pathname = usePathname();
  const [search, setSearch] = useState(initialSearch.startsWith('?') || !initialSearch ? initialSearch : `?${initialSearch}`);

  useEffect(() => {
    const live = window.location.search || '';
    if (live) setSearch(live);
  }, [pathname]);

  return useMemo(() => {
    const returnPath = currentReturnPath(pathname, search);
    const signup = buildSignupHref(search, 'gate');
    const joiner = signup.includes('?') ? '&' : '?';
    const registerHref = `${signup}${joiner}next=${encodeURIComponent(returnPath)}`;
    rememberLoginNext(returnPath);
    const loginHref = '/login/';
    const pricingHref = withCampaignQuery('/precios/', new URLSearchParams(search.replace(/^\?/, '')));
    return { registerHref, loginHref, pricingHref, returnPath, gateType };
  }, [pathname, search, gateType]);
}

export function GuestGateController({
  gate,
  onClose,
  stats,
  search = '',
}) {
  const links = useGuestGateLinks(gate?.gateType, search);
  const copy = guestGateCopy(gate?.gateType || 'part_locked', stats);
  const plus = gate?.plus === true || gate?.gateType === 'exam_locked';

  useEffect(() => {
    if (!gate?.gateType) return undefined;
    pushExerciseEvent('gate_viewed', { gate_type: gate.gateType });
    return undefined;
  }, [gate]);

  if (!gate) return null;

  return (
    <GuestExerciseGate
      open
      title={gate.title || copy.title}
      body={gate.body || copy.body}
      primaryHref={plus ? links.pricingHref : links.registerHref}
      primaryLabel={plus ? 'Ver Plan Plus' : (gate.gateType === 'result_wall' || gate.gateType === 'explanation_locked' ? 'Registrarme' : 'Crear cuenta gratis')}
      secondaryHref={links.loginHref}
      score={gate?.gateType === 'result_wall' ? {
        correct: Number(stats?.correct) || 0,
        failed: Number(stats?.failed) || 0,
      } : null}
      showFreeNote={!plus}
      onClose={onClose}
      onPrimary={() => {
        pushExerciseEvent('gate_cta_click', { gate_type: gate.gateType, source: 'gate' });
        if (!plus) pushExerciseEvent('signup_started', { source: 'gate', gate_type: gate.gateType });
      }}
    />
  );
}

export function GuestLockButton({
  kind = 'account',
  title,
  detail,
  gateType = 'part_locked',
  onOpen,
  href = null,
}) {
  const presentation = guestLockPresentation(kind);
  const body = (
    <>
      <span>
        <strong>{title}</strong>
        {detail ? <p>{detail}</p> : null}
      </span>
      <span className={styles.badge}>
        <LockGlyph />
        {presentation.label}
      </span>
    </>
  );

  const target = href || (kind === 'open' ? null : presentation.href);
  if (target) {
    return (
      <Link
        href={target}
        className={kind === 'open' ? `${styles.card} ${styles.cardOpen}` : styles.card}
        aria-label={kind === 'open' ? title : `${presentation.srLabel}. ${title}`}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={styles.card}
      aria-label={`${presentation.srLabel}. ${title}`}
      onClick={() => onOpen?.({ gateType, plus: kind === 'plus' })}
    >
      {body}
    </button>
  );
}

export function GuestRuoeBoard({ search = '' }) {
  const links = useGuestGateLinks('part_locked', search);
  const params = useMemo(() => new URLSearchParams(String(search).replace(/^\?/, '')), [search]);
  const partOneHref = withCampaignQuery(b2RuoePartPath(FREE_SAMPLE.part), params);
  const items = B2_RUOE_PARTS.map((part) => {
    const open = guestLockKind({ exam: FREE_SAMPLE.exam, part: part.part }) === 'open';
    return {
      id: part.slug,
      label: `Part ${part.part}`,
      subtitle: part.name,
      href: open ? partOneHref : null,
      lockHref: open ? null : links.registerHref,
    };
  });

  return (
    <div
      className="levels-b2-practice levels-b2-practice--compact-toolbar levels-b2-practice--skill-compact levels-b2-practice--choosing-part"
      data-skill-theme="reading"
    >
      <header className="levels-b2-practice__header">
        <div className="levels-b2-practice__title-block">
          <span className="levels-b2-practice__category-icon" aria-hidden="true">
            <BookOpen size={18} strokeWidth={1.5} />
          </span>
          <h2 className="levels-b2-practice__title">
            <span className="levels-b2-practice__title-headline">Reading and Use of English</span>
          </h2>
        </div>
      </header>
      <ExamPracticePhonePartPicker items={items} lang="en" headingAs="h2" />
    </div>
  );
}

export function GuestModuleLock({
  title,
  summary,
  gateType = 'part_locked',
  embedded = false,
  search = '',
}) {
  const links = useGuestGateLinks(gateType, search);
  const kind = gateType === 'exam_locked' ? 'plus' : 'account';
  const href = kind === 'plus' ? links.pricingHref : links.registerHref;
  const lock = (
    <GuestLockButton
      kind={kind}
      title={title}
      detail={embedded ? null : summary}
      href={href}
    />
  );

  if (embedded) {
    return <div style={{ padding: '0 1rem 1.5rem' }}>{lock}</div>;
  }

  return (
    <section className="b2-first-exercises" style={{ padding: '1.25rem 1rem 2rem' }}>
      <h1 style={{ color: '#734A91', fontSize: '1.6rem' }}>{title}</h1>
      {summary ? <p>{summary}</p> : null}
      {lock}
    </section>
  );
}

export function GuestExplanationLock({ onOpen }) {
  return (
    <button
      type="button"
      className={styles.lock}
      aria-label="Bloqueado: crea una cuenta gratis para acceder"
      onClick={onOpen}
    >
      <LockGlyph />
      Gratis con tu cuenta
    </button>
  );
}
