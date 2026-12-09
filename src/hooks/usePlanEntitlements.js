'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useUserRole } from '@/context/UserRoleContext';
import {
  authMetadataPlanSlug,
  getPlanBySlug,
  resolveClientExamPlan,
} from '@/data/financialPlanConfig';
import { IT_PREVIEW_PLAN_PARAM, normalizeItPreviewPlan } from '@/lib/itPreviewRole';
import { getMaxExamSlotForPlan } from '@/lib/plusExamUnlock';
import { useSubscription } from '@/hooks/useSubscription';
import { buildClientApiUrl } from '@/utils/clientApiUrl';
import { supabase } from '@/utils/supabaseClient';

/** Solo dentro del marco del panel informático. No cambia el plan de la cuenta. */
function readEmbeddedPreviewPlan() {
  if (typeof window === 'undefined') return '';
  let embedded = false;
  try {
    embedded = window.self !== window.top;
  } catch {
    embedded = true;
  }
  if (!embedded) return '';
  const params = new URLSearchParams(window.location.search);
  if (!params.has('itPreviewRole') && !params.has('_itPreview')) return '';
  return normalizeItPreviewPlan(params.get(IT_PREVIEW_PLAN_PARAM));
}

/**
 * Plan + cuotas del alumno (API /api/subscription/entitlements).
 */
export function usePlanEntitlements() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const mountedRef = useRef(true);
  const { session } = useUserRole();
  const { subscription, isActive: subscriptionIsActive, loading: subscriptionLoading } = useSubscription();
  const [previewPlan, setPreviewPlan] = useState('');

  useEffect(() => {
    setPreviewPlan(readEmbeddedPreviewPlan());
  }, []);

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
  const accountPlanSlug = resolveClientExamPlan({
    apiPlan: data?.planSlug ?? null,
    metadataPlan,
    livePlan,
    subscriptionEnded,
  });
  const forcedPlanSlug = previewPlan === 'plus' ? 'premium' : previewPlan === 'free' ? 'free' : '';
  const planSlug = forcedPlanSlug || accountPlanSlug;
  const previewEntitlements = forcedPlanSlug ? getPlanBySlug(forcedPlanSlug).entitlements : null;
  const maxExamSlot = forcedPlanSlug
    ? getMaxExamSlotForPlan(forcedPlanSlug)
    : getMaxExamSlotForPlan(accountPlanSlug);
  const applyLimits = forcedPlanSlug ? forcedPlanSlug === 'free' : Boolean(data?.applyLimits);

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
    entitlements: previewEntitlements ?? data?.entitlements ?? null,
    usage: data?.usage ?? null,
    progressTracking: previewEntitlements
      ? previewEntitlements.progressTracking === 'advanced'
      : Boolean(data?.progressTracking),
    writingAdvanced: previewEntitlements
      ? Boolean(previewEntitlements.writingAdvanced)
      : Boolean(data?.writingAdvanced),
    examStrategies: previewEntitlements
      ? Boolean(previewEntitlements.examStrategies)
      : Boolean(data?.examStrategies),
    isExamSlotLocked,
  };
}

export default usePlanEntitlements;
