'use client';

import { createContext, useContext, useMemo } from 'react';

const ExamPracticeSidebarSlotsContext = createContext({
  exerciseStars: null,
  sideRailMountRef: null,
  strategyMountRef: null,
  overlayContainerRef: null,
  portSideRailToToolbar: false,
  sideRailToolbarMounted: true,
  phoneToolsMenu: false,
});

export function ExamPracticeSidebarSlotsProvider({
  exerciseStars = null,
  compactToolbar = false,
  testLabel = null,
  menuHeaderTools = null,
  menuTimerTools = null,
  menuExerciseStars = null,
  lang = 'en',
  overlayContainerRef = null,
  sideRailMountRef = null,
  strategyMountRef = null,
  portSideRailToToolbar = false,
  sideRailToolbarMounted = true,
  phoneToolsMenu = false,
  children,
}) {
  const value = useMemo(
    () => ({
      exerciseStars,
      compactToolbar,
      testLabel,
      menuHeaderTools,
      menuTimerTools,
      menuExerciseStars,
      lang,
      sideRailMountRef,
      strategyMountRef,
      overlayContainerRef,
      portSideRailToToolbar,
      sideRailToolbarMounted,
      phoneToolsMenu,
    }),
    [exerciseStars, compactToolbar, testLabel, menuHeaderTools, menuTimerTools, menuExerciseStars, lang, sideRailMountRef, strategyMountRef, overlayContainerRef, portSideRailToToolbar, sideRailToolbarMounted, phoneToolsMenu],
  );

  return (
    <ExamPracticeSidebarSlotsContext.Provider value={value}>
      {children}
    </ExamPracticeSidebarSlotsContext.Provider>
  );
}

export function useExamPracticeSidebarSlots() {
  return useContext(ExamPracticeSidebarSlotsContext);
}
