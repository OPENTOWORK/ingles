'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useUserRole } from '@/context/UserRoleContext';
import {
  authMetadataPlanSlug,
  resolveClientExamPlan,
} from '@/data/financialPlanConfig';
import { getMaxExamSlotForPlan } from '@/lib/plusExamUnlock';
import { useSubscription } from '@/hooks/useSubscription';
import { buildClientApiUrl } from '@/utils/clientApiUrl';
import { supabase } from '@/utils/supabaseClient';

/**
 * Plan + cuotas del alumno (API /api/subscription/entitlements).
 */
export function usePlanEntitlements() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  const { session } = useUserRole();
  const { subscription, isActive: subscriptionIsActive, loading: subscriptionLoading } = useSubscription();

  const refresh = useCallback(async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        if (mountedRef.current) {
          setData(null);
          setLoading(false);
        }
        return null;
      }

      const res = await fetch(buildClientApiUrl('/api/subscription/entitlements'), {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (!res.ok) {
        if (mountedRef.current) setData(null);
        return null;
      }

      const json = await res.json();
      if (mountedRef.current) setData(json);
      return json;
    } catch {
      if (mountedRef.current) setData(null);
      return null;
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh();
    return () => {
      mountedRef.current = false;
    };
  }, [refresh]);

  const metadataPlan = authMetadataPlanSlug(session?.user?.user_metadata?.subscription_plan);
  const livePlan = subscriptionIsActive && subscription?.plan_id
    ? authMetadataPlanSlug(subscription.plan_id)
    : null;
  const subscriptionEnded = Boolean(subscription) && !subscriptionIsActive && !subscriptionLoading;
  const planSlug = resolveClientExamPlan({
    apiPlan: data?.planSlug ?? null,
    metadataPlan,
    livePlan,
    subscriptionEnded,
  });
  const maxExamSlot = getMaxExamSlotForPlan(planSlug);
  const applyLimits = Boolean(data?.applyLimits);

  const isExamSlotLocked = useCallback(
    (slot) => applyLimits && Number(slot) > maxExamSlot,
    [applyLimits, maxExamSlot],
  );

  return {
    data,
    loading,
    refresh,
    planSlug,
    applyLimits,
    maxExamSlot,
    subscriptionMonths: data?.subscriptionMonths ?? null,
    plusExamUnlock: data?.plusExamUnlock ?? null,
    entitlements: data?.entitlements ?? null,
    usage: data?.usage ?? null,
    progressTracking: Boolean(data?.progressTracking),
    writingAdvanced: Boolean(data?.writingAdvanced),
    examStrategies: Boolean(data?.examStrategies),
    isExamSlotLocked,
  };
}

export default usePlanEntitlements;
