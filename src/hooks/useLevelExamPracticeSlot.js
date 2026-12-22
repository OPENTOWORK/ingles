'use client';

import { useCallback, useLayoutEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import { resolveMountedExamSlot } from '@/utils/examContentLoad';

export function levelExamPracticeSlotKey(slug) {
  return `${String(slug || 'level').toLowerCase()}-exam-practice-slot`;
}

/**
 * Examen 1–20 en páginas de práctica por nivel (URL ?examen= + sessionStorage).
 * No aplica el test guardado hasta leer la query real.
 */
export function useLevelExamPracticeSlot(slug) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useMountedSearchParams();
  const queryString = searchParams.toString();
  const storageKey = levelExamPracticeSlotKey(slug);
  const [examSlot, setExamSlotState] = useState(1);
  const [slotReady, setSlotReady] = useState(false);

  useLayoutEffect(() => {
    let stored = null;
    try {
      stored = sessionStorage.getItem(storageKey);
    } catch {
      stored = null;
    }
    const params = new URLSearchParams(window.location.search);
    const next = resolveMountedExamSlot({
      searchReady: true,
      queryExamen: params.get('examen'),
      storedSlot: stored,
      preferStored: true,
      initialSlot: 1,
    });
    setExamSlotState((prev) => (prev === next.slot ? prev : next.slot));
    setSlotReady(true);
  }, [pathname, queryString, storageKey]);

  const selectExamSlot = useCallback(
    (n) => {
      const v = resolveMountedExamSlot({
        searchReady: true,
        queryExamen: String(n),
        preferStored: false,
      }).slot;
      setExamSlotState(v);
      try {
        sessionStorage.setItem(storageKey, String(v));
      } catch {
        /* ignore */
      }
      const params = new URLSearchParams(window.location.search);
      params.set('examen', String(v));
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, storageKey],
  );

  return { examSlot, selectExamSlot, slotReady };
}
