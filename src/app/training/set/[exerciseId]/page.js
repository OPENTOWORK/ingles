import { notFound } from 'next/navigation';
import TrainingLockedExercise from '@/components/training/TrainingLockedExercise';
import TrainingPlanLockedExercise from '@/components/training/TrainingPlanLockedExercise';
import TrainingPilotSet from '@/components/training/TrainingPilotSet';
import { getTrainingExercise } from '@/data/trainingExercises';
import { getStudentPlanContext } from '@/lib/planAccess';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { nextTrainingCatalogExercise } from '@/lib/trainingCatalog';
import { canAccessTrainingCatalogExercise } from '@/lib/trainingPlanAccess';

export default async function TrainingSetPage({ params }) {
  const set = getTrainingExercise(params?.exerciseId);
  if (!set) notFound();

  const href = `/training/set/${set.exerciseId}/?skill=${set.skillId}`;
  const next = nextTrainingCatalogExercise(set.skillId, set.exerciseId);
  const nextHref = next?.href || null;
  const nextRequiresAccount = Boolean(next) && !canAccessTrainingCatalogExercise(next, { guest: true });
  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user || null;

  if (!user) {
    const allowed = canAccessTrainingCatalogExercise(set, { guest: true });
    if (!allowed) return <TrainingLockedExercise destination={href} />;
    return (
      <TrainingPilotSet
        set={set}
        nextHref={nextHref}
        nextRequiresAccount={nextRequiresAccount}
        guest
      />
    );
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token || null;
  const ctx = await getStudentPlanContext(
    user.id,
    user.email ?? '',
    user.user_metadata,
    accessToken,
  );

  const allowed = canAccessTrainingCatalogExercise(set, {
    guest: false,
    applyLimits: ctx.applyLimits,
    planSlug: ctx.planSlug,
  });
  if (!allowed) return <TrainingPlanLockedExercise />;

  return (
    <TrainingPilotSet
      set={set}
      nextHref={nextHref}
      nextRequiresAccount={false}
      guest={false}
    />
  );
}
