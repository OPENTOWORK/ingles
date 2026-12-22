'use client';

import { useCallback, useLayoutEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import { clampB2ExamSlot } from '@/utils/b2ResolveExam';
import { resolveMountedExamSlot } from '@/utils/examContentLoad';

export const B2_EXAM_PRACTICE_SLOT_KEY = 'b2-exam-practice-slot';

/** Lee slot inicial desde URL o sessionStorage (evita carga doble con slot 1). */
export function readInitialB2ExamSlot(searchParams) {
  let stored = null;
  if (typeof window !== 'undefined') {
    try {
      stored = sessionStorage.getItem(B2_EXAM_PRACTICE_SLOT_KEY);
    } catch {
      stored = null;
    }
  }
  return resolveMountedExamSlot({
    searchReady: true,
    queryExamen: searchParams?.get?.('examen') ?? null,
    storedSlot: stored,
    preferStored: true,
    initialSlot: 1,
  }).slot;
}

/**
 * Estado del examen 1–20 en páginas B2 de práctica (sync URL ?examen=, sessionStorage).
 * La query se lee sin suspender el HTML del servidor. Hasta leerla, no se aplica
 * el test guardado: si no, ?examen=8 puede mostrar el test de la visita anterior.
 */
export function useB2ExamPracticeSlot(initialSlot = 1, { preferStored = true } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useMountedSearchParams();
  const queryString = searchParams.toString();
  const [examSlot, setExamSlotState] = useState(() => clampB2ExamSlot(initialSlot));
  const [slotReady, setSlotReady] = useState(false);

  useLayoutEffect(() => {
    let stored = null;
    try {
      stored = sessionStorage.getItem(B2_EXAM_PRACTICE_SLOT_KEY);
    } catch {
      stored = null;
    }
    const params = new URLSearchParams(window.location.search);
    const next = resolveMountedExamSlot({
      searchReady: true,
      queryExamen: params.get('examen'),
      storedSlot: stored,
      preferStored,
      initialSlot,
    });
    setExamSlotState((prev) => (prev === next.slot ? prev : next.slot));
    setSlotReady(true);
  }, [pathname, queryString, preferStored, initialSlot]);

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

  return { examSlot, selectExamSlot, slotReady };
}
