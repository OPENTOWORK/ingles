'use client';

import { bypassesExamStarGating } from '@/constants/studentFeatureAccess';
import { planBypassesExamStarGating } from '@/data/financialPlanConfig';
import { useUserRole } from '@/context/UserRoleContext';
import usePlanEntitlements from '@/hooks/usePlanEntitlements';

/** Staff, Plus and Pro can open any test. The free plan keeps them locked. */
export function useExamStarGatingBypass() {
  const { userRole, session } = useUserRole();
  const { planSlug } = usePlanEntitlements();
  if (bypassesExamStarGating(userRole, session?.user?.email || '')) return true;
  return planBypassesExamStarGating(planSlug);
}
