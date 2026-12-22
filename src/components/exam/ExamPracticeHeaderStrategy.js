'use client';

import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useExamPracticeSidebarSlots } from '@/context/ExamPracticeSidebarSlotsContext';

/** Places the existing Strategies control in the Exam Practice header mount. */
export default function ExamPracticeHeaderStrategy({ children }) {
  const { strategyMountRef } = useExamPracticeSidebarSlots();
  const [target, setTarget] = useState(null);

  useLayoutEffect(() => {
    setTarget(strategyMountRef?.current || null);
  });

  if (!children) return null;
  if (target) return createPortal(children, target);
  return null;
}
