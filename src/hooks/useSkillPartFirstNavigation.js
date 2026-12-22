'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMountedSearchParams, useMountedSearchReady } from '@/hooks/useMountedSearchParams';
import {
  partNumberFromPracticeQuery,
  requestedSkillExamSlot,
  stalledResumeExamSlot,
} from '@/utils/examContentLoad';
import { getSkillPracticeThemeKey, resolveSkillPracticeExamSlot } from '@/utils/skillPartFirstProgress';
import { useExamStarGatingBypass } from '@/hooks/useExamStarGatingBypass';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import { useExamSlotPlanGating } from '@/hooks/useExamSlotPlanGating';
import { getSessionUserId } from '@/utils/levelsEstadisticas';
import { getNivelesLevelHub } from '@/data/nivelesLevelHub';
import { getExamSkillSectionTitle } from '@/data/levelExamPartMap';

function buildPartTopicsFromHub(slug, partMin, partMax, partTopics = [], sectionTitle = null) {
  if (partTopics.length) return partTopics;
  const hub = getNivelesLevelHub(slug);
  if (!hub?.sections) return [];

  const sectionEntries = sectionTitle
    ? [[sectionTitle, hub.sections[sectionTitle]]]
    : Object.entries(hub.sections);

  const out = [];
  for (const [, topics] of sectionEntries) {
    if (!topics?.length) continue;
    for (const t of topics) {
      const m = String(t.text || '').match(/Part\s*(\d+)/i);
      if (!m) continue;
      const n = Number(m[1]);
      if (n < partMin || n > partMax) continue;
      const label = t.text.replace(/^Part\s*\d+:\s*/i, '').trim();
      out.push({ partNumber: n, displayName: label, shortLabel: label });
    }
  }
  if (out.length > 0) return out.sort((a, b) => a.partNumber - b.partNumber);

  if (sectionTitle && hub.sections[sectionTitle]?.length) {
    return hub.sections[sectionTitle]
      .filter((t) => !String(t.text || '').toLowerCase().includes('speaking lab'))
      .map((t, i) => {
        const partNumber = partMin + i;
        if (partNumber > partMax) return null;
        const label = String(t.text || '').replace(/^Part\s*\d+:\s*/i, '').trim();
        return { partNumber, displayName: label, shortLabel: label };
      })
      .filter(Boolean);
  }

  return [];
}

function hasLoadedSkillProgress(progressBySlot = {}) {
  return Object.values(progressBySlot).some((slot) => Object.keys(slot?.parts || {}).length > 0);
}

/**
 * Skill practice: open the selected part and resume at the next test that is not passed.
 */
