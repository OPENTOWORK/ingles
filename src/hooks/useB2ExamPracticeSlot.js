'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';

export const B2_EXAM_PRACTICE_SLOT_KEY = 'b2-exam-practice-slot';

/** Lee slot inicial desde URL o sessionStorage (evita carga doble con slot 1). */
export function readInitialB2ExamSlot(searchParams) {
  const q = searchParams.get('examen');
  if (q !== null && q !== '') return clampB2ExamSlot(q);
  if (typeof window !== 'undefined') {
    try {
      const stored = sessionStorage.getItem(B2_EXAM_PRACTICE_SLOT_KEY);
      if (stored !== null && stored !== '') return clampB2ExamSlot(stored);
    } catch {
      /* ignore */
    }
  }
  return 1;
}

/**
 * Estado del examen 1–5 en páginas B2 de práctica (sync URL ?examen=, sessionStorage).
 * La query se lee sin suspender el HTML del servidor.
 */
export function useB2ExamPracticeSlot(initialSlot = 1, { preferStored = true } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useMountedSearchParams();
  const queryString = searchParams.toString();
  const [examSlot, setExamSlotState] = useState(() => {
    const q = searchParams.get('examen');
    if (q !== null && q !== '') return clampB2ExamSlot(q);
    return clampB2ExamSlot(initialSlot);
  });

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const q = params.get('examen');
    const next = q !== null && q !== ''
      ? clampB2ExamSlot(q)
      : preferStored
        ? readInitialB2ExamSlot(params)
        : clampB2ExamSlot(initialSlot);
    setExamSlotState((prev) => (prev === next ? prev : next));
  }, [queryString, preferStored, initialSlot]);

  const selectExamSlot = useCallback(
    (n) => {
      const v = clampB2ExamSlot(n);
      const params = new URLSearchParams(queryString);
      const urlSlot = params.get('examen');
      if (v === examSlot && urlSlot !== null && urlSlot !== '' && clampB2ExamSlot(urlSlot) === v) {
        return;
      }
      setExamSlotState(v);
      try {
        sessionStorage.setItem(B2_EXAM_PRACTICE_SLOT_KEY, String(v));
      } catch {
        /* ignore */
      }
      params.set('examen', String(v));
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [examSlot, pathname, queryString, router],
  );

  return { examSlot, selectExamSlot };
}
