'use client';

import { useEffect, useRef } from 'react';
import { useMountedSearchParams, useMountedSearchReady } from '@/hooks/useMountedSearchParams';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';

/**
 * Abre la práctica de examen cuando la URL incluye ?examen=N (p. ej. desde Full Exam).
 * En skill practice el dueño del slot es useSkillPartFirstNavigation (`disabled`).
 */
export function useB2AutoOpenExamFromUrl({
  examPracticeOpen,
  handleSelectExam,
  selectExamSlot,
  disabled = false,
}) {
  const searchParams = useMountedSearchParams();
  const searchReady = useMountedSearchReady();
  const autoOpenedRef = useRef(false);

  useEffect(() => {
    if (disabled || !searchReady) return;
    const q = searchParams.get('examen');
    if (!q || autoOpenedRef.current || examPracticeOpen) return;
    autoOpenedRef.current = true;
    handleSelectExam(selectExamSlot, clampB2ExamSlot(q));
  }, [disabled, searchReady, searchParams, examPracticeOpen, handleSelectExam, selectExamSlot]);
}
