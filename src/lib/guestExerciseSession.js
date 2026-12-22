import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getStudentPlanContext } from '@/lib/planAccess';

export {
  accountExamLocked,
  accountExamSlot,
  accountFreeLimited,
} from '@/lib/guestExerciseAccess';

/**
 * Cuenta real de la base de datos. El plan sale del perfil y de la suscripción,
 * no de la vista previa del panel.
 */
export async function getPracticeAccount() {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getUser();
    const user = data?.user;
    if (error || !user?.id) return null;

    const ctx = await getStudentPlanContext(
      user.id,
      user.email ?? '',
      user.user_metadata,
    );

    return {
      userId: user.id,
      planSlug: ctx.planSlug || 'free',
      applyLimits: Boolean(ctx.applyLimits),
      maxExamSlot: Number(ctx.maxExamSlot) || 1,
    };
  } catch {
    return null;
  }
}

/** Sesión real, no solo la presencia de una cookie. Sin sesión, el visitante ve la muestra. */
export async function hasPracticeSession() {
  const account = await getPracticeAccount();
  return Boolean(account);
}