export function useSkillPartFirstNavigation({
  enabled = true,
  slug,
  skillRoute = null,
  partMin,
  partMax,
  initialPartNumber = null,
  bootstrapped = false,
  examPracticeOpen,
  examSlot,
  onSelectExam,
  progressBySlot,
  examenIdBySlot = {},
  examLabelsBySlot,
  examSlotPickerProps = {},
  onRefreshProgress,
  lang = 'en',
  previewPlan = '',
  accountSession = false,
}) {
  const searchParams = useMountedSearchParams();
  const searchReady = useMountedSearchReady();
  const bypassStarGating = useExamStarGatingBypass();
  const { maxExamSlot } = usePlanEntitlements();
  const planGating = useExamSlotPlanGating(progressBySlot, { lang, previewPlan, accountSession });
  const slotUnlockOptions = useMemo(
    () => ({ bypassStarGating, maxExamSlot }),
    [bypassStarGating, maxExamSlot],
  );
  const [selectedPartNumber, setSelectedPartNumber] = useState(() => {
    if (!enabled) return null;
    const requested = Number(initialPartNumber);
    if (Number.isFinite(requested) && requested >= partMin && requested <= partMax) return requested;
    return bootstrapped ? partMin : null;
  });
  const partBootstrapRef = useRef(Boolean(bootstrapped));
  const resumeAppliedForPartRef = useRef(null);
  const freshPartEntryRef = useRef(false);
  const onSelectExamRef = useRef(onSelectExam);
  const examPracticeOpenRef = useRef(examPracticeOpen);
  onSelectExamRef.current = onSelectExam;
  examPracticeOpenRef.current = examPracticeOpen;
  const [progressReadyForResume, setProgressReadyForResume] = useState(false);
  const [resumeProgressBySlot, setResumeProgressBySlot] = useState(null);
  const [entrySlotReady, setEntrySlotReady] = useState(false);

  const active = enabled && !searchParams.get('examMode');

  const examenCatalogKey = useMemo(
    () =>
      Object.keys(examenIdBySlot)
        .map(Number)
        .filter((n) => Number.isFinite(n) && n > 0 && examenIdBySlot[n])
        .sort((a, b) => a - b)
        .join(','),
    [examenIdBySlot],
  );

  const sectionTitle = useMemo(
    () => (skillRoute ? getExamSkillSectionTitle(slug, skillRoute) : null),
    [slug, skillRoute],
  );

  const resolvedPartTopics = useMemo(
    () => buildPartTopicsFromHub(slug, partMin, partMax, [], sectionTitle),
    [slug, partMin, partMax, sectionTitle],
  );

  useEffect(() => {
    if (!active || !searchReady || partBootstrapRef.current) return;

    const partNum = partNumberFromPracticeQuery({
      searchReady: true,
      queryPart: searchParams.get('part'),
      partMin,
      partMax,
    });
    setSelectedPartNumber(partNum);
    partBootstrapRef.current = true;
  }, [active, searchReady, searchParams, partMin, partMax]);

  useEffect(() => {
    if (!active) {
      setProgressReadyForResume(false);
      setResumeProgressBySlot(null);
      setEntrySlotReady(false);
      resumeAppliedForPartRef.current = null;
      freshPartEntryRef.current = false;
      return;
    }
    if (progressReadyForResume || !examenCatalogKey) return;

    if (hasLoadedSkillProgress(progressBySlot)) {
      setResumeProgressBySlot(progressBySlot);
      setProgressReadyForResume(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const bySlot = await onRefreshProgress?.();
        if (cancelled) return;
        let loaded = bySlot && typeof bySlot === 'object' ? bySlot : {};
        // {} means the session or catalog was not ready yet.
        if (Object.keys(loaded).length === 0) {
          const uid = await getSessionUserId();
          if (cancelled) return;
          if (uid) {
            const again = await onRefreshProgress?.();
            if (cancelled) return;
            loaded = again && typeof again === 'object' ? again : {};
          }
        }
        if (cancelled) return;
        setResumeProgressBySlot(loaded);
        setProgressReadyForResume(true);
      } catch {
        if (!cancelled) setProgressReadyForResume(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [active, examenCatalogKey, onRefreshProgress, progressBySlot, progressReadyForResume]);

  useEffect(() => {
    if (!active || !searchReady || !selectedPartNumber || !progressReadyForResume) return;

    const currentSlot = Number(examSlot);
    const progressForResume = resumeProgressBySlot ?? progressBySlot;
    const resumeAlreadyApplied = resumeAppliedForPartRef.current === selectedPartNumber;

    // After the first open of this part, Previous / Next and the test menu own the slot.
    if (resumeAlreadyApplied && examPracticeOpen && currentSlot >= 1) return;

    const openingAnotherPart = freshPartEntryRef.current;
    freshPartEntryRef.current = false;
    // Test 1 in the URL is the automatic default. A later test is a direct link.
    const requestedSlot = requestedSkillExamSlot({
      searchReady: true,
      queryExamen: searchParams.get('examen'),
      openingAnotherPart,
    });
    const allowedSlot = resolveSkillPracticeExamSlot(
      progressForResume,
      selectedPartNumber,
      examenIdBySlot,
      requestedSlot,
      slotUnlockOptions,
    );

    resumeAppliedForPartRef.current = selectedPartNumber;
    if (currentSlot !== allowedSlot || !examPracticeOpen) onSelectExam(allowedSlot);
    setEntrySlotReady(true);
  }, [
    active,
    selectedPartNumber,
    progressReadyForResume,
    searchReady,
    searchParams,
    resumeProgressBySlot,
    progressBySlot,
    examenIdBySlot,
    examPracticeOpen,
    examSlot,
    onSelectExam,
    bypassStarGating,
    slotUnlockOptions,
  ]);

  const selectPartNumber = useCallback(
    (partNumber) => {
      const n = Number(partNumber);
      if (!Number.isFinite(n) || n < partMin || n > partMax) return;
      if (n !== selectedPartNumber) {
        freshPartEntryRef.current = true;
        resumeAppliedForPartRef.current = null;
        const nextSlot = resolveSkillPracticeExamSlot(
          resumeProgressBySlot ?? progressBySlot ?? {},
          n,
          examenIdBySlot,
          null,
          slotUnlockOptions,
        );
        if (Number(examSlot) !== nextSlot) onSelectExam(nextSlot);
      }
      setSelectedPartNumber(n);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('part', String(n));
        window.history.replaceState(null, '', url.pathname + url.search);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [
      partMin,
      partMax,
      selectedPartNumber,
      resumeProgressBySlot,
      progressBySlot,
      examenIdBySlot,
      slotUnlockOptions,
      examSlot,
      onSelectExam,
    ],
  );

  const advanceToNextPart = useCallback(() => {
    const current = selectedPartNumber ?? partMin;
    const next = current >= partMax ? partMin : current + 1;
    selectPartNumber(next);
    return true;
  }, [selectedPartNumber, partMin, partMax, selectPartNumber]);

  useEffect(() => {
    if (!active || !searchReady || entrySlotReady) return undefined;
    const timer = setTimeout(() => {
      setEntrySlotReady(true);
      if (!examPracticeOpenRef.current) {
        const queryExamen = typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('examen')
          : searchParams.get('examen');
        onSelectExamRef.current?.(stalledResumeExamSlot(queryExamen));
      }
    }, 4000);
    return () => clearTimeout(timer);
  }, [active, searchReady, entrySlotReady, searchParams]);

  const practiceReady = active
    ? Boolean(selectedPartNumber && examPracticeOpen)
    : examPracticeOpen;

  return {
    active,
    selectedPartNumber,
    practiceReady,
    entrySlotReady,
    navigation: null,
    hidePartTabs: false,
    selectPartNumber,
    advanceToNextPart,
    setSelectedPartNumber: selectPartNumber,
    backToParts: () => {},
    skillTheme: active ? getSkillPracticeThemeKey(skillRoute) : null,
    partTopics: resolvedPartTopics,
    progressBySlot,
    examLabelsBySlot,
    examSlotPickerProps,
    bypassStarGating,
    maxExamSlot,
    slotUnlockOptions,
    lang,
    guardExamSlotSelect: planGating.guardExamSlotSelect,
    onPlanLockedClick: planGating.showLockedSlotModal,
    planLockedSlots: planGating.lockedSlots,
    lockedSlotHref: planGating.lockedSlotHref,
    planUpgradeModal: planGating.planUpgradeModal,
  };
}

