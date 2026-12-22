'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import { useUserRole } from '@/context/UserRoleContext';
import { isExamModeSectionKeyBlockedForStudent } from '@/constants/studentFeatureAccess';
import { useExamModeSession } from '@/hooks/useExamModeSession';
import {
  buildExamModePracticeHref,
  getExamModeSection,
  resolveExamModeSectionKey,
} from '@/utils/examModeSession';
import { getCambridgeSectionDurationSeconds } from '@/data/cambridgeExamTimings';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';

/**
 * Exam-mode rules for a practice section page.
 * Exam simulation only activates when:
 * - URL has examMode=1|review from the /exam-mode/ hub flow, AND
 * - A valid persisted exam-mode session exists for the section, AND
 * - URL does NOT include ?part= (part query always forces Practice Mode),
 *   except review mode, examMode=1 with ?part=, or an active single-part repeat (repeatPart=1).
 *
 * @param {object} params
 * @param {string} params.slug - e.g. 'b2'
 * @param {number} params.partMin
 * @param {number} params.partMax
 * @param {string} [params.sectionTitle]
 */
export function useExamModeStrict({ slug, partMin, partMax, sectionTitle }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useMountedSearchParams();
  const { userRole } = useUserRole();
  const examModeParam = searchParams.get('examMode');
  const reviewModeRequested = examModeParam === 'review';
  const examModeRequested = examModeParam === '1';
  const partParam = Number(searchParams.get('part'));
  const repeatPartRequested = searchParams.get('repeatPart') === '1';
  const examSlot = clampB2ExamSlot(searchParams.get('examen') || searchParams.get('exam') || 1);

  const sectionKey = useMemo(
    () => resolveExamModeSectionKey(slug, partMin, partMax),
    [slug, partMin, partMax],
  );

  const {
    session,
    ready,
    finishSection,
    finishPartRepeat,
    touchSectionTimer,
    setSectionRemaining,
    getSectionRemaining,
    saveSectionDraft,
    applyExamContentSync,
  } = useExamModeSession(slug, examSlot);

  const section = useMemo(
    () => (session && sectionKey ? getExamModeSection(session, sectionKey) : null),
    [session, sectionKey],
  );

  const repeatPartMode = useMemo(() => {
    if (!ready || !session || !section || !examModeRequested || !repeatPartRequested) return false;
    if (section.redoPart == null) return false;
    return (
      section.status === 'completed' &&
      Number.isFinite(partParam) &&
      partParam === Number(section.redoPart)
    );
  }, [ready, session, section, examModeRequested, repeatPartRequested, partParam]);

  const forcePracticeByPart =
    Boolean(searchParams.get('part')) &&
    !examModeRequested &&
    !reviewModeRequested &&
    !repeatPartMode;

  const examSimulationFromHub = useMemo(() => {
    if (forcePracticeByPart || !ready || !session || !section) return false;
    if (reviewModeRequested) {
      return section.status === 'completed';
    }
    if (repeatPartMode) {
      return true;
    }
    if (examModeRequested) {
      return section.status === 'active';
    }
    return false;
  }, [
    forcePracticeByPart,
    ready,
    session,
    section,
    reviewModeRequested,
    examModeRequested,
    repeatPartMode,
  ]);

  const reviewMode = examSimulationFromHub && reviewModeRequested;
  const examModeActive = examSimulationFromHub && examModeRequested;
  /** No instant feedback in exam simulation or review (?examMode=1|review). Skills unchanged. */
  const hideFeedback =
    !forcePracticeByPart && (examModeRequested || reviewModeRequested);
  const hidePracticeChecks = examSimulationFromHub;

  const hubHref = `/niveles/${slug}/exam-mode?examen=${examSlot}`;
  const resultsHref = `/niveles/${slug}/exam-mode/results?examen=${examSlot}`;

  const blockedRef = useRef(false);
  const strippedRef = useRef(false);

  /** Strip examMode from part-practice URLs so students never see a mixed state. */
  useEffect(() => {
    if (!forcePracticeByPart || !(examModeRequested || reviewModeRequested) || strippedRef.current) {
      return;
    }
    strippedRef.current = true;
    const params = new URLSearchParams(searchParams.toString());
    params.delete('examMode');
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  }, [forcePracticeByPart, examModeRequested, reviewModeRequested, pathname, router, searchParams]);

  useEffect(() => {
    if (!ready || !session || !sectionKey) return;
    if (!examModeRequested && !reviewModeRequested) return;

    if (isExamModeSectionKeyBlockedForStudent(userRole, sectionKey) && !blockedRef.current) {
      blockedRef.current = true;
      router.replace(hubHref);
      return;
    }

    if (!examModeActive && !reviewMode) return;

    const sec = getExamModeSection(session, sectionKey);
    if (!sec) return;

    if ((sec.status === 'locked' || sec.status === 'blocked') && !blockedRef.current) {
      blockedRef.current = true;
      router.replace(hubHref);
      return;
    }

    if (sec.status === 'completed' && !reviewMode && !repeatPartMode && !blockedRef.current) {
      blockedRef.current = true;
      router.replace(hubHref);
      return;
    }

    if (sec.status === 'active' || repeatPartMode) {
      touchSectionTimer(sectionKey);
    }
  }, [
    ready,
    session,
    sectionKey,
    examModeActive,
    reviewMode,
    examModeRequested,
    reviewModeRequested,
    repeatPartMode,
    router,
    hubHref,
    touchSectionTimer,
    userRole,
  ]);

  const durationSeconds =
    section?.durationSeconds ?? getCambridgeSectionDurationSeconds(slug, sectionTitle || section?.title || '');

  const handleFinishSection = useCallback(
    (answersSnapshot, scores, options = {}) => {
      if (!sectionKey) return;
      if (section?.redoPart != null) {
        finishPartRepeat(sectionKey, section.redoPart, answersSnapshot, scores);
        router.push(options.redirectTo || resultsHref);
        return;
      }
      finishSection(sectionKey, answersSnapshot, scores);
      router.push(options.redirectTo || hubHref);
    },
    [
      sectionKey,
      section?.redoPart,
      finishPartRepeat,
      finishSection,
      router,
      resultsHref,
      hubHref,
    ],
  );

  const getPracticeHref = useCallback(
    (baseHref) => buildExamModePracticeHref(baseHref, examSlot, { review: reviewMode }),
    [examSlot, reviewMode],
  );

  return {
    examModeActive,
    reviewMode,
    repeatPartMode,
    hideFeedback,
    hidePracticeChecks,
    examSimulationFromHub,
    examSlot,
    slug,
    sectionKey,
    section,
    session,
    ready,
    hubHref,
    resultsHref,
    durationSeconds,
    handleFinishSection,
    setSectionRemaining,
    getSectionRemaining,
    saveSectionDraft,
    applyExamContentSync,
    getPracticeHref,
    forcePracticeByPart,
  };
}
