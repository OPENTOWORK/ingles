import { TRAINING_PDF_BANK } from '@/data/trainingPdfBank';
import { getPilotTrainingSet } from '@/data/trainingPilotSets';
import { trainingStrategyBlocks } from '@/lib/trainingStrategies';

const PILOT_LESSONS = {
  'pilot-nn-agent-suffixes': 'A.1.1.1.1',
  'pilot-rs-reporting-passives': 'A.3.4.4',
};

function withTheory(exercise, lessonCode) {
  const lesson = TRAINING_PDF_BANK.lessons.find((entry) => entry.code === lessonCode);
  return {
    ...exercise,
    lessonCode,
    lessonTitle: lesson?.title || exercise.lessonTitle || exercise.title,
    theory: trainingStrategyBlocks(lessonCode),
  };
}

/** One published exercise, including the two sets that were already integrated. */
export function getTrainingExercise(exerciseId) {
  const id = String(exerciseId || '');
  const pilot = getPilotTrainingSet(id);
  if (pilot) {
    return withTheory(
      { ...pilot, format: pilot.format === 'word-formation' ? 'formation' : pilot.format },
      PILOT_LESSONS[pilot.exerciseId],
    );
  }
  const exercise = TRAINING_PDF_BANK.exercises.find((entry) => entry.exerciseId === id);
  if (!exercise) return null;
  return withTheory(exercise, exercise.lessonCode);
}
