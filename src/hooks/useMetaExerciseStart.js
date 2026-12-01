'use client';

import { useEffect } from 'react';
import { trackExerciseStarted } from '@/lib/meta/browser';

/** Un ExerciseStarted por parte abierta en esta pestaña. Recargar no lo repite. */
export function useMetaExerciseStart({ level, examSlot, part, ready }) {
  useEffect(() => {
    if (!ready) return undefined;
    trackExerciseStarted({ level, examSlot, part });
    return undefined;
  }, [level, examSlot, part, ready]);
}
