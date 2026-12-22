'use client';

import { useCallback, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import PlanUpgradeModal from '@/components/subscriptions/PlanUpgradeModal';
import { isPlusTierPlanSlug, planBypassesExamStarGating } from '@/data/financialPlanConfig';
import { usePlanEntitlements } from '@/hooks/usePlanEntitlements';
import { useUserRole } from '@/context/UserRoleContext';
import { B2_EXAM_SLOT_MAX } from '@/lib/b2ExamCatalog';
import { isComplimentaryExamModeSlot } from '@/lib/plusExamUnlock';
import { isGuestExamSlotAllowed } from '@/lib/guestPreviewAccess';
import { practiceLockDestination } from '@/lib/guestExerciseAccess';
import { buildSignupHref } from '@/lib/signupTracking';
import { requestStartExamSession } from '@/utils/requestStartExamSession';

function slotHasPriorProgress(progressBySlot, slot) {
  const prog = progressBySlot?.[slot];
  if (!prog) return false;
  return Boolean(
    prog.inProgress ||
      Number(prog.approvedParts) > 0 ||
      Number(prog.stars) > 0 ||
      Number(prog.total) > 0,
  );
}

/**
 * Bloqueo de slots y cuota mensual de exámenes según plan (solo estudiantes).
 * @param {Record<number, object>} progressBySlot
 * El aviso de plan se muestra siempre en español.
 */
export function useExamSlotPlanGating(progressBySlot = {}, { previewPlan = '', accountSession = false } = {}) {
  const { applyLimits, maxExamSlot, refresh, planSlug } = usePlanEntitlements();
  const { session } = useUserRole();
  const plusPreview = previewPlan === 'plus';
  const previewAccount = plusPreview || previewPlan === 'free';
  const isGuest = !accountSession && !session?.user && !previewAccount;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useMountedSearchParams();
  const guestMaxExamSlot = 1;
  const examModeParam = searchParams?.get('examMode');
  const inExamMode =
    (pathname || '').includes('/exam-mode') || examModeParam === '1' || examModeParam === 'review';
  const effectiveApplyLimits = plusPreview ? false : (applyLimits || isGuest || previewPlan === 'free');
  const paidCatalog = plusPreview || (!isGuest && planBypassesExamStarGating(planSlug));
  const effectiveMaxExamSlot = plusPreview
    ? B2_EXAM_SLOT_MAX
    : isGuest || previewPlan === 'free'
      ? guestMaxExamSlot
      : paidCatalog
        ? B2_EXAM_SLOT_MAX
        : maxExamSlot;
  const [modalState, setModalState] = useState({
    open: false,
    variant: 'locked_slot',
    message: null,
    slot: null,
  });

  const lockedSlots = useMemo(() => {
    if (!effectiveApplyLimits) return [];
    const slots = [];
    for (let s = effectiveMaxExamSlot + 1; s <= B2_EXAM_SLOT_MAX; s += 1) slots.push(s);
    return slots;
  }, [effectiveApplyLimits, effectiveMaxExamSlot]);

  const registerHref = useMemo(() => {
    const search = searchParams?.toString?.() || '';
    const signup = buildSignupHref(search, 'gate');
    const returnPath = `${pathname || '/'}${search ? `?${search}` : ''}`;
    return `${signup}&next=${encodeURIComponent(returnPath)}`;
  }, [pathname, searchParams]);

  const lockDestination = practiceLockDestination({
    hasSession: !isGuest,
    isPlus: !isGuest && planBypassesExamStarGating(planSlug),
  });
  const lockedSlotHref = lockDestination === 'register'
    ? registerHref
    : lockDestination === 'pricing'
      ? '/precios/'
      : null;

  const closePlanUpgradeModal = useCallback(() => {
    setModalState((current) => ({ ...current, open: false }));
  }, []);

  const showPlanUpgradeModal = useCallback((patch) => {
    setModalState((current) => ({
      ...current,
      open: true,
      variant: 'locked_slot',
      message: null,
      slot: null,
      ...patch,
    }));
  }, []);

  const showLockedSlotModal = useCallback(
    (slot, message = null) => {
      showPlanUpgradeModal({ variant: 'locked_slot', slot: slot ?? null, message });
    },
    [showPlanUpgradeModal],
  );

  const onLockedSlotClick = useCallback(
    (slot, message = null) => {
      if (isGuest) {
        router.push(registerHref);
        return;
      }
      if (message || !lockedSlotHref) {
        showPlanUpgradeModal({ variant: 'locked_slot', slot: slot ?? null, message });
        return;
      }
      router.push(lockedSlotHref);
    },
    [isGuest, lockedSlotHref, registerHref, router, showPlanUpgradeModal],
  );

  const guardExamSlotSelect = useCallback(
    async (slot, onAllowed) => {
      const n = Number(slot);
      if (!Number.isFinite(n) || n < 1) return false;

      if (isGuest && !isGuestExamSlotAllowed(n)) {
        onLockedSlotClick(n);
        return false;
      }

      const examModeFreeSlot = inExamMode && isComplimentaryExamModeSlot(n);

      if (
        applyLimits &&
        n > effectiveMaxExamSlot &&
        !examModeFreeSlot &&
        !planBypassesExamStarGating(planSlug)
      ) {
        const isPlus = isPlusTierPlanSlug(planSlug);
        const message = isPlus
          ? `Con Plus tienes desbloqueados los exámenes 1–${maxExamSlot}. Cada mes se desbloquean 10 nuevos hasta completar el catálogo. El examen ${n} estará disponible pronto.`
          : null;
        onLockedSlotClick(n, message);
        return false;
      }

      if (applyLimits) {
        const resuming = slotHasPriorProgress(progressBySlot, n);
        const result = await requestStartExamSession(n, { resuming, examMode: inExamMode });
        if (!result.allowed) {
          const variant =
            result.code === 'EXAM_SLOT_LOCKED' || result.code === 'START_EXAM_DENIED'
              ? 'locked_slot'
              : 'quota_exceeded';
          showPlanUpgradeModal({
            variant,
            message: result.message || null,
            slot: n,
          });
          void refresh();
          return false;
        }
        void refresh();
      }

      if (typeof onAllowed === 'function') onAllowed(n);
      return true;
    },
    [
      applyLimits,
      effectiveMaxExamSlot,
      inExamMode,
      isGuest,
      maxExamSlot,
      onLockedSlotClick,
      planSlug,
      progressBySlot,
      refresh,
      showPlanUpgradeModal,
    ],
  );

  const wrapSelectHandler = useCallback(
    (handler) => (slot) => {
      void guardExamSlotSelect(slot, (allowedSlot) => handler(allowedSlot));
    },
    [guardExamSlotSelect],
  );

  const planUpgradeModal = (
    <PlanUpgradeModal
      open={modalState.open}
      onClose={closePlanUpgradeModal}
      variant={modalState.variant}
      message={modalState.message}
      slot={modalState.slot}
      lang="es"
    />
  );

  return {
    applyLimits: effectiveApplyLimits,
    maxExamSlot: effectiveMaxExamSlot,
    planSlug,
    lockedSlots,
    onLockedSlotClick,
    showLockedSlotModal,
    guardExamSlotSelect,
    wrapSelectHandler,
    planUpgradeModal,
    lockedSlotHref,
    pickerPlanProps: { lockedSlots, onLockedSlotClick },
  };
}

export default useExamSlotPlanGating;
