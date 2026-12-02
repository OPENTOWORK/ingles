import { notFound } from 'next/navigation';
import TrainingLockedExercise from '@/components/training/TrainingLockedExercise';
import TrainingPilotSet from '@/components/training/TrainingPilotSet';
import { getTrainingExercise } from '@/data/trainingExercises';
import { hasPracticeSession } from '@/lib/guestExerciseSession';
import { nextTrainingExercise } from '@/lib/trainingCatalog';
import { isTrainingFreeSample } from '@/lib/trainingGuestSample';

export default async function TrainingSetPage({ params }) {
  const set = getTrainingExercise(params?.exerciseId);
  if (!set) notFound();
  const session = await hasPracticeSession();
  const sample = isTrainingFreeSample(set.skillId, set.exerciseId);
  const href = `/training/set/${set.exerciseId}/?skill=${set.skillId}`;
  if (!session && !sample) {
    return <TrainingLockedExercise destination={href} />;
  }
  return (
    <TrainingPilotSet
      set={set}
      nextHref={nextTrainingExercise(set.skillId, set.exerciseId)}
      guest={!session}
    />
  );
}
